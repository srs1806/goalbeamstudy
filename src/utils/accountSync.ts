import { Profile } from '../types/tracker';
import { getAppAssetUrl } from './seoMetadata';

let inMemoryAuthToken: string | null = null;
let inMemoryAuthUsername: string | null = null;

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function getInMemoryAuthUsername(): string | null {
  return inMemoryAuthUsername;
}

export function setInMemoryAuthSession(token: string | null, username?: string | null): void {
  inMemoryAuthToken = token ? token.trim() : null;
  inMemoryAuthUsername = username ? username.trim().toLowerCase() : null;
}

export function clearInMemoryAuthSession(): void {
  inMemoryAuthToken = null;
  inMemoryAuthUsername = null;
}

export function validateCredentialsFormat(usernameRaw: string, passwordRaw: string): string | null {
  const cleanUser = (usernameRaw || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(cleanUser)) {
    return 'Username must be 3–32 characters (letters, numbers, _, ., -).';
  }
  if (!passwordRaw || passwordRaw.length < 4 || passwordRaw.length > 72) {
    return 'Password must be between 4 and 72 characters.';
  }
  return null;
}

export interface AccountAuthResult {
  ok: boolean;
  action?: 'restored' | 'created' | 'available';
  token?: string;
  username?: string;
  profile?: Profile;
  lastSyncedAt?: string;
  error?: string;
  statusCode?: number;
}

interface ParsedApiResponse {
  ok: boolean;
  status: number;
  data: any;
  errorMessage?: string;
  isOffline?: boolean;
  isTransientFailure?: boolean;
}

const REQUEST_TIMEOUT_MS = 15000;
const TRANSIENT_STATUS_CODES = new Set([408, 502, 503, 504]);

function buildApiUrlCandidates(endpointPath: string): string[] {
  const cleanPath = endpointPath.replace(/^\/+/, '');
  const primary = getAppAssetUrl(cleanPath);
  const rootRelative = `/${cleanPath}`;
  return primary === rootRelative ? [rootRelative] : [primary, rootRelative];
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function tryParseJsonText(rawText: string): { parsed: any; isJson: boolean } {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { parsed: null, isJson: false };
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return { parsed: JSON.parse(trimmed), isJson: true };
    } catch {
      return { parsed: null, isJson: false };
    }
  }
  return { parsed: null, isJson: false };
}

async function fetchOnceWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<{ res: Response; rawText: string }> {
  const useTimeout = !init.keepalive && typeof AbortController !== 'undefined';
  const controller = useTimeout ? new AbortController() : null;
  const timerId =
    controller !== null
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const res = await fetch(url, {
      ...init,
      credentials: 'include',
      cache: 'no-store',
      signal: controller ? controller.signal : init.signal,
    });
    const rawText = await res.text().catch(() => '');
    return { res, rawText };
  } finally {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  }
}

async function requestAccountApi(
  endpointPath: string,
  init: RequestInit,
  options?: { allowRetry?: boolean; maxAttempts?: number }
): Promise<ParsedApiResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      status: 0,
      data: null,
      isOffline: true,
      errorMessage: 'You appear to be offline. Reconnect to the internet and try again.',
    };
  }

  const urls = buildApiUrlCandidates(endpointPath);
  const canRetry = options?.allowRetry !== false && !init.keepalive;
  const maxAttempts = canRetry ? (options?.maxAttempts ?? 3) : 1;

  let lastResult: ParsedApiResponse = {
    ok: false,
    status: 0,
    data: null,
    isTransientFailure: true,
    errorMessage: 'Sync server did not respond. Please try again in a moment.',
  };

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await waitMs(attempt === 1 ? 350 : 850);
    }

    for (const url of urls) {
      try {
        const { res, rawText } = await fetchOnceWithTimeout(url, init, REQUEST_TIMEOUT_MS);
        const { parsed, isJson } = tryParseJsonText(rawText);

        // If a prefixed URL returned an SPA HTML fallback (404/200 text/html), try next URL candidate
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const looksLikeHtmlFallback =
          !isJson &&
          (contentType.includes('text/html') ||
            rawText.trim().toLowerCase().startsWith('<!doctype') ||
            rawText.trim().toLowerCase().startsWith('<html'));

        if (looksLikeHtmlFallback && url !== urls[urls.length - 1]) {
          continue;
        }

        if (isJson) {
          if (res.ok) {
            return { ok: true, status: res.status, data: parsed };
          }
          // Server explicitly rejected request with structured JSON (400/401/409/413/429 etc.)
          return {
            ok: false,
            status: res.status,
            data: parsed,
            errorMessage:
              typeof parsed?.error === 'string' && parsed.error.trim()
                ? parsed.error
                : `Server error (${res.status}). Please check your details and try again.`,
          };
        }

        // Non-JSON response from proxy/server (e.g., 502/503/504 cold start or unexpected error)
        lastResult = {
          ok: false,
          status: res.status,
          data: null,
          isTransientFailure: TRANSIENT_STATUS_CODES.has(res.status) || res.status >= 500 || looksLikeHtmlFallback,
          errorMessage:
            TRANSIENT_STATUS_CODES.has(res.status) || looksLikeHtmlFallback
              ? 'Sync server is warming up. Please tap again in a second.'
              : `Server returned status ${res.status}. Please try again.`,
        };
      } catch (err: any) {
        const isAbort = err?.name === 'AbortError';
        lastResult = {
          ok: false,
          status: 0,
          data: null,
          isTransientFailure: true,
          errorMessage: isAbort
            ? 'Sync server took too long to respond. Please try again.'
            : 'Could not reach the sync server right now. Please try again.',
        };
      }
    }

    // Stop retrying immediately on non-transient client errors
    if (!lastResult.isTransientFailure) {
      break;
    }
  }

  return lastResult;
}

export async function connectOrCheckAccountStep1(
  username: string,
  password: string
): Promise<AccountAuthResult> {
  const cleanUsername = (username || '').trim().toLowerCase();
  const formatErr = validateCredentialsFormat(cleanUsername, password);
  if (formatErr) {
    return { ok: false, error: formatErr };
  }

  const result = await requestAccountApi('/api/auth/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cleanUsername, password, checkOnly: true }),
  });

  if (!result.ok || !result.data?.ok) {
    return {
      ok: false,
      statusCode: result.status,
      error: result.errorMessage || result.data?.error || 'Could not verify username and password.',
    };
  }

  if (result.data.action === 'restored' && result.data.token && result.data.profile) {
    setInMemoryAuthSession(result.data.token, result.data.username || cleanUsername);
    return {
      ok: true,
      action: 'restored',
      token: result.data.token,
      username: result.data.username || cleanUsername,
      profile: result.data.profile as Profile,
      lastSyncedAt: result.data.lastSyncedAt,
    };
  }

  return {
    ok: true,
    action: 'available',
    username: result.data.username || cleanUsername,
  };
}

export async function connectOrCreateAccount(
  username: string,
  password: string,
  profile: Profile
): Promise<AccountAuthResult> {
  const cleanUsername = (username || '').trim().toLowerCase();
  const formatErr = validateCredentialsFormat(cleanUsername, password);
  if (formatErr) {
    return { ok: false, error: formatErr };
  }

  const result = await requestAccountApi('/api/auth/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cleanUsername, password, profile, checkOnly: false }),
  });

  if (!result.ok || !result.data?.ok || !result.data?.token || !result.data?.profile) {
    return {
      ok: false,
      statusCode: result.status,
      error: result.errorMessage || result.data?.error || 'Could not connect synced account.',
    };
  }

  setInMemoryAuthSession(result.data.token, result.data.username || cleanUsername);
  return {
    ok: true,
    action: result.data.action === 'restored' ? 'restored' : 'created',
    token: result.data.token,
    username: result.data.username || cleanUsername,
    profile: result.data.profile as Profile,
    lastSyncedAt: result.data.lastSyncedAt,
  };
}

export async function registerAccount(
  username: string,
  password: string,
  profile: Profile
): Promise<AccountAuthResult> {
  const cleanUsername = (username || '').trim().toLowerCase();
  const formatErr = validateCredentialsFormat(cleanUsername, password);
  if (formatErr) {
    return { ok: false, error: formatErr };
  }

  const result = await requestAccountApi('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cleanUsername, password, profile }),
  });

  if (!result.ok || !result.data?.ok || !result.data?.token || !result.data?.profile) {
    return {
      ok: false,
      statusCode: result.status,
      error: result.errorMessage || result.data?.error || 'Could not create account.',
    };
  }

  setInMemoryAuthSession(result.data.token, result.data.username || cleanUsername);
  return {
    ok: true,
    action: 'created',
    token: result.data.token,
    username: result.data.username || cleanUsername,
    profile: result.data.profile as Profile,
    lastSyncedAt: result.data.lastSyncedAt,
  };
}

export async function loginAccount(
  username: string,
  password: string
): Promise<AccountAuthResult> {
  const cleanUsername = (username || '').trim().toLowerCase();
  const formatErr = validateCredentialsFormat(cleanUsername, password);
  if (formatErr) {
    return { ok: false, error: formatErr };
  }

  const result = await requestAccountApi('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cleanUsername, password }),
  });

  if (!result.ok || !result.data?.ok || !result.data?.token || !result.data?.profile) {
    return {
      ok: false,
      statusCode: result.status,
      error: result.errorMessage || result.data?.error || 'Invalid username or password.',
    };
  }

  setInMemoryAuthSession(result.data.token, result.data.username || cleanUsername);
  return {
    ok: true,
    action: 'restored',
    token: result.data.token,
    username: result.data.username || cleanUsername,
    profile: result.data.profile as Profile,
    lastSyncedAt: result.data.lastSyncedAt,
  };
}

export async function saveAccountProfile(
  profile: Profile,
  tokenOverride?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ ok: boolean; lastSyncedAt?: string; error?: string; statusCode?: number }> {
  const token = tokenOverride ?? inMemoryAuthToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const result = await requestAccountApi(
    '/api/account/profile',
    {
      method: 'PUT',
      keepalive: Boolean(options?.keepalive),
      headers,
      body: JSON.stringify({ profile }),
    },
    { allowRetry: !options?.keepalive, maxAttempts: 2 }
  );

  if (!result.ok || !result.data?.ok) {
    return {
      ok: false,
      statusCode: result.status,
      error: result.errorMessage || result.data?.error || 'Failed to sync profile.',
    };
  }

  return { ok: true, lastSyncedAt: result.data.lastSyncedAt };
}

export async function fetchAccountProfile(
  tokenOverride?: string | null
): Promise<{ ok: boolean; profile?: Profile; username?: string; lastSyncedAt?: string; error?: string }> {
  const token = tokenOverride ?? inMemoryAuthToken;
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const result = await requestAccountApi(
    '/api/account/profile',
    {
      method: 'GET',
      headers,
    },
    { allowRetry: true, maxAttempts: 2 }
  );

  if (result.status === 401) {
    clearInMemoryAuthSession();
    return { ok: false, error: result.errorMessage || result.data?.error || 'Session expired.' };
  }

  if (!result.ok || !result.data?.ok || !result.data?.profile) {
    return { ok: false, error: result.errorMessage || result.data?.error || 'Unable to fetch cloud profile.' };
  }

  if (token && result.data.username && !inMemoryAuthUsername) {
    setInMemoryAuthSession(token, result.data.username);
  }

  return {
    ok: true,
    profile: result.data.profile as Profile,
    username: result.data.username,
    lastSyncedAt: result.data.lastSyncedAt,
  };
}

export async function logoutAccount(tokenOverride?: string | null): Promise<void> {
  const token = tokenOverride ?? inMemoryAuthToken;
  clearInMemoryAuthSession();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  await requestAccountApi(
    '/api/auth/logout',
    {
      method: 'POST',
      headers,
    },
    { allowRetry: false, maxAttempts: 1 }
  ).catch(() => {});
}

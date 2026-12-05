import { Profile } from '../types/tracker';

const CLOUD_SESSION_STORAGE_KEY = 'goalbeam_cloud_session_v1';

function readPersistedSession(): { token: string | null; username: string | null } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { token: null, username: null };
    }
    const raw = window.localStorage.getItem(CLOUD_SESSION_STORAGE_KEY);
    if (!raw) return { token: null, username: null };
    const parsed = JSON.parse(raw);
    const token = typeof parsed?.token === 'string' && parsed.token.trim() ? parsed.token.trim() : null;
    const username =
      typeof parsed?.username === 'string' && parsed.username.trim()
        ? parsed.username.trim().toLowerCase()
        : null;
    return { token, username };
  } catch {
    return { token: null, username: null };
  }
}

const initialPersistedSession = readPersistedSession();
let inMemoryAuthToken: string | null = initialPersistedSession.token;
let inMemoryAuthUsername: string | null = initialPersistedSession.username;

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function getInMemoryAuthUsername(): string | null {
  return inMemoryAuthUsername;
}

export function setInMemoryAuthSession(token: string | null, username?: string | null): void {
  inMemoryAuthToken = token ? token.trim() : null;
  inMemoryAuthUsername = username ? username.trim().toLowerCase() : null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (inMemoryAuthToken) {
        window.localStorage.setItem(
          CLOUD_SESSION_STORAGE_KEY,
          JSON.stringify({ token: inMemoryAuthToken, username: inMemoryAuthUsername })
        );
      } else {
        window.localStorage.removeItem(CLOUD_SESSION_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearInMemoryAuthSession(): void {
  inMemoryAuthToken = null;
  inMemoryAuthUsername = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(CLOUD_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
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

  try {
    const res = await fetch('/api/auth/connect', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password, checkOnly: true }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Could not verify username and password.' };
    }
    if (data.action === 'restored' && data.token && data.profile) {
      setInMemoryAuthSession(data.token, data.username || cleanUsername);
      return {
        ok: true,
        action: 'restored',
        token: data.token,
        username: data.username || cleanUsername,
        profile: data.profile as Profile,
        lastSyncedAt: data.lastSyncedAt,
      };
    }
    return {
      ok: true,
      action: 'available',
      username: data.username || cleanUsername,
    };
  } catch {
    return { ok: false, error: 'Unable to reach sync server right now. Check connection.' };
  }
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

  try {
    const res = await fetch('/api/auth/connect', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password, profile, checkOnly: false }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.token || !data?.profile) {
      return { ok: false, error: data?.error || 'Could not connect synced account.' };
    }
    setInMemoryAuthSession(data.token, data.username || cleanUsername);
    return {
      ok: true,
      action: data.action === 'restored' ? 'restored' : 'created',
      token: data.token,
      username: data.username || cleanUsername,
      profile: data.profile as Profile,
      lastSyncedAt: data.lastSyncedAt,
    };
  } catch {
    return { ok: false, error: 'Network error while connecting account. Please try again.' };
  }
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

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password, profile }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.token || !data?.profile) {
      return { ok: false, error: data?.error || 'Could not create account.' };
    }
    setInMemoryAuthSession(data.token, data.username || cleanUsername);
    return {
      ok: true,
      action: 'created',
      token: data.token,
      username: data.username || cleanUsername,
      profile: data.profile as Profile,
      lastSyncedAt: data.lastSyncedAt,
    };
  } catch {
    return { ok: false, error: 'Network error while creating account. Please try again.' };
  }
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

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.token || !data?.profile) {
      return { ok: false, error: data?.error || 'Invalid username or password.' };
    }
    setInMemoryAuthSession(data.token, data.username || cleanUsername);
    return {
      ok: true,
      action: 'restored',
      token: data.token,
      username: data.username || cleanUsername,
      profile: data.profile as Profile,
      lastSyncedAt: data.lastSyncedAt,
    };
  } catch {
    return { ok: false, error: 'Unable to sign in right now. Check connection.' };
  }
}

export async function saveAccountProfile(
  profile: Profile,
  tokenOverride?: string | null,
  options?: { keepalive?: boolean }
): Promise<{ ok: boolean; lastSyncedAt?: string; error?: string }> {
  const token = tokenOverride ?? inMemoryAuthToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      credentials: 'include',
      keepalive: Boolean(options?.keepalive),
      headers,
      body: JSON.stringify({ profile }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Failed to sync profile.' };
    }
    return { ok: true, lastSyncedAt: data.lastSyncedAt };
  } catch {
    return { ok: false, error: 'Sync offline — will retry later.' };
  }
}

export async function fetchAccountProfile(
  tokenOverride?: string | null
): Promise<{ ok: boolean; profile?: Profile; username?: string; lastSyncedAt?: string; error?: string }> {
  const token = tokenOverride ?? inMemoryAuthToken;
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch('/api/account/profile', {
      credentials: 'include',
      cache: 'no-store',
      headers,
    });
    const data = await res.json();
    if (res.status === 401) {
      clearInMemoryAuthSession();
      return { ok: false, error: data?.error || 'Session expired.' };
    }
    if (!res.ok || !data?.ok || !data?.profile) {
      return { ok: false, error: data?.error || 'Session expired.' };
    }
    if (token && data.username && !inMemoryAuthUsername) {
      setInMemoryAuthSession(token, data.username);
    }
    return {
      ok: true,
      profile: data.profile as Profile,
      username: data.username,
      lastSyncedAt: data.lastSyncedAt,
    };
  } catch {
    return { ok: false, error: 'Unable to fetch cloud profile.' };
  }
}

export async function logoutAccount(tokenOverride?: string | null): Promise<void> {
  const token = tokenOverride ?? inMemoryAuthToken;
  clearInMemoryAuthSession();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers,
    });
  } catch {
    // Ignore network failures during logout
  }
}

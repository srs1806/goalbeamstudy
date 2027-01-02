import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  waitForAuthReady,
} from '../firebase';
import { ChapterProgress, Profile, StageStatus } from '../types/tracker';
import { createInitialProfile } from './storage';

let inMemoryAuthToken: string | null = auth.currentUser?.uid || null;
let inMemoryAuthUsername: string | null = null;
let pendingGoogleDecision = false;

export function setCloudAuthDecisionPending(pending: boolean): void {
  pendingGoogleDecision = pending;
}

export function isCloudAuthDecisionPending(): boolean {
  return pendingGoogleDecision;
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    inMemoryAuthToken = user.uid;
    inMemoryAuthUsername = deriveUsernameFromAuthUser(user);
  } else {
    inMemoryAuthToken = null;
    inMemoryAuthUsername = null;
    pendingGoogleDecision = false;
  }
});

export function getInMemoryAuthToken(): string | null {
  return auth.currentUser?.uid || inMemoryAuthToken;
}

export function getInMemoryAuthUsername(): string | null {
  if (inMemoryAuthUsername) return inMemoryAuthUsername;
  return auth.currentUser ? deriveUsernameFromAuthUser(auth.currentUser) : null;
}

export function setInMemoryAuthSession(token: string | null, username?: string | null): void {
  inMemoryAuthToken = token ? token.trim() : null;
  inMemoryAuthUsername = username ? username.trim().toLowerCase() : null;
}

export function clearInMemoryAuthSession(): void {
  inMemoryAuthToken = null;
  inMemoryAuthUsername = null;
  pendingGoogleDecision = false;
}

export function deriveUsernameFromAuthUser(user: User): string {
  const email = (user.email || '').trim().toLowerCase().replace(/[^a-z0-9_.@+-]/g, '_');
  if (email.length >= 3) {
    return email.slice(0, 128);
  }
  const cleanDisplay = (user.displayName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleanDisplay.length >= 3 ? cleanDisplay : `scholar_${user.uid.slice(0, 8)}`;
}

export type GoogleAuthMode = 'restore' | 'create' | 'auto';

export interface AccountAuthResult {
  ok: boolean;
  action?: 'restored' | 'created' | 'available' | 'conflict' | 'missing';
  token?: string;
  username?: string;
  displayName?: string;
  profile?: Profile;
  existingCloudProfile?: Profile;
  existingCloudLastSyncedAt?: string;
  lastSyncedAt?: string;
  error?: string;
  statusCode?: number;
}

export function getProfileProgressSummary(profile?: Profile): {
  name: string;
  completedChapters: number;
  activeSubjects: number;
  streak: number;
} {
  if (!profile) {
    return { name: 'Class 10 Scholar', completedChapters: 0, activeSubjects: 0, streak: 0 };
  }
  let completedChapters = 0;
  const activeSubjectSet = new Set<string>(profile.selectedSubjectIds || []);
  if (profile.progress && typeof profile.progress === 'object') {
    for (const [subId, chapters] of Object.entries(profile.progress)) {
      if (!chapters || typeof chapters !== 'object') continue;
      for (const ch of Object.values(chapters)) {
        if (!ch) continue;
        const hasStageDone = Object.values(ch.stages || {}).some((s) => s === 'done');
        if (ch.completed || hasStageDone) {
          activeSubjectSet.add(subId);
        }
        if (ch.completed) {
          completedChapters += 1;
        }
      }
    }
  }
  return {
    name: (profile.name || '').trim() || 'Class 10 Scholar',
    completedChapters,
    activeSubjects: activeSubjectSet.size,
    streak: Math.max(0, Number(profile.streak?.count) || 0),
  };
}

const ALLOWED_PROFILE_KEYS = new Set([
  'id',
  'name',
  'username',
  'lastCloudSyncedAt',
  'grade',
  'board',
  'targetPercentage',
  'firstPaperDate',
  'targetExamName',
  'pomodoroMinutes',
  'dailyHourGoal',
  'selectedSubjectIds',
  'selectedStages',
  'subjectStages',
  'subjectOnlyStages',
  'examSyllabus',
  'progress',
  'streak',
  'xp',
  'focusPoints',
  'totalFocusMinutes',
  'treesGrown',
  'examDateSheet',
  'dailyTimetable',
  'flashcardProgress',
  'customFlashcards',
  'quizHistory',
  'mistakeBank',
  'subjectiveAttempts',
  'mockPaperAttempts',
  'activeMockDraft',
  'createdAt',
]);

function stripUndefinedDeep(value: unknown): any {
  if (value === undefined) return undefined;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value
      .map((item) => stripUndefinedDeep(item))
      .filter((item) => item !== undefined);
  }
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined) continue;
    const cleaned = stripUndefinedDeep(v);
    if (cleaned !== undefined) {
      out[k] = cleaned;
    }
  }
  return out;
}

function compactProgressForCloud(
  rawProgress: Profile['progress'] | undefined
): Record<string, Record<string, ChapterProgress>> {
  const compacted: Record<string, Record<string, ChapterProgress>> = {};
  if (!rawProgress || typeof rawProgress !== 'object') return compacted;

  for (const [subjectId, subjectChapters] of Object.entries(rawProgress)) {
    if (Object.keys(compacted).length >= 80) break;
    if (!subjectChapters || typeof subjectChapters !== 'object') continue;
    const keptChapters: Record<string, ChapterProgress> = {};
    for (const [chapterId, chapterProg] of Object.entries(subjectChapters)) {
      if (!chapterProg || typeof chapterProg !== 'object') continue;
      const stages = chapterProg.stages || {};
      const activeStages: Record<string, StageStatus> = {};
      for (const [k, v] of Object.entries(stages)) {
        if (v && v !== 'none') activeStages[k] = v;
      }
      const hasNotes =
        typeof chapterProg.notes === 'string' && chapterProg.notes.trim().length > 0;
      const isCompleted = Boolean(chapterProg.completed);
      if (isCompleted || hasNotes || Object.keys(activeStages).length > 0) {
        keptChapters[chapterId] = {
          completed: isCompleted,
          stages: activeStages as ChapterProgress['stages'],
          ...(hasNotes ? { notes: String(chapterProg.notes).slice(0, 8000) } : {}),
          ...(chapterProg.lastUpdated
            ? { lastUpdated: String(chapterProg.lastUpdated).slice(0, 64) }
            : {}),
        };
      }
    }
    if (Object.keys(keptChapters).length > 0) {
      compacted[subjectId] = keptChapters;
    }
  }
  return compacted;
}

function sanitizeProfileForFirestore(
  rawProfile: Profile,
  username: string,
  uid: string,
  syncedAtIso: string
): Profile {
  const cleanProgress = compactProgressForCloud(rawProfile.progress);
  const rawSyllabus =
    rawProfile.examSyllabus && typeof rawProfile.examSyllabus === 'object'
      ? rawProfile.examSyllabus
      : {};
  const cleanSyllabus: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(rawSyllabus).slice(0, 80)) {
    if (Array.isArray(v)) {
      cleanSyllabus[k] = v.map((item) => String(item)).slice(0, 120);
    }
  }

  const rawId = String(rawProfile.id || '').trim();
  const safeId =
    !rawId || rawId === 'guest-preview' ? `cloud_${uid.slice(0, 20)}` : rawId.slice(0, 128);

  const sanitizedBase: Record<string, any> = {
    id: safeId,
    name: String(rawProfile.name || 'Class 10 Scholar').trim().slice(0, 120) || 'Class 10 Scholar',
    username: username.slice(0, 128),
    lastCloudSyncedAt: syncedAtIso.slice(0, 64),
    grade: 10,
    board: String(rawProfile.board || 'CBSE').slice(0, 32),
    targetPercentage: Math.min(100, Math.max(0, Number(rawProfile.targetPercentage) || 95)),
    firstPaperDate: String(rawProfile.firstPaperDate || '15/02/2027').slice(0, 32),
    dailyHourGoal: Math.min(24, Math.max(0, Number(rawProfile.dailyHourGoal) || 4)),
    examSyllabus: cleanSyllabus,
    progress: cleanProgress,
    streak: {
      count: Math.max(0, Number(rawProfile.streak?.count) || 0),
      lastActiveDate: String(rawProfile.streak?.lastActiveDate || '').slice(0, 32),
    },
    createdAt: String(rawProfile.createdAt || syncedAtIso).slice(0, 64),
  };

  if (rawProfile.targetExamName) {
    sanitizedBase.targetExamName = String(rawProfile.targetExamName).slice(0, 64);
  }
  if (typeof rawProfile.pomodoroMinutes === 'number' && Number.isFinite(rawProfile.pomodoroMinutes)) {
    sanitizedBase.pomodoroMinutes = rawProfile.pomodoroMinutes;
  }
  if (Array.isArray(rawProfile.selectedSubjectIds)) {
    sanitizedBase.selectedSubjectIds = rawProfile.selectedSubjectIds
      .map((s) => String(s))
      .slice(0, 80);
  }
  if (Array.isArray(rawProfile.selectedStages)) {
    sanitizedBase.selectedStages = stripUndefinedDeep(rawProfile.selectedStages).slice(0, 30);
  }
  if (rawProfile.subjectStages && typeof rawProfile.subjectStages === 'object' && !Array.isArray(rawProfile.subjectStages)) {
    const cleanedSubjectStages: Record<string, any[]> = {};
    for (const [subId, list] of Object.entries(rawProfile.subjectStages).slice(0, 30)) {
      if (Array.isArray(list)) {
        cleanedSubjectStages[String(subId).slice(0, 48)] = stripUndefinedDeep(list).slice(0, 20);
      }
    }
    sanitizedBase.subjectStages = cleanedSubjectStages;
  }
  if (rawProfile.subjectOnlyStages && typeof rawProfile.subjectOnlyStages === 'object' && !Array.isArray(rawProfile.subjectOnlyStages)) {
    const cleanedSubjectOnlyStages: Record<string, any[]> = {};
    for (const [subId, list] of Object.entries(rawProfile.subjectOnlyStages).slice(0, 30)) {
      if (Array.isArray(list)) {
        cleanedSubjectOnlyStages[String(subId).slice(0, 48)] = stripUndefinedDeep(list).slice(0, 30);
      }
    }
    sanitizedBase.subjectOnlyStages = cleanedSubjectOnlyStages;
  }
  if (typeof rawProfile.xp === 'number' && Number.isFinite(rawProfile.xp)) {
    sanitizedBase.xp = rawProfile.xp;
  }
  if (typeof rawProfile.focusPoints === 'number' && Number.isFinite(rawProfile.focusPoints)) {
    sanitizedBase.focusPoints = rawProfile.focusPoints;
  }
  if (typeof rawProfile.totalFocusMinutes === 'number' && Number.isFinite(rawProfile.totalFocusMinutes)) {
    sanitizedBase.totalFocusMinutes = rawProfile.totalFocusMinutes;
  }
  if (typeof rawProfile.treesGrown === 'number' && Number.isFinite(rawProfile.treesGrown)) {
    sanitizedBase.treesGrown = rawProfile.treesGrown;
  }
  if (rawProfile.examDateSheet && typeof rawProfile.examDateSheet === 'object') {
    const trimmedDateSheet: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawProfile.examDateSheet).slice(0, 80)) {
      if (typeof v === 'string') trimmedDateSheet[k] = v.slice(0, 32);
    }
    sanitizedBase.examDateSheet = trimmedDateSheet;
  }
  if (Array.isArray(rawProfile.dailyTimetable)) {
    sanitizedBase.dailyTimetable = stripUndefinedDeep(rawProfile.dailyTimetable).slice(0, 100);
  }
  if (rawProfile.flashcardProgress && typeof rawProfile.flashcardProgress === 'object') {
    const limitedFlashcards: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawProfile.flashcardProgress).slice(0, 500)) {
      limitedFlashcards[k] = stripUndefinedDeep(v);
    }
    sanitizedBase.flashcardProgress = limitedFlashcards;
  }
  if (Array.isArray(rawProfile.customFlashcards)) {
    sanitizedBase.customFlashcards = stripUndefinedDeep(rawProfile.customFlashcards).slice(-500);
  }
  if (Array.isArray(rawProfile.quizHistory)) {
    sanitizedBase.quizHistory = stripUndefinedDeep(rawProfile.quizHistory).slice(-500);
  }
  if (Array.isArray(rawProfile.mistakeBank)) {
    sanitizedBase.mistakeBank = stripUndefinedDeep(rawProfile.mistakeBank).slice(-500);
  }
  if (Array.isArray(rawProfile.subjectiveAttempts)) {
    sanitizedBase.subjectiveAttempts = stripUndefinedDeep(rawProfile.subjectiveAttempts).slice(-300);
  }
  if (Array.isArray(rawProfile.mockPaperAttempts)) {
    sanitizedBase.mockPaperAttempts = stripUndefinedDeep(rawProfile.mockPaperAttempts).slice(-200);
  }
  if (rawProfile.activeMockDraft !== undefined) {
    sanitizedBase.activeMockDraft =
      rawProfile.activeMockDraft === null ? null : stripUndefinedDeep(rawProfile.activeMockDraft);
  }

  const finalProfile: Record<string, any> = {};
  for (const [k, v] of Object.entries(sanitizedBase)) {
    if (ALLOWED_PROFILE_KEYS.has(k) && v !== undefined) {
      finalProfile[k] = v;
    }
  }
  return finalProfile as Profile;
}

function isPermissionDeniedError(err: any): boolean {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  return code.includes('permission-denied') || msg.includes('missing or insufficient permissions');
}

function formatFirebaseAuthError(err: any, fallbackMessage: string): {
  message: string;
  statusCode?: number;
} {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();

  if (code === 'auth/too-many-requests') {
    return {
      statusCode: 429,
      message: 'Too many sign-in attempts right now. Please wait a minute and try again.',
    };
  }
  if (code === 'auth/network-request-failed' || msg.includes('network')) {
    return {
      statusCode: 0,
      message: 'Could not reach Google sync service. Check your internet connection and try again.',
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      statusCode: 400,
      message: 'Google sign-in popup was closed before finishing. Please try again.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      statusCode: 400,
      message: 'Google sign-in popup was blocked by your browser. Allow popups for this site and try again.',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '';
    return {
      statusCode: 403,
      message: host
        ? `This website domain (${host}) is not yet authorized in Firebase Authentication → Settings → Authorized domains.`
        : 'This website domain is not yet authorized in Firebase Authentication settings.',
    };
  }
  if (isPermissionDeniedError(err)) {
    return {
      statusCode: 403,
      message: 'Cloud database access denied for this session. Please sign out and sign in with Google again.',
    };
  }
  return {
    message: err?.message ? String(err.message) : fallbackMessage,
  };
}

function extractSyncedIso(updatedAtField: unknown, profile: Profile | undefined): string {
  if (updatedAtField instanceof Timestamp) {
    return updatedAtField.toDate().toISOString();
  }
  if (
    updatedAtField &&
    typeof updatedAtField === 'object' &&
    typeof (updatedAtField as any).toDate === 'function'
  ) {
    return (updatedAtField as any).toDate().toISOString();
  }
  return profile?.lastCloudSyncedAt || new Date().toISOString();
}

async function readCloudUserDocument(uid: string): Promise<{
  exists: boolean;
  username?: string;
  profile?: Profile;
  lastSyncedAt?: string;
}> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return { exists: false };
    }
    const data = snap.data() as Record<string, any>;
    const profile = data?.profile as Profile | undefined;
    const username = typeof data?.username === 'string' ? data.username : profile?.username;
    const lastSyncedAt = extractSyncedIso(data?.updatedAt, profile);
    return {
      exists: true,
      username,
      profile: profile ? { ...profile, username, lastCloudSyncedAt: lastSyncedAt } : undefined,
      lastSyncedAt,
    };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, path);
    }
    throw err;
  }
}

async function upsertCloudUserDocument(
  uid: string,
  username: string,
  rawProfile: Profile
): Promise<{ profile: Profile; lastSyncedAt: string }> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const nowIso = new Date().toISOString();
  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.@+-]/g, '_').slice(0, 128);
  const cleanProfile = sanitizeProfileForFirestore(rawProfile, cleanUsername, uid, nowIso);

  let alreadyExists = false;
  try {
    const existingSnap = await getDoc(docRef);
    alreadyExists = existingSnap.exists();
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.GET, path);
    }
    throw err;
  }

  if (!alreadyExists) {
    try {
      await setDoc(docRef, {
        ownerId: uid,
        username: cleanUsername,
        profile: cleanProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { profile: cleanProfile, lastSyncedAt: nowIso };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
      throw err;
    }
  }

  try {
    await updateDoc(docRef, {
      username: cleanUsername,
      profile: cleanProfile,
      updatedAt: serverTimestamp(),
    });
    return { profile: cleanProfile, lastSyncedAt: nowIso };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
    throw err;
  }
}

export async function signInWithGoogleAccount(
  fallbackProfile?: Profile,
  options?: { createIfMissing?: boolean; mode?: GoogleAuthMode }
): Promise<AccountAuthResult> {
  const mode: GoogleAuthMode = options?.mode || 'auto';
  setCloudAuthDecisionPending(true);
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const uid = cred.user.uid;
    const cleanUsername = deriveUsernameFromAuthUser(cred.user);
    const displayName = (cred.user.displayName || '').trim();
    const cloudDoc = await readCloudUserDocument(uid);

    if (mode === 'restore') {
      if (cloudDoc.exists && cloudDoc.profile) {
        const resolvedUsername = cloudDoc.username || cleanUsername;
        setInMemoryAuthSession(uid, resolvedUsername);
        setCloudAuthDecisionPending(false);
        return {
          ok: true,
          action: 'restored',
          token: uid,
          username: resolvedUsername,
          displayName,
          profile: cloudDoc.profile,
          lastSyncedAt: cloudDoc.lastSyncedAt,
        };
      }
      // Keep the signed-in Google session briefly so user can immediately create/sync current ID
      setInMemoryAuthSession(uid, cleanUsername);
      return {
        ok: true,
        action: 'missing',
        token: uid,
        username: cleanUsername,
        displayName,
      };
    }

    if (mode === 'create') {
      if (cloudDoc.exists && cloudDoc.profile) {
        const resolvedUsername = cloudDoc.username || cleanUsername;
        setInMemoryAuthSession(uid, resolvedUsername);
        return {
          ok: true,
          action: 'conflict',
          token: uid,
          username: resolvedUsername,
          displayName,
          existingCloudProfile: cloudDoc.profile,
          existingCloudLastSyncedAt: cloudDoc.lastSyncedAt,
        };
      }
      const baseProfile =
        fallbackProfile || createInitialProfile(displayName || cleanUsername);
      const saved = await upsertCloudUserDocument(uid, cleanUsername, baseProfile);
      setInMemoryAuthSession(uid, cleanUsername);
      setCloudAuthDecisionPending(false);
      return {
        ok: true,
        action: 'created',
        token: uid,
        username: cleanUsername,
        displayName,
        profile: saved.profile,
        lastSyncedAt: saved.lastSyncedAt,
      };
    }

    // Auto mode fallback (legacy callers)
    if (cloudDoc.exists && cloudDoc.profile) {
      const resolvedUsername = cloudDoc.username || cleanUsername;
      setInMemoryAuthSession(uid, resolvedUsername);
      setCloudAuthDecisionPending(false);
      return {
        ok: true,
        action: 'restored',
        token: uid,
        username: resolvedUsername,
        displayName,
        profile: cloudDoc.profile,
        lastSyncedAt: cloudDoc.lastSyncedAt,
      };
    }

    if (options?.createIfMissing === false) {
      setInMemoryAuthSession(uid, cleanUsername);
      setCloudAuthDecisionPending(false);
      return {
        ok: true,
        action: 'available',
        token: uid,
        username: cleanUsername,
        displayName,
      };
    }

    const baseProfile =
      fallbackProfile || createInitialProfile(displayName || cleanUsername);
    const saved = await upsertCloudUserDocument(uid, cleanUsername, baseProfile);
    setInMemoryAuthSession(uid, cleanUsername);
    setCloudAuthDecisionPending(false);
    return {
      ok: true,
      action: 'created',
      token: uid,
      username: cleanUsername,
      displayName,
      profile: saved.profile,
      lastSyncedAt: saved.lastSyncedAt,
    };
  } catch (err: any) {
    setCloudAuthDecisionPending(false);
    const formatted = formatFirebaseAuthError(err, 'Google sign-in failed. Please try again.');
    return {
      ok: false,
      statusCode: formatted.statusCode,
      error: formatted.message,
    };
  }
}

export async function commitCurrentProfileToGoogleAccount(
  localProfile: Profile
): Promise<AccountAuthResult> {
  const user = auth.currentUser || (await waitForAuthReady());
  if (!user) {
    setCloudAuthDecisionPending(false);
    return {
      ok: false,
      statusCode: 401,
      error: 'Google sign-in session expired. Please try again.',
    };
  }
  const cleanUsername = deriveUsernameFromAuthUser(user);
  const displayName = (user.displayName || '').trim();
  try {
    const saved = await upsertCloudUserDocument(user.uid, cleanUsername, localProfile);
    setInMemoryAuthSession(user.uid, cleanUsername);
    setCloudAuthDecisionPending(false);
    return {
      ok: true,
      action: 'created',
      token: user.uid,
      username: cleanUsername,
      displayName,
      profile: saved.profile,
      lastSyncedAt: saved.lastSyncedAt,
    };
  } catch (err: any) {
    setCloudAuthDecisionPending(false);
    const formatted = formatFirebaseAuthError(err, 'Could not save your current ID to Google.');
    return {
      ok: false,
      statusCode: formatted.statusCode,
      error: formatted.message,
    };
  }
}

export async function saveAccountProfile(
  profile: Profile,
  _tokenOverride?: string | null,
  _options?: { keepalive?: boolean }
): Promise<{
  ok: boolean;
  profile?: Profile;
  lastSyncedAt?: string;
  error?: string;
  statusCode?: number;
}> {
  const user = auth.currentUser || (await waitForAuthReady());
  if (!user) {
    return { ok: false, statusCode: 401, error: 'Please sign in with Google to sync your progress.' };
  }

  const username = deriveUsernameFromAuthUser(user);

  try {
    const saved = await upsertCloudUserDocument(user.uid, username, profile);
    setInMemoryAuthSession(user.uid, username);
    return { ok: true, profile: saved.profile, lastSyncedAt: saved.lastSyncedAt };
  } catch (err: any) {
    const formatted = formatFirebaseAuthError(err, 'Failed to sync profile.');
    return { ok: false, statusCode: formatted.statusCode, error: formatted.message };
  }
}

export async function fetchAccountProfile(
  _tokenOverride?: string | null
): Promise<{ ok: boolean; profile?: Profile; username?: string; lastSyncedAt?: string; error?: string }> {
  const user = auth.currentUser || (await waitForAuthReady());
  if (!user) {
    return { ok: false, error: 'Not signed in with Google.' };
  }

  try {
    const cloudDoc = await readCloudUserDocument(user.uid);
    if (!cloudDoc.exists || !cloudDoc.profile) {
      return { ok: false, error: 'No cloud progress saved for this Google account yet.' };
    }
    const resolvedUsername = cloudDoc.username || deriveUsernameFromAuthUser(user);
    setInMemoryAuthSession(user.uid, resolvedUsername);
    return {
      ok: true,
      profile: cloudDoc.profile,
      username: resolvedUsername,
      lastSyncedAt: cloudDoc.lastSyncedAt,
    };
  } catch (err: any) {
    const formatted = formatFirebaseAuthError(err, 'Unable to fetch cloud progress.');
    return { ok: false, error: formatted.message };
  }
}

export function subscribeCloudProfile(
  uid: string,
  onProfileUpdate: (payload: { profile: Profile; username: string; lastSyncedAt: string }) => void,
  onSyncError?: (err: unknown) => void,
  onMissing?: () => void
): Unsubscribe {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (!snapshot.exists()) {
        onMissing?.();
        return;
      }
      const data = snapshot.data() as Record<string, any>;
      const profile = data?.profile as Profile | undefined;
      if (!profile) {
        onMissing?.();
        return;
      }
      const username =
        typeof data?.username === 'string'
          ? data.username
          : profile.username || getInMemoryAuthUsername() || `scholar_${uid.slice(0, 8)}`;
      const lastSyncedAt = extractSyncedIso(data?.updatedAt, profile);
      setInMemoryAuthSession(uid, username);
      onProfileUpdate({
        profile: { ...profile, username, lastCloudSyncedAt: lastSyncedAt },
        username,
        lastSyncedAt,
      });
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.GET, path);
      }
      onSyncError?.(error);
    }
  );
}

export async function logoutAccount(_tokenOverride?: string | null): Promise<void> {
  clearInMemoryAuthSession();
  await signOut(auth).catch(() => {});
}

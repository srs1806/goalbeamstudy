import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, type User } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        useFetchStreams: false,
      } as Parameters<typeof initializeFirestore>[1],
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
  const probeUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/test/connection?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId =
      controller && typeof globalThis.setTimeout === 'function'
        ? globalThis.setTimeout(() => controller.abort(), 4500)
        : null;

    let probeRes: Response;
    try {
      probeRes = await fetch(probeUrl, {
        method: 'GET',
        signal: controller?.signal,
        cache: 'no-store',
      });
    } finally {
      if (timeoutId !== null) {
        globalThis.clearTimeout(timeoutId);
      }
    }

    if (probeRes.status === 400 || probeRes.status === 404) {
      console.warn('Please check your Firebase configuration.');
      return;
    }

    if (probeRes.status !== 200 && probeRes.status !== 403) {
      return;
    }

    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore backend unreachable; running with local offline persistence.');
    }
  }
}

void testConnection();

let authInitResolved = false;
let currentAuthUser: User | null = auth.currentUser;
const authInitWaiters: Array<(user: User | null) => void> = [];

onAuthStateChanged(auth, (user) => {
  currentAuthUser = user;
  if (!authInitResolved) {
    authInitResolved = true;
    while (authInitWaiters.length > 0) {
      const resolve = authInitWaiters.shift();
      resolve?.(user);
    }
  }
});

export function waitForAuthReady(): Promise<User | null> {
  if (authInitResolved) {
    return Promise.resolve(auth.currentUser ?? currentAuthUser);
  }
  return new Promise((resolve) => {
    authInitWaiters.push(resolve);
  });
}

export { firebaseConfig };

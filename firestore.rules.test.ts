// Security test cases corresponding to security_spec.md ("Dirty Dozen" payloads)
// Verified logically against firestore.rules and linted via @firebase/eslint-plugin-security-rules.

export interface DirtyDozenScenario {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  targetPath: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SCENARIOS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    authUid: null,
    targetPath: '/users/uid_alice',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Read',
    operation: 'get',
    authUid: 'uid_bob',
    targetPath: '/users/uid_alice',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Collection List / Scraping',
    operation: 'list',
    authUid: 'uid_bob',
    targetPath: '/users',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Create',
    operation: 'create',
    authUid: 'uid_bob',
    targetPath: '/users/uid_alice',
    payload: { ownerId: 'uid_bob', username: 'bob_10' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Mismatched ownerId Spoofing',
    operation: 'create',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { ownerId: 'uid_alice', username: 'bob_10' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Top-Level Field Injection',
    operation: 'create',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { ownerId: 'uid_bob', username: 'bob_10', isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Profile Field Injection',
    operation: 'update',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { profile: { adminBypass: true } },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged Timestamp',
    operation: 'create',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { ownerId: 'uid_bob', username: 'bob_10', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Field Tampering on Update',
    operation: 'update',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { ownerId: 'uid_charlie' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    operation: 'create',
    authUid: 'uid_bob',
    targetPath: `/users/${'a'.repeat(160)}`,
    payload: { ownerId: 'uid_bob', username: 'bob_10' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Type & Size Poisoning',
    operation: 'update',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { profile: { name: 'x'.repeat(200), grade: 99 } },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unbounded Array Exhaustion',
    operation: 'update',
    authUid: 'uid_bob',
    targetPath: '/users/uid_bob',
    payload: { profile: { quizHistory: Array.from({ length: 501 }, () => ({})) } },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];

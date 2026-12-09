# Firestore Security Specification — Goalbeam Account & Progress Sync

## 1. Data Invariants
1. **Strict Single-Owner Access**: Every `/users/{userId}` document belongs exclusively to the authenticated Firebase user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`. No user may read, list, create, update, or delete another user's `/users/{otherId}` document.
2. **Immutable Ownership & Creation Time**: On `update`, `ownerId` and `createdAt` are immutable (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`).
3. **Server Timestamp Integrity**: `createdAt` (on create) and `updatedAt` (on create and update) MUST equal `request.time`.
4. **No Shadow Fields**: Top-level keys MUST strictly match `['ownerId', 'username', 'profile', 'createdAt', 'updatedAt']`, and `profile` keys MUST match the allowlisted `Profile` schema fields.
5. **Bounded Arrays & Strings (Denial-of-Wallet Guard)**: Every string has an explicit `.size()` bound, and every list (`selectedSubjectIds`, `selectedStages`, `dailyTimetable`, `customFlashcards`, `quizHistory`, `mistakeBank`, `subjectiveAttempts`, `mockPaperAttempts`) has an explicit max `.size()` and first-element type check.
6. **Zero Blanket Listing**: `allow list: if false;` on `/users/{userId}` prevents enumeration or scraping of student usernames or study data.

## 2. The "Dirty Dozen" Adversarial Test Payloads
1. **Unauthenticated Read**: `GET /users/uid_alice` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-User Read (PII / Progress Leak)**: `GET /users/uid_alice` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
3. **Collection Enumeration (Scraping)**: `LIST /users` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
4. **Cross-User Create (Identity Spoofing)**: `CREATE /users/uid_alice` authenticated as `uid_bob` -> `PERMISSION_DENIED`.
5. **Mismatched `ownerId` Spoofing**: `CREATE /users/uid_bob` authenticated as `uid_bob` with `ownerId: "uid_alice"` -> `PERMISSION_DENIED`.
6. **Shadow Top-Level Field Injection**: `CREATE /users/uid_bob` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Shadow Profile Field Injection**: `UPDATE /users/uid_bob` with `profile.adminBypass: true` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: `CREATE /users/uid_bob` with client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Tampering**: `UPDATE /users/uid_bob` attempting to alter `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: `CREATE /users/<200-char-or-invalid-id>` -> `PERMISSION_DENIED`.
11. **Value Type / Size Poisoning**: `UPDATE /users/uid_bob` with `profile.name` > 120 chars or `profile.grade: 99` or non-string `username` -> `PERMISSION_DENIED`.
12. **Unbounded Array Exhaustion**: `UPDATE /users/uid_bob` with `profile.quizHistory` > 500 entries or invalid element type -> `PERMISSION_DENIED`.

# Security Specification — ResumeCraft Firestore Rules

## 1. Data Invariants
1. **Default-deny safety net**: Every path not explicitly matched is denied for all reads and writes.
2. **Strict PII isolation**: `users/{userId}` (containing `email`) and `users/{userId}/resumes/{resumeId}` (containing contact details) are strictly readable and writable only by the owning user (`request.auth.uid == userId`).
3. **Verified email mandate**: All write operations require `request.auth.token.email_verified == true`.
4. **Master Gate relationship**: A resume document under `/users/{userId}/resumes/{resumeId}` can only be created or updated when the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
5. **Immutable identity and creation timestamps**: `uid`, `ownerId`, and `createdAt` cannot be altered after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Strict schemas and zero shadow fields**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`. Every `update` invokes the standalone `isValid[Entity]` validator and uses `affectedKeys().hasOnly(...)`.
7. **Bounded strings, arrays, and IDs**: Every path ID passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), every string has explicit `.size()` bounds, and every list has explicit `.size() <= MAX` plus `[0]` element type check.
8. **Secure list queries**: `allow list` on `/users/{userId}/resumes` explicitly evaluates `resource.data.ownerId == request.auth.uid` and `request.auth.uid == userId`. Listing `/users` is denied.

## 2. The "Dirty Dozen" Attack Payloads (All MUST return `PERMISSION_DENIED`)
1. **Unauthenticated read of a user profile**: `GET /users/userA` with `auth = null`.
2. **Cross-tenant profile read**: `GET /users/userA` with `auth = { uid: 'userB', email_verified: true }`.
3. **Blanket user directory listing**: `LIST /users` with `auth = { uid: 'userA', email_verified: true }`.
4. **Unverified email write**: `CREATE /users/userA` with `auth = { uid: 'userA', email_verified: false }`.
5. **Identity spoofing on resume create**: `CREATE /users/userA/resumes/res1` with `ownerId: 'userB'`, `auth.uid = 'userA'`.
6. **Shadow field injection on profile create**: `CREATE /users/userA` with `{ uid, email, displayName, freeTrialUsed, createdAt, updatedAt, role: 'admin' }`.
7. **Shadow field injection on resume update**: `UPDATE /users/userA/resumes/res1` adding `{ isAdmin: true }`.
8. **Path ID poisoning**: `CREATE /users/userA/resumes/<1500-char string with spaces>` with valid body.
9. **Timestamp forgery**: `CREATE /users/userA/resumes/res1` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time`.
10. **Immutable field tampering**: `UPDATE /users/userA/resumes/res1` changing `ownerId` or `createdAt`.
11. **Value poisoning on design enum / array bloat**: `UPDATE /users/userA/resumes/res1` setting `design.pageTarget: 99` or `experience` with 500 items or `title` with 500 chars.
12. **Orphaned resume creation / cross-tenant list**: `CREATE /users/userA/resumes/res1` when `/users/userA` does not exist, OR `LIST /users/userA/resumes` as `userB`.

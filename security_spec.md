# Security Specification — DENCHUU // SERAPH (ĐIỆN TRỤ · CHÍ THIÊN)

## 1. Data Invariants
1. **Exclusive Owner Mutation Invariant**: Only the verified owner account (`qtieu9473@gmail.com` with `request.auth.token.email_verified == true`, or a UID registered in `/admins/{uid}` created by that verified owner) can create, update, or delete `/entities/{entityId}`, `/siteConfig/main`, or `/admins/{adminId}`. Anonymous visitors and authenticated non-owner users have strictly read-only access.
2. **Scoped Public Read Invariant**: Public `list` and `get` queries on `/entities/{entityId}` are strictly restricted to documents where `resource.data.isPublished == true` (unless queried by the verified owner). `/siteConfig/{configId}` only permits `get` on `configId == 'main'` (`list` is denied).
3. **PII & Admin Isolation Invariant**: `/admins/{adminId}` never exposes user emails to public or general signed-in users and only allows `get` by `request.auth.uid == adminId` when verified owner.
4. **Strict Schema, Bounded Sizes & Temporal Integrity Invariant**: Every string and list is strictly bounded in length/size matching `firebase-blueprint.json`, `ownerId` must equal `request.auth.uid` and remain immutable across updates, `createdAt` must equal `request.time` on creation and remain immutable on update, and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Character Injection**: `auth = null`, `create /entities/SRPH-999` with valid fields -> `PERMISSION_DENIED`.
2. **Authenticated Non-Owner Character Injection**: `auth = { uid: "attacker1", email: "other@gmail.com", email_verified: true }`, `create /entities/SRPH-999` -> `PERMISSION_DENIED`.
3. **Unverified Owner Email Spoof Attack**: `auth = { uid: "spoof1", email: "qtieu9473@gmail.com", email_verified: false }`, `update /siteConfig/main` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Verified owner sends `create /entities/SRPH-050` with extra field `isSuperAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Owner UID Spoofing**: Verified owner sends `create /entities/SRPH-050` with `ownerId: "someone-else"` -> `PERMISSION_DENIED`.
6. **Immutable `createdAt` Tampering on Update**: Verified owner updates `/entities/SRPH-042` altering `createdAt` -> `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: Verified owner sends `create /siteConfig/main` with `updatedAt` set to past timestamp `!= request.time` -> `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: Verified owner sends `create /entities/bad$id!with spaces` or 500-char ID -> `PERMISSION_DENIED` (`isValidId` guard).
9. **Array Overflow / Unbounded Tags DoW**: Verified owner sends `tags` with 50 items (`> 15`) or non-string first element `[123]` -> `PERMISSION_DENIED`.
10. **Value Poisoning on Update**: Verified owner updates `syncRate` to `"ninety"` (string instead of int `0..100`) -> `PERMISSION_DENIED` (`isValidArchiveEntity` wrapper).
11. **Unpublished Entity Scraping via List Query**: Public visitor executes `list /entities` without `where('isPublished', '==', true)` when draft exists -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Attacker `uid: "attacker1"` writes `/admins/attacker1` `{ uid: "attacker1", role: "owner" }` -> `PERMISSION_DENIED`.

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

## 3. Passerby Profile & Frequency Stabilization Invariants (v2)
5. **Non-PII Self-Owned Passerby Profile Invariant**: `/passerbyProfiles/{userId}` stores strictly non-PII persona fields (`uid`, `displayName`, `callsign`, `title`, `bio`, `avatarUrl`, `favoriteFrequency`, `createdAt`, `updatedAt`). `list` is always denied, `get` is restricted to `request.auth.uid == userId || isAdmin()`, and `create`/`update` require `isVerifiedUser() && request.auth.uid == userId` with `hasOnly` rejecting any `role`, `isAdmin`, or `email` field.
6. **Saved Entities Private Subcollection Invariant**: `/passerbyProfiles/{userId}/savedEntities/{entityId}` requires `request.auth.uid == userId`, verifies the target entity exists and is published (or `isAdmin()`), forbids updates (toggle is create/delete only), and enforces `resource.data.userId == userId` on `list`.
7. **Entity Likes & Comments Integrity Invariant**: `/entities/{entityId}/likes/{userId}` enforces 1 like per verified UID (`request.auth.uid == userId`) on published entities only; `/entities/{entityId}/comments/{commentId}` enforces `userId == request.auth.uid`, blocks non-admin spoofing of `isOwnerAuthor: true`, requires `content` length `2..600`, restricts `update` to the comment's own author with `affectedKeys().hasOnly(...)`, and permits `delete` by the author or verified owner (`isAdmin()`).

## 4. Additional Red-Team Adversarial Payloads (Passerby & Stabilization)
13. **Cross-User Profile Hijack**: Verified user A writes `/passerbyProfiles/userB` -> `PERMISSION_DENIED`.
14. **Passerby Profile Privilege Escalation / PII Injection**: Verified user A writes `/passerbyProfiles/userA` with extra field `role: "owner"` or `email: "a@b.com"` -> `PERMISSION_DENIED` (`hasOnly` guard).
15. **Comment Owner-Badge Spoofing**: Verified non-owner creates `/entities/SRPH-042/comments/c1` with `isOwnerAuthor: true` -> `PERMISSION_DENIED`.
16. **Orphaned Like / Save on Non-Existent Entity**: Verified user creates `/entities/FAKE-999/likes/userA` or `/passerbyProfiles/userA/savedEntities/FAKE-999` -> `PERMISSION_DENIED` (parent `get(...).data.isPublished == true` check fails).
17. **Cross-User Comment Tampering / Deletion**: Verified user B attempts `update` or `delete` on user A's comment -> `PERMISSION_DENIED`.

## 5. Age Verification Inbox & Contaminated Frequency Invariants (v3)
8. **Zero-Trust Age-Verification Isolation Invariant**: `/ageVerifications/{userId}` stores sensitive proof images (`proofImageUrl`) submitted by verified Passerby accounts. `list` is strictly restricted to `isAdmin()` (Owner Inbox only); `get` is restricted to `request.auth.uid == userId || isAdmin()`.
9. **Anti-Self-Approval State Lock Invariant**: Users creating or resubmitting `/ageVerifications/{userId}` MUST set `status == 'pending'`, MUST attach a valid compressed `proofImageUrl`, and are strictly forbidden from setting `status == 'approved'`, `reviewedBy`, `reviewedAt`, or `ownerReply`. Only `isAdmin()` can transition `status` to `'approved'` or `'rejected'` (or revoke an existing approval) via strict `affectedKeys().hasOnly(...)` guards.
10. **Server-Side Contaminated Frequency Gate Invariant**: `/contaminatedEntities/{entityId}` (and its `/likes` & `/comments` subcollections) physically isolate `CONTAMINATED // 18+` dossiers from `/entities`. Every `get`, `list`, like, and comment operation on `/contaminatedEntities` requires `isAgeVerified()` (which performs a single request-constant `get(/databases/$(database)/documents/ageVerifications/$(request.auth.uid)).data.status == 'approved'`) or `isAdmin()`. Revoking approval in the Owner Inbox immediately revokes database read access.

## 6. Additional Red-Team Adversarial Payloads (Age Verification & Contaminated Access)
18. **Self-Approved Age Verification**: Verified user A creates `/ageVerifications/userA` with `status: "approved"` -> `PERMISSION_DENIED`.
19. **Update Status Escalation**: Verified user A updates their own pending `/ageVerifications/userA` to `status: "approved"` -> `PERMISSION_DENIED`.
20. **Proof Image Snooping / Scraping**: Verified user B attempts `get /ageVerifications/userA` or `list /ageVerifications` -> `PERMISSION_DENIED`.
21. **Unverified Contaminated Dossier Read**: Guest or pending/rejected user attempts `get` or `list` on `/contaminatedEntities` -> `PERMISSION_DENIED`.
22. **Forged Proof Format (XSS / SVG / Oversized)**: Verified user A submits `/ageVerifications/userA` with `proofImageUrl: "data:image/svg+xml;base64,..."` or `javascript:...` -> `PERMISSION_DENIED`.

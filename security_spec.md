# Security Specification — MITU Birthday Surprise Firestore Rules

## 1. Data Invariants
1. Public celebration content (`/site_config/main`, `/photos/{photoId}`, `/site_media/{mediaId}`) is readable by all visitors opening the birthday link so MITU and friends can experience the personalized surprise immediately without signing in, and contains zero PII.
2. Only a verified site owner (`request.auth.token.email_verified == true` and either bootstrapped owner email `facebookmd522@gmail.com` or an `/admins/{uid}` record) can create, update, or delete `/site_config/{configId}`, `/photos/{photoId}`, or `/site_media/{mediaId}`.
3. Every `ownerUid` field written must match `request.auth.uid` on create and stay immutable (`incoming().ownerUid == existing().ownerUid`) on update.
4. `createdAt` is immutable and must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. Every string field enforces `.size()` limits, every enum enforces allowlisted values, and every array (`reasons`, `storyPillars`, `timeline`, `quotes`) enforces a strict `.size() <= MAX` bound and element map structure check.
6. Document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and `/site_config` only allows document ID `'main'`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `create`/`update`/`delete` on `/site_config/main` -> `PERMISSION_DENIED`.
2. Authenticated non-owner (`other@example.com`) `create`/`update` on `/site_config/main` -> `PERMISSION_DENIED`.
3. Owner email spoof with `email_verified: false` -> `PERMISSION_DENIED`.
4. Shadow field injection (`{ ..., isAdmin: true }`) on `/site_config/main` -> `PERMISSION_DENIED` (`hasOnly` check fails).
5. `ownerUid` spoofing (`ownerUid: "victim_uid"`) on `/photos/photo_0` create -> `PERMISSION_DENIED`.
6. Mutating `ownerUid` or `createdAt` during `update` on `/site_config/main` -> `PERMISSION_DENIED`.
7. Forged past/future `updatedAt` timestamp (`!= request.time`) -> `PERMISSION_DENIED`.
8. Oversized string DoS (`letter` > 4000 chars or `src` > 450000 chars) -> `PERMISSION_DENIED`.
9. Unbounded `reasons` array (`size() == 11`) or malformed element -> `PERMISSION_DENIED`.
10. Invalid `theme` (`"neon"`) or invalid `transition` (`"spin3d"`) -> `PERMISSION_DENIED`.
11. Poisoned document ID (`../../etc/passwd` or 200-char string) on `/photos/{photoId}` -> `PERMISSION_DENIED`.
12. Unauthenticated or non-admin write/read to `/admins/{adminId}` or arbitrary root collection -> `PERMISSION_DENIED`.

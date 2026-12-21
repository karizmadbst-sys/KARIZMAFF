# Security Specification — KARIZMA FF CHECKER

## Data Invariants

1. **Strict Ownership & PII Isolation**: `/users/{userId}` holds private user metadata (`email`). Only the authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `create`, or `update` their own profile. Listing `/users` is forbidden to prevent enumeration.
2. **Subcollection Master Gate**: Documents under `/users/{userId}/checks/{checkId}` and `/users/{userId}/savedAccounts/{playerUid}` belong strictly to `userId`. Reads, lists, creates, updates, and deletes require `isSignedIn()`, verified email, `request.auth.uid == userId`, and `ownerId == userId`.
3. **Strict Schema & No Shadow Fields**: Every write passes `isValidUserProfile`, `isValidAccountCheck`, or `isValidSavedAccount` enforcing `hasAll`, `hasOnly`, exact types, numeric bounds, regex patterns, and maximum string lengths synced to `firebase-blueprint.json`.
4. **Immutable Fields & Temporal Integrity**: `uid`, `ownerId`, `playerUid`, `createdAt`, `checkedAt`, and `savedAt` cannot change after creation. Creation/update timestamps must equal `request.time`.
5. **Path Variable Hardening**: Single-document operations validate `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) or `isValidPlayerUid(playerUid)` (`^[0-9]{5,15}$`).
6. **Honest Account Data**: `createAtUnix` must be either `0` (when `creationDateAvailable == false`) or a realistic Unix epoch integer (`>= 1501545600` and bounded in range). Level is an integer between `0` and `200`.

## The "Dirty Dozen" Adversarial Payloads

1. **Cross-user profile read**: User B attempts `get /users/userA` -> DENIED.
2. **User collection enumeration**: User A attempts `list /users` -> DENIED.
3. **Unverified email write**: User with `email_verified: false` attempts `create /users/userA` -> DENIED.
4. **Shadow field injection**: User A creates `/users/userA` with extra field `isAdmin: true` -> DENIED.
5. **Identity spoofing on history**: User A creates `/users/userA/checks/c1` with `ownerId: "userB"` -> DENIED.
6. **Invalid player UID pattern**: User A creates `/users/userA/checks/c2` with `playerUid: "abc;drop"` -> DENIED.
7. **Oversized note / Denial of Wallet**: User A saves `/users/userA/savedAccounts/123456` with `note` of 2,000 chars -> DENIED.
8. **Backdated client timestamp**: User A creates `/users/userA/checks/c3` with `checkedAt: 2019-01-01T00:00:00Z` -> DENIED.
9. **Immutable owner mutation**: User A updates `/users/userA/savedAccounts/123456` changing `ownerId` -> DENIED.
10. **Mismatched document ID and playerUid**: User A creates `/users/userA/savedAccounts/111111` with `playerUid: "222222"` -> DENIED.
11. **Value poisoning on update**: User A updates `/users/userA/savedAccounts/123456` with `level: "max"` (string instead of int) -> DENIED.
12. **Path ID poisoning**: User A writes `/users/userA/checks/<200-char junk id>` -> DENIED.

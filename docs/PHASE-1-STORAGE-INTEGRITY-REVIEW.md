# LOVA Phase 1 — Storage Integrity Review

**Date:** 2026-12-25  
**Branch:** `phase-1/engineering-baseline`  
**Scope:** Read-only production inspection and disposable PostgreSQL test evidence.  
**Production changes:** None.

## 1. Verified upload-completion behavior

The live `public.complete_upload(uuid,text)` function was inspected through PostgreSQL's `pg_get_functiondef` (read-only).

It currently:
- Requires `auth.uid()`, locks the caller's storage account, and scopes the object and open upload session to that account.
- Rejects missing objects, non-pending objects, missing sessions, expired sessions, and actual object sizes larger than the reserved size.
- Reads the uploaded object's `metadata->>'size'` from `storage.objects`.
- On success, sets the object active and writes `checksum_sha256 = p_checksum`.
- Does **not** independently calculate or verify the bytes' SHA-256 digest. The checksum is caller-supplied; therefore the database field is not currently proof of file integrity.

This is an integrity-verification gap, not evidence that cross-account access was demonstrated. No upload or stored object was modified or downloaded during this review.

## 2. Verified folder-parent isolation

The live schema currently has:
- `storage_folders.account_id` referencing `storage_accounts(id)`.
- `storage_folders.parent_id` referencing only `storage_folders(id)`.

The single-column parent FK does not itself enforce that child and parent folders belong to the same account.

A read-only production count found **0 existing cross-account parent references** at the time of inspection.

The branch already contains proposal `supabase/proposals/20261225_storage_folder_same_account_parent.sql`. It:
- Fails closed if legacy cross-account parent references or self-parent rows exist.
- Adds a unique `(account_id,id)` key.
- Replaces the parent FK with a composite `(account_id,parent_id)` FK.
- Rejects self-parenting.

The disposable PostgreSQL 17 test `scripts/test-storage-folder-tenant-fk-postgres.js` passed in CI run `51683149140`. It verifies that legacy cross-account data blocks the proposal without deleting the row, valid same-account nesting succeeds, cross-account nesting and self-parenting fail, and deleting a parent cascades to its children.

The production proposal remains unapplied despite the current zero-row preflight result.

## 3. Checksum remediation design — proposal, not implementation

Do not treat a client-provided checksum, object ETag, or Storage metadata field as a verified SHA-256 digest unless the exact provider semantics are established and tested.

Preferred trust boundary:
1. Keep the uploaded object private and pending until verification completes.
2. Authenticate the caller and verify ownership of the pending object/session before any privileged server-side Storage read.
3. Enforce the reserved and configured maximum byte limits before buffering or hashing.
4. Calculate SHA-256 from the actual stored bytes in a trusted server-side execution context.
5. Compare the calculated digest with the optional client digest only as an expected value; never persist the client value as verified evidence.
6. Mark the object active and account usage only after byte count and digest verification pass.
7. On mismatch or read failure, reject/quarantine the object, release the reservation exactly once, and write an audit event.
8. Make completion idempotent and safe under concurrent requests; never let a second completion double-count usage.

Implementation feasibility still needs a bounded prototype. The current configured per-file maximum is 50 MiB; test memory, CPU and Edge Function time limits for that exact maximum. A full `arrayBuffer()` implementation may duplicate memory and must not be adopted without measurement. If bounded hashing is not viable in the existing free deployment, keep completion fail-closed rather than silently accepting an unverified digest.

## 4. Required disposable tests before implementation approval

- Correct digest for an uploaded fixture is accepted and stored.
- Incorrect, malformed, missing-required, and altered digests are rejected according to the final API contract.
- Byte count mismatch and oversized objects never become active.
- Cross-user object/session IDs cannot trigger privileged reads or completion.
- Expired, cancelled, repeated, and concurrent completion requests do not double-release reservations or double-count usage.
- Storage read errors and hash failures leave the object non-active and reservations recoverable.
- Audit rows contain outcome and identifiers but no credentials or file contents.
- Test the maximum allowed file size and timeout/memory behavior.

## 5. Release gates and non-actions

- The folder-parent proposal has passed its disposable PostgreSQL 17 fixture but has **not** been applied to production.
- No checksum implementation or migration has been applied.
- No production SQL, Storage policy, bucket, object, upload session, account quota, or user data was changed.
- No service-role key was added to browser code.
- Auth remains disabled in the frontend; project sync remains gated; no Edge Function deployment or website publication occurred.

**Decision:** retain the existing safe behavior and do not claim verified checksum integrity. Implement and test server-side hashing as a separate reviewed change. Apply the folder-parent constraint only after owner approval and a fresh preflight.

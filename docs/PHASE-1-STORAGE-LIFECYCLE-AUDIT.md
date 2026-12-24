# Phase 1 — Storage lifecycle and tenant-isolation audit

**Status:** Read-only audit; no production data, schema, Auth settings, Storage policies, or objects were changed.  
**Project:** LOVA Supabase project (existing production project)  
**Scope:** storage account provisioning, upload reservations, completion/cancellation, bucket policies, tenant scoping, quotas, and related constraints.

## Verified baseline

- Three private buckets exist: `lova-cloud`, `lova-university-projects`, and `lova-user-files`. Each has a 500 MiB bucket-level file-size limit.
- The Free quota row is 100 MiB per account, 50 MiB maximum per file, two projects, 15-day retention, and sharing enabled.
- `storage_accounts.user_id` is unique and references `auth.users(id)` with `ON DELETE CASCADE`.
- Account counters `used_bytes` and `reserved_bytes` have non-negative checks. Upload sessions require positive reserved bytes and a constrained status.
- `begin_upload` locks the platform capacity row and the caller's storage account, verifies account status, folder ownership, optional storage-project ownership, user quota, platform capacity, and file-size limit. It reserves bytes and creates a pending object/session with a two-hour expiry.
- `begin_lova_project_upload` first verifies that the LOVA project belongs to `auth.uid()`, then resolves the caller's storage account and a folder in that account before calling `begin_upload`.
- `cancel_lova_project_upload` resolves the account from `auth.uid()`, locks an open session belonging to that account, marks it failed, and releases the reservation.
- `complete_upload` resolves the account from `auth.uid()`, locks the account/object/session within that account, checks session expiry, reads the actual object size from the `lova-cloud` bucket, rejects a file larger than the reservation, and updates usage/session/object/ledger state.
- The `lova-cloud` Storage INSERT/SELECT policies match the Storage object key to a pending/active `public.storage_objects` row joined to the account owned by `auth.uid()`. This is a useful tenant-binding control.
- `provision_storage_account(p_user)` is not executable by `anon` or `authenticated`; it is granted to `service_role`. User-facing provisioning goes through `ensure_my_storage_account()`, which checks `auth.uid()` and passes that identity to the internal provisioner.
- The inspected upload lifecycle tables have no user-defined triggers. The account-to-user uniqueness constraint is present.

## Findings and follow-up

### F1 — Legacy direct-upload buckets need quota-path verification (open; potentially high impact)

The `lova-user-files` and `lova-university-projects` bucket policies permit authenticated users to insert objects when the first path segment equals `auth.uid()`. Their policies do not themselves consult `storage_accounts`, `storage_quotas`, or an upload reservation/session. The bucket-level maximum is 500 MiB, while the Free-plan database limit is 50 MiB per file and 100 MiB total.

This is not yet a confirmed quota bypass: the frontend/API may route these buckets through a separate quota-enforcing service or may no longer use them. Before changing policies, trace every client and Edge API reference to these bucket IDs and determine whether direct uploads are still reachable. If reachable without an independent server-side quota check, migrate them to a reservation-backed path or add a carefully tested authorization path. Do not solve this by broadening policies.

### F2 — `complete_upload` trusts the caller-supplied checksum (confirmed integrity gap)

The function stores `p_checksum` as `checksum_sha256` but does not calculate the digest from the uploaded bytes or compare it with trusted Storage metadata. This does not bypass the account ownership checks, but the checksum field is not verified integrity evidence. Either compute/verify the digest in a trusted server-side component or rename/document the field as client-asserted metadata until verification exists.

### F3 — `complete_upload` accepts actual size smaller than reserved (observed; likely intentional)

It rejects `v_actual > reserved_bytes`, but accepts smaller objects and releases the full reservation while adding actual bytes to usage. This is safe for quota accounting if the upload session is single-use and the object key cannot be replaced between validation and completion. Confirm overwrite/upsert is not possible for the pending key during this interval, and consider idempotency/replay tests.

### F4 — Folder parent/account consistency is not enforced by the shown FK (hardening)

`storage_folders.parent_id` references another folder by ID only; the FK does not enforce that parent and child share the same `account_id`. The current insert policy restricts the child account to `my_account_id()`, but does not validate the parent's account. This is a cross-tenant reference/hierarchy-integrity hardening item, not evidence that another tenant's folder contents are readable. Consider a composite key/FK or server-side parent ownership validation after checking existing data.

### F5 — Owner MFA gate remains blocked (previous confirmed finding)

Storage account, capacity, quota, and audit policies call `is_lova_owner_aal2()`. The previous Phase 1 review established that this helper currently checks owner membership, not JWT AAL2. Do not replace it with a real AAL2 gate until the sole owner has enrolled and verified MFA and recovery has been tested; otherwise owner access could be locked out.

## No-change decisions

- No live uploads or cross-account test objects were created.
- No Storage bucket, object, policy, quota, table, function, grant, or Auth configuration was modified.
- No broad RLS policies were added.
- No migration was applied.

## Next verification tasks

1. Trace frontend and Edge Function use of all three bucket IDs, including signed URL and upload endpoints.
2. Build non-production contract tests for user A attempting to address user B's folder, project, object, upload session, and Storage key.
3. Test upload expiry, cancellation, duplicate completion, smaller-than-reserved upload, larger-than-reserved upload, and concurrent reservation accounting using isolated test fixtures.
4. Decide whether checksum verification belongs in the Edge Function or another trusted upload processor.
5. Validate owner MFA enrollment/recovery before changing any AAL2 authorization logic.


## Follow-up read-only verification — 25 December 2026

A fresh read-only query of the live schema confirmed:

- `storage_folders` has 15 rows.
- The current parent FK is `FOREIGN KEY (parent_id) REFERENCES storage_folders(id) ON DELETE CASCADE`; there is no composite `(account_id,parent_id)` ownership constraint.
- Current data has zero cross-account parent references, zero self-parent rows, and zero detected parent cycles.
- The `lova-cloud` bucket has an INSERT policy requiring a matching pending `storage_objects` row joined to the caller's own `storage_accounts`; SELECT requires a pending/active object belonging to the caller.
- The legacy `lova-user-files` bucket still has direct authenticated INSERT/UPDATE policies based on the first storage path segment matching `auth.uid()`; the `lova-university-projects` bucket has an authenticated INSERT policy with the same path-segment rule. The current checked-in frontend does not reference these buckets, so no reachable frontend quota bypass is established by this audit.

### Proposed folder-parent hardening (not applied)

Added `supabase/proposals/20261225_storage_folder_same_account_parent.sql`. It:

1. Fails closed if any existing cross-account parent or self-parent row is present.
2. Adds a unique `(account_id,id)` key required for a composite reference.
3. Replaces the ID-only parent FK with a composite `(account_id,parent_id)` FK, preserving `ON DELETE CASCADE`.
4. Rejects direct self-parent assignments.

The proposal is tested in a disposable PostgreSQL 17 database, including a deliberately seeded cross-account reference that must cause the migration preflight to fail without changing the old constraint, followed by a clean apply and positive/negative constraint checks. It is not in `supabase/migrations` and has not been applied to the live project.

The checksum issue remains separate: `complete_upload` stores the caller-supplied checksum without independently hashing the uploaded bytes. This proposal does not claim to fix that integrity gap.

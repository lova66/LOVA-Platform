# Phase 1 — Project persistence and deployed API contract audit

**Status:** Read-only inspection of the current Supabase schema and deployed `lova-api` Edge Function.  
**Production changes:** None. No RPCs invoked, no rows modified, no uploads performed.

## 1. Latest validation

The Phase 1 validation workflow for commit `22c06a7dd915b3653c7316ef7a6bceec0921e6c6` completed successfully (run `51472473396`). All steps passed:
- Root JavaScript syntax checks.
- PWA manifest JSON validation.
- `scripts/check.js`.
- Patch whitespace check.

This validates repository checks only; it does not validate live Auth, project synchronization, or uploads.

## 2. Confirmed project data model

The existing public schema includes:

### `lova_projects`
- `id` UUID primary key.
- `user_id` UUID referencing `auth.users(id)`.
- `specialization_slug` nullable text referencing the specialization slug.
- `name` (1–120 chars), `description`.
- `creation_mode`: `automatic` or `professional`.
- `status`: `active`, `archived`, or `deleted`.
- `workspace_state` JSONB, defaulting to an object with `version`, `layers`, and `elements`.
- `created_at`, `updated_at`.
- RLS enabled. Current row count observed: 2.

### `lova_project_versions`
- `id` UUID primary key, `project_id`, `user_id`.
- `version_no` positive integer.
- `project_name`, `workspace_state` JSONB, `source_updated_at`, `created_at`.
- RLS enabled. Table comment says private per-user snapshots, latest 20 versions per project, no shared editing.
- Current row count observed: 3.

### `lova_project_files`
- Referenced by project foreign key; current RLS insert/read/delete policies tie file rows to `auth.uid()` and project ownership.

These are separate from `storage_projects` and `storage_objects`: the latter track binary file storage and upload accounting, not the canonical editable workspace JSON by themselves.

## 3. RLS policy observations

- `lova_projects`: authenticated INSERT requires `user_id = auth.uid()`; SELECT/UPDATE/DELETE include owner-row checks and also an owner-helper branch.
- `lova_project_versions`: the inspected policy list shows a SELECT-own policy. No INSERT, UPDATE, or DELETE policy appeared in that result. Version writes may therefore be intended to occur through a privileged, carefully scoped function; verify grants and RPC definitions before designing client writes.
- `lova_project_files`: INSERT requires the row user to equal `auth.uid()` and the referenced project to belong to that user. SELECT/DELETE include user ownership and the owner-helper branch.
- Storage metadata tables use `my_account_id()` for account scoping; storage upload sessions have a read-own policy in the inspected policy list.

The helper `is_lova_owner_aal2()` has previously been verified to check owner membership only, not JWT AAL2. Policies using it must not be described as enforcing MFA AAL2. Do not modify these policies until the owner MFA enrollment/recovery precondition is met and approved.

## 4. Deployed Edge Function routing finding

The currently deployed `lova-api` source contains this early route guard:

- For any path starting `/api/v1/storage/` or `/api/v1/media/`, it authenticates the user and returns HTTP 410 with `device_local_storage_only`.

Later in the same request handler, a GET route for `/api/v1/storage/status` exists. Because it also starts with `/api/v1/storage/`, the earlier guard returns first. The later status handler is therefore unreachable for that path in the deployed source as inspected.

This is a confirmed route-order defect in the current deployed code. It does not prove that the private Storage buckets or SQL upload RPCs are unusable directly; it proves the current Edge API storage prefix is blocked by the earlier handler. No endpoint should be wired into the browser until this is corrected, tested, and deliberately deployed with owner approval.

The deployed function source inspected also does not expose a project CRUD route in the searched route set. Do not invent `/api/v1/projects` endpoints. The project database tables and RLS are the current confirmed project persistence surface, subject to the missing version-write contract.

## 5. Verified upload RPC signatures

Read-only function definitions confirm:

- `ensure_my_storage_account()` returns UUID.
- `begin_lova_project_upload(p_project_id uuid, p_name text, p_size bigint, p_content_type text default null)` returns table columns `out_object_id uuid, out_session_id uuid, out_storage_key text`.
- `cancel_lova_project_upload(p_object_id uuid)` returns boolean.
- `complete_upload(p_object_id uuid, p_checksum text default null)` returns JSONB.

The reservation function verifies that `p_project_id` belongs to `auth.uid()`, creates/uses a storage-project record linked by `external_ref`, and delegates to the internal quota reservation function.

These signatures do not by themselves define a complete frontend upload contract. The exact Storage upload options, allowed content types, bucket object-key behavior, session replay behavior, and checksum verification still need isolated tests. `complete_upload` currently stores the caller-supplied checksum rather than independently verifying the file digest.

## 6. Safe next implementation sequence

1. Inspect all project/version functions, grants, triggers, and migrations to determine the intended version-write mechanism.
2. Review and prepare a route-order correction for `lova-api` in source control; do not deploy it yet.
3. Add tests proving `/api/v1/storage/status` reaches its handler while protected upload/media routes remain denied until deliberately enabled.
4. Define the exact project save/list/restore/version contract from existing tables and RLS.
5. Implement browser modules behind disabled-by-default configuration, preserving current local save/open/import/export.
6. Only after a non-production test environment is available, run two-user isolation and upload lifecycle tests.

## 7. Explicitly not done

- No database migration or production SQL write.
- No RLS, grant, RPC, or bucket policy changes.
- No Edge Function deployment or route change.
- No project data migration or upload.
- No frontend Auth/Storage integration.

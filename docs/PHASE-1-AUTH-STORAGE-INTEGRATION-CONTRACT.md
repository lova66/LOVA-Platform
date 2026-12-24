# Phase 1 — Account and project-storage integration contract

**Status:** Implementation contract; not a claim that account/storage integration is live.  
**Branch:** `phase-1/engineering-baseline`  
**Scope:** Browser PWA ↔ Supabase Auth ↔ existing LOVA storage backend.

## 1. Current behavior that must be preserved

The current application stores the project collection in browser `localStorage` under `lova-projects-v1` and the active-project compatibility snapshot under `lova-project-v1`. Existing project open/save/import/export behavior must remain available during the cloud rollout.

The current UI explicitly labels saved projects as being on this device. Do not change that wording to imply account sync until remote save and restore have been implemented and tested.

## 2. Security boundaries

- Browser code may contain only the Supabase project URL and publishable/anon key. Never embed service-role keys, vault secrets, or privileged tokens.
- Every authenticated operation must derive identity from the verified Supabase session. Never accept a client-supplied user ID as authority.
- Project rows and versions must be protected by existing RLS; storage objects must be private and account-scoped.
- Storage upload must use a server-created reservation and object key. Do not upload directly to a user-chosen key.
- Owner/admin actions remain outside the user account flow and require server-side authorization.
- Sign-out must clear in-memory user state and remote signed URLs, but must not delete the user's local projects.

## 3. Existing backend upload contract (verified names only)

The inspected database exposes these relevant functions:

- `ensure_my_storage_account()`: authenticated self-service account provisioning wrapper.
- `begin_lova_project_upload(uuid,text,bigint,text)`: authenticated project upload reservation.
- `cancel_lova_project_upload(uuid)`: authenticated cancellation of a project upload.
- `complete_upload(uuid,text)`: authenticated upload completion.

The internal `begin_upload` and `provision_storage_account` functions are not client-callable and must remain server-side.

**Important:** Do not call these RPCs from the browser until the exact argument names, return JSON shape, required project/folder/object metadata, bucket/key convention, and Storage upload sequence have been verified against the live function definitions and Edge API callers. This contract intentionally does not invent an RPC payload.

## 4. Required client modules

Introduce modules incrementally; do not rewrite `app.js` wholesale.

### `src/platform/supabase-client.js`
- Construct one client from public build-time configuration.
- Fail closed with a clear "account sync unavailable" state when configuration is absent.
- Never fall back to a privileged credential.
- Do not silently use a production URL/key in automated tests.

### `src/auth/auth-service.js`
- Sign up, sign in, sign out, restore session, and subscribe to auth-state changes.
- Expose only normalized user/session state to UI code.
- Handle expired/refresh-failed sessions without discarding local projects.
- Do not log access or refresh tokens.

### `src/projects/project-repository.js`
- Preserve the existing local repository API.
- Add an explicit remote repository implementation only after RLS and schema contracts are verified.
- Keep local and remote project IDs distinct or namespaced; never overwrite a local project because a remote UUID collides.
- Remote sync must be opt-in per project until conflict and migration behavior is tested.

### `src/storage/upload-service.js`
- Request a reservation through the verified authenticated RPC/API.
- Enforce client-side preflight size checks for usability, while treating server quota checks as authoritative.
- Upload only to the returned private object key.
- Complete or cancel the reservation and reconcile failure/expiry.
- Retry only with idempotent reservation/session identifiers.
- Do not report "uploaded" until the server confirms completion.

## 5. Migration and sync behavior

1. On first sign-in, show local projects and remote projects as separate collections.
2. Offer explicit "Copy to my account" for each local project.
3. Keep the local copy until remote upload, metadata save, and restore verification all succeed.
4. After upload, reopen the remote copy and compare a canonical project checksum/record count.
5. On network loss, keep edits local and show a pending-sync state; do not discard edits.
6. On conflict, preserve both versions and ask the user to choose/merge; never last-write-wins silently.
7. On sign-out, local projects remain accessible on that device.

## 6. Required automated tests before enabling the UI

### Configuration and secrets
- Missing public config disables cloud features without breaking local save/open/export.
- No service-role key or secret is present in shipped JS, HTML, source maps, or build artifacts.
- Test configuration cannot point at production by default.

### Authentication
- Session restoration, sign-out, expired session, and refresh failure.
- Unauthenticated remote project and storage operations are rejected.
- Local project save/open continues while signed out.

### Tenant isolation
Using two isolated test users A and B:
- A cannot read, update, delete, or download B's project or version.
- A cannot reserve, complete, cancel, or inspect B's upload session.
- A cannot upload to or download from B's Storage key, including guessed UUIDs.
- A cannot attach a folder from B's account as a parent folder.
- B's records remain unchanged after every denied operation.

### Upload lifecycle
- Under-limit upload succeeds and increments usage exactly once.
- Over-limit file and over-quota account are rejected server-side.
- Expired reservation cannot complete.
- Cancellation releases reserved bytes exactly once.
- Duplicate completion is idempotent and does not double-count usage.
- Concurrent reservations cannot exceed the account quota.
- A smaller-than-reserved upload releases unused reservation.
- Object replacement/upsert cannot change bytes between validation and completion.
- Checksum is verified against trusted content or clearly marked unverified.

## 7. Rollout gates

Do not enable cloud save for real users until all of these are true:

- [ ] Public Supabase URL and publishable key are verified and configured without secrets.
- [ ] Exact Auth redirect URLs and GitHub Pages origin are confirmed.
- [ ] Existing project/version table schemas, RLS policies, and CRUD grants are verified.
- [ ] Exact upload RPC signatures and return payloads are verified.
- [ ] The actual Edge Function upload endpoints and bucket conventions are confirmed.
- [ ] Isolated two-user tests pass.
- [ ] Local-to-remote migration and restore tests pass.
- [ ] Offline edits remain safe and recoverable.
- [ ] User-facing labels distinguish local, remote, and pending-sync states.

## 8. Explicitly not done

No Supabase client was added to the production frontend. No Auth or Storage setting was changed. No RPC was called to create accounts or upload objects. No production project data was migrated. No deployment was triggered.


## 9. Storage folder hierarchy integrity — proposed, not deployed

The live `storage_folders` parent foreign key currently references only `parent_id -> id`; it does not prove that parent and child have the same `account_id`. The current live dataset had 15 folders and zero cross-account references, self-parent rows, or detected cycles in the read-only check on 2026-12-25.

A fail-closed composite-FK proposal is stored at `supabase/proposals/20261225_storage_folder_same_account_parent.sql`. Its PostgreSQL 17 fixture test verifies that legacy cross-account rows block the migration, same-account nesting remains valid, cross-account nesting is rejected, self-parenting is rejected, and parent deletion cascades within the same account.

Do not apply the proposal to production until it is reviewed and explicitly approved. This change does not address the separate unverified checksum field in `complete_upload`.

# Phase 1 — remote project API contract (proposal)

**Status:** Design contract only. No project CRUD route is deployed or enabled. No production schema, RLS, Edge Function, or data was changed.

## Verified database boundary

The current `public.lova_projects` table has server-generated UUID identity, `user_id`, nullable `specialization_slug`, `name`, `description`, `creation_mode`, `status`, JSONB `workspace_state`, and server timestamps.

Verified constraints:
- Project name: 1–120 characters.
- Creation mode: `automatic` or `professional`.
- Status: `active`, `archived`, or `deleted`.
- Specialization slug is a foreign key to `lova_specializations.slug`.
- INSERT policy requires `user_id = auth.uid()`.
- SELECT/UPDATE/DELETE policies scope ordinary users to their own rows; owner helper clauses also exist and require separate MFA review.
- UPDATE triggers capture the prior state into `lova_project_versions`, enforce quota, and touch `updated_at`.
- Authenticated users have SELECT policy on version history; version rows are created by the trigger path. The browser must not insert or edit version rows directly.

## Candidate routes

These paths are proposed for a future, isolated implementation and are not currently present in the deployed route set.

| Method | Candidate path | Purpose |
|---|---|---|
| GET | `/api/v1/projects` | List the caller's active/archived projects |
| POST | `/api/v1/projects` | Create one project |
| GET | `/api/v1/projects/:id` | Read one owned project |
| POST | `/api/v1/projects/:id/save` | Save a full workspace snapshot with optimistic concurrency |
| POST | `/api/v1/projects/:id/archive` | Archive without destroying the local copy |
| POST | `/api/v1/projects/:id/delete` | Mark remote row deleted after explicit user action |

Do not add UI controls that call these paths until the implementation and isolated tests exist.

## Authorization model

1. Validate the bearer token with Supabase Auth using the existing `getUser` boundary.
2. Use the caller's bearer token and the public anon/publishable key for all project-table REST operations. This preserves PostgreSQL RLS.
3. Do not use the service-role key for ordinary user project CRUD.
4. Derive `user_id` from the verified user on the server. Ignore or reject client-supplied owner IDs.
5. Include an explicit `user_id=eq.<verified-user-id>` filter as defense in depth; RLS remains authoritative.
6. Validate any non-null `specialization_slug` against an active catalog row. Never cast the display string in `project.specialty` directly into a slug.
7. Do not expose owner-wide read access through the user project endpoints.

## Create payload

The proposed create request contains:
- `name` and `description`, copied from the full project state after validation.
- `creation_mode`, restricted to the two database-supported values.
- `specialization_slug`, a reviewed stable catalog slug or null when no approved mapping exists.
- `workspace_state`, wrapper version 3 from `toWorkspaceState`.

The server sets `user_id`, leaves `id` to the database default, and returns the canonical row. A client-supplied `remoteId` is never used as the database row ID.

## Save and conflict contract

A save request must include:
- The complete version-3 workspace wrapper.
- `expected_updated_at`, copied verbatim from the last successful server response.
- A stable request/idempotency identifier for retry safety (to be implemented and persisted with the offline queue before enabling automatic retries).

The server performs an update filtered by both remote project UUID and verified user UUID and by exact `updated_at = expected_updated_at`. If no row is updated:
- return a conflict response when the row still exists for the caller but has a newer timestamp;
- return not found when no owned row exists;
- never retry with an unconditional update.

On success, return the updated row and its new server `updated_at`. The database version trigger stores the previous workspace state. The client must retain its local copy until the returned state is read back and validated.

No last-write-wins, field-level merge, or automatic conflict resolution is approved. A conflict must preserve both local and remote snapshots and ask the user which version to keep or create a copy.

## Archive and delete semantics

- Archive sets `status = 'archived'` using the same optimistic concurrency precondition.
- Delete sets `status = 'deleted'`; it is a soft-delete state, not an immediate physical row deletion.
- Neither operation deletes the local browser record.
- Storage object cleanup and retention are separate workflows and must not be coupled to project-row deletion without explicit policy and audit coverage.

## Required isolated tests before route implementation is considered complete

- Missing, expired, malformed, and valid bearer token.
- User A cannot list, read, save, archive, or delete User B's project even if the UUID is known.
- Client-supplied `user_id`, `id`, `remoteId`, and owner metadata cannot change ownership or canonical remote identity.
- Active, inactive, null, and unknown specialty slug behavior.
- Name length, description size, invalid creation mode, invalid status, invalid wrapper version, malformed JSON, and oversized payloads.
- Wrapper v2 read compatibility and v3 write/read round trip without dropping full-workspace fields.
- Two concurrent saves with the same expected timestamp: exactly one succeeds and the other receives a conflict.
- Successful update creates exactly one prior-state version snapshot; direct client writes to version history remain denied.
- Quota trigger behavior for create and restore.
- Offline retry after timeout is idempotent and does not create duplicate projects or duplicate versions.
- Soft delete leaves local data intact and does not delete Storage objects.
- Cross-user isolation and all RLS assertions are tested against an isolated database reconstructed from the full schema/migration history, not only mocked HTTP responses.

## Explicit non-goals

- No deployed project CRUD route.
- No browser Supabase client or project sync UI.
- No production migration or RLS modification.
- No service-role use for normal project CRUD.
- No automatic specialty backfill for existing rows.
- No cloud conflict policy enabled.


## Pure remote-row adapter (no network or writes)

The serializer now also exposes two pure functions for the future API boundary:

- `toRemoteProjectPayload(project, localProjectId, options)` emits only caller-writable row fields: `name`, `description`, `creation_mode`, `status`, `specialization_slug`, and `workspace_state`.
- `fromRemoteProjectRow(row)` validates the server row shape and returns the remote UUID and `updated_at` separately from the local project ID and project data.

The adapter intentionally does not emit `id`, `user_id`, or `updated_at`; these are server/database-controlled. It requires explicit `creationMode`, `status`, and `specializationSlug` options. Passing `specializationSlug: null` is an explicit "unmapped" state; it does not guess from a specialty display label. Any non-null slug still requires server-side active-catalog validation and PostgreSQL foreign-key enforcement.

Tests cover the current frontend project shape, unmapped specialty handling, enum/name validation, omission of server-owned fields, row read-back, and separation of local versus remote identity. These functions are not connected to Supabase or an HTTP endpoint.


## Phase 1 implementation status — gated handler added

A separate Edge Function module now implements the proposed user project routes and is wired into the branch's `lova-api` dispatcher:

- `GET /api/v1/projects`: caller-owned non-deleted projects.
- `POST /api/v1/projects`: create or replay by the caller's local project ID.
- `GET /api/v1/projects/:id`: read one owned project.
- `POST /api/v1/projects/:id/save`: optimistic save using exact `If-Match: <updated_at>`.
- `POST /api/v1/projects/:id/archive`: optimistic archive.
- `POST /api/v1/projects/:id/delete`: optimistic soft delete.

Security and lifecycle properties implemented in the handler:
- Every route validates the bearer token through the existing Auth `getUser` helper.
- Project-table REST calls forward the verified caller's bearer token and the public anon key. They do not use the service-role key.
- The server derives `user_id` from the verified user; unexpected payload fields (including client-supplied identity/owner fields) are rejected.
- Active specialty slugs are checked through the catalog; explicit null is accepted for an unmapped legacy specialty.
- Create retries first look up `(verified user_id, workspace_state.local_project_id)`; a unique-index race re-reads the winner.
- Save/archive/delete use both project UUID, verified user ID, and the last-seen `updated_at`; stale writes return HTTP 409 with the current row where available.
- Delete changes status to `deleted`; it does not physically delete the row or touch local browser data or Storage objects.
- Request bodies are bounded to 2 MiB.
- The handler is disabled unless the Edge Function environment explicitly sets `LOVA_PROJECT_API_ENABLED=true`.

**Important deployment gate:** do not set that flag in production until the proposed per-user local-ID unique index has been reviewed and applied, full-schema RLS and trigger tests pass, the latest branch code is reviewed, and the owner explicitly approves activation. Without the unique index, concurrent first-time create requests can race and create duplicates. The feature flag is currently not enabled by this change.

Added `scripts/test-project-api.mjs` to simulate auth, ownership, replay, cross-user access, optimistic concurrency, version-trigger passage, archive, and soft-delete. It also asserts the handler stays disabled by default. CI runs this test and checks the module syntax.

This is implementation on the isolated Git branch only. The deployed Supabase Edge Function, production environment variables, database schema, existing projects, and frontend sync UI remain unchanged. The routes are not live for users.

Additional deletion guard: save and archive requests filter out rows already marked `deleted`; a repeated delete is idempotent and returns the already-deleted row. A stale save/archive/delete uses the last server timestamp and cannot revive a deleted project. Regression tests cover these cases.



## Isolated browser sync client

`project-sync.js` now exposes a dependency-injected client for the routes above. It remains fail-closed unless an explicit caller supplies `enabled: true`, an HTTPS API base URL, a public publishable key, and an Auth session provider. It does not initialize itself, does not mutate local storage, and is not connected to workspace UI controls. It forwards only the authenticated user's bearer token and public key, uses the pure serializer adapters, sends `If-Match` for saves, and returns conflicts without retries or merges. See `docs/PHASE-1-PROJECT-SYNC-CLIENT.md` and `scripts/test-project-sync.js`.

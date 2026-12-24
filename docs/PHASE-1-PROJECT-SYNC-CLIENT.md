# LOVA Phase 1 — isolated remote project sync client

**Status:** Implemented as an isolated client adapter on `phase-1/engineering-baseline`. It is not activated in the UI and does not connect to production.

## What was added

- `project-sync.js` exposes a dependency-injected client for listing, reading, creating, saving, archiving, and soft-deleting projects through the gated `lova-api` routes.
- The adapter is fail-closed: it requires `enabled: true`, an HTTPS Edge Function URL, a public publishable key, and an Auth session provider. With `enabled: false`, every operation rejects before making a network request.
- Every request uses the signed-in user's access token and public publishable key. It never uses or accepts a service-role key.
- The adapter uses `LOVA_PROJECT_SERIALIZATION` for the canonical workspace wrapper and remote row validation.
- Create/save require explicit `creationMode` and an explicit `specializationSlug` property. Passing null means the specialty mapping is intentionally unresolved; the client never guesses from display text.
- The client never sends database-owned `id`, `user_id`, or `updated_at` values.
- Save sends the last known server timestamp in `If-Match`. A 409 conflict is returned as a typed error with the current server row; the adapter never retries, merges, overwrites, or mutates local storage.
- Archive and delete use the same explicit timestamp precondition. Delete remains a remote soft-delete and leaves local browser data untouched.

## Important boundaries

- No UI buttons or automatic background sync are connected.
- `auth-config.js` still has `enabled: false`; public account registration/login remains disabled.
- The deployed Edge Function still does not contain these project routes. Its feature gate is not enabled in production.
- No Supabase Auth settings, production rows, database schema, Storage objects, secrets, or live users were changed.
- The workspace loads the Auth configuration/factory and sync adapter in dependency order. `auth-config.js` remains `enabled: false`; loading the factory does not create a session or make a network request. The sync client is not instantiated unless a caller explicitly supplies enabled configuration.

## Tests

`scripts/test-project-sync.js` verifies:
- Disabled mode performs zero network requests.
- Signed-out state performs zero network requests.
- Caller access token and public key are sent on requests.
- Create omits server-owned identity/timestamp fields and preserves explicit null specialty mapping.
- List/create/save/archive/delete parse and validate server rows.
- Save uses exact `If-Match` timestamp.
- Conflict responses preserve the remote row and do not trigger retries.
- Invalid mapping metadata fails before a network write.

CI also reruns the existing baseline and disposable PostgreSQL ACL/RLS/version/quota integration suite.

## Activation prerequisites

Do not enable this client or add UI actions until:
1. Supabase Auth dashboard redirect/email configuration is verified and disposable-account email flows pass.
2. The Edge Function project routes are reviewed and deployed in a separately approved change.
3. The required per-user local project ID unique index is approved and applied.
4. Production RLS, version trigger, quota, and cross-user isolation are verified.
5. The user explicitly approves activation.

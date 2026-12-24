# Deployed LOVA Edge API v49 — source recovery and route-order audit

**Source recovered:** Supabase Edge Function `lova-api`, version 49  
**Source SHA-256 reported by Supabase:** `a2c33563417d40e104fd2ad3dadf469b823c192f42560da3e09287f33588fce3`  
**Snapshot:** `docs/snapshots/lova-api-v49.index.ts`  
**Status:** source snapshot only; no deployment or production change.

## Recovery result

The exact deployed `index.ts` was retrieved from the active Supabase function and committed as a historical snapshot. It is 67,633 bytes / 1,214 lines. The snapshot contains environment variable names but no detected literal credential/token patterns. Secrets remain in Supabase environment configuration and are not copied into the repository.

## Confirmed route-order defect

At lines 786–792, the function executes this prefix guard before any specific storage route:

```ts
if (route.startsWith("/api/v1/storage/") || route.startsWith("/api/v1/media/")) {
  const user = await getUser(req);
  if (!user) return respond({ error: "unauthorized" }, 401, origin);
  return respond({ error: "device_local_storage_only" }, 410, origin);
}
```

The specific handlers appear after this guard, so they are unreachable for matching paths. This is confirmed by source order, not inferred from a status-only test.

### Affected storage routes in the same deployed source

- `GET /api/v1/storage/status` (handler starts at line 793)
- `POST /api/v1/storage/providers/{imagekit|tigris|yeap}/smoke-test` (line 813)
- `GET /api/v1/storage/{box|dropbox}/files` (line 827)
- `GET /api/v1/storage/{box|dropbox}/files/{id}/content` (line 828)
- `GET /api/v1/storage/{box|dropbox}/connect` and `/callback` (line 897)

All these route handlers are pre-empted by the prefix guard. For a request with a valid user bearer token, the guard returns HTTP 410 `device_local_storage_only`. Without a valid token, it returns 401.

### OAuth callback consequence

The Box/Dropbox callback is a browser redirect from the external OAuth provider. The current prefix guard requires a Supabase user bearer token before the callback handler can execute. A normal OAuth redirect does not carry the user's bearer token in the Authorization header. Therefore the callback route is also blocked by the earlier guard; it is not merely the status endpoint.

Do not remove authentication from the whole storage prefix. A future fix must explicitly separate:
- authenticated user routes (status, file listing, download, connect initiation);
- OAuth callback routes validated by one-time state, provider response, and server-side token exchange;
- media routes with their own authenticated and ownership checks.

## Other route observations

- The function is deployed with `verify_jwt=false`; it performs custom bearer validation via Supabase Auth `/auth/v1/user`. This requires route-by-route security tests.
- CORS allow-listing does not replace authorization.
- The API has account overview, subscriptions, owner/admin, retention, app catalog, and runtime session routes later in the file.
- The `/api/v1/sessions` route explicitly returns 503 `desktop_pool_unavailable`; no desktop session is provisioned.
- The source contains a provider status report that labels several providers untested; configuration presence is not proof of working upload/download.

## Required next steps before a fix

1. Preserve this v49 snapshot as immutable evidence.
2. Recover the exact source-controlled history for the Edge Function and compare with v49; the current frontend repository did not contain the deployed function source.
3. Build route tests for unauthenticated, authenticated, expired-token, cross-user, OAuth state replay, invalid callback, and allowed-origin cases.
4. Refactor the route dispatcher so the OAuth callback is handled only after strict one-time state validation and no general user bearer bypass is introduced.
5. Verify file list/download ownership and provider credential isolation.
6. Test the repaired handler in a separate non-production Supabase project/function before an owner-approved deployment.

## Production safety

No function was redeployed. No environment variable or secret was read out or changed. No storage provider connection or OAuth flow was initiated. This report does not claim that any provider is working.


## Additional defect found during callback review

The Box/Dropbox download matcher has two capture groups:

`/^\\/api\\/v1\\/storage\\/(box|dropbox)\\/files\\/([^/]+)\\/content$/`

The handler reads `cloudDownloadMatch[3]` instead of `cloudDownloadMatch[2]`. JavaScript match arrays are zero-indexed with the full match at index 0, provider at index 1, and file ID at index 2. Thus, once the broad prefix guard is corrected, the download handler will pass the literal string `"undefined"` as the provider file ID rather than the requested file ID.

This is an independent defect, currently masked by the earlier 410 guard. The repaired implementation must use the correct capture and include tests for both Box and Dropbox IDs, including percent-encoded IDs and invalid CR/LF input.

## OAuth callback validation boundary

The recovered callback handler does not rely on a browser bearer token. It reads `state` and `code`, hashes the state, and calls the server-side one-time `lova_consume_storage_oauth_state` RPC before obtaining the associated user ID and saving the provider token. The dispatcher must allow this exact callback route to reach that handler without opening other storage routes to unauthenticated callers. State replay/expiry and provider mismatch must remain denied by the one-time consumer.

## Proposed repair (not deployed)

The narrow dispatcher repair is:

```ts
// Keep the device-local media policy, but do not blanket-block explicit
// storage handlers that perform their own authentication and ownership checks.
if (route.startsWith("/api/v1/media/")) {
  const user = await getUser(req);
  if (!user) return respond({ error: "unauthorized" }, 401, origin);
  return respond({ error: "device_local_storage_only" }, 410, origin);
}

// Keep the existing explicit /storage handlers below this point.
// The exact OAuth callback is protected by the one-time state consumer.
```

And correct the download capture:

```ts
const rawId = decodeURIComponent(cloudDownloadMatch[2]);
```

This proposal intentionally does not bypass authentication for status, listing, upload, download, or provider smoke-test routes. Those handlers keep their existing per-route `getUser` checks (and the smoke test's owner check). Only the exact OAuth callback reaches its existing one-time state validation without a user bearer token. Unknown storage paths must continue to fall through to the normal not-found response.

### Acceptance tests required before any deployment

- unauthenticated status/list/upload/download/connect requests return 401;
- authenticated status/list/upload/download/connect requests pass user auth and remain scoped to that user's provider tokens;
- owner-only provider smoke tests still return 403 for non-owners;
- exact Box and Dropbox callback routes accept only a valid, unexpired, unused state for the matching provider;
- callback state replay, expired state, provider mismatch, missing code, and provider error are rejected;
- callback does not require an Authorization header;
- unknown storage routes do not execute privileged handlers;
- Box and Dropbox download IDs are extracted from capture group 2, including percent-encoded IDs;
- CR/LF and malformed file IDs are rejected;
- no token or provider secret appears in responses or logs.

This patch is a proposed source change only. It has not been applied to the deployed function and has not been integration-tested against provider accounts.


## Phase 1 repair implementation (source branch only)

A candidate repaired handler has now been created at `supabase/functions/lova-api/index.ts` on `phase-1/engineering-baseline`. It is based on the exact recovered v49 source, with two narrow changes:

1. The broad storage+media rejection is narrowed to `/api/v1/media/*`. Explicit storage routes can now reach their existing route-local authorization checks. Status, listing, upload, download, provider smoke test, and OAuth connect retain their own existing authentication/owner checks. Unknown storage routes continue to fall through to not-found.
2. The download handler reads capture group 2 for the file ID, catches malformed percent-encoding, and rejects decoded ASCII control characters.

The OAuth callback still calls `finishStorageOAuth`, which hashes the state and consumes it through `lova_consume_storage_oauth_state` for the matching provider before exchanging the authorization code and saving the token. No general bearer-token bypass was introduced.

### Automated source regression test

`scripts/test-storage-route-repair.js` checks the dispatcher boundary, explicit OAuth callback route, continued one-time-state handler, Box/Dropbox route matching, capture-group selection, malformed encoding, and control-character rejection. It is included in `phase1-validation.yml`.

### Scope / limitations

This candidate is not yet a production release. The regression test is a source/route-unit check; it does not make live provider requests or prove OAuth credentials, callback URLs, Box/Dropbox app configuration, token vault RPCs, CORS, or end-to-end account ownership. Those require a non-production Supabase environment and test provider applications. No Edge Function deployment was performed.

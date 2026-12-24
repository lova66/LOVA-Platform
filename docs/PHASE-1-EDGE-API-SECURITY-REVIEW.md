# LOVA Phase 1 — Edge API and Privileged RPC Review

**Date:** 2026-12-24  
**Target:** Supabase Edge Function `lova-api`, deployed version 49, and 11 SECURITY DEFINER RPCs.  
**Method:** Read-only source and database-definition review. No production changes.

## Edge Function deployment posture

- `lova-api` is ACTIVE, version 49.
- Supabase gateway `verify_jwt` is disabled.
- The function performs its own user authentication in `getUser()`: extracts a Bearer token, calls Supabase Auth `/auth/v1/user`, rejects non-2xx responses, and uses the returned user ID. This is a meaningful custom-auth mechanism; `verify_jwt=false` alone does not establish a vulnerability.
- The function uses a server-side service-role key only in Edge Function environment through `serviceHeaders()`. No service-role key was found in the returned frontend source in this review.
- CORS has an explicit allow-list for the GitHub Pages origins and local development origins. Unknown origins receive the canonical GitHub Pages allow-origin value, which browsers should reject for a mismatching requesting origin. CORS is not an authorization control; Bearer-token checks remain essential.

## Route authorization observations

The reviewed owner and admin routes generally perform an authenticated-user check followed by an owner or role check before service-role database operations:
- Owner payment settings and owner admin-membership management check `ownerMembership()`.
- Subscription plan administration, request review, and request listing check `hasLovaAdminRole()` with the required role set.
- Owner dashboard RPC independently checks membership in `lova_owners`.
- User subscription request reads/writes bind queries to the authenticated `user.id`.

This is a source review, not a penetration test. Every route still needs automated negative tests for missing, expired, malformed, and non-owner tokens, plus cross-account object IDs.

## Confirmed MFA enforcement gap — high priority

Two routes, `/api/v1/owner/access-check` and `/api/v1/owner/mfa-check`, share the same handler. Both only:
1. authenticate the user;
2. call `is_lova_owner()`;
3. return `{ owner: true }`.

They do **not** inspect the authenticated user's current AAL, do not call `is_lova_owner_aal2()`, and do not verify a second-factor challenge. The SQL definition of `is_lova_owner_aal2()` also only checks owner-table membership; it does not inspect `auth.jwt()->>'aal'`.

Therefore the current endpoint name `mfa-check` is misleading: it confirms owner membership, not MFA assurance. This does not prove that the owner has bypassed all account-level MFA controls, but it does prove that this API route itself is not enforcing AAL2.

**Do not turn on an AAL2 gate in production until the owner has enrolled and verified a factor and recovery has been tested.** Then implement a real assurance-level check using the verified JWT/session context, keep the owner-only check separate, and add tests proving AAL1 is denied and AAL2 is accepted.

## SECURITY DEFINER function review

All reviewed functions use a fixed `search_path` setting. Several also qualify relations and functions explicitly. This is good hardening, but it does not replace authorization and argument validation.

| Function | Verified authorization / scope | Review result |
|---|---|---|
| `begin_lova_project_upload` | Requires `auth.uid()`; project lookup is constrained to that user and non-deleted projects; creates storage project under the caller's account; delegates to `begin_upload`. | Scoped by user; verify delegated `begin_upload` checks quotas, object names, content type, and folder ownership. |
| `cancel_lova_project_upload` | Locks caller's storage account; finds open upload session by object ID and caller account; releases only that session's reservation. | Account-scoped; verify object storage cleanup/expiry behavior and idempotency. |
| `complete_upload` | Locks caller's account; object and open session must belong to same account; checks session expiry and actual object size against reservation; updates ledger. | Strong ownership checks visible. Review checksum semantics: supplied checksum is stored, but this function does not independently compute/compare it. |
| `ensure_my_storage_account` | Requires authenticated caller and passes `auth.uid()` to provisioning function. | Safe wrapper pattern; inspect `provision_storage_account` for idempotency and caller ownership. |
| `get_lova_monitoring_status` | Requires authenticated user and `is_lova_owner()`; returns monitoring/cron status. | Owner-gated. Review sensitive operational details exposure and limit output if needed. |
| `get_lova_owner_dashboard` | Requires caller membership in `lova_owners`; returns aggregate user/session metrics. | Owner-gated; consider MFA gate after enrollment precondition. |
| `get_lova_owner_users` | Requires caller membership in `lova_owners`; returns up to 100 user IDs/emails/timestamps. | Sensitive PII endpoint; keep owner-only and add verified AAL2 requirement after safe enrollment. |
| `is_lova_owner` | Returns whether `auth.uid()` exists in `lova_owners`. | Appropriate membership predicate; must not be described as MFA. |
| `is_lova_owner_aal2` | Same owner-table membership check as `is_lova_owner`; no JWT AAL check. | Confirmed semantic defect: name overstates assurance. Fix only after owner MFA/recovery test. |
| `lova_has_admin_role` | Returns true for owner or active membership whose role matches supplied roles. | Owners bypass role list by design; confirm this is intended. Validate every caller supplies a constant role list, never user-controlled roles. |
| `my_account_id` | Selects storage account by `auth.uid()`. | Caller-scoped; verify unique constraint on `storage_accounts.user_id` to prevent ambiguous selection. |

## Additional verification required

1. Inspect `begin_upload` and `provision_storage_account` definitions, grants, and all callers.
2. Confirm uniqueness constraints for one storage account per user and one open session per object.
3. Add tests for two-user isolation, guessed UUIDs, repeated completion/cancellation, expired sessions, oversized files, malformed checksums, and reservation rollback.
4. Review every service-role use in `lova-api` against its immediately preceding owner/admin/user authorization check.
5. Confirm request body limits and rate limits on payment QR and subscription endpoints.
6. Confirm admin role helper arguments are constant and not request-derived.
7. Add AAL2 enforcement only after verified owner MFA enrollment and recovery.

## No production changes

No function, grant, Edge Function version, Auth setting, RLS policy, schema, or production row was changed by this audit.

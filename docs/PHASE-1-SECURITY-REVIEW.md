# LOVA Phase 1 — Supabase Security Review

**Date:** 2026-12-24  
**Project:** LOVA (existing Supabase Free project)  
**Scope:** Read-only catalog, grants, RLS policy, and security-linter inspection.  
**Production changes:** None.

## 1. Confirmed baseline

- 27 public application tables were found.
- RLS is enabled on all 27 tables.
- Four tables have no policies: `lova_storage_oauth_states`, `lova_payment_settings`, `lova_admin_memberships`, and `lova_admin_audit_log`.
- Those four tables currently have no direct SELECT/INSERT/UPDATE/DELETE grants to `anon` or `authenticated` in the inspected privilege check. Their no-policy state is therefore not, by itself, evidence of public exposure. Keep them private unless an explicitly designed server-side path is needed.
- The security check returned no critical findings.
- The warning-level security check returned:
  - 1 leaked-password protection warning.
  - 11 authenticated-executable `SECURITY DEFINER` function warnings.

## 2. SECURITY DEFINER review

The 11 warning functions and current authenticated EXECUTE grants are:

- `begin_lova_project_upload(uuid,text,bigint,text)`
- `cancel_lova_project_upload(uuid)`
- `complete_upload(uuid,text)`
- `ensure_my_storage_account()`
- `get_lova_monitoring_status()`
- `get_lova_owner_dashboard()`
- `get_lova_owner_users()`
- `is_lova_owner()`
- `is_lova_owner_aal2()`
- `lova_has_admin_role(text[])`
- `my_account_id()`

These warnings are not automatically exploitable vulnerabilities. Several functions intentionally perform privileged work after checking the caller or limiting results to the caller's own account. Review each function's body, caller, expected role, and grant before revoking EXECUTE or changing it to SECURITY INVOKER. In particular:

- Upload functions must continue validating authenticated ownership, account state, quota, project ownership, upload-session state, and object ownership.
- Owner dashboard and monitoring functions must reject non-owner callers internally.
- Helper functions should expose only the minimum information required for RLS or UI behavior.
- Do not grant the service-role key to the browser.

The following sensitive functions are not directly executable by authenticated or anonymous roles in the inspected grants: `lova_vault_put_secret`, `lova_vault_get_secret`, `lova_consume_storage_oauth_state`, `provision_storage_account`, and `begin_upload`.

## 3. High-priority semantic issue: owner MFA assurance

The current definition of `public.is_lova_owner_aal2()` checks only whether `auth.uid()` exists in `public.lova_owners`. It does not inspect the JWT authentication assurance level (AAL). The function name and the policies that rely on it therefore imply stronger MFA assurance than the implementation actually enforces.

**Required remediation before relying on AAL2 as a security boundary:**
1. Confirm the owner account has a supported MFA factor enrolled and test recovery.
2. Change the helper to require both owner membership and the current JWT `aal = 'aal2'`.
3. Ensure owner-only RLS policies and RPCs use the corrected helper consistently.
4. Test AAL1 denial and AAL2 success for every owner-only operation.
5. Keep an independent owner recovery procedure.

**Current owner MFA status was checked:** the project has one owner account and zero verified MFA factors registered for that owner. Therefore, do not enforce AAL2 yet and do not deploy a helper change now; doing so could lock the only owner out of the admin console. First enroll and verify an MFA factor for the owner, test recovery, and only then prepare and validate the AAL2 migration.

## 4. Other security actions

1. Enable Supabase Auth leaked-password protection in project Auth settings and verify the setting after saving. This is a dashboard configuration change and is not changed by this read-only audit.
2. Review all 11 SECURITY DEFINER functions and document intended callers.
3. Review the existing `lova-api` Edge Function: it has `verify_jwt=false` and relies on custom request authentication in its code. Verify every protected route, token validation, CORS allow-list, and webhook exception before treating it as secure.
4. Review the five previously reported performance findings for missing foreign-key indexes separately; do not add indexes blindly without examining query plans and workload.
5. Keep RLS enabled and avoid broad `USING (true)` or `WITH CHECK (true)` policies on user data.

## 5. Safe next implementation sequence

1. Confirm owner MFA enrollment/recovery.
2. Prepare a reviewed SQL migration in GitHub; do not apply it to production yet.
3. Run it against an isolated database environment if a genuinely $0 environment is available. Do not create a paid Supabase branch without checking its cost first.
4. Run Supabase security checks and explicit role tests.
5. Obtain owner approval before production migration.
6. Re-run security checks after the migration and record before/after results.

## 6. Audit conclusion

The database has a substantial existing security foundation: RLS is enabled on every public application table, sensitive owner and OAuth tables are not directly granted to client roles, and no critical linter findings were returned. However, the AAL2 helper's current implementation does not enforce AAL2, and the warning-level SECURITY DEFINER and password-protection findings remain open. The backend is not yet approved for production user onboarding until these items are addressed and verified.

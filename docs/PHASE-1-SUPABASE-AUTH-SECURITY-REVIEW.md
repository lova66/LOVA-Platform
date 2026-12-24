# LOVA Phase 1 — Supabase Auth and SECURITY DEFINER review

**Review date:** 2026-12-25  
**Project:** existing LOVA Supabase project `leagipruoiurxmmfjnli`  
**Scope:** read-only inspection only. No dashboard settings, database objects, Auth users, sessions, secrets, or production code were changed.

## Executive status

- Supabase Security Issues returned a completed security check with **zero critical findings** at the time of this review.
- The warning-level security results included **one Auth setting warning** and **11 callable SECURITY DEFINER functions**.
- A direct read-only catalog query confirmed all 11 functions are owned by `postgres`, are marked SECURITY DEFINER, have explicit function-level `search_path` settings, are executable by `authenticated`, and are not executable by `anon`.
- The SECURITY DEFINER linter warning is a review signal, not proof that each function is exploitable. Several functions are intentionally user-scoped or owner-gated. Do not blanket-revoke EXECUTE; doing so could break project uploads, storage lifecycle, owner console, or account behavior.
- The Auth client and account UI remain gated. `auth-config.js` remains `enabled: false`.

## Supabase Auth configuration — release gate

The hosted project's Auth URL and email settings were not exposed through the connected management actions during this review. Their actual values therefore remain **unverified**.

Before enabling Auth, use the Supabase Dashboard:

1. Open **Authentication → URL Configuration**.
2. Set **Site URL** to the exact canonical production origin after the site is successfully deployed. Do not use a guessed domain, a preview URL, or a stale Pages URL.
3. Add exact redirect destinations for the deployed account page and any explicitly used recovery/confirmation callback. Use exact production paths rather than broad wildcards. Add localhost destinations only for active local development.
4. Verify the signup confirmation and password recovery email templates preserve the requested `RedirectTo` destination and use Supabase's supported confirmation/recovery URL variables. A wrong template can send users to the Site URL instead of the account callback.
5. Keep the current PKCE S256 flow. Test confirmation, recovery, expired links, reused links, and a wrong redirect using a disposable account on the actual deployed origin.
6. Verify that successful callback processing consumes the one-time authorization code, clears callback parameters from the address bar, and establishes the expected session. Confirm failed callbacks clear the stored PKCE verifier and do not leave a partial session.
7. Only after these checks pass should a separately reviewed change consider enabling `auth-config.js`.

Relevant Supabase documentation:
- URL and redirect allow-list: https://supabase.com/docs/guides/auth/redirect-urls
- Hosted email templates and redirect variables: https://supabase.com/docs/guides/auth/auth-email-templates
- Password strength and leaked-password protection: https://supabase.com/docs/guides/auth/password-security

## Auth warning: leaked-password protection

The current Security Issues result reports `auth_leaked_password_protection` as a warning because leaked-password protection is disabled.

Supabase's current documentation states that the HaveIBeenPwned-backed leaked-password protection feature is available on the **Pro plan and above**. LOVA is intentionally constrained to a zero-dollar/free-only operating budget, so this feature must not be presented as an available free-plan control or as already enabled.

Compensating controls to review in the hosted Auth settings:
- Require a strong minimum password length and complexity for new or changed passwords.
- Keep email confirmation enabled if email/password signup is opened.
- Test rate limits and recovery behavior.
- Encourage unique passwords and password managers.
- Do not silently strengthen policy without testing existing account sign-in behavior; Supabase documents that users with passwords below newly enforced strength rules can encounter a weak-password error on sign-in.

This is a documented plan limitation, not a reason to buy a paid plan.

## SECURITY DEFINER function inventory

The following were reported by the warning-level Security Issues scan and independently inspected in PostgreSQL catalogs:

| Function | Verified guard in function body | Review classification |
|---|---|---|
| `begin_lova_project_upload(uuid,text,bigint,text)` | Requires `auth.uid()`; verifies project owner and non-deleted state; derives storage account from caller | User-scoped workflow; retain pending deeper adversarial tests |
| `cancel_lova_project_upload(uuid)` | Requires `auth.uid()`; locks caller's storage account; scopes session/object to that account | User-scoped workflow |
| `complete_upload(uuid,text)` | Requires `auth.uid()`; scopes account, object, session and quota reservation to caller; checks expiry and actual object size | User-scoped workflow; checksum is caller-supplied and not independently verified |
| `ensure_my_storage_account()` | Requires `auth.uid()`; provisions for caller only | User-scoped helper |
| `get_lova_monitoring_status()` | Requires authenticated caller and `is_lova_owner()` | Owner-only; currently does not independently require MFA AAL2 |
| `get_lova_owner_dashboard()` | Requires caller membership in `lova_owners` | Owner-only; currently does not independently require MFA AAL2 |
| `get_lova_owner_users()` | Requires caller membership in `lova_owners`; returns limited user identity metadata | Sensitive owner-only PII surface; MFA gate needed before activation |
| `is_lova_owner()` | Returns whether caller's UID is in `lova_owners` | Membership predicate; not an MFA check |
| `is_lova_owner_aal2()` | Checks owner membership only; does not inspect JWT AAL | **Semantic defect:** name overstates its protection; do not rely on it for MFA |
| `lova_has_admin_role(text[])` | Owner bypass or active membership with requested role | Privileged authorization predicate; caller role lists and all call sites need review |
| `my_account_id()` | Returns storage account matching `auth.uid()` | User-scoped helper |

Additional catalog facts:
- All 11 were `SECURITY DEFINER` and owned by `postgres`.
- All 11 had explicit `SET search_path` clauses.
- `anon` had no EXECUTE privilege on these 11 functions.
- `authenticated` had EXECUTE privilege on all 11.
- No function body or grant was changed during this review.

## Required hardening sequence

1. **Owner MFA first:** the last account audit found one owner and no enrolled MFA factor. Enroll and verify MFA plus recovery before changing owner-only RPCs or policies.
2. **Correct assurance semantics:** replace or rename `is_lova_owner_aal2()` only in a reviewed migration after owner MFA is working. It must check both owner membership and the actual authenticated assurance claim; test lower-assurance and AAL2 sessions.
3. **Owner PII routes:** ensure `get_lova_owner_users()`, dashboard, and monitoring calls require the intended assurance level and are not reachable through weaker Edge Function paths.
4. **Per-function grants:** decide which functions need direct Data API exposure. Revoke EXECUTE only where the complete call graph proves no frontend or Edge Function depends on it. Do not revoke all SECURITY DEFINER functions as a group.
5. **Storage integrity:** independently calculate or verify file checksums server-side rather than trusting `p_checksum` supplied by the browser. Review folder-parent account consistency before expanding storage use.
6. **Adversarial tests:** exercise signed-out, ordinary authenticated, other-user, owner-without-MFA, owner-with-MFA, inactive admin, and deleted-project cases in disposable PostgreSQL/Auth fixtures.

## Explicit non-actions

- No production SQL or migration was applied.
- No SECURITY DEFINER grant was changed.
- No owner MFA policy was activated.
- No leaked-password feature was enabled or claimed as available on Free.
- No Auth dashboard setting or email template was changed.
- No production user/session or project data was read-modified or deleted.
- Auth remains disabled in the frontend until the release gates above are verified.

## Sources and evidence

- Supabase Security Issues scan, security status complete, zero critical findings; warning findings listed above (read-only).
- PostgreSQL catalog query over `pg_proc`, `pg_namespace`, `has_function_privilege`, and `pg_get_functiondef` (read-only).
- Supabase official documentation links above, consulted on 2026-12-25.

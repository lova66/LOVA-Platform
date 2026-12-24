# LOVA Phase 1 — isolated Auth client foundation

Status: PKCE implementation committed to `phase-1/engineering-baseline`; CI verification is pending. This is not a production activation.

## Scope

- `auth-client.js` is a dependency-free browser REST adapter for the existing Supabase Auth service, compatible with the current static HTML/CSS/JavaScript PWA.
- It accepts the project URL, a public publishable key, an injectable fetch implementation, and an injectable storage adapter. No project key is embedded in the module.
- It rejects non-HTTPS project URLs and keys whose names indicate service-role/secret credentials.
- It implements password sign-up, password sign-in, user lookup, local-scope sign-out, password recovery email request, password update after recovery, session retrieval, explicit refresh, and Auth state subscriptions.
- Session refresh is serialized within one page instance so concurrent reads share a single refresh request. Invalid/revoked refresh tokens clear the stale local session.
- Email signup confirmation and password recovery use PKCE (`S256`): a cryptographically random verifier is kept locally, only its SHA-256 challenge is sent to Supabase, and the callback's one-time authorization code is exchanged at `/token?grant_type=pkce`.
- The PKCE verifier and its flow purpose (`signup` or `recovery`) are removed after successful exchange, callback failure, password update, or sign-out. The one-time code and auth error parameters are removed from the browser address bar.
- The current minimal client stores one pending PKCE verifier per browser profile; do not start a second email confirmation/recovery flow before completing or restarting the first. Supabase documents overlapping PKCE flows as a separate opt-in capability.
- Legacy implicit token-fragment callbacks remain supported for compatibility, but new signup/recovery requests use PKCE.
- Auth errors and network failures are surfaced without logging request bodies, passwords, or tokens.

## Security and integration boundaries

- Only a Supabase publishable key may be supplied by the eventual browser bootstrap. A service-role/secret key must never be embedded in HTML, JavaScript, source maps, or browser storage.
- The session adapter uses browser local storage by default. This is compatible with a static SPA but remains accessible to same-origin JavaScript; production UI integration must include a strict script/content-security policy and avoid untrusted HTML/script injection. A future server-hosted HttpOnly-cookie design would be a separate architecture change.
- PKCE is implemented for email signup confirmation and password recovery. OAuth-provider sign-in and PKCE OAuth state/nonce handling are not implemented in this client and must not be exposed as supported features.
- Supabase Auth email confirmation, allowed redirect URLs, password policy, SMTP deliverability, and recovery templates must be checked in the project dashboard before exposing sign-up/recovery in the public interface.
- The auth client is loaded only by the standalone `account.html` page; the main workspace does not initialize auth. Account forms are wired to the client but remain unreachable while `enabled: false`.
- It does not authorize project CRUD or turn on remote project sync. The candidate project API remains separately feature-gated; local projects remain device-local.
- No Supabase database, Auth settings, production secrets, deployed Edge Function, user account, or user data were changed.

## Automated coverage

`scripts/test-auth-client.js` covers configuration validation, credential validation, PKCE signup challenge generation and derivation, signup confirmation state, password sign-in, publishable-key headers, user lookup, PKCE recovery challenge generation and derivation, one-time code exchange and verifier binding, recovery type restoration, URL query cleanup, legacy fragment callback, password update, local sign-out, concurrent refresh serialization, and invalid-refresh cleanup. The test is wired into `.github/workflows/phase1-validation.yml`.

## Next gated steps

1. Confirm the new CI run passes both the existing baseline and PostgreSQL jobs, including PKCE code exchange tests.
2. Retrieve and verify the actual public publishable key from the existing Supabase project; never print it into user-facing logs. If it is not available, leave configuration unbound.
3. Add a dedicated auth callback route/state in the current static UI, load the module only after configuration is present, and add sign-in/sign-up/recovery forms with accessible status handling.
4. Verify the project's Auth email confirmation and redirect settings without changing production settings until approved.
5. Test signup, confirmation, sign-in, refresh, recovery, password update, and logout using a disposable test account. Do not use the owner's account for initial tests.
6. Only after Auth is verified should a separate, explicitly approved step connect authenticated sessions to the RLS-first remote project API.

## Account page integration (gated)
- Added `account.html`, `account.css`, and `account.js`; the main navigation links to the standalone responsive account page.
- The page includes password sign-in, sign-up with matching-password validation, email recovery, password reset after a recovery callback, session display, and sign-out.
- Signup and recovery redirects point back to the account page. The Auth adapter accepts an explicit signup `emailRedirectTo`.
- Added `auth-config.js` with the existing project's public publishable key and `enabled: false`. The key is designed for browser exposure; it is not a service-role secret. The disabled gate is deliberate until Supabase dashboard Site URL, redirect allow-list, email confirmation, and recovery templates are verified.
- Added the account page assets to the PWA static cache and incremented the cache version to `lova-static-v66`.
- Added `scripts/test-account-page.js` and wired it into CI to assert the navigation, asset caching, disabled-by-default gate, callback/recovery wiring, password confirmation, mobile layout, and absence of service-role credentials in browser assets.
- No live signup, sign-in, recovery, or session is possible while `enabled: false`; the page displays the setup status instead.


## Callback error cleanup hardening

The browser callback handler now detects Supabase Auth errors in both query parameters and URL fragments (`error`, `error_code`, and `error_description`). On a failed callback it clears the pending PKCE verifier and flow type, removes one-time/auth parameters and fragments from the address bar, and surfaces a bounded text error. Regression tests cover fragment-based access-denied errors and query-based expired OTP errors. This does not change the disabled Auth configuration or activate production sign-in.


## Supabase dashboard prerequisites — must be verified before enabling

The browser PKCE implementation has been unit-tested against the documented authorization-code exchange contract, but a successful unit test does not prove the live project's Auth settings or email templates are correct.

Before setting `LOVA_AUTH_CONFIG.enabled` to true, verify these settings in the existing Supabase project:

1. **URL Configuration:** set the Site URL to the actual published LOVA origin and add the exact account callback URL (including the correct path) to the redirect allow-list. Do not guess the GitHub Pages path before the final deployment URL is confirmed.
2. **Email confirmation:** verify confirmation is enabled and the confirmation email template uses Supabase's supported confirmation URL / redirect behavior. PKCE email sign-up is not supported when Auth autoconfirm is enabled.
3. **Password recovery:** verify the recovery template returns to the same allow-listed callback page and preserves the PKCE authorization code.
4. **Disposable account test:** exercise signup confirmation, expired/used link, recovery, password update, sign-in, refresh, and sign-out on the actual published origin. Confirm that the callback URL is cleaned and that a second use of a one-time link fails safely.
5. **Security:** enable leaked-password protection after reviewing the Auth password-security settings. The live security advisor currently reports this protection as disabled.

The Supabase management connection available to this workflow does not expose the Auth URL/email-template controls. No dashboard setting has been changed. Keep `enabled: false` until these checks are completed.

# LOVA Phase 1 — isolated Auth client foundation

Status: implementation committed to `phase-1/engineering-baseline`; CI verification is pending. This is not a production activation.

## Scope

- `auth-client.js` is a dependency-free browser REST adapter for the existing Supabase Auth service, compatible with the current static HTML/CSS/JavaScript PWA.
- It accepts the project URL, a public publishable key, an injectable fetch implementation, and an injectable storage adapter. No project key is embedded in the module.
- It rejects non-HTTPS project URLs and keys whose names indicate service-role/secret credentials.
- It implements password sign-up, password sign-in, user lookup, local-scope sign-out, password recovery email request, password update after recovery, session retrieval, explicit refresh, and Auth state subscriptions.
- Session refresh is serialized within one page instance so concurrent reads share a single refresh request. Invalid/revoked refresh tokens clear the stale local session.
- Auth callback fragments are parsed only for server-issued access/refresh tokens and are removed from the browser address bar immediately after acceptance.
- Auth errors and network failures are surfaced without logging request bodies, passwords, or tokens.

## Security and integration boundaries

- Only a Supabase publishable key may be supplied by the eventual browser bootstrap. A service-role/secret key must never be embedded in HTML, JavaScript, source maps, or browser storage.
- The session adapter uses browser local storage by default. This is compatible with a static SPA but remains accessible to same-origin JavaScript; production UI integration must include a strict script/content-security policy and avoid untrusted HTML/script injection. A future server-hosted HttpOnly-cookie design would be a separate architecture change.
- The callback handler currently supports the implicit token-fragment callback. It does not implement PKCE authorization-code exchange. Do not configure email recovery/confirmation flows to require a PKCE code exchange until that flow is implemented and tested.
- Supabase Auth email confirmation, allowed redirect URLs, password policy, SMTP deliverability, and recovery templates must be checked in the project dashboard before exposing sign-up/recovery in the public interface.
- This module is not yet loaded by `index.html`, and no sign-in/sign-up forms are wired to it.
- It does not authorize project CRUD or turn on remote project sync. The candidate project API remains separately feature-gated; local projects remain device-local.
- No Supabase database, Auth settings, production secrets, deployed Edge Function, user account, or user data were changed.

## Automated coverage

`scripts/test-auth-client.js` covers configuration validation, credential validation, signup confirmation state, password sign-in, publishable-key headers, user lookup, password recovery request, recovery callback, password update, local sign-out, URL-fragment cleanup, concurrent refresh serialization, and invalid-refresh cleanup. The test is wired into `.github/workflows/phase1-validation.yml`.

## Next gated steps

1. Confirm the new CI run passes both the existing baseline and PostgreSQL jobs.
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

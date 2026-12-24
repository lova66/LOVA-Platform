# LOVA Phase 1 — Verified Baseline Audit

**Date:** 2026-12-24  
**Repository:** `lova66/LOVA-Platform`  
**Audit branch:** `phase-1/engineering-baseline`  
**Source branch:** `lova-development`  
**Status:** Baseline documented; implementation work remains in progress.

## 1. Repository and deployment state

- `main` currently contains only a short README.
- `lova-development` contains the working static web application, PWA assets, specialty modules, engineering documentation, and the current validation script.
- `backup/lova-development-before-next-build` is retained as a separate backup branch.
- The active development branch must be treated as the source for incremental work. Do not rebuild over it or copy from the backup without a reviewed reason.
- The Pages workflow is configured to publish only on pushes to `lova-development`; this audit branch does not trigger that deployment workflow.
- The latest recorded validation run for the development branch completed successfully on 2026-12-22.
- The latest recorded GitHub Pages deployment run failed at **Configure Pages**; upload and deploy steps were skipped. A public deployment must not be reported as successful until a later run completes successfully.

## 2. Current frontend implementation

The current client is a static browser application built with:

- HTML5: `index.html`
- CSS: `styles.css`
- Browser JavaScript: `app.js` and separate specialty/program suite files
- PWA manifest: `manifest.webmanifest`
- Service worker and static asset cache: `sw.js`
- Custom Node-based verification: `scripts/check.js`

Current capabilities documented by the repository include Arabic RTL, 24 specialty cards, 60 internal work paths, a shared 2D Canvas workspace, local project save/open/delete, JSON import/export, SVG/DXF/CSV exports for supported geometry, and offline caching of static application assets.

The current workspace uses browser-local project storage. The README explicitly states that cloud synchronization, user authentication, and secure owner authorization are not yet connected to this UI. The service worker caches application assets; this alone does not provide offline synchronization or conflict resolution for project data.

## 3. Catalog counts — keep separate

The following counts describe different datasets and must not be conflated:

| Dataset | Verified current count | Meaning |
|---|---:|---|
| Frontend specialty directory | 24 | Active specialty cards in the current app |
| Internal work paths | 60 | Selectable work paths; not 60 complete desktop applications |
| External software directory | 173 | Specialty-to-tool assignments |
| External names after exact text deduplication | 131 | Distinct names in the external directory |
| LOVA-native names in `specialties.js` | 79 | Native catalog entries; not proof every engine is complete |
| Supabase `lova_specializations` rows | 27 | Database rows; currently not aligned with the 24-card UI |
| Supabase `lova_specialty_tools` rows | 179 | Database specialty/tool associations |
| Supabase `lova_tools` rows | 5 | Tool registry rows |

The owner-approved target of **181 program entries** is retained as a requirement to reconcile. It is not currently proven by the counts above. The repository's master-reference and reconciliation documents contain different counting rules and must be reconciled against the original 69-page source PDF before changing catalog names, order, or totals.

No catalog row should be silently renamed, removed, merged, or reassigned to make totals match.

## 4. Supabase backend state

An existing Supabase project named **LOVA** is connected and reports healthy status. It is on the Free plan in the Frankfurt region. Reuse this project; do not create a second project or upgrade to a paid plan as part of this phase.

Verified current backend inventory:

- PostgreSQL 17.
- 27 public tables; RLS is enabled on all 27 tables in the current inventory.
- 34 recorded migrations.
- One active Edge Function named `lova-api`, currently at version 49.
- The database already contains project, version, specialty, tool, storage quota, storage object, upload session, owner, subscription, and audit-related structures.

The backend is materially further along than the current frontend integration. Existing database structures must be inspected and reconciled before creating duplicate tables or applying new schema migrations.

### Supabase security findings recorded during this audit

- No critical security findings were returned by the current security check.
- Leaked-password protection is disabled (one warning).
- Eleven exposed `SECURITY DEFINER` RPC functions are callable by the authenticated role and require function-by-function review of intended callers, grants, authorization checks, and execution context.
- Five RLS-enabled tables were reported as having no policies. Some may intentionally be service-only; do not add broad policies without confirming the intended access model.
- Eight foreign-key relationships were reported without covering indexes.
- The `lova-api` Edge Function has `verify_jwt=false` and contains custom request-user verification logic. This is a review item, not proof of a vulnerability or proof of safety. Validate every protected route and CORS behavior before relying on it.

Do not change production RLS, RPC grants, Auth settings, or storage policies during a documentation-only baseline. Fixes must be based on inspection and followed by verification.

## 5. Zero-cost operating constraints

- Keep the existing Supabase Free project and public GitHub repository.
- Use GitHub Actions only within the included free allowance.
- Do not introduce paid hosting, paid APIs, paid AI providers, or a required payment method.
- Do not use Cloudflare Pages, Vercel, or Replit for LOVA.
- GitHub Pages is the approved static hosting target, subject to resolving its current Configure Pages failure.
- Free tiers have quotas, inactivity/pause rules, and usage limits. Zero-dollar operation is a starting constraint, not a guarantee of unlimited storage, compute, bandwidth, or million-user capacity.

## 6. Architecture decision for the existing product

For Phase 1, preserve the current static PWA and its specialty modules. Do not replace the existing application with a fresh Next.js/React scaffold.

Reason: the repository already contains a substantial working browser application, PWA behavior, specialty modules, and custom tests. Replacing it would discard working functionality and create unnecessary migration risk. The current static client also fits GitHub Pages, while Supabase provides the hosted backend.

Use a staged architecture:

1. Current browser client: HTML/CSS/JavaScript PWA, incrementally modularized.
2. Shared application contracts: documented data shapes and validation boundaries.
3. Backend: existing Supabase PostgreSQL, Auth, Storage, and Edge Functions.
4. Security: RLS-first data access; server-side authorization for owner operations.
5. Offline: retain static asset caching; move project data to IndexedDB with an explicit sync queue and conflict strategy before claiming offline-first synchronization.
6. TypeScript: introduce incrementally for new or refactored modules after the existing module boundaries and test harness are stable. Do not perform a wholesale rewrite in Phase 1.

## 7. Phase 1 acceptance criteria

- [x] Locate the real development branch and preserve the backup branch.
- [x] Verify the existing app structure and PWA entry points.
- [x] Verify the existing Supabase project and record its schema inventory.
- [x] Record the latest validation and deployment workflow outcomes.
- [x] Create a dedicated audit branch without modifying `main` or `lova-development`.
- [ ] Run the new audit-branch validation workflow.
- [ ] Reconcile the 24-specialty UI with the 27 database specialty rows.
- [ ] Reconcile the approved 181-entry target against the original source PDF and the 173/131/79 current catalog counts.
- [ ] Complete the Supabase security review before connecting account, storage, or owner UI.
- [ ] Resolve the GitHub Pages Configure Pages failure and verify a successful deployment.

## 8. Change-control rules

- Work in a dedicated branch and open a reviewable pull request.
- Do not merge to `lova-development` or `main` without owner approval.
- Do not trigger production deployment from an audit branch.
- Do not delete, overwrite, or bulk-reseed user project data.
- Keep a complete change log and run the relevant tests after every functional change.
- A catalog entry, UI control, or function name is not evidence that a program engine or backend workflow is operational.

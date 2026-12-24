# LOVA Architecture Decisions

**Version:** 1.0  
**Date:** 2026-12-24  
**Status:** Approved baseline for Phase 1

## Product decisions

- Product: LOVA | لوفا.
- Launch target: responsive Web + installable PWA.
- Initial operating budget: USD 0; free services only.
- Primary languages: Arabic RTL and English LTR.
- Brand palette: olive, beige, orange, ivory, and dark green.
- Product structure: separate home, specialty directory, program catalog, project workspace, projects, account/settings, and protected owner administration.
- Preserve the exact specialty and program names from the user's approved master PDF.

## ADR-001 — Preserve the existing static PWA

**Decision:** Continue from the existing `lova-development` branch using HTML, CSS, and modular browser JavaScript during Phase 1.

**Why:** The branch already contains a real application, PWA manifest/service worker, specialty modules, and a passing custom validation run. A wholesale Next.js/React rewrite would put existing functionality at risk and is not required for a static GitHub Pages client.

**Consequences:**
- GitHub Pages serves the static client only.
- No server-only code, secrets, or privileged database credentials may be placed in the browser.
- New code should use explicit module boundaries and shared contracts.
- TypeScript may be introduced incrementally after the current runtime/test boundaries are stable.
- Revisit Next.js only if a concrete server-rendering or server-runtime requirement emerges and a free-compatible hosting path is approved.

## ADR-002 — Reuse the existing Supabase Free project

**Decision:** Reuse the existing healthy Supabase project named LOVA.

**Responsibilities:**
- PostgreSQL: durable relational data.
- Supabase Auth: user identity and sessions.
- Supabase Storage: private project files, governed by storage policies.
- Edge Functions: privileged server-side operations where necessary.
- RLS: row-level authorization for exposed database tables.

**Constraints:**
- Never expose service-role or secret keys in browser code.
- Use only publishable client keys in public browser configuration.
- Never treat user-editable metadata as an authorization source.
- Every exposed user-data table must have an intentional RLS policy model.
- Owner/admin actions must be authorized server-side.
- Inspect existing tables, functions, grants, and policies before adding or changing schema.

## ADR-003 — Separate catalog metadata from executable engines

Every program record must distinguish:
- Catalog identity and source name.
- Specialty association.
- LOVA-native tool or engine status.
- External integration mode.
- Supported project/file formats.
- Execution requirements.
- Test evidence and known limitations.

A catalog listing does not mean that a third-party desktop application is embedded or that its engine is implemented. Use explicit states such as PLANNED, PROTOTYPE, INTERNAL ENGINE, API/SDK, IMPORT/EXPORT, and VERIFIED.

## ADR-004 — Offline means more than caching

The existing service worker caches static files. This is useful PWA behavior but does not yet prove that project edits synchronize safely offline.

Before claiming offline-first project editing:
- Store structured project data in IndexedDB.
- Queue local operations with stable identifiers and timestamps.
- Define conflict handling and retry behavior.
- Make sync idempotent.
- Preserve local edits until server acknowledgment.
- Test offline edits, browser restart, reconnect, duplicate delivery, and conflicting edits.

## ADR-005 — Zero-cost deployment

- Static frontend target: GitHub Pages.
- Backend: existing Supabase Free project.
- CI: GitHub Actions included free usage.
- No paid hosting or paid API dependency.
- Monitor quota and inactivity constraints.
- Do not promise unlimited storage or million-user capacity on free tiers.

## ADR-006 — Safe delivery

- Develop on isolated feature branches.
- Run automated validation before requesting review.
- Keep the existing backup branch intact.
- Do not merge or publish production changes without owner approval.
- Never claim completion based only on UI presence; require tests and observed behavior.

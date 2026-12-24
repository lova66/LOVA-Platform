# Phase 1 — Project versioning and write-permission audit

**Status:** Read-only inspection of live schema metadata, triggers, grants, and migrations.  
**Production changes:** None.

## 1. Version snapshots are trigger-generated

The live database has a BEFORE UPDATE trigger on `lova_projects` named `lova_projects_capture_version`, calling `public.capture_lova_project_version()`.

The function:
- Returns immediately when `workspace_state` is unchanged.
- Skips known incomplete pending placeholder snapshots.
- On a workspace-state change, inserts the OLD project state into `lova_project_versions`, carrying the old project ID, user ID, name, and updated timestamp.
- Assigns the next version number as `max(version_no)+1`.
- Deletes older snapshots beyond the latest 20 for that project.

The function is SECURITY DEFINER with a fixed `search_path`. Its ACL grants execution to postgres and service_role, not anon/authenticated. It is called by the table trigger; do not expose it as a client RPC.

## 2. Client write permissions

The live grants/policies inspection found:

- `lova_projects`: authenticated has SELECT/INSERT/UPDATE/DELETE table privileges, with RLS policies enforcing row ownership (and an owner-helper branch).
- `lova_project_versions`: authenticated has SELECT only. INSERT/UPDATE/DELETE are granted to service_role, not authenticated.
- `lova_project_versions` RLS list showed SELECT-own; no client write policy was present.
- `lova_project_files`: authenticated has CRUD privileges, subject to its ownership policies and project ownership check on INSERT.

This is consistent with version history being generated automatically by the project UPDATE trigger rather than client-written directly. A normal project update can create a restorable snapshot without giving the browser direct version-table write access.

## 3. Project quota enforcement

The `lova_projects` table has BEFORE INSERT and BEFORE UPDATE quota triggers. The inspected `enforce_lova_project_limit()` function:
- Requires an authenticated identity.
- Requires new.user_id to match auth.uid(), unless the caller is an owner.
- Uses a transaction-scoped advisory lock keyed by user ID to serialize quota checks.
- Resolves the max-project quota from the user's storage plan, defaulting to 2 when no row is found.
- Counts non-deleted projects and raises `project_limit_reached` when the limit is reached.

This means frontend project create/update behavior must handle that server error and should not rely only on a client-side count.

## 4. Important implementation implications

1. The existing project JSON is stored in `lova_projects.workspace_state`; version history is automatically captured on a meaningful workspace_state update.
2. Do not write to `lova_project_versions` directly from the browser. The authenticated grant is SELECT-only.
3. A safe remote project adapter can eventually use authenticated table operations under RLS for `lova_projects`, provided it preserves required columns and error handling. However, the full JSON schema/version compatibility and update semantics still need to be compared with the frontend's local project object before implementation.
4. Save operations should update the project row only when canonical workspace content changes; otherwise they create unnecessary traffic and no version snapshot.
5. The frontend must handle the free project quota as a server-authoritative limit.
6. No owner-specific behavior should be built on the assumption that `is_lova_owner_aal2()` truly enforces AAL2; its semantics were separately found not to inspect JWT AAL.

## 5. Migration history context

The applied migration history includes:
- `create_lova_runtime_sessions`
- `add_private_project_version_history`
- `skip_incomplete_project_version_snapshots`
- `make_project_quota_atomic`
- `require_aal2_for_owner_dashboard_metrics`
- `require_aal2_for_owner_rls_policies`
- `remove_aal2_requirement_from_lova_owner_console`

This history confirms that project versioning and quota enforcement were deliberate backend features. It does not imply the browser frontend is currently integrated.

## 6. Next safe build steps

- Compare frontend project serialization and workspace state with the DB JSON shape.
- Add pure serialization/normalization tests before any network adapter.
- Build a local-first repository interface and a disabled-by-default remote adapter.
- Test project CRUD, quota rejection, automatic version snapshots, and two-user RLS in a non-production environment.
- Separately prepare an Edge Function route-order fix and tests. Do not deploy the fix without explicit release approval.

## 7. Explicitly not done

No data rows changed, no SQL migration applied, no RPC invoked, no permissions changed, no Edge Function deployed, and no frontend cloud integration enabled.

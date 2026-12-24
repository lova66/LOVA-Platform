# Phase 1 — Critical project-table ACL review

**Status:** Read-only privilege verification against the connected Supabase project.  
**Production changes:** None. No grants, policies, rows, or schema objects were modified.

## 1. Confirmed finding

PostgreSQL privilege checks and explicit table ACL inspection returned:

| Table | authenticated SELECT | INSERT | UPDATE | DELETE | TRUNCATE |
|---|---:|---:|---:|---:|---:|
| `lova_projects` | yes | yes | yes | yes | **yes** |
| `lova_project_files` | yes | yes | yes | yes | **yes** |
| `lova_project_versions` | yes | no | no | no | no |

The explicit ACL contains `authenticated:TRUNCATE` on both `lova_projects` and `lova_project_files`. This is not inferred from RLS policies: PostgreSQL TRUNCATE is a table-level privilege and is not row-filtered by RLS.

## 2. Risk

An authenticated database role with an execution path that can issue SQL against these tables could truncate all users' project rows or project-file metadata, bypassing the row ownership protections provided by RLS. This is a cross-user destructive privilege and must be treated as a high-severity authorization defect until the available connection paths and grants are remediated and verified.

The finding does **not** establish that the normal browser REST client currently exposes a TRUNCATE operation. It establishes that the database role itself has the privilege. Do not assume the API layer makes the ACL safe.

The `authenticated` ACL also contains `TRIGGER`, `REFERENCES`, and (on PostgreSQL 17) `MAINTAIN` for the two tables. These are not required for ordinary project CRUD and should be reviewed as excess privileges.

## 3. Version-history write model

- Authenticated has SELECT only on `lova_project_versions`.
- Authenticated has no INSERT, UPDATE, DELETE, or TRUNCATE privilege on the version table.
- The `lova_projects_capture_version` BEFORE UPDATE trigger invokes `capture_lova_project_version()`.
- That trigger function is SECURITY DEFINER and inserts the prior `workspace_state` into `lova_project_versions`, then prunes older snapshots to the latest 20.
- This is the intended server-side snapshot path observed in the deployed schema; the browser must not write version rows directly.

## 4. Required remediation plan — not applied

1. Review all project/file table consumers and confirm no legitimate need for authenticated TRUNCATE, TRIGGER, REFERENCES, or MAINTAIN.
2. Prepare a narrowly scoped migration revoking excess table-level privileges from `authenticated` on `lova_projects` and `lova_project_files`, while retaining only the CRUD privileges required by the existing RLS policies.
3. Review the same ACL pattern across all user-owned tables; do not assume these two are the only affected tables.
4. Apply first in an isolated non-production database or branch, then test owner isolation and all current CRUD flows.
5. Verify with `has_table_privilege` that authenticated no longer has TRUNCATE and that legitimate user operations still pass RLS.
6. Only after owner approval and successful test evidence, schedule a production migration.

## 5. Explicitly not done

- No privilege was revoked or granted.
- No migration was applied.
- No project data was read beyond aggregate catalog metadata or modified.
- No Edge Function was deployed.
- No frontend persistence integration was enabled.

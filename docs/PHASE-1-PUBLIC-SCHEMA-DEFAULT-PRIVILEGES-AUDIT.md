# Phase 1 — Public-schema default privilege exposure

**Status:** Read-only database privilege audit.  
**Production changes:** None. No grants, default privileges, policies, rows, or schema objects were modified.

## Executive finding

The issue is broader than the two project tables in the preceding ACL review. The connected Supabase database currently reports excessive table-level privileges for the `anon` and `authenticated` roles across the `public` schema. The observed default-privilege ACLs for both `supabase_admin` and `postgres` also include broad table privileges for these API roles.

This needs a full privilege baseline and carefully staged remediation. Do not apply a blanket revoke without first inventorying every table, sequence, function, view, RPC, and intended public catalog read path.

## 1. Current table privilege findings

A read-only scan of public ordinary/partitioned tables returned:

- 17 tables where `authenticated` has TRUNCATE.
- 2 tables where `anon` has TRUNCATE: `lova_tools` and `university_projects`.
- All 27 inspected public tables have RLS enabled, but RLS does not filter TRUNCATE.
- `anon` has SELECT on `lova_specializations`, `lova_specialty_tools`, `lova_tools`, and `university_projects` (catalog/public data intent must be checked before changing read grants).
- `authenticated` has SELECT on the majority of project/storage tables subject to their RLS policies.

### Tables with authenticated TRUNCATE

`lova_activity`, `lova_owners`, `lova_project_files`, `lova_project_tasks`, `lova_projects`, `lova_specializations`, `lova_tools`, `storage_accounts`, `storage_audit_logs`, `storage_capacity_settings`, `storage_folders`, `storage_objects`, `storage_projects`, `storage_quotas`, `storage_upload_sessions`, `storage_usage_ledger`, `university_projects`.

### Tables with anon TRUNCATE

- `lova_tools`
- `university_projects`

These are database-role privileges. This audit does not establish that the standard Supabase REST interface currently exposes a working TRUNCATE request to these roles. However, the grants are unsafe and must be removed after the exact required CRUD grants are established.

## 2. Default privileges

The catalog inspection of `pg_default_acl` showed default table privileges for both `supabase_admin` and `postgres` that include broad CRUD plus `TRUNCATE`, `TRIGGER`, `REFERENCES`, and PostgreSQL 17 `MAINTAIN` for `anon`, `authenticated`, and `service_role`.

The catalog also showed broad default function EXECUTE privileges. This report does not yet assert which currently exposed functions are exploitable; function-level inventory and security-definer review remain necessary.

Important: changing default privileges for only one grantor does not necessarily cover objects created by the other grantor. A safe remediation must identify the actual object-creation role(s), adjust both relevant default-privilege sets where appropriate, and explicitly reconcile existing table grants.

## 3. RLS and exposure interpretation

- RLS is enabled on all inspected public tables.
- RLS does not protect TRUNCATE, REFERENCES, TRIGGER, or MAINTAIN.
- The two anon TRUNCATE grants on `lova_tools` and `university_projects` are especially concerning because anon is not an authenticated user.
- Public SELECT on catalog tables may be intentional; do not remove it without checking the frontend and catalog requirements.
- This is a privilege configuration finding, not evidence that a specific attacker has exploited it.

## 4. Safe remediation plan — not applied

1. Export a complete baseline of current table, sequence, function, schema, view, and default ACLs.
2. Enumerate every direct PostgREST/RPC consumer and identify the minimum required grants for anon and authenticated.
3. Revoke unsafe existing table privileges (especially TRUNCATE, TRIGGER, REFERENCES, MAINTAIN) from API roles across the affected public tables.
4. Regrant only the CRUD privileges required by actual RLS-protected user flows and the explicitly public catalog read paths.
5. Correct default privileges for both object-creation grantors so newly created objects do not silently regain excessive grants.
6. Review sequence grants and function EXECUTE separately; do not blanket-revoke function EXECUTE until every client RPC and security-definer boundary is mapped.
7. Test in an isolated database: public catalog reads, authenticated project CRUD, owner/admin routes, upload reservation flow, quota triggers, and cross-user denial.
8. Verify post-migration with `has_table_privilege`, `has_sequence_privilege`, `has_function_privilege`, and default ACL catalog queries.
9. Only after owner approval and successful test evidence, schedule a production migration with a rollback plan.

## 5. Explicitly not done

- No production privileges or default privileges were changed.
- No RLS policy, function, schema, or database object was modified.
- No production data was changed or deleted.
- No frontend integration or deployment was performed.

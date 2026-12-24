# Phase 1 — live ACL root-cause reconciliation

**Status: read-only investigation. No production changes.**

## Scope and evidence

Read-only inspection of the live Supabase project on 2026-12-24 established:

- The migration history records 37 migrations, including `20261216011002 revoke_unsafe_authenticated_table_privileges`.
- The GitHub repository branch `lova-development` contains no checked-in Supabase migration directory or SQL source for that migration. The exact SQL that was applied therefore cannot be reviewed from the repository currently available.
- All 27 inspected public ordinary/partitioned tables are owned by `postgres`.
- The current SQL connection is a member of `postgres` but not `supabase_admin`.
- On the affected existing tables, `pg_class.relacl` explicitly lists grants to `authenticated` (and on two tables, `anon`) with grantor `postgres`.
- The expanded ACL tokens `arwdDxtm` include table CRUD plus TRUNCATE (`D`), REFERENCES (`x`), TRIGGER (`t`), and MAINTAIN (`m`) where present.
- The current default ACL catalog separately contains broad table defaults for `anon`, `authenticated`, and `service_role` under both `postgres` and `supabase_admin`.

## Important distinction

The unsafe privileges on existing tables are present in each table's current explicit `relacl`; they are not merely a theoretical result of a future default ACL. The default ACLs are a separate risk for future objects.

The current evidence does **not** establish which later migration or manual grant restored/retained the explicit table ACLs. The migration name alone is not evidence that it revoked every unsafe privilege on every current table. Since its SQL source is absent from the repository, attributing the cause to a specific later migration would be speculation.

## Existing ACL pattern

Current explicit ACL inspection showed the broad pattern on the affected objects:

- `postgres=arwdDxtm/postgres`
- `authenticated=arwdDxtm/postgres`
- `service_role=arwdDxtm/postgres`

The catalog intentionally has narrower exceptions on protected tables such as owner/admin and OAuth state tables. Any remediation must preserve those narrower patterns and must not blanket-grant CRUD to every table.

## Required source recovery before production remediation

1. Recover the exact SQL body for migration `20261216011002` from the Supabase migration source/history or original authoring environment.
2. Recover the exact SQL for every later migration that grants privileges, changes default privileges, creates tables, or alters table ownership.
3. Compare those statements with the live `relacl` and `pg_default_acl` catalogs.
4. Identify whether the broad ACLs came from initial schema grants, a later blanket grant, default privileges applied at object creation, or a manual change.
5. Rebuild the migration chain in a disposable Supabase branch and compare ACL snapshots at each migration boundary.

Do not apply a second cleanup migration to production until this comparison is complete.

## Verification queries (read-only)

```sql
-- Explicit grants on existing public tables
select c.relname,
       c.relowner::regrole as owner,
       x.grantee::regrole as grantee,
       x.grantor::regrole as grantor,
       x.privilege_type,
       x.is_grantable
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
order by c.relname, grantee, x.privilege_type;

-- Defaults are separate from current object ACLs
select d.defaclrole::regrole as grantor,
       x.grantee::regrole as grantee,
       x.privilege_type,
       x.is_grantable
from pg_default_acl d
cross join lateral aclexplode(d.defaclacl) x
where d.defaclnamespace = 'public'::regnamespace
  and d.defaclobjtype = 'r'
order by grantor, grantee, x.privilege_type;
```

## Decision

- Keep the existing narrow remediation SQL as a proposal only.
- Do not run `apply_migration` or change default ACLs in production.
- Do not claim the previous migration was ineffective until its SQL source is recovered and compared.
- Do not claim a particular grant source without the missing SQL history.


## Refreshed live ACL snapshot (read-only, 2026-12-24)

A second read-only query enumerated each dangerous privilege separately across current public tables and default table ACLs. It confirmed:

- 18 existing public tables have at least one of the four dangerous privileges granted to `anon` or `authenticated`.
- 18 tables have at least one such privilege for `authenticated`; 4 tables have at least one such privilege for `anon` (some overlap).
- The defaults still contain all four dangerous privileges for both API roles under both `postgres` and `supabase_admin`: 16 privilege entries across the four grantor/grantee pairs.
- The current SQL role still cannot assume `supabase_admin` (`pg_has_role(...)=false`).

This is a fresh confirmation of the outstanding ACL issue, not evidence of its historical cause. The result is more precise than counting TRUNCATE alone: the 18-table count includes any one of TRUNCATE, TRIGGER, REFERENCES, or MAINTAIN, and should not be described as 18 tables with TRUNCATE.

A static regression guard, `scripts/test-acl-proposal.js`, has been added to CI. It checks that the proposed SQL remains transactional and fail-closed, scopes existing-table and postgres default revokes to the four dangerous privileges and the two API roles, does not revoke CRUD/ALL, and preserves the explicit `supabase_admin` limitation. This is a source-review guard only; it does not execute SQL or replace isolated database testing.


## Exact migration source recovered (read-only, 2026-12-24)

The Supabase `supabase_migrations.schema_migrations` table stores applied SQL in its `statements` array. The exact body for migration `20261216011002` has now been recovered and preserved at `docs/recovered-migrations/20261216011002_revoke_unsafe_authenticated_table_privileges.sql`.

It contains exactly one statement:

```sql
REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.lova_specialty_tools
FROM authenticated;
```

This establishes that the migration:
- targets only `public.lova_specialty_tools`, not all public tables;
- omits `MAINTAIN`;
- does not alter default privileges for `postgres` or `supabase_admin`;
- does not revoke these privileges from `anon`;
- does not change the ACLs of the other affected tables.

The migration ledger was also scanned by splitting stored SQL bodies into semicolon-delimited statements and selecting statements beginning with `GRANT`, `REVOKE`, or `ALTER DEFAULT PRIVILEGES`. The recorded migrations include an initial `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon`, later catalog grants/revokes for `anon`, the one-table authenticated revoke above, and explicit revokes on sensitive internal tables. No later broad `GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated` appears in the recorded migration bodies.

**Root-cause status: partially established, not fully attributed.** The cleanup migration's narrow scope is now proven. The origin of the broad default ACLs and every current explicit table grant is not proven; manual SQL, platform-managed defaults, or earlier baseline behavior remain possible. The ledger does not record every manual dashboard action.

A regression test `scripts/test-recovered-acl-migration.js` pins the recovered historical statement exactly and guards against accidentally describing it as schema-wide or as changing defaults.

Safety remains unchanged: do not replay/edit historical migrations, do not apply the proposed cleanup to production, and do not alter `supabase_admin` defaults without an authorized role and isolated verification.


## Explicit table ACL vs default ACL — refreshed separation (2026-12-24)

A second read-only query separated explicit per-table ACLs (`pg_class.relacl`) from schema-level default ACLs (`pg_default_acl`). This corrects an important counting pitfall: applying `acldefault(...)` to tables whose `relacl` is NULL would synthesize defaults and incorrectly present them as explicit grants on existing tables. The current-table count below uses only non-NULL `relacl`.

### Explicit privileges on existing public tables

The query expands only stored `relacl` entries for the API roles and filters to `TRUNCATE`, `TRIGGER`, `REFERENCES`, and `MAINTAIN`.

| Grantee | Existing tables with at least one listed privilege |
|---|---:|
| anon | 4 |
| authenticated | 18 |
| service_role | 27 |

These are table counts, not counts of individual privilege grants. The four listed privileges are present across the affected entries; not every table/grantee pair necessarily has all four. No grant option was present in the returned rows.

### Default privileges for future public tables

The separate `pg_default_acl` query found all four listed privilege types for each of `anon`, `authenticated`, and `service_role`, under both grantors `postgres` and `supabase_admin`. This is a default-ACL finding, not a claim that every existing table has those privileges.

The current SQL connection can inspect these rows but is not authorized to assume `supabase_admin`; therefore the `supabase_admin` defaults must not be modified using this connection.

### Interpretation and next gate

- Existing explicit grants and future-object defaults are two independent repair surfaces.
- `service_role` is intentionally privileged for server-side operations; it must not be treated like `anon` or `authenticated` in a blanket revoke.
- Any proposed migration must explicitly enumerate API-role targets and preserve required CRUD, owner-gated server functions, catalog reads, project/version triggers, and storage RPC flows.
- The previous draft migration remains a proposal only. No SQL was executed against production in this refresh.
- Before any production change, run the migration against an isolated disposable database with schema/migration history available, then exercise the application regression matrix and compare effective privileges before/after.


## Effective table privilege baseline (read-only, 2026-12-24)

A separate `has_table_privilege` query measured effective privileges over the 27 current public ordinary/partitioned tables. This is distinct from direct ACL-entry counts and is the appropriate before/after comparison for a future migration.

| Role | SELECT | INSERT | UPDATE | DELETE | TRUNCATE | TRIGGER | REFERENCES | MAINTAIN |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| anon | 4 | 2 | 2 | 2 | 2 | 2 | 2 | 4 |
| authenticated | 22 | 18 | 18 | 18 | 17 | 17 | 17 | 18 |
| service_role | 27 | 27 | 27 | 27 | 27 | 27 | 27 | 27 |

Counts are the number of tables on which PostgreSQL reports the role has the named table privilege. They do not mean every row is visible or mutable: RLS policies remain a separate authorization layer, and all 27 public tables currently have RLS enabled.

This snapshot clarifies two earlier count differences:
- `authenticated` has at least one of the four targeted privileges on 18 tables, but effective `TRUNCATE` on 17.
- `anon` has at least one targeted privilege on 4 tables, but effective `TRUNCATE` on 2.

The proposal's expected post-migration invariant is zero effective `TRUNCATE`, `TRIGGER`, `REFERENCES`, or `MAINTAIN` tables for both `anon` and `authenticated`, while the intended SELECT/INSERT/UPDATE/DELETE counts must remain unchanged unless a separately reviewed application requirement justifies a change. `service_role` is excluded from this revoke proposal.

This is a read-only baseline; no grants, RLS policies, rows, or schema objects were modified.


## RLS policy coverage cross-check (read-only, 2026-12-24)

All 27 public tables have RLS enabled. Four tables have no RLS policies:
- `lova_admin_audit_log`
- `lova_admin_memberships`
- `lova_payment_settings`
- `lova_storage_oauth_states`

A separate direct-ACL check found no `anon` or `authenticated` ACL entries on these four tables. They therefore remain service-side tables under the inspected grants; do not add permissive RLS policies merely to make the policy count nonzero.

The other 23 tables have at least one RLS policy. RLS is enabled but not forced on these tables; owner/table-owner and service-role bypass behavior must be considered separately from API-role policy evaluation.

The ACL regression gate must preserve this posture: no new direct API table grants on these four service-only tables, no broad policies added, and all current policy definitions retained unless an independently reviewed requirement changes them.


## Isolated PostgreSQL 17 execution — 2026-12-24

The proposed ACL SQL was executed in a disposable PostgreSQL 17 service container in GitHub Actions (workflow run `51475811109`). The integration job completed successfully. The fixture created `anon`, `authenticated`, and `service_role`, granted the four targeted privileges to the two API roles on an existing fixture table, and established matching unsafe default privileges for `postgres` before executing the exact SQL block from `docs/proposed-migrations/20261224_revoke_unsafe_public_api_table_privileges.sql.md`.

Assertions passed:
- `anon` and `authenticated` no longer have TRUNCATE, TRIGGER, REFERENCES, or MAINTAIN on the existing fixture table.
- SELECT, INSERT, UPDATE, and DELETE remain available to both API roles on that fixture table.
- `service_role` retains its existing TRUNCATE and MAINTAIN privileges.
- A table created after the default-privilege change does not inherit any of the four targeted privileges for `anon` or `authenticated`.

This is a successful execution test of the proposal's PostgreSQL 17 syntax and intended ACL behavior in a disposable fixture. It is not a replay of the full Supabase schema or migration history; it does not test RLS CRUD policies, project/version triggers, Storage RPCs, Supabase platform-owned `supabase_admin` defaults, or application dependencies. Production remains unchanged. The proposal is still draft-only and must not be applied until full-schema isolated testing and owner approval.


### Follow-up CI confirmation — 2026-12-24

After recording the PostgreSQL 17 execution results, the documentation follow-up commit `a612a702c41a698730f2b122c9bdfe82fd5fa921` was validated by GitHub Actions run `51476079926`. Both jobs completed successfully: the existing LOVA baseline suite and the disposable PostgreSQL 17 ACL integration job. This confirms the documentation follow-up did not break the executable checks. The integration result remains fixture-scoped and does not authorize production application.

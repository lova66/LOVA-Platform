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

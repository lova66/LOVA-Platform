# Proposed migration — remove unsafe API table privileges (DRAFT ONLY)

**Do not apply to production yet.** This file is a reviewed SQL proposal, not an applied migration. It must first be tested in an isolated database/branch and reconciled with every application path.

## Why this proposal is narrow

The live catalog shows that all 27 current `public` tables are owned by `postgres`. Explicit unsafe grants on existing tables are also recorded as granted by `postgres`. The current SQL connection is a member of `postgres`, but is **not** a member of `supabase_admin`.

Accordingly, this draft only addresses:
- Existing public tables (current owner/grantor: postgres).
- Future public tables created by postgres.
- Dangerous table privileges for `anon` and `authenticated`: `TRUNCATE`, `TRIGGER`, `REFERENCES`, and PostgreSQL 17 `MAINTAIN`.

It deliberately does not revoke SELECT/INSERT/UPDATE/DELETE, function EXECUTE, sequence privileges, service_role grants, or catalog reads.

## Proposed SQL

```sql
begin;

revoke truncate, trigger, references, maintain
on all tables in schema public
from anon, authenticated;

alter default privileges for role postgres in schema public
revoke truncate, trigger, references, maintain
on tables from anon, authenticated;

do $$
declare
  v_bad_tables text;
begin
  select string_agg(format('%I', c.relname), ', ' order by c.relname)
    into v_bad_tables
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and (
      has_table_privilege('anon', c.oid, 'TRUNCATE')
      or has_table_privilege('anon', c.oid, 'TRIGGER')
      or has_table_privilege('anon', c.oid, 'REFERENCES')
      or has_table_privilege('anon', c.oid, 'MAINTAIN')
      or has_table_privilege('authenticated', c.oid, 'TRUNCATE')
      or has_table_privilege('authenticated', c.oid, 'TRIGGER')
      or has_table_privilege('authenticated', c.oid, 'REFERENCES')
      or has_table_privilege('authenticated', c.oid, 'MAINTAIN')
    );

  if v_bad_tables is not null then
    raise exception 'Unsafe API table privileges remain on: %', v_bad_tables;
  end if;
end $$;

commit;
```

## Important limitation: supabase_admin defaults

The live `pg_default_acl` catalog also contains broad defaults for `supabase_admin`. The current migration connection cannot alter that role's default privileges because `pg_has_role(current_user, 'supabase_admin', 'MEMBER')` is false.

A separate operation by the actual `supabase_admin` role (or an authorized administrator) is required to correct that default ACL. Do not silently skip it or claim the entire default-privilege issue is resolved.

## Mandatory isolated test plan

1. Reproduce current migrations and schema in an isolated Supabase development branch or equivalent disposable database.
2. Apply this proposal only there.
3. Confirm no `anon` or `authenticated` table has the four removed privileges.
4. Confirm public catalog SELECT still works where intended.
5. Confirm authenticated project CRUD continues to work through existing RLS.
6. Confirm storage RPC reservation/completion and project version trigger behavior.
7. Confirm no legitimate app function relies on these removed privileges.
8. Test new-table creation as `postgres` and verify the unsafe defaults do not return.
9. Separately correct and test `supabase_admin` default privileges using an authorized role.
10. Re-run Supabase security/performance advisors and a complete ACL snapshot.

## Current live baseline (read-only)

- 27 public tables inspected; RLS enabled on all 27.
- 17 tables currently grant `authenticated` TRUNCATE.
- `anon` currently has TRUNCATE on `lova_tools` and `university_projects`.
- Explicit unsafe grants on existing tables are granted by `postgres`.
- Both `postgres` and `supabase_admin` have broad default table ACL entries.
- Current SQL role is a member of `postgres`, not `supabase_admin`.

## Safety

No production SQL from this proposal has been executed. No privilege, policy, row, function, or schema object was changed while preparing this draft.

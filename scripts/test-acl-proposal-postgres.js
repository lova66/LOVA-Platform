const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const env = process.env;
for (const key of ['PGHOST', 'PGPORT', 'PGUSER', 'PGDATABASE']) assert(env[key], 'Missing ' + key);
const psql = (sql) => execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', sql], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const fixture = `
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
CREATE TABLE public.acl_existing_fixture (id integer primary key);
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.acl_existing_fixture TO anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.acl_existing_fixture TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES TO anon, authenticated;
`;
psql(fixture);
const proposal = fs.readFileSync('docs/proposed-migrations/20261224_revoke_unsafe_public_api_table_privileges.sql.md', 'utf8');
const start = proposal.indexOf('```sql');
assert(start >= 0, 'Could not find proposed SQL block');
const bodyStart = proposal.indexOf('\n', start) + 1;
const end = proposal.indexOf('```', bodyStart);
assert(end > bodyStart, 'Could not find end of proposed SQL block');
psql(proposal.slice(bodyStart, end));

const verify = `
DO $$ DECLARE p text; BEGIN
 FOREACH p IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
  IF has_table_privilege('anon','public.acl_existing_fixture',p) OR has_table_privilege('authenticated','public.acl_existing_fixture',p) THEN RAISE EXCEPTION 'Unsafe privilege % remains on existing fixture', p; END IF;
 END LOOP;
 FOREACH p IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
  IF NOT has_table_privilege('anon','public.acl_existing_fixture',p) OR NOT has_table_privilege('authenticated','public.acl_existing_fixture',p) THEN RAISE EXCEPTION 'Expected CRUD privilege % was lost', p; END IF;
 END LOOP;
 IF NOT has_table_privilege('service_role','public.acl_existing_fixture','TRUNCATE') OR NOT has_table_privilege('service_role','public.acl_existing_fixture','MAINTAIN') THEN RAISE EXCEPTION 'service_role privileges were unexpectedly changed'; END IF;
END $$;
CREATE TABLE public.acl_future_fixture (id integer);
DO $$ DECLARE p text; BEGIN
 FOREACH p IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
  IF has_table_privilege('anon','public.acl_future_fixture',p) OR has_table_privilege('authenticated','public.acl_future_fixture',p) THEN RAISE EXCEPTION 'Unsafe default privilege % leaked to a future table', p; END IF;
 END LOOP;
END $$;
SELECT 'PASS: PostgreSQL 17 applied ACL proposal; unsafe existing/future API grants removed, CRUD retained, service_role unchanged.';
`;
process.stdout.write(psql(verify));

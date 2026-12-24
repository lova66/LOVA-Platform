const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const env = process.env;
for (const key of ['PGHOST', 'PGPORT', 'PGUSER', 'PGDATABASE']) assert(env[key], 'Missing ' + key);
const psql = (sql) => execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', sql], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

psql(`
DROP TABLE IF EXISTS public.lova_projects_local_id_fixture;
CREATE TABLE public.lova_projects_local_id_fixture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  workspace_state jsonb NOT NULL,
  status text NOT NULL DEFAULT 'active'
);
INSERT INTO public.lova_projects_local_id_fixture (user_id,workspace_state) VALUES
 ('00000000-0000-4000-8000-000000000001', '{"version":2,"local_project_id":"local-a","project":{"id":"local-a","drawing":"legacy-string"}}'::jsonb),
 ('00000000-0000-4000-8000-000000000001', '{"version":2,"local_project_id":"local-b","project":{"id":"local-b"}}'::jsonb),
 ('00000000-0000-4000-8000-000000000001', '{"version":1,"project":{"name":"legacy without local id"}}'::jsonb);
`);

const proposal = `
CREATE UNIQUE INDEX lova_projects_user_local_project_id_uidx
ON public.lova_projects_local_id_fixture (user_id, (workspace_state ->> 'local_project_id'))
WHERE jsonb_typeof(workspace_state -> 'local_project_id') = 'string'
  AND length(btrim(workspace_state ->> 'local_project_id')) > 0;
`;
psql(proposal);

psql(`
DO $$ BEGIN
  BEGIN
    INSERT INTO public.lova_projects_local_id_fixture (user_id,workspace_state)
    VALUES ('00000000-0000-4000-8000-000000000001', '{"version":3,"local_project_id":"local-a","project":{"id":"local-a"}}'::jsonb);
    RAISE EXCEPTION 'duplicate local project ID was unexpectedly accepted';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  INSERT INTO public.lova_projects_local_id_fixture (user_id,workspace_state)
  VALUES ('00000000-0000-4000-8000-000000000002', '{"version":3,"local_project_id":"local-a","project":{"id":"local-a"}}'::jsonb);
  INSERT INTO public.lova_projects_local_id_fixture (user_id,workspace_state)
  VALUES ('00000000-0000-4000-8000-000000000001', '{"version":3,"local_project_id":"   ","project":{"id":"   "}}'::jsonb);
  IF (SELECT count(*) FROM public.lova_projects_local_id_fixture) <> 5 THEN
    RAISE EXCEPTION 'unexpected fixture row count after uniqueness checks';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public'
      AND tablename='lova_projects_local_id_fixture'
      AND indexname='lova_projects_user_local_project_id_uidx'
      AND indexdef ILIKE 'CREATE UNIQUE INDEX%'
  ) THEN
    RAISE EXCEPTION 'unique local project index was not created';
  END IF;
END $$;
SELECT 'PASS: local project ID uniqueness is scoped per user; legacy rows without a valid local ID remain compatible.';
`);
process.stdout.write('PASS: PostgreSQL 17 project local-ID index fixture checks completed.\\n');

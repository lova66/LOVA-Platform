const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const env = process.env;
for (const key of ['PGHOST', 'PGPORT', 'PGUSER', 'PGDATABASE']) assert(env[key], 'Missing ' + key);
const psql = sql => execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', sql], {
  env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
});

psql(\`
DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth, public TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

CREATE TABLE public.lova_specializations_fixture (slug text PRIMARY KEY, is_active boolean NOT NULL DEFAULT true);
INSERT INTO public.lova_specializations_fixture VALUES ('architecture',true);
CREATE TABLE public.storage_quotas_fixture (plan text PRIMARY KEY,max_projects integer NOT NULL);
CREATE TABLE public.storage_accounts_fixture (user_id uuid PRIMARY KEY,plan text NOT NULL REFERENCES public.storage_quotas_fixture(plan));
INSERT INTO public.storage_quotas_fixture VALUES ('free',2);
INSERT INTO auth.users VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
INSERT INTO public.storage_accounts_fixture VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','free'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','free');
GRANT SELECT ON public.storage_accounts_fixture, public.storage_quotas_fixture TO authenticated;

CREATE OR REPLACE FUNCTION public.is_lova_owner_aal2() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE OR REPLACE FUNCTION public.is_lova_owner() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;

CREATE TABLE public.lova_projects_fixture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  specialization_slug text REFERENCES public.lova_specializations_fixture(slug) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  creation_mode text NOT NULL DEFAULT 'professional' CHECK (creation_mode IN ('automatic','professional')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived','deleted')),
  workspace_state jsonb NOT NULL DEFAULT '{"version":1,"layers":[],"elements":[]}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.lova_project_versions_fixture (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.lova_projects_fixture(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_no integer NOT NULL CHECK (version_no > 0),
  project_name text NOT NULL,
  workspace_state jsonb NOT NULL,
  source_updated_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id,version_no)
);

CREATE OR REPLACE FUNCTION public.enforce_lova_project_limit_fixture()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public','pg_temp'
AS $$
DECLARE v_limit integer; v_count integer; v_user_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF new.user_id <> auth.uid() AND NOT public.is_lova_owner() THEN RAISE EXCEPTION 'project_owner_mismatch'; END IF;
  IF tg_op = 'UPDATE' THEN
    IF old.status <> 'deleted' OR new.status = 'deleted' THEN RETURN new; END IF;
  END IF;
  v_user_id := new.user_id;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text,0));
  SELECT q.max_projects INTO v_limit FROM public.storage_accounts_fixture a
    JOIN public.storage_quotas_fixture q ON q.plan=a.plan WHERE a.user_id=v_user_id;
  IF v_limit IS NULL THEN v_limit := 2; END IF;
  SELECT count(*)::integer INTO v_count FROM public.lova_projects_fixture p
    WHERE p.user_id=v_user_id AND p.status <> 'deleted';
  IF v_count >= v_limit THEN RAISE EXCEPTION 'project_limit_reached'; END IF;
  RETURN new;
END $$;

CREATE OR REPLACE FUNCTION public.capture_lova_project_version_fixture()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $$
DECLARE v_version integer;
BEGIN
  IF old.workspace_state IS NOT DISTINCT FROM new.workspace_state THEN RETURN new; END IF;
  IF coalesce(old.workspace_state->>'pending','false')='true'
     OR (old.workspace_state->>'version'='2' AND NOT (old.workspace_state ? 'project')) THEN RETURN new; END IF;
  SELECT coalesce(max(version_no),0)+1 INTO v_version FROM public.lova_project_versions_fixture WHERE project_id=old.id;
  INSERT INTO public.lova_project_versions_fixture
    (project_id,user_id,version_no,project_name,workspace_state,source_updated_at)
  VALUES (old.id,old.user_id,v_version,old.name,old.workspace_state,old.updated_at);
  DELETE FROM public.lova_project_versions_fixture WHERE project_id=old.id AND id NOT IN (
    SELECT id FROM public.lova_project_versions_fixture WHERE project_id=old.id ORDER BY version_no DESC LIMIT 20
  );
  RETURN new;
END $$;
CREATE OR REPLACE FUNCTION public.lova_project_touch_fixture()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$ BEGIN new.updated_at=now(); RETURN new; END $$;

CREATE TRIGGER projects_limit_fixture BEFORE INSERT OR UPDATE OF status ON public.lova_projects_fixture
FOR EACH ROW EXECUTE FUNCTION public.enforce_lova_project_limit_fixture();
CREATE TRIGGER projects_versions_fixture BEFORE UPDATE OF workspace_state ON public.lova_projects_fixture
FOR EACH ROW WHEN (old.workspace_state IS DISTINCT FROM new.workspace_state)
EXECUTE FUNCTION public.capture_lova_project_version_fixture();
CREATE TRIGGER projects_touch_fixture BEFORE UPDATE ON public.lova_projects_fixture
FOR EACH ROW EXECUTE FUNCTION public.lova_project_touch_fixture();

ALTER TABLE public.lova_projects_fixture ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lova_project_versions_fixture ENABLE ROW LEVEL SECURITY;
CREATE POLICY projects_select_own_fixture ON public.lova_projects_fixture FOR SELECT TO authenticated
USING (user_id=auth.uid() OR is_lova_owner_aal2());
CREATE POLICY projects_insert_own_fixture ON public.lova_projects_fixture FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
CREATE POLICY projects_update_own_fixture ON public.lova_projects_fixture FOR UPDATE TO authenticated
USING (user_id=auth.uid() OR is_lova_owner_aal2()) WITH CHECK (user_id=auth.uid() OR is_lova_owner_aal2());
CREATE POLICY projects_delete_own_fixture ON public.lova_projects_fixture FOR DELETE TO authenticated
USING (user_id=auth.uid() OR is_lova_owner_aal2());
CREATE POLICY versions_select_own_fixture ON public.lova_project_versions_fixture FOR SELECT TO authenticated
USING (user_id=auth.uid());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lova_projects_fixture TO authenticated;
GRANT SELECT ON public.lova_project_versions_fixture TO authenticated;
CREATE UNIQUE INDEX projects_fixture_local_id_uidx
ON public.lova_projects_fixture (user_id,(workspace_state->>'local_project_id'))
WHERE jsonb_typeof(workspace_state->'local_project_id')='string'
  AND length(btrim(workspace_state->>'local_project_id'))>0;
\`);

psql(\`
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
INSERT INTO public.lova_projects_fixture (id,user_id,specialization_slug,name,workspace_state)
VALUES ('00000000-0000-4000-8000-000000000001','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
'architecture','Project A','{"version":3,"local_project_id":"local-a","project":{"name":"Project A"}}');

DO $$
DECLARE n integer; old_ts timestamptz;
BEGIN
  IF (SELECT count(*) FROM public.lova_projects_fixture) <> 1 THEN RAISE EXCEPTION 'owner must see own project'; END IF;
  SELECT updated_at INTO old_ts FROM public.lova_projects_fixture WHERE id='00000000-0000-4000-8000-000000000001';
  UPDATE public.lova_projects_fixture SET workspace_state='{"version":3,"local_project_id":"local-a","project":{"name":"Project A revised"}}'
    WHERE id='00000000-0000-4000-8000-000000000001' AND user_id=auth.uid() AND updated_at=old_ts;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'current timestamp update must succeed'; END IF;
  IF (SELECT count(*) FROM public.lova_project_versions_fixture WHERE project_id='00000000-0000-4000-8000-000000000001') <> 1
    THEN RAISE EXCEPTION 'workspace update must create prior-state version'; END IF;
  UPDATE public.lova_projects_fixture SET name='stale write'
    WHERE id='00000000-0000-4000-8000-000000000001' AND user_id=auth.uid() AND updated_at='2000-01-01T00:00:00Z';
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'stale timestamp update must affect zero rows'; END IF;
  IF has_table_privilege('authenticated','public.lova_project_versions_fixture','INSERT')
    THEN RAISE EXCEPTION 'authenticated user must not insert version rows directly'; END IF;
END $$;

INSERT INTO public.lova_projects_fixture (id,user_id,name,status,workspace_state)
VALUES ('00000000-0000-4000-8000-000000000002','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Project B','active',
'{"version":3,"local_project_id":"local-b","project":{"name":"Project B"}}');

DO $$
BEGIN
  BEGIN
    INSERT INTO public.lova_projects_fixture (user_id,name,workspace_state)
    VALUES (auth.uid(),'Project C','{"version":3,"local_project_id":"local-c","project":{"name":"Project C"}}');
    RAISE EXCEPTION 'project quota unexpectedly allowed third live project';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'project_limit_reached' THEN RAISE; END IF;
  END;
END $$;

UPDATE public.lova_projects_fixture SET status='archived'
WHERE id='00000000-0000-4000-8000-000000000002' AND user_id=auth.uid();
DO $$
BEGIN
  BEGIN
    INSERT INTO public.lova_projects_fixture (user_id,name,workspace_state)
    VALUES (auth.uid(),'Project C','{"version":3,"local_project_id":"local-c","project":{"name":"Project C"}}');
    RAISE EXCEPTION 'archived project must count toward quota';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'project_limit_reached' THEN RAISE; END IF;
  END;
END $$;

UPDATE public.lova_projects_fixture SET status='deleted'
WHERE id='00000000-0000-4000-8000-000000000002' AND user_id=auth.uid();
INSERT INTO public.lova_projects_fixture (user_id,name,workspace_state)
VALUES (auth.uid(),'Project C','{"version":3,"local_project_id":"local-c","project":{"name":"Project C"}}');

SELECT set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',false);
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.lova_projects_fixture;
  IF n <> 0 THEN RAISE EXCEPTION 'second user must not see first user projects'; END IF;
  UPDATE public.lova_projects_fixture SET name='cross-user write' WHERE id='00000000-0000-4000-8000-000000000001';
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'second user must not update first user project'; END IF;
  BEGIN
    INSERT INTO public.lova_projects_fixture (user_id,name,workspace_state)
    VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','forged owner',
    '{"version":3,"local_project_id":"forged","project":{}}');
    RAISE EXCEPTION 'forged owner insert unexpectedly succeeded';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM <> 'project_owner_mismatch' THEN RAISE; END IF;
  END;
END $$;

INSERT INTO public.lova_projects_fixture (user_id,name,workspace_state)
VALUES (auth.uid(),'User B project','{"version":3,"local_project_id":"local-a","project":{"name":"User B project"}}');
DO $$
BEGIN
  IF (SELECT count(*) FROM public.lova_projects_fixture) <> 1
    THEN RAISE EXCEPTION 'per-user local ID uniqueness must allow another user to reuse local ID'; END IF;
  IF has_table_privilege('authenticated','public.lova_project_versions_fixture','INSERT')
    THEN RAISE EXCEPTION 'version table must remain read-only to authenticated clients'; END IF;
END $$;
RESET ROLE;
SELECT 'PASS: project RLS ownership, server-derived user identity guard, optimistic concurrency, trigger-owned version history, quota behavior, soft delete, and per-user local-ID uniqueness.';
\`);

process.stdout.write('PASS: PostgreSQL 17 project RLS and lifecycle fixture checks completed.\\n');

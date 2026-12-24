const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const env = process.env;
for (const key of ['PGHOST', 'PGPORT', 'PGUSER', 'PGDATABASE']) assert(env[key], 'Missing ' + key);
const psql = (sql) => execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-At', '-c', sql], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const migration = 'supabase/proposals/20261225_storage_folder_same_account_parent.sql';
const runMigration = () => execFileSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-f', migration], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

try {
  psql(`
    DROP TABLE IF EXISTS public.storage_folders CASCADE;
    DROP TABLE IF EXISTS public.storage_accounts CASCADE;
    CREATE TABLE public.storage_accounts (id uuid PRIMARY KEY);
    CREATE TABLE public.storage_folders (
      id uuid PRIMARY KEY,
      account_id uuid NOT NULL,
      parent_id uuid NULL,
      name text NOT NULL,
      CONSTRAINT storage_folders_parent_id_fkey
        FOREIGN KEY (parent_id) REFERENCES public.storage_folders(id) ON DELETE CASCADE
    );
    INSERT INTO public.storage_accounts(id) VALUES
      ('00000000-0000-4000-8000-000000000001'),
      ('00000000-0000-4000-8000-000000000002');
    INSERT INTO public.storage_folders(id,account_id,parent_id,name) VALUES
      ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',NULL,'Account A parent'),
      ('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Account A child'),
      ('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Legacy cross-account child');
  `);

  let blocked = false;
  try { runMigration(); } catch (_) { blocked = true; }
  assert.equal(blocked, true, 'Migration preflight must fail while a cross-account parent reference exists.');
  assert.equal(psql("SELECT count(*) FROM public.storage_folders WHERE id='10000000-0000-4000-8000-000000000003'").trim(), '1', 'Failed preflight must preserve the legacy row.');
  assert.equal(psql("SELECT count(*) FROM pg_constraint WHERE conrelid='public.storage_folders'::regclass AND conname='storage_folders_parent_id_fkey'").trim(), '1', 'Failed preflight must preserve the old FK.');

  psql("DELETE FROM public.storage_folders WHERE id='10000000-0000-4000-8000-000000000003'");
  runMigration();

  psql(`
    DO $$
    BEGIN
      INSERT INTO public.storage_folders(id,account_id,parent_id,name)
      VALUES ('10000000-0000-4000-8000-000000000004',
        '00000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001','Valid same-account child');

      BEGIN
        INSERT INTO public.storage_folders(id,account_id,parent_id,name)
        VALUES ('10000000-0000-4000-8000-000000000005',
          '00000000-0000-4000-8000-000000000002',
          '10000000-0000-4000-8000-000000000001','Invalid cross-account child');
        RAISE EXCEPTION 'cross-account parent reference was unexpectedly accepted';
      EXCEPTION WHEN foreign_key_violation THEN
        NULL;
      END;

      BEGIN
        INSERT INTO public.storage_folders(id,account_id,parent_id,name)
        VALUES ('10000000-0000-4000-8000-000000000006',
          '00000000-0000-4000-8000-000000000001',
          '10000000-0000-4000-8000-000000000006','Invalid self-parent');
        RAISE EXCEPTION 'self-parent reference was unexpectedly accepted';
      EXCEPTION WHEN check_violation THEN
        NULL;
      END;
    END $$;
  `);

  assert.equal(psql("SELECT count(*) FROM public.storage_folders child JOIN public.storage_folders parent ON parent.id=child.parent_id WHERE child.account_id<>parent.account_id").trim(), '0');
  assert.equal(psql("SELECT count(*) FROM pg_constraint WHERE conrelid='public.storage_folders'::regclass AND conname='storage_folders_parent_same_account_fkey' AND contype='f'").trim(), '1');
  assert.equal(psql("SELECT count(*) FROM pg_constraint WHERE conrelid='public.storage_folders'::regclass AND conname='storage_folders_parent_not_self_check' AND contype='c'").trim(), '1');

  psql("DELETE FROM public.storage_folders WHERE id='10000000-0000-4000-8000-000000000001'");
  assert.equal(psql("SELECT count(*) FROM public.storage_folders WHERE id IN ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000004')").trim(), '0', 'Deleting a parent must cascade to its same-account children.');

  console.log('PASS: folder-parent proposal fails closed on legacy cross-account rows, then enforces same-account hierarchy and rejects self-parenting in PostgreSQL 17.');
} finally {
  psql('DROP TABLE IF EXISTS public.storage_folders CASCADE; DROP TABLE IF EXISTS public.storage_accounts CASCADE;');
}

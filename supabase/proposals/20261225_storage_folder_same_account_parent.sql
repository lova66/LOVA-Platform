-- PROPOSAL ONLY. Do not apply to production without explicit approval.
-- Enforces that a folder's parent belongs to the same storage account.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.storage_folders child
    JOIN public.storage_folders parent ON parent.id = child.parent_id
    WHERE child.account_id <> parent.account_id
  ) THEN
    RAISE EXCEPTION 'storage_folder_parent_cross_account_rows_exist';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.storage_folders
    WHERE parent_id = id
  ) THEN
    RAISE EXCEPTION 'storage_folder_self_parent_rows_exist';
  END IF;
END
$$;

ALTER TABLE public.storage_folders
  ADD CONSTRAINT storage_folders_account_id_id_key
  UNIQUE (account_id, id);

ALTER TABLE public.storage_folders
  DROP CONSTRAINT storage_folders_parent_id_fkey;

ALTER TABLE public.storage_folders
  ADD CONSTRAINT storage_folders_parent_same_account_fkey
  FOREIGN KEY (account_id, parent_id)
  REFERENCES public.storage_folders (account_id, id)
  ON DELETE CASCADE;

ALTER TABLE public.storage_folders
  ADD CONSTRAINT storage_folders_parent_not_self_check
  CHECK (parent_id IS NULL OR parent_id <> id);

COMMIT;

-- Recovered verbatim from Supabase migration history:
-- version: 20261216011002
-- name: revoke_unsafe_authenticated_table_privileges
-- Scope: this historical migration contains exactly one SQL statement.

REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.lova_specialty_tools
FROM authenticated;

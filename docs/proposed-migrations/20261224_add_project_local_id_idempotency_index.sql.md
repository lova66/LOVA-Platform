# Proposal — unique per-user local project identity

**Status: draft only. Do not apply to production without owner approval and full-schema validation.**

## Why

The current full-workspace JSONB wrapper stores \`local_project_id\` inside \`workspace_state\`. The current \`lova_projects\` indexes cover the remote UUID primary key, specialization slug, and \`(user_id, updated_at)\`; there is no unique constraint preventing the same user from creating duplicate remote rows for the same local project ID after a retry.

A read-only check of the two existing project rows found:
- both have a non-empty local project ID in wrapper version 2;
- there are no duplicate \`(user_id, local_project_id)\` groups;
- the existing index set has no equivalent unique local-ID index.

## Proposed SQL

\`\`\`sql
CREATE UNIQUE INDEX lova_projects_user_local_project_id_uidx
ON public.lova_projects (user_id, (workspace_state ->> 'local_project_id'))
WHERE jsonb_typeof(workspace_state -> 'local_project_id') = 'string'
  AND length(btrim(workspace_state ->> 'local_project_id')) > 0;
\`\`\`

## Intended behavior

- Enforces one remote project per authenticated user and local project ID.
- Allows different users to use the same local ID without collision.
- Leaves older rows without a local ID outside the partial index.
- Does not change row ownership, RLS, triggers, project content, or version history.
- Enables a future create endpoint to recover from a duplicate-create retry by selecting the existing row for the same verified user and local ID after a unique conflict.
- Does not by itself implement idempotency; the API must verify the returned row's owner and local ID before treating it as the original request result.

## Required safeguards

- Check for duplicate \`(user_id, workspace_state->>'local_project_id')\` groups before applying.
- Validate that new project writes always use wrapper version 3 and a non-empty local ID.
- Test full schema/migration replay, existing v2 data, quota trigger, version trigger, RLS, and create retry behavior in an isolated Supabase-compatible PostgreSQL environment.
- Do not use client-supplied \`user_id\` or \`remoteId\` for ownership or canonical row identity.
- Do not alter or backfill the two existing project rows as part of this index proposal.

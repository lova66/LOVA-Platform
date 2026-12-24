# Phase 1 — Frontend project serialization compatibility

**Status:** Source inspection only; proposed serialization contract, not yet enabled against Supabase.

## 1. Current local project shape

The current `app.js` project serializer builds a local project record with:
- `name`
- `specialty`
- `program`
- `items` (from the current workspace drawing/item state)
- `zoom`
- `savedAt` (ISO timestamp)

The project collection is stored under `lova-projects-v1`; the active-project compatibility snapshot is stored separately under `lova-project-v1`.

The local repository is keyed by a browser-generated project ID. The current record does not contain the database's canonical `user_id`, UUID project ID, `specialization_slug`, `workspace_state`, or server timestamps.

## 2. Database shape is not a direct drop-in

The remote `lova_projects` table has separate columns for `name`, `description`, `specialization_slug`, `creation_mode`, `status`, and `workspace_state` JSONB. Its default workspace JSON has `version`, `layers`, and `elements`.

Therefore a direct JSON copy from the local project object into `workspace_state` would not preserve the current shape expected by the local UI. A conversion layer is required.

## 3. Candidate lossless envelope

A candidate envelope for compatibility is:

```json
{
  "version": 2,
  "project": {
    "name": "Project name",
    "specialty": "Specialty display name",
    "program": "Program display name",
    "items": [],
    "zoom": 1,
    "savedAt": "ISO-8601 timestamp"
  }
}
```

This shape is suggested by the existing database version-trigger logic, which explicitly recognizes a version-2 state containing a `project` member and skips incomplete version-2 placeholders that do not contain it.

**This is a candidate only.** Before enabling it, inspect every workspace consumer and migration history to verify that no other code expects `layers`/`elements` at the root or a different version-2 payload. Do not write it to live project rows until round-trip tests pass.

## 4. Required pure adapter behavior

Implement pure functions before any network calls:
- `toRemoteWorkspace(localProject)`: validates and wraps a local project without dropping unknown item fields.
- `fromRemoteWorkspace(workspaceState)`: validates the envelope and returns the local project shape.
- `canonicalProjectJson(project)`: stable key ordering for deterministic comparison, preserving array order.
- `validateProjectRecord(record)`: checks project name length, specialization slug mapping, JSON serializability, and supported workspace version.

Round-trip invariant:
`fromRemoteWorkspace(toRemoteWorkspace(localProject))` must deep-equal the normalized local project, including every item field and embedded asset payload.

Unknown versions must fail closed with an export/recovery path; never silently replace the project with an empty workspace.

## 5. IDs and migration

- Keep local browser IDs distinct from remote UUIDs; use an explicit mapping only after remote create succeeds.
- Do not silently upload all local projects on sign-in.
- User must explicitly choose each local project to copy.
- Retain the local copy until remote save, read-back, and canonical equality all succeed.
- Handle server-side `project_limit_reached` as a normal user-facing quota response.

## 6. Tests required before enabling remote save

- Round-trip empty, typical, and large projects.
- Preserve unknown item fields and embedded data URLs.
- Preserve Unicode names, RTL text, and specialty/program display names.
- Reject malformed JSON, unsupported versions, oversized payloads, and invalid names.
- Confirm stable canonical serialization independent of object key insertion order.
- Verify a remote update creates exactly one prior-state version when workspace content changes.
- Verify unchanged workspace content creates no extra version.
- Verify failed remote writes leave local project bytes unchanged.

## 7. Explicitly not done

No production serializer code changed, no remote writes, no local data migration, and no deployment. This document defines a testable compatibility boundary for a later isolated implementation.

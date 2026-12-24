# Phase 1 — local project serialization and cloud adapter contract

**Status: local JSON import preservation and versioned transport adapter implemented with regression coverage. No cloud sync or remote persistence enabled.**

## Current local persistence contract (verified in `app.js`)

- Collection key: `lova-projects-v1`, JSON object keyed by generated project ID.
- Legacy/current-project fallback key: `lova-project-v1`, a single project object.
- Project IDs are generated as `p` + base-36 timestamp + random suffix.
- Project object fields emitted by `currentProject()`:
  - `name`: trimmed string, fallback `مشروع دون اسم`.
  - `specialty`: selected specialty display value.
  - `program`: selected program display value.
  - `items`: deep clone of workspace items.
  - `zoom`: current numeric zoom.
  - `savedAt`: ISO timestamp.
- `saveProject()` writes the collection and also writes the selected project to the legacy single-project key.
- `openProject(id)` restores `items`, `zoom`, `name`, `specialty`, and `program`.
- JSON export emits `currentProject()`.
- JSON import now delegates to `project-serialization.js`, which validates and normalizes shared geometry/display fields while retaining all other JSON-compatible item fields and nested program metadata. Regression tests cover CAD, QGIS, raster/interior, and unknown nested extensions.

## Lossless adapter requirements

A future cloud adapter must preserve all fields and unknown extension properties; it must not reduce project items to the base geometry fields.

Minimum project envelope:

```json
{
  "schemaVersion": 1,
  "name": "string",
  "specialty": "string",
  "program": "string",
  "items": [],
  "zoom": 1,
  "savedAt": "ISO-8601",
  "extensions": {}
}
```

The envelope above is implemented by `toTransportEnvelope` and `fromTransportEnvelope` in `project-serialization.js`. It is additive and does not change the existing local storage keys or local project shape. The adapter is currently a pure local serializer; it has not been connected to the remote `lova_projects.workspace_state` JSONB column.

## Domain extension preservation

The workspace contains program-specific item shapes. Existing test code already exercises or references examples including:

- `cad` metadata on architecture FreeCAD items (shape, area, perimeter).
- `qgis.geometry` and `qgis.properties` on GIS feature items.
- `points` and other geometry extensions used by specialized drawing suites.
- `kind` namespaces such as `interior-*`, `qgis-feature`, `scad-*`, and specialty-specific item kinds.

These examples show why generic base-field reconstruction is not a safe cloud serialization strategy. Preserve arbitrary JSON-safe nested fields without interpreting or renaming them.

## Compatibility and conflict rules

1. Existing `lova-projects-v1` and `lova-project-v1` values remain readable.
2. A migration to a versioned transport envelope must be additive; do not overwrite or delete the original local record during initial sync.
3. Unknown `schemaVersion` values must be rejected safely or retained as opaque payloads; never silently coerce them.
4. Unknown item properties must round-trip unchanged.
5. Numeric geometry must retain its exact JSON number value; no unit conversion or coordinate rounding.
6. `zoom` must be finite and within the current UI-supported range when restoring to the UI; do not mutate the stored raw value just because the renderer clamps it.
7. Timestamps must be retained as strings; do not replace original `savedAt` during upload/download.
8. Cloud IDs and local IDs must be mapped separately. Do not replace the local key with a remote UUID.
9. Deleting a cloud copy must not silently delete the local copy. Explicit delete/sync state is needed.
10. No last-write-wins policy until the product's conflict UX is approved. Version snapshots in `lova_project_versions` are previous-state snapshots (latest 20) and are not collaborative merge history.

## Required tests before enabling cloud sync

### Local round trip
- Save -> read collection -> open -> export JSON -> import -> save -> compare deep JSON.
- Verify legacy single-project fallback when collection key is absent.
- Verify two projects do not overwrite each other.
- Verify opening one project does not mutate another project's stored JSON.
- Verify deleted cloud copy leaves local collection untouched.

### Specialty extensions
- Round-trip FreeCAD `cad` fields.
- Round-trip QGIS nested geometry/properties.
- Round-trip arbitrary unknown nested metadata on an item.
- Round-trip empty projects and projects with large item arrays.
- Reject invalid base geometry without dropping a valid existing local project.

### Remote mapping
- Map the entire project object to/from `workspace_state` without field loss.
- Confirm `user_id` and `specialization_slug` are server-authoritative and not trusted from a client payload.
- Preserve project identity and owner scoping.
- Test quota enforcement and concurrent updates in an isolated database.
- Test version snapshot trigger and restore behavior without direct client writes to `lova_project_versions`.

## Explicit non-goals in this phase

- No Supabase client added to the browser.
- No Auth, upload, or sync UI enabled.
- No new project API route invented.
- No changes to the current local save/open/import/export behavior.
- No claim that cloud persistence is live.


## Phase 1 implementation update — local JSON import

A first implementation of the lossless import boundary is now present on `phase-1/engineering-baseline`:

- `project-serialization.js` exposes `window.LOVA_PROJECT_SERIALIZATION.importProject`.
- `app.js` uses that helper for JSON project import instead of rebuilding each item from only `x,y,w,h,name,color,kind`.
- Item records are shallow-copied before the shared geometry/display fields are normalized. This preserves JSON-compatible program-specific fields and nested extensions such as `cad`, `qgis`, `landscape`, `interior`, `bim`, `ifc`, `raster`, and future metadata.
- Numeric geometry bounds, positive width/height, item-name length, item count, color syntax, and kind syntax remain validated. Invalid geometry is rejected; invalid color/kind fall back to the existing safe defaults.
- Project specialty, program, name, and zoom are normalized by the helper.
- `index.html` loads the helper before `app.js`; service worker cache is bumped to `lova-static-v61` and includes the helper.

### Regression coverage added

`scripts/check.js` tests local import preservation and the versioned transport adapter:
- CAD metadata including area/perimeter/units;
- QGIS polygon coordinates and feature properties;
- interior raster data and nested layer metadata;
- unknown nested extension properties;
- normalization of shared numeric geometry and retention of a valid user-selected color;
- zoom/specialty/program retention;
- rejection of invalid geometry and overlong names.

This is a local JSON import fix only. It does not yet implement a versioned transport envelope, cloud persistence, migration of old local records, or cross-device synchronization. Existing local storage keys and save/open/delete behavior remain unchanged.


### Versioned envelope implementation — 2026-12-24

The serializer now exposes three pure functions:

- `importProject(data, fallbackName, fallbackColor)`: validates imported workspace geometry and preserves JSON-compatible program-specific item metadata.
- `toTransportEnvelope(project)`: produces schema version 1 with the project name, specialty, program, items, zoom, savedAt and extension namespaces. Unknown top-level project properties are retained in `extensions.topLevel`; a pre-existing project-level `extensions` field is preserved separately in `extensions.project`. Non-JSON payloads, invalid required fields and non-finite zoom are rejected.
- `fromTransportEnvelope(envelope)`: rejects unknown schema versions and extension keys that shadow reserved fields, then reconstructs the local project shape and restores extension properties.

Regression tests now cover exact savedAt retention, unknown top-level and nested extension round trips, empty projects, unsupported schema versions, non-finite zoom, reserved-field collisions, and non-JSON payload rejection.

This is still not a Supabase adapter. No remote writes, authentication, user ID, specialization slug, version table, conflict policy, or cloud deletion behavior is implemented. Server-authoritative ownership fields must be supplied by the authenticated backend, never trusted from the browser payload.


## Verified database mapping and legacy workspace wrapper — 2026-12-24

A read-only inspection of the existing Supabase schema and current `lova_projects.workspace_state` records found that the database workspace shape is not the lightweight project JSON envelope above.

### Verified table mapping

The existing `public.lova_projects` row contains:

- `id`: server-generated UUID (remote project identity).
- `user_id`: authenticated owner UUID; this is server/RLS authoritative and must never be accepted from the browser as an ownership decision.
- `specialization_slug`: nullable FK to `lova_specializations.slug`.
- `name`: required text, 1–120 characters.
- `description`: required text, default empty.
- `creation_mode`: only `automatic` or `professional`.
- `status`: only `active`, `archived`, or `deleted`.
- `workspace_state`: required JSONB, currently with a default legacy shape.
- `created_at` and `updated_at`: server timestamps.

The project table has an owner quota trigger and a BEFORE UPDATE version-capture trigger. Version rows are private snapshots; clients must not write `lova_project_versions` directly. Updates also touch `updated_at`.

### Existing remote workspace format (read-only observation)

The two existing project rows inspected use this JSONB wrapper:

```json
{
  "version": 2,
  "local_project_id": "local-project-id",
  "project": {
    "id": "local-project-id",
    "name": "…",
    "specialty": "…",
    "drawing": "…",
    "decor3d": {},
    "tasks": [],
    "notes": "…",
    "cloudAssetCache": {},
    "remoteId": "…",
    "remoteSyncedAt": "…",
    "remoteSyncedLocalUpdatedAt": "…"
  }
}
```

The observed `drawing` value is a JSON string, not an object. The project object has full-workspace fields such as `decor3d`, `tasks`, `notes`, and `cloudAssetCache`; it does not use the simple `items` array contract as its root shape. The local project ID in the wrapper matches the nested project ID in the inspected rows. Values above are illustrative field names only; the actual project content is not reproduced here.

**Compatibility rule:** do not parse, normalize, rename, or drop unknown workspace fields. In particular, do not JSON-parse `drawing` merely because its contents look like JSON. Treat `remoteId` and sync timestamps inside the project object as opaque legacy metadata, not as authorization or canonical remote identity.

### New adapter boundary

`project-serialization.js` now has a separate full-workspace adapter:

- `fromWorkspaceState(state)` reads wrapper versions 2 and 3, validates the wrapper and JSON safety, returns the full project object, and preserves unknown wrapper-level fields.
- `toWorkspaceState(project, localProjectId, wrapperExtensions)` creates wrapper version 3, preserves the full JSON-safe project object, keeps the local ID separate from the remote database UUID, and rejects an ID mismatch.
- The lightweight `toTransportEnvelope` / `fromTransportEnvelope` pair remains for the simple project JSON import/export model. It must not be substituted for the full workspace wrapper.

### Remote row mapping rules

1. The server derives `user_id` from the authenticated session; the browser never chooses another user's ID.
2. The server validates `specialization_slug` against the catalog and maps it from an approved stable specialty identifier, not from an arbitrary display label.
3. `name` and `description` columns are canonical row metadata. Their matching project fields must be kept consistent by the adapter.
4. The remote UUID (`lova_projects.id`) and local project ID (`local_project_id`) remain separate identifiers.
5. The client must not trust `project.remoteId`, `remoteSyncedAt`, or any client-supplied owner ID to authorize reads, updates, or deletes.
6. Updates must use an optimistic concurrency precondition based on the last server `updated_at` (or an explicit revision token). A stale update must surface a conflict; do not silently overwrite with last-write-wins.
7. Project version snapshots are generated by the database trigger. No client-side insert into `lova_project_versions`.
8. Local storage remains authoritative for offline work until a successful remote write and verified read-back have both completed. Never delete local data as part of upload.
9. Cloud deletion is a separate explicit action and must not implicitly remove the local copy.
10. No project CRUD API route currently exists in the deployed Edge API route set. Do not invent a URL or enable sync UI until a reviewed route/RLS implementation and isolated end-to-end tests exist.

### Test coverage added for full workspace compatibility

- Reads a version-2 wrapper fixture matching the observed field types.
- Preserves drawing as an exact string, nested 3D/task metadata, opaque remote sync fields, and unknown wrapper-level extensions.
- Writes wrapper version 3 and verifies a full JSON round trip.
- Rejects unknown wrapper versions, mismatched local project IDs, and non-JSON values.

This adapter is a pure serialization boundary only. It has not made any remote request and has not changed the live database, project rows, RLS, triggers, or deployed Edge Function.


### Additional read-only reconciliation of existing project rows

A separate read-only query of the two current project rows confirmed:

- Both rows use numeric wrapper version 2.
- In both inspected rows, the database row UUID, `local_project_id`, nested `project.id`, and legacy `project.remoteId` currently contain the same identifier. This is an observed state, not a rule for future authorization or ID generation; the adapter still treats local and remote identities as separate domains.
- Both row-level `name` and `description` values match the corresponding nested project fields.
- One row has `specialization_slug = 'interior-design'` while its nested `project.specialty` is a display label (`التصميم الداخلي والديكور`).
- The other row has a null `specialization_slug` while its nested `project.specialty` is `الهندسة المعمارية`. The catalog currently has an active `architecture` slug, but the existing row was not modified.

This proves that `project.specialty` is not a reliable direct foreign-key value. Any future adapter must use a reviewed explicit alias map (for example, ARCHITECT / الهندسة المعمارية → `architecture`, and INTERIOR / التصميم الداخلي → `interior-design`) and must not fuzzy-match labels or silently backfill existing rows. The alias mapping is a candidate adapter rule only; no catalog names, project rows, or specialization values were changed.


### Local frontend identity boundary

A follow-up source inspection of the current `app.js` save path established an important distinction:

- `makeId()` creates the local project identity.
- `saveProject()` stores the project object under that ID in the `lova-projects-v1` collection.
- `currentProject()` itself contains `name`, `specialty`, `program`, `items`, `zoom`, and `savedAt`; it does **not** contain an `id` property.
- Therefore, the collection key is the source of the local identity. The adapter must receive that key as its separate `localProjectId` argument and store it in the wrapper's `local_project_id`. It must not synthesize `project.id` into the saved payload.

A regression fixture now uses the exact current `currentProject()` shape without an `id` and verifies that wrapper v3 stores/restores the collection key separately and round-trips the project object without adding or dropping fields. Legacy remote rows that already contain a nested `project.id` continue to be validated against `local_project_id`.

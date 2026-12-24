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

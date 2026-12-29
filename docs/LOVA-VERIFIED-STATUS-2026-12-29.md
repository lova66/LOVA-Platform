# LOVA verified engineering status

Audit date: 2026-12-29
Audited ref: `lova-development`
Audited commit: `ed8d82b713403cc799b607e18be5b46846b0cfc3`

This record separates repository artifacts from completed user-facing programs. File counts are not completion counts.

## Verified repository inventory

- The engine directory contains 123 JavaScript files.
- Of those, 122 are named `*-core.js`; one is the CAD project adapter `cad-project-adapter.js`.
- There are 31 engine-group check scripts: the generic `scripts/check-engine-group.js` plus numbered checks 2 through 31. The numbered group-1 check file is absent.
- There are 23 group-specific engine notes: groups 8–16 and 18–31. Notes for groups 1–7 and 17 are absent.
- The latest validation workflow for the audited commit completed successfully.
- The latest GitHub Pages deployment for the audited commit completed successfully.

## Program completion

`docs/COMPLETED-PROGRAMS.md` explicitly records **zero independent programs as completed and verified**. Therefore:
- 122 core engine files must not be reported as 122 completed programs.
- Passing repository checks does not prove specialist-grade workflows or full application compatibility.
- The 24 specialty cards and 207 source catalog entries are not evidence that 207 programs are implemented.

## Catalog alignment blocker

The source index `docs/LOVA-MASTER-REFERENCE.md` defines the required 24-specialty, 207-entry catalog. The current runtime catalog in `specialties.js` needs a full exact comparison against that source. The first three specialties match the source list, but the current CIVIL program list contains ETABS/SAP2000/etc., while the master reference defines FreeCAD, LibreCAD, QGIS, CalculiX, Code_Aster, OpenSees, Salome, and Elmer FEM. This is a material mismatch and must be corrected before any claim that the 24 specialties follow the approved catalog.

## Required completion gate

A program may be marked complete only after its exact source name and specialty are confirmed, its LOVA-native workflow is implemented, project data can be edited and handled, applicable import/export works, automated tests pass, and the workflow is manually checked in a browser. Specialist or standards-based claims require the corresponding independent validation. Keep unsupported commercial formats and unimplemented capabilities explicitly out of scope.

## Next engineering priorities

1. Reconcile all 24 runtime specialty lists and program metadata against the 69-page source PDF without renaming or inventing entries.
2. Build a per-entry status register for all 207 entries: not started, in progress, blocked, or verified complete, with evidence links.
3. Audit the 122 core engines for actual tests, registry use, runtime loading, and specialty workflows; remove duplicate or dead mappings only after impact checks.
4. Close ARCHITECT's nine exact source entries and validate its complete end-to-end project workflow before advancing to INTERIOR.
5. Fill missing engine-group test/documentation coverage and verify every group in CI.

No program or engine is declared complete by this audit.

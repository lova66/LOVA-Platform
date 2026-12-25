# LOVA Architecture Specialty — Batch Implementation Report

Date: 2026-12-22  
Repository: `lova66/Lova2`  
Branch: `lova-development`

The Architecture specialty currently exposes nine catalogued program routes in one shared LOVA workspace. Their native tools create or inspect limited LOVA project data; they are not complete replacements for the commercial applications named in the catalog.

| Catalog program | LOVA module delivered | Actual scope and limits |
|---|---|---|
| FreeCAD | Parametric Sketch 2D | Dimensioned rectangles and circles in mm, area/perimeter calculations, saved canvas elements and DXF R12 export. Not the FreeCAD kernel; no FCStd or full constraint solver. |
| Blender | 3D primitive scene workspace | XYZ placement of box/cylinder primitives, projected preview, saved project objects and OBJ export. Not Blender; no BLEND, materials, animation or full mesh editor. |
| LibreCAD | DXF interchange | ASCII DXF LINE/CIRCLE import and limited DXF R12 export. No DWG or full DXF entity coverage. |
| OpenSCAD | LOVA SCAD-2D interpreter | Safe subset for square, circle, polygon, translate and color, producing editable 2D objects. No CSG, 3D kernel or full SCAD compatibility. |
| QGIS | GeoJSON layer inspector | GeoJSON FeatureCollection import, validation, feature list/search and GeoJSON/CSV export. No QGIS runtime, coordinate reference system engine or advanced GIS analysis. |
| IfcOpenShell | IFC STEP text indexer | Parses supported IFC STEP entity records, IDs, types, names and references for JSON/CSV export. Not the IfcOpenShell library; no geometry kernel or complete schema/relationship interpretation. |
| BlenderBIM / Bonsai | BIM property manager | Assigns IFC type, GlobalId, storey, material and fire-rating metadata to a selected project object; exports BIM JSON. Not Bonsai and does not produce certified IFC STEP. |
| Inkscape | Basic vector workspace | Creates rectangle, circle and line objects and exports SVG. No full SVG import/editing compatibility or Inkscape runtime. |
| Krita | Raster drawing board | Brush/eraser, color and size controls, undo/redo, project PNG snapshot and PNG export. No KRA compatibility, professional layer stack or full Krita brush engine. |

## Additional source branches not exposed in the current catalog

The source file `architecture-suite.js` also contains three implementation branches that are not present in the Architecture `programs` selector array: OpenStudio (simplified energy estimator), That Open Engine (IFC STEP inspector), and Speckle (local JSON model exchange). These are not selectable through the current user-facing program picker and must not be described as catalogued or available programs until their mapping is explicitly approved and wired into the catalog.
 
## Shared platform integration

- Each of the nine catalogued program routes mounts in the same LOVA project workspace; the selected program changes its native tool panel.
- CAD 2D elements created by FreeCAD/DXF tools become normal LOVA canvas objects, with selection, editing and SVG export.
- BIM metadata is attached to the currently selected canvas object.
- Project exchange bundles preserve supported objects and BIM metadata.
- The architecture suite is included in the service-worker cache for offline app-shell loading.
- The automated DOM harness checks all nine catalogued program routes and specific behaviors such as BIM assignment/history, FreeCAD DXF, Blender OBJ geometry, GIS/IFC data handling and OpenSCAD subset parsing. These are module-level tests, not a substitute for browser journeys or engineering validation.

## Important integration distinction

The nine catalog programs are not installed copies of FreeCAD, Blender, LibreCAD, OpenSCAD, QGIS, IfcOpenShell, BlenderBIM / Bonsai, Inkscape or Krita. The delivered features are LOVA-native modules/adapters with explicit limits. Full compatibility with those applications would require their actual engines, compatible runtime builds, and in some cases external services or licensing.


## Saved Krita artwork acceptance fix — 2026-12-24

The Architecture Krita workspace stores its raster output as `krita-raster`. The shared canvas previously recognized only the Interior-specific `interior-krita-raster` type in its primary raster rendering branch, so Architecture artwork could be present in saved project data but not appear after reopening.

The acceptance branch now:
- recognizes `krita-raster` in the shared canvas raster rendering branch;
- draws its `raster` data using the same image path as the Interior raster item;
- includes a regression assertion that the Architecture Krita action stores the renderer-supported type and that the shared renderer recognizes it.

CI passed on head `56a3b5143027191ac4796edec917937ebfb45002` for both push run [51685708746](https://github.com/lova66/LOVA-Platform/actions/runs/51685708746) and pull-request run [51685713150](https://github.com/lova66/LOVA-Platform/actions/runs/51685713150).

**Browser acceptance — 2026-12-25**

A real headless Chromium test was added with Playwright 1.58.2. It drives pointer input on the visible Krita canvas, saves the resulting PNG as a project item, saves the project to browser local storage, reloads the page, verifies the selected Architecture/Krita workspace is restored, and instruments the shared canvas renderer to confirm that the restored PNG image is passed to `CanvasRenderingContext2D.drawImage`.

The browser journey passed on head `b71f869cd1746ee2bb43fc203da14e8a08bd671f`:
- [CI run 646](https://github.com/lova66/LOVA-Platform/actions/runs/51686431217) — `validate` passed and `browser-acceptance` passed.
- The browser assertion observes the actual renderer's drawImage call for the restored data URL; it does not assert pixel-perfect output or image fidelity.

**Current acceptance boundary:** Krita's save/reload/render journey is now browser-verified. This does not certify the full Architecture specialty, every tool path, engineering correctness, or parity with the named commercial applications. The other Architecture module checks remain a mix of custom VM/DOM-harness tests and feature-specific assertions. ARCHITECT remains open for owner review and further domain-specific validation; the nine selectable routes and seven core plan actions now have a passing Chromium workflow acceptance.

## Catalog-to-workspace route reconciliation — 2026-12-25

The current user-facing Architecture selector in `specialties.js` exposes exactly these nine program names, in this order:

1. FreeCAD
2. Blender
3. LibreCAD
4. OpenSCAD
5. QGIS
6. IfcOpenShell
7. BlenderBIM / Bonsai
8. Inkscape
9. Krita

The suite source `architecture-suite.js` also contains three additional branches named OpenStudio, That Open Engine and Speckle. They are not members of the current Architecture `programs` selector array and therefore are not selectable through the normal Architecture program picker. They are not included in the nine-route browser acceptance plan. Their presence in source or in lower-level harness tests must not be presented as a selectable public program until the catalog mapping is explicitly reconciled and accepted.

A Chromium acceptance expansion mounts and exercises each of the nine currently selectable routes, including real actions for Blender, FreeCAD, BlenderBIM/Bonsai, LibreCAD DXF parsing, QGIS GeoJSON import, IfcOpenShell STEP indexing, Inkscape vector creation, OpenSCAD SCAD-2D execution and Krita brush/save. It also verifies that native project items survive switching between program routes and saving the project. The expanded journey passed in headless Chromium on commit `9b062ea71635bd48112dbe05ecb0419027d06d31`: [CI run 662](https://github.com/lova66/LOVA-Platform/actions/runs/51687228154) — both `validate` and `browser-acceptance` passed. The browser test checks route mounting and the exercised actions/data path; it does not validate engineering accuracy or parity with external applications.


## Core plan tools browser acceptance — 2026-12-25

The expanded Chromium journey also invokes the shared Architecture plan actions after switching through all nine catalogued program routes: create sample house plan, add room, wall, door, window, dimension and grid. It asserts the expected native item kinds are persisted in the active project, saves, reloads the page, and confirms the Architecture specialty/program state is restored.

- [CI run 671](https://github.com/lova66/LOVA-Platform/actions/runs/51687571650) passed both `validate` and `browser-acceptance`.
- Browser log confirms both the nine-route + seven-core-action journey and the Krita brush/save/reload/render journey passed.
- This remains workflow/UI persistence acceptance only. It does not certify geometric correctness, structural calculations, IFC/DWG/RVT compatibility, pixel-perfect rendering, or commercial application parity.


## Export download and file-content acceptance — 2026-12-25

The headless Chromium browser test now downloads each exported artifact and validates its contents, not only the filename:

- Blender OBJ: non-empty file with LOVA OBJ header, vertex records and face records.
- FreeCAD and LibreCAD DXF: non-empty text with SECTION, ENTITIES and EOF markers.
- BlenderBIM / Bonsai JSON and IfcOpenShell JSON: parse as valid JSON.
- QGIS GeoJSON: valid JSON FeatureCollection with at least one feature.
- Inkscape SVG: SVG root element present.
- OpenSCAD SCAD: exported source retains square and circle geometry calls.
- Krita PNG: valid PNG eight-byte signature.

The checks passed in headless Chromium on commit `fb715cbab1dee4e1f5d3e4c040bffdee16f58c06`: [CI run 690](https://github.com/lova66/LOVA-Platform/actions/runs/51688236852). Both `validate` and `browser-acceptance` passed. This confirms the tested export artifacts are produced and have the expected basic file structure; it does not certify full standards conformance, round-trip interoperability, or engineering correctness.


## Metric sample-plan geometry correction — 2026-12-25

A manual review of the sample plan found two mismatches that the earlier dimension-presence test did not catch: the outer boundary was 560 × 390 drawing units while labelled 14 × 10 m, and the bathroom rectangle was 95 × 130 while labelled 2.4 × 3.25 m. At the plan's 40 drawing-units-per-metre scale, these should be 560 × 400 and 96 × 130 respectively.

The sample plan was corrected:
- Outer boundary: 560 × 400 (14 × 10 m).
- South wall moved to y + 388; west/east walls extended to 400 units.
- Bathroom width corrected to 96 units (2.4 m).
- Scale note moved below the corrected boundary.

Browser acceptance now checks exact dimensions for the outer boundary and five named rooms, confirms the five sample rooms remain within the outer boundary, and verifies that the sample room rectangles do not overlap. The geometry assertion is intentionally scoped to the five sample rooms; a separate later “add room” action is tested independently and is not part of the sample-plan layout.

The updated code and browser assertions passed both CI jobs on commit `b29137711f078c507bd39aada0616e037583d8dc`: [CI run 703](https://github.com/lova66/LOVA-Platform/actions/runs/51688834456). This is a deterministic 2D layout geometry check in LOVA drawing coordinates, not a licensed architectural drawing, building-code review, structural validation, or survey-grade measurement.

## FreeCAD DXF coordinate acceptance — 2026-12-25

The Architecture browser acceptance now creates a 600 × 400 mm FreeCAD-path rectangle at origin (100, 200), downloads the DXF R12 artifact, parses its group-code/value pairs, and asserts the four expected LINE segments:

- (100, 200) → (700, 200)
- (700, 200) → (700, 600)
- (700, 600) → (100, 600)
- (100, 600) → (100, 200)

The first run exposed an over-escaped newline regular expression in the test parser, not a confirmed application export defect. The parser was corrected to split actual newline-delimited DXF group-code pairs, and the test now waits for the Sketch-created status before requesting export. [CI run 712](https://github.com/lova66/LOVA-Platform/actions/runs/51782024805) passed both `validate` and `browser-acceptance` on commit `6145936bf415fc5cd64e57803ed1cd16c4d21867`.

This confirms the tested rectangle's exported 2D coordinates in this LOVA DXF path. It does not establish full DXF R12 conformance, broad entity coverage, CAD-kernel behavior, or engineering correctness.


## LibreCAD DXF import/export coordinate acceptance — 2026-12-25

The browser acceptance imports an ASCII DXF containing a LINE from (1, 2) to (5, 6), requests the LOVA DXF R12 export, parses the resulting group-code/value pairs, and confirms that the imported LINE coordinate tuple is present exactly once.

The first assertion incorrectly assumed the exported project file would contain only that imported LINE. Chromium showed that the same project DXF also retained pre-existing project geometry; the imported source tuple itself was present and correct. The test was refined to verify the imported tuple exactly once while allowing other project entities to remain, rather than treating preservation of existing geometry as a failure.

The corrected test passed both validation and browser-acceptance in headless Chromium: [CI run 720](https://github.com/lova66/LOVA-Platform/actions/runs/51782469977). This verifies the tested LINE import/export coordinates and preservation alongside other project geometry. It does not establish full DXF R12 conformance, broad entity coverage, DWG compatibility, or CAD engineering correctness.


## Blender OBJ coordinate acceptance — 2026-12-25

- The browser acceptance check initially reported no OBJ vertex lines. Inspection showed the test split expression was over-escaped, so it searched for literal backslash sequences rather than line endings; this was a test-harness defect, not evidence of an OBJ exporter defect.
- Corrected both vertex and face line parsing in scripts/browser-acceptance.mjs to use the actual CR/LF line-ending expression.
- CI run 728: https://github.com/lova66/LOVA-Platform/actions/runs/51795827827 — both validate and browser-acceptance completed successfully in Chromium.
- Scope: confirms the current LOVA Blender-labeled primitive scene route exports the tested box vertices/faces in OBJ and passes the existing browser journey. It does not establish Blender application parity, complete OBJ specification conformance, round-trip compatibility with Blender, or engineering-grade 3D modeling.


## OpenSCAD and Krita export-content acceptance — 2026-12-25

- OpenSCAD browser acceptance now reads the downloaded SCAD file and asserts that both the square and circle source geometries are present, rather than checking only the download name.
- Krita browser acceptance now reads the downloaded PNG and verifies the eight-byte PNG signature, rather than checking only the download name.
- CI run 732: https://github.com/lova66/LOVA-Platform/actions/runs/51796101744 — both validate and browser-acceptance completed successfully in headless Chromium after these stronger checks.
- Scope: validates the tested OpenSCAD 2D source preservation and that Krita emits a structurally recognizable PNG file. It does not establish full OpenSCAD language compatibility, full Krita format compatibility, image pixel correctness, or application parity.

## BIM, GIS, IFC and SVG export data acceptance — 2026-12-25

- BlenderBIM / Bonsai export is parsed as JSON and checked for the LOVA BIM schema, an IfcWall record, a LOVA-prefixed GlobalId, and the Ground Floor storey.
- QGIS GeoJSON export is parsed and checked for the expected first feature coordinates and the “Browser site” property.
- IfcOpenShell export is parsed and checked for the LOVA IFC index schema and the test wall's ID, IFCWALL type, GlobalId and name.
- Inkscape SVG export is checked for an actual rectangle element, not only an SVG filename or root tag.
- [CI run 737](https://github.com/lova66/LOVA-Platform/actions/runs/51796418328) passed both `validate` and `browser-acceptance` on head `b54ede79644ad723c96ecf4049d2a4f98236ef98`; Chromium completed the Architecture route, shared plan, persistence and export acceptance journey.
- Scope: these assertions validate selected data fields and structures for the tested examples. They do not prove complete IFC/GeoJSON/SVG standards conformance, round-trip interoperability, engineering correctness, or parity with the named desktop applications.

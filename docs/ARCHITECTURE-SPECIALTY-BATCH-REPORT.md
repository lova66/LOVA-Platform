# LOVA Architecture Specialty — Batch Implementation Report

Date: 2026-12-22  
Repository: `lova66/Lova2`  
Branch: `lova-development`

The architecture specialty is now delivered as a coordinated batch of eight program-specific workspaces, sharing the LOVA project canvas, history, selection, and project data model.

| Catalog program | LOVA module delivered | Actual scope and limits |
|---|---|---|
| Blender | 3D primitive scene workspace | XYZ placement, box/cylinder primitives, projected preview, project-persistent objects and OBJ export with closed cylinder end caps. Not Blender; no BLEND, materials, animation, or full mesh editor. |
| FreeCAD | Parametric Sketch 2D | Dimensioned rectangles/circles in mm; native LOVA canvas elements. Not FreeCAD kernel or FCStd. |
| BlenderBIM / Bonsai | BIM property manager | IFC type, GlobalId, storey, material and fire-rating metadata; assignment participates in project undo history and refresh; BIM JSON export. Not Bonsai or certified IFC STEP output. |
| LibreCAD | DXF interchange | ASCII DXF LINE/CIRCLE import and limited DXF R12 export. No DWG and no full DXF entity support. |
| OpenSCAD | SCAD-2D interpreter | square, circle, translate and color subset; editable 2D output. No CSG/3D or full SCAD compatibility. |
| OpenStudio | Energy estimator | Annual heating/cooling estimate from area, average U, degree days and operating factor; 12-row equal-distribution monthly report and CSV export. Monthly split is an explicit assumption, not weather-derived. Not EnergyPlus/OpenStudio simulation. |
| That Open Engine | IFC STEP inspector | Scans up to 50,000 IFC STEP entity records, indexes IDs/types/string attributes, supports search and CSV export. It does not decode IFC geometry or replace That Open Engine. |
| Speckle | Local model exchange | JSON package import/export for supported LOVA geometry, Blender primitives and BIM metadata. No Speckle server, authentication or live sync. |

## Shared platform integration

- Program-specific workspace is selected from the existing architecture program selector.
- CAD 2D elements created by FreeCAD/DXF tools become normal LOVA canvas objects, with selection, editing and SVG export.
- BIM metadata is attached to the currently selected canvas object.
- Project exchange bundles preserve supported objects and BIM metadata.
- The architecture suite is included in the service-worker cache for offline app-shell loading.
- Validation checks mount all seven additional modules in a DOM test harness, exercise BIM assignment/history and the energy calculation, and verify Blender OBJ mesh closure, renderers, exchange schemas and IFC parser declarations.

## Important integration distinction

The eight catalog programs are not installed copies of Blender, FreeCAD, Bonsai, LibreCAD, OpenSCAD, OpenStudio, That Open Engine or Speckle. The delivered features are LOVA-native modules/adapters with explicit limits. Full compatibility with those applications would require their actual engines, compatible runtime builds, and in some cases external services or licensing.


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

**Current acceptance boundary:** Krita's save/reload/render journey is now browser-verified. This does not certify the full Architecture specialty, every tool path, engineering correctness, or parity with the named commercial applications. The other Architecture module checks remain a mix of custom VM/DOM-harness tests and feature-specific assertions. ARCHITECT remains open for broader program-by-program acceptance and owner review.

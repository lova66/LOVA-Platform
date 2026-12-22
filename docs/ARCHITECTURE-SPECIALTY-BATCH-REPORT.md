# LOVA Architecture Specialty — Batch Implementation Report

Date: 2026-12-22  
Repository: `lova66/Lova2`  
Branch: `lova-development`

The architecture specialty is now delivered as a coordinated batch of eight program-specific workspaces, sharing the LOVA project canvas, history, selection, and project data model.

| Catalog program | LOVA module delivered | Actual scope and limits |
|---|---|---|
| Blender | 3D primitive scene workspace | XYZ placement, box/cylinder primitives, projected preview, OBJ export. Not Blender; no BLEND, materials, animation, or full mesh editor. |
| FreeCAD | Parametric Sketch 2D | Dimensioned rectangles/circles in mm; native LOVA canvas elements. Not FreeCAD kernel or FCStd. |
| BlenderBIM / Bonsai | BIM property manager | IFC type, GlobalId, storey, material and fire-rating metadata; BIM JSON export. Not Bonsai or certified IFC STEP output. |
| LibreCAD | DXF interchange | ASCII DXF LINE/CIRCLE import and limited DXF R12 export. No DWG and no full DXF entity support. |
| OpenSCAD | SCAD-2D interpreter | square, circle, translate and color subset; editable 2D output. No CSG/3D or full SCAD compatibility. |
| OpenStudio | Energy estimator | Transparent annual heating/cooling estimate from area, average U, degree days and operating factor. Not EnergyPlus/OpenStudio simulation. |
| That Open Engine | IFC STEP inspector | Indexes IDs/names for selected IFC entity types from text. Not That Open Engine or a geometric BIM viewer. |
| Speckle | Local model exchange | JSON package import/export for supported LOVA geometry and BIM metadata. No Speckle server, authentication or live sync. |

## Shared platform integration

- Program-specific workspace is selected from the existing architecture program selector.
- CAD 2D elements created by FreeCAD/DXF tools become normal LOVA canvas objects, with selection, editing and SVG export.
- BIM metadata is attached to the currently selected canvas object.
- Project exchange bundles preserve supported objects and BIM metadata.
- The architecture suite is included in the service-worker cache for offline app-shell loading.
- Validation checks verify all seven additional modules, renderer branches, exchange schemas and IFC parser declarations.

## Important integration distinction

The eight catalog programs are not installed copies of Blender, FreeCAD, Bonsai, LibreCAD, OpenSCAD, OpenStudio, That Open Engine or Speckle. The delivered features are LOVA-native modules/adapters with explicit limits. Full compatibility with those applications would require their actual engines, compatible runtime builds, and in some cases external services or licensing.

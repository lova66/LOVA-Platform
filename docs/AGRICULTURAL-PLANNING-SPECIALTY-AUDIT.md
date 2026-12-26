# LOVA Agricultural Planning Specialty Audit

## Scope
Specialty: الهندسة الزراعية (catalog index 7).
Programs implemented:
1. تخطيط الحقول
2. تصميم شبكة الري
3. تخطيط المحاصيل وتقدير المساحات

## Implemented behavior
- Field planning creates editable local-coordinate field outlines, subplots, and service zones.
- Irrigation planning creates main and branch line features, water distribution points, and irrigation-sector polygons.
- Crop planning creates parallel crop-row features from the entered dimensions and spacing, creates crop-zone polygons, and calculates geometric area in square metres and hectares.
- All created features are added through the shared LOVA project-item/history pipeline.
- SVG preview and CSV/JSON data exports are provided.
- The suite is mounted from the shared workbench and registered in the HTML loader and service-worker asset cache.

## Validation
- Automated checks cover all three exact catalog program names, their action sets, project-item creation, polygon area calculation, line and point features, and crop-row count.
- GitHub Actions validation completed successfully on the agriculture engine test commit and subsequent cache-assertion correction.

## Explicit limitations
- Coordinates are local drawing coordinates, not surveyed or geodetic coordinates.
- No satellite imagery, GPS/device integration, field boundary import, terrain model, or authoritative GIS projection is included.
- Irrigation lines are schematic only; there is no hydraulic pressure, flow, pump, pipe sizing, or engineering compliance calculation.
- Crop rows and area estimates are geometric planning aids; no agronomic recommendations, yield forecasts, soil analysis, or water-demand modelling is performed.
- SVG is a visual export, not a CAD/GIS interchange format with georeferencing.

## Files
- agriculture-suite.js
- app.js
- index.html
- sw.js (cache v27)
- specialties.js
- scripts/check.js

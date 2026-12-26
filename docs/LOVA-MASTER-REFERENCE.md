# LOVA Master Reference — source index

**Authority:** `Notes_261220_023048.PDF` (69 pages), stored in the user's ChatGPT Library. This index does not replace the PDF; it records its exact specialty/program catalog so implementation work does not drift.

**Counting rule:** 24 specialties; 207 listed program/technology entries across their individual lists. Entries repeat across specialties and include frameworks, languages, standards, libraries, and generic tool groups; 206 is not a count of unique standalone applications and does not imply integration or completion.

## Specialty catalog (source order)

1. **ARCHITECT — الهندسة المعمارية** (9): FreeCAD; Blender; LibreCAD; OpenSCAD; QGIS; IfcOpenShell; BlenderBIM / Bonsai; Inkscape; Krita.
2. **INTERIOR — التصميم الداخلي** (8): Blender; FreeCAD; Sweet Home 3D; Inkscape; GIMP; Krita; Material Maker; OpenMaterialIO.
3. **LANDSCAPE — تنسيق المواقع والحدائق** (6): QGIS; Blender; FreeCAD; OpenStreetMap tools; GRASS GIS; Inkscape.
4. **CIVIL — الهندسة المدنية** (8): FreeCAD; LibreCAD; QGIS; CalculiX; Code_Aster; OpenSees; Salome; Elmer FEM.
5. **MECHANICAL — الهندسة الميكانيكية** (9): FreeCAD; OpenSCAD; SolveSpace; Blender; CalculiX; OpenFOAM; Elmer FEM; Salome; Gmsh.
6. **ELECTRICAL — الهندسة الكهربائية والإلكترونية** (7): KiCad; QElectroTech; ngspice; QUCS-S; LibrePCB; OpenEMS; FreeCAD.
7. **AUTOMOTIVE — هندسة السيارات** (7): FreeCAD; Blender; OpenSCAD; OpenModelica; Project Chrono; Gazebo; KiCad.
8. **3D STUDIO — الاستوديو ثلاثي الأبعاد** (8): Blender; FreeCAD; OpenSCAD; MeshLab; Meshroom; Open3D; Material Maker; Godot.
9. **GAME STUDIO — تطوير الألعاب** (7): Godot; GDevelop; Blender; Krita; Audacity; Tiled; LibreSprite.
10. **GRAPHIC — التصميم الغرافيكي** (7): GIMP; Krita; Inkscape; Scribus; Blender; Penpot; ImageMagick.
11. **UI/UX — تصميم تجربة المستخدم وواجهات الاستخدام** (7): Penpot; Inkscape; GIMP; Krita; Storybook; Playwright; HTML/CSS/JavaScript.
12. **WEB STUDIO — تطوير المواقع** (16): VSCodium; Visual Studio Code OSS; Git; GitHub; HTML; CSS; JavaScript; TypeScript; Node.js; Vite; React; Vue; Svelte; Astro; Playwright; Vitest.
13. **APP STUDIO — تطوير التطبيقات** (10): Flutter; Dart; React Native; Expo; Android Studio; Kotlin; Capacitor; PWA; VSCodium; Git.
14. **SOFTWARE — هندسة البرمجيات** (18): VSCodium; Git; GitHub; Python; Node.js; TypeScript; Java; C; C++; Rust; Go; SQLite (local project-content storage tools); PostgreSQL (backend only); Docker; Podman; pytest; Vitest; Playwright.
15. **AI LAB — مختبر الذكاء الاصطناعي** (12): Python; JupyterLab; scikit-learn; PyTorch; TensorFlow; ONNX Runtime; Hugging Face libraries; OpenCV; Transformers; Pandas; NumPy; Matplotlib.
16. **CYBER — الأمن السيبراني** (10): OWASP ZAP; Wireshark; Nmap; OpenSSL; CyberChef; Ghidra; ClamAV; YARA; Suricata; Zeek.
17. **VIDEO STUDIO — استوديو الفيديو** (8): Kdenlive; Shotcut; OpenShot; Blender Video Sequencer; FFmpeg; OBS Studio; Natron; Audacity.
18. **PHOTO STUDIO — استوديو التصوير** (7): GIMP; darktable; RawTherapee; Krita; ImageMagick; Hugin; ExifTool.
19. **MARKETING — التسويق** (8): Matomo; Mautic; LibreOffice; Penpot; Inkscape; GIMP; Python; data-analysis tools.
20. **E-COMMERCE — التجارة الإلكترونية** (7): Medusa; WooCommerce; Saleor; ERPNext; PostgreSQL commerce services; product-management tools; sales-analysis tools.
21. **BUSINESS — إدارة الأعمال** (6): ERPNext; Odoo Community; LibreOffice; Metabase; Python; data-analysis tools.
22. **EDUCATION — التعليم** (7): Moodle; H5P; JupyterLab; LibreOffice; OpenBoard; Kolibri; quiz-creation tools.
23. **CONTENT — صناعة المحتوى** (9): LibreOffice; Scribus; Inkscape; GIMP; Krita; Audacity; Kdenlive; FFmpeg; OBS Studio.
24. **FASHION — تصميم الأزياء** (6): Blender; Seamly2D; Valentina; Inkscape; GIMP; Krita.

## Shared program/tool groups

The PDF also defines shared program groups for design/drawing, programming, engineering/simulation, video/audio, imaging, data/AI, and business/education. These are cross-specialty shared resources, not additional specialty rows and must not be added to the 206 subtotal without a separate deduplication/counting rule.

## Non-negotiable implementation rules

- Treat the original 69-page PDF as the source of truth for all exact names, specialty order, tools, requirements, policies, and phases.
- The target lists are reference software/technologies; their names do not mean the external products are embedded, installed, licensed, or runnable inside LOVA.
- Build LOVA-native tools and engines; do not claim to copy or integrate third-party desktop applications. Respect each product's license and compatibility limits.
- For every program card record: exact name, specialty, intended role, license type, source, execution method, integration mode, supported files, runtime requirements, limitations, and test status.
- Integration modes must remain distinct: EMBEDDED, INTERNAL ENGINE, API / SDK, IMPORT / EXPORT, SELF-HOSTED, PLANNED.
- A download link, screenshot, file-opening stub, settings panel, or program name is not proof of an operational program.
- Use PASS / FAIL / BLOCKED only after an actual test. A feature is complete only after its core workflow, project data handling, import/export where applicable, and relevant tests pass.
- A program that needs a server, compute, desktop runtime, or large resources must be clearly marked and must not be described as browser-native.
- Preserve the LOVA identity: Olive / Beige / Orange; Arabic RTL and English LTR; responsive layouts.
- Keep the platform areas distinct: home, project laboratory, specialties, professional workspaces, tools, AI assistance, temporary files, import/export, accounts/permissions, owner dashboard, help, settings, privacy/terms.
- User-facing project storage must not be described as persistent unless a real durable storage backend is implemented and tested. Never delete or overwrite user project data without owner approval.
- Owner/admin permissions must be enforced server-side. Do not rely on localStorage or public JavaScript for owner authorization or secrets.
- Validate every specialty independently: create project, open workspace, execute its tools, enter/edit data, undo/redo where relevant, preview, import/export, save/restore if supported, responsive use, error handling, and security.
- Work specialty by specialty in the PDF's exact order. Finish and test one specialty before moving to the next.
- GitHub changes must be incremental, tested, and confined to the currently authorized development branch. Do not merge or publish without the owner's approval.
- The PDF's hosting, GitHub branch, deployment, and infrastructure notes are historical requirements; apply current owner-approved repository constraints where they supersede old values.

## First specialty status

The first specialty is **ARCHITECT**. The current development branch has been aligned to its nine source names and initial LOVA-native modules for GIS GeoJSON, IFC STEP indexing, vector SVG, and raster PNG work. This is **in progress**, not a completed specialty; browser-level and specialist validation are still required.

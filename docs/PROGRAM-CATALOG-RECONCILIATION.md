# تدقيق واستعادة سجل برامج وأدوات LOVA

تاريخ الفحص: 2026-12-22  
المستودع: `lova66/Lova2`  
الفرع: `lova-development`

## النتيجة المثبتة من قاعدة البيانات

- جدول `public.lova_specialty_tools`: **179 سجلاً**.
- السجلات المرتبطة بتخصصات نشطة: **173 سجلاً** ضمن **24 تخصصاً نشطاً**.
- السجلات المرتبطة بتخصصات غير نشطة: **6 سجلات** ضمن 3 تخصصات غير نشطة.
- السجلات اليتيمة (بلا تخصص مطابق): **0**.
- جدول `public.lova_specializations` يحتوي 27 تخصصاً إجمالاً؛ 24 نشطاً و3 غير نشطة.
- ملف `specialties.js` الحالي يحتوي **79 اسماً** في مصفوفات `programs` و24 تخصصاً. هذه الأسماء ليست نفس مجموعة سجلات `lova_specialty_tools`.

**تنبيه مهم:** سجلات `lova_specialty_tools` هي عناصر دليل أدوات/برامج مرتبطة بتخصصات، وغالبها روابط إلى برامج خارجية؛ لا تعني أن محركات هذه البرامج مدمجة داخل LOVA. لا تُسجّل كبرامج LOVA مكتملة ولا تُخلط مع مسارات العمل الأصلية.

## العناصر الـ173 المرتبطة بالتخصصات النشطة

المجموع المحسوب من التوزيع التالي: **173**.

### 1. الهندسة المعمارية — 8 عناصر
Blender، FreeCAD، BlenderBIM / Bonsai، LibreCAD، OpenSCAD، OpenStudio، That Open Engine، Speckle

### 2. التصميم الداخلي — 6 عناصر
Sweet Home 3D، Blender، Material Maker، Inkscape، pCon.planner، OpenRoom

### 3. الهندسة المدنية والإنشائية — 7 عناصر
FreeCAD، LibreCAD، OpenSees، CalculiX، EPA SWMM، HEC-RAS، Gmsh

### 4. تنسيق الحدائق والمناظر الطبيعية — 7 عناصر
QGIS، Blender، QField، OpenStreetMap، GRASS GIS، OpenTopography، BlenderGIS

### 5. التصميم الجرافيكي — 7 عناصر
GIMP، Inkscape، Scribus، Krita، Penpot، FontForge، Pinta

### 6. الشعارات والهوية البصرية — 7 عناصر
Inkscape، GIMP، Scribus، Penpot، Krita، FontForge، Google Fonts

### 7. البرمجة وتطوير البرمجيات — 8 عناصر
VSCodium، GitHub، Git، Node.js، Deno، Docker، PostgreSQL، Playwright

### 8. الزراعة والعلوم الزراعية — 8 عناصر
QGIS، farmOS، OpenDroneMap، QField، LibreOffice Calc، OpenFarm، AgOpenGPS، Open Food Facts

### 9. العلوم الصحية والطبية — 8 عناصر
3D Slicer، OpenMRS، GNU Health، Orthanc، OHIF Viewer، ITK-SNAP، MITK، BioImage Archive

### 10. العلوم الطبيعية والمخبرية — 8 عناصر
Project Jupyter، Posit RStudio، GNU Octave، SciPy، Fiji، Avogadro، R، Open Babel

### 11. الهندسة الميكانيكية — 7 عناصر
FreeCAD، OpenSCAD، SALOME، CalculiX، OpenFOAM، Elmer FEM، Gmsh

### 12. الهندسة الكهربائية والإلكترونية — 8 عناصر
KiCad، Qucs-S، ngspice، OpenEMS، Fritzing، Icarus Verilog، Verilator، PulseView

### 13. الهندسة الصناعية — 7 عناصر
OpenModelica، Python، Scilab، OR-Tools، SimPy، JaamSim، OSRM

### 14. البيئة والطاقة المتجددة — 7 عناصر
QGIS، OpenModelica، EnergyPlus، openLCA، OpenFOAM، EPA SWMM، OpenRefine

### 15. التصميم الصناعي وتصميم المنتجات — 6 عناصر
FreeCAD، Blender، OpenSCAD، KiCad، MeshLab، PrusaSlicer

### 16. الأزياء وتصميم الملابس — 6 عناصر
Valentina، Seamly2D، Inkscape، Blender، MakeHuman، Ink/Stitch

### 17. التصوير الفوتوغرافي — 6 عناصر
darktable، RawTherapee، Hugin، GIMP، digiKam، ExifTool

### 18. الفنون والرسم — 7 عناصر
Krita، MyPaint، Inkscape، GIMP، Blender، Pencil2D، LibreSprite

### 19. السينما والإنتاج المرئي — 8 عناصر
Kdenlive، Shotcut، OBS Studio، Blender، Olive Video Editor، Natron، HandBrake، Audacity

### 20. التعليم والتصميم التعليمي — 7 عناصر
Moodle، H5P، OpenBoard، Kolibri، Xournal++، OBS Studio، LibreOffice

### 21. تطوير الألعاب — 8 عناصر
Godot Engine، GDevelop، Tiled، Blender، LibreSprite، Ren’Py، Phaser، Bevy

### 22. إدارة الأعمال والتسويق — 7 عناصر
ERPNext، Matomo، Metabase، Odoo Community، Mautic، SuiteCRM، Dolibarr

### 23. النقل والسيارات — 8 عناصر
FreeCAD، Eclipse SUMO، OpenStreetMap، SUMO، QGIS، MATSim، OpenTripPlanner، Valhalla

### 24. الجغرافيا والتخطيط الحضري — 7 عناصر
QGIS، OpenStreetMap، PostGIS، JOSM، GRASS GIS، GeoServer، MapLibre

## العناصر الستة ضمن تخصصات غير نشطة

| التخصص غير النشط | العناصر |
|---|---|
| تصميم واجهات وتجربة المستخدم | Penpot، Excalidraw |
| إنشاء المواقع وتطبيقات الويب | CodePen، StackBlitz |
| تطوير تطبيقات الهواتف | Godot، Flutter |

لا تُنقل هذه العناصر تلقائياً إلى تخصص آخر قبل اعتماد خريطة التخصصات.

## اختلاف بنية التخصصات عن كتالوج الواجهة

توجد فروقات بين تخصصات قاعدة البيانات النشطة وبين الـ24 تخصصاً في `specialties.js`:

- قاعدة البيانات تتضمن تخصصات: تنسيق الحدائق والمناظر الطبيعية، تطوير الألعاب، النقل والسيارات.
- كتالوج الواجهة الحالي يتضمن بدلاً من ذلك: تطوير الويب والتطبيقات، تصميم الأثاث، المساحة ونظم المعلومات الجغرافية.
- لذلك لا يصح نسخ كل عناصر قاعدة البيانات إلى `specialties.js` اعتماداً على ترتيب المصفوفات أو تشابه الأسماء. يلزم اعتماد ربط تخصصي واضح أولاً.
- التخصصات المتقاربة مثل الجغرافيا والتخطيط الحضري والمساحة وGIS لا تُدمج تلقائياً؛ لكل منها نطاقه.

## تفسير الأرقام المتداولة

| الرقم | ما الذي يمثله | الحالة |
|---:|---|---|
| 79 | أسماء `programs` الموجودة حالياً في `specialties.js` | تم عدّها من الملف الحالي |
| 173 | سجلات أدوات مرتبطة بتخصصات نشطة في Supabase | تم التحقق باستعلام مباشر |
| 179 | جميع سجلات `lova_specialty_tools`، بما فيها 6 سجلات لتخصصات غير نشطة | تم التحقق باستعلام مباشر |
| 181 | رقم تقرير سابق ذُكر في المحادثة | لم يُعثر على ملف التقرير أو قائمة أسمائه ضمن ملفات المستودع المفحوصة؛ لا يُعامل كقائمة مستعادة حتى يظهر مصدره |

## قواعد الاستعادة

1. الحفاظ على أسماء التخصصات الـ24 الحالية وعدم استبدالها ضمنياً.
2. عدم حذف أو إعادة تسمية أي من أسماء البرامج الـ79 الحالية.
3. استعادة العناصر الـ173 من مصدر قاعدة البيانات مع بيان التخصص الصحيح لكل عنصر.
4. إبقاء العناصر الستة غير النشطة منفصلة إلى أن يُعتمد مصير تخصصاتها.
5. عدم وصف البرامج الخارجية بأنها مدمجة أو قابلة للتشغيل داخل LOVA ما لم يوجد تكامل حقيقي واختبار موثق.
6. لا يُعلن اكتمال الاستعادة إلا بعد مطابقة الأسماء والتخصصات وعدّها آلياً والتحقق من واجهة العرض.


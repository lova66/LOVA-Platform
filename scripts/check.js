const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
const css = fs.readFileSync('styles.css', 'utf8');
const catalogSource = fs.readFileSync('specialties.js', 'utf8');
const externalSource = fs.readFileSync('external-tools.js', 'utf8');
const scadSource = fs.readFileSync('architecture-openscad.js', 'utf8');
const suiteSource = fs.readFileSync('architecture-suite.js', 'utf8');
const blenderSource = suiteSource.slice(suiteSource.indexOf("if(programName==='Blender')"), suiteSource.indexOf("if(programName==='FreeCAD')"));
const scadSandbox = { window: {} };
vm.runInNewContext(scadSource, scadSandbox);
const catalogSandbox = { window: {} };
vm.runInNewContext(catalogSource, catalogSandbox);
const catalog = catalogSandbox.window.LOVA_CATALOG;
const externalSandbox = { window: {} };
vm.runInNewContext(externalSource, externalSandbox);
const externalCatalog = externalSandbox.window.LOVA_EXTERNAL_TOOLS;
const inactiveExternalCatalog = externalSandbox.window.LOVA_INACTIVE_EXTERNAL_TOOLS;

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const references = [...app.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
const missing = [...new Set(references.filter(id => !ids.has(id)))];
assert.deepEqual(missing, [], 'Every app.js element reference must exist in index.html');

for (const required of ['planCanvas', 'projectsDrawer', 'exportSVG', 'exportDXF', 'exportCSV', 'exportJSON', 'importJSON', 'specialtyName', 'programName', 'itemX', 'itemY', 'itemW', 'itemH', 'itemName', 'itemColor', 'applyItemColor', 'applyItemProperties', 'workbenchProgramStatus', 'externalToolSearch', 'externalToolSpecialty', 'externalToolCount', 'externalToolsList', 'externalCatalog', 'entryCinema', 'skipIntro', 'specialtyWorkbench', 'workbenchTitle', 'workbenchDescription', 'workbenchTools']) {
  assert(ids.has(required), 'Missing required interface element: ' + required);
}
for (const required of ['./styles.css', './app.js', './manifest.webmanifest', './icons/lova.svg']) {
  assert(sw.includes(required), 'Service worker asset missing: ' + required);
}
assert(html.includes('<script src="specialties.js"></script>'), 'Specialty catalog must load before app.js');
assert(html.includes('<script src="external-tools.js"></script>'), 'External tools catalog must load before app.js');
assert(sw.includes('./external-tools.js'), 'Service worker must cache external tools catalog');
assert.equal(externalCatalog.length, 24, 'External tools directory must preserve all 24 active specialty groups');
assert.equal(externalCatalog.reduce((sum, group) => sum + group.tools.length, 0), 173, 'External tools directory must preserve all 173 active specialty assignments');
assert.equal(new Set(externalCatalog.flatMap(group => group.tools.map(tool => tool.name_en.trim().toLowerCase()))).size, 131, 'External tools directory must report 131 distinct names');
assert.equal(inactiveExternalCatalog.length, 6, 'Inactive specialty records must remain separate from active directory');

const mappedExternal = externalCatalog.filter(group => group.lova_specialty_id);
const unmappedExternal = externalCatalog.filter(group => !group.lova_specialty_id);
assert.equal(mappedExternal.length, 21, '21 active external groups must map to an existing LOVA specialty');
assert.equal(unmappedExternal.length, 3, 'Three external DB groups must remain explicitly unmapped');
assert(mappedExternal.every(group => catalog.some(specialty => specialty.id === group.lova_specialty_id)), 'Every mapped external group must reference a real LOVA specialty');
assert(unmappedExternal.every(group => ['landscape','game-development','transport-automotive'].includes(group.slug)), 'Only the three known unmatched DB groups may remain unmapped');
assert(app.includes('تخصص LOVA') && app.includes('مجموعة قاعدة بيانات بلا مقابل'), 'External directory filters must distinguish LOVA specialties from unmatched DB groups');

assert(app.includes('function initExternalToolsDirectory()'), 'External tools directory must render in the app');
assert(app.includes("tool.type==='web_app'?'تطبيق ويب خارجي · غير مدمج':'برنامج خارجي · غير مدمج'"), 'External tools must be clearly labelled as not embedded');
assert.equal(catalog.length, 24, 'LOVA must declare 24 specialties');
assert.deepEqual(Array.from(catalog[0].programs), ['FreeCAD','Blender','LibreCAD','OpenSCAD','QGIS','IfcOpenShell','BlenderBIM / Bonsai','Inkscape','Krita']);
assert.equal(catalog[0].programInfo.length, 9, 'Architecture must document all nine master-reference programs');
assert.deepEqual(Array.from(catalog[0].programInfo.map(p=>p.name)), Array.from(catalog[0].programs));
for(const program of ['QGIS','IfcOpenShell','Inkscape','Krita']) assert(suiteSource.includes("programName==="+"'"+program+"'"), 'Missing native architecture engine: '+program);
assert.deepEqual(Array.from(catalog[1].programs), ['3ds Max + V-Ray','AutoCAD','SketchUp','Revit','Blender','Enscape','Twinmotion','Chief Architect']);
assert.deepEqual(Array.from(catalog[2].programs), ['ETABS','SAP2000','AutoCAD Civil 3D','Revit','Tekla Structures','Autodesk InfraWorks','Robot Structural Analysis','SAFE']);
assert.deepEqual(Array.from(catalog[3].programs), ['Adobe Photoshop','Adobe Illustrator','Adobe InDesign','CorelDRAW','Affinity Designer','Figma','Canva']);
assert.deepEqual(Array.from(catalog[4].programs), ['استوديو الشعارات','نظام الهوية','دليل العلامة']);
assert.equal(catalog[4].programInfo.length, 3, 'Brand identity specialty must provide a native engine for each program');
assert(catalog[4].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Brand identity engines must disclose their native scope');
assert(app.includes("specialty.id === 'branding' && programName && window.LOVA_BRAND_SUITE"), 'Brand identity specialty must mount dedicated native engines');
assert(html.includes('branding-suite.js')&&sw.includes('branding-suite.js'),'Brand identity suite must load and cache offline');
assert.deepEqual(Array.from(catalog[7].programs), ['تخطيط الحقول','تصميم شبكة الري','تخطيط المحاصيل وتقدير المساحات']);
assert.deepEqual(Array.from(catalog[8].programs), ['مخطط إجراءات الرعاية','تنظيم مساحة العيادة','مخطط التوعية الصحية']);
assert.deepEqual(Array.from(catalog[9].programs), ['مخطط التجربة العلمية','تنظيم بيانات التجربة','رسم العلاقات العلمية']);
assert.deepEqual(Array.from(catalog[10].programs), ['رسم أجزاء ميكانيكية 2D','مخطط التجميع','حسابات هندسية أولية']);
assert.deepEqual(Array.from(catalog[11].programs), ['مخطط الدوائر','توزيع الأحمال','مخطط التوصيلات']);
assert.deepEqual(Array.from(catalog[12].programs), ['تخطيط خطوط الإنتاج','مخطط سير العمليات']);

assert.deepEqual(Array.from(catalog[13].programs), ['تقييم الأثر البيئي','تخطيط موارد الطاقة']);

assert.deepEqual(Array.from(catalog[22].programs), ['لوحة الرسم والتكوين','تخطيط العمل الفني']);
assert.equal(catalog[22].programInfo.length, 2, 'Arts must document both native engines');
assert(catalog[22].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Arts engines must disclose scope and limits');
for (const action of ['arts-composition-board','arts-shape','arts-color-area','arts-layer','arts-plan-board','arts-reference','arts-focus','arts-material','arts-note']) assert(app.includes("action==='"+action+"'"), 'Missing arts action: ' + action);
for (const kind of ['arts-composition-board','arts-plan-board','arts-shape','arts-color-area','arts-layer','arts-note','arts-reference','arts-focus','arts-material']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing arts renderer: ' + kind);
assert(app.includes("specialty.id === 'arts'"), 'Arts workbench must expose native actions');
assert.deepEqual(Array.from(catalog[21].programs), ['مخطط استعمالات الأراضي','تخطيط الأحياء']);
assert.equal(catalog[21].programInfo.length, 2, 'Urban planning must document both native engines');
assert(catalog[21].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Urban engines must disclose scope and limits');
for (const action of ['urban-landuse-board','urban-zone','urban-road','urban-facility','urban-green','urban-note','urban-neighborhood-board','urban-block','urban-service','urban-access']) assert(app.includes("action==='"+action+"'"), 'Missing urban action: ' + action);
for (const kind of ['urban-landuse-board','urban-neighborhood-board','urban-zone','urban-road','urban-facility','urban-green','urban-block','urban-service','urban-note','urban-access']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing urban renderer: ' + kind);
assert(app.includes("specialty.id === 'urban'"), 'Urban workbench must expose native actions');
assert.deepEqual(Array.from(catalog[23].programs), ['مخطط المسح الموقعي','طبقات GIS المبسطة']);
assert.equal(catalog[23].programInfo.length, 2, 'Survey and GIS specialty must document both native engines');
assert(catalog[23].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Survey/GIS engine scope and limitations must be disclosed');
for (const action of ['survey-site-board','survey-point','survey-boundary','survey-distance','survey-gis-board','survey-layer','survey-feature','survey-attribute','survey-note']) assert(app.includes("action==='"+action+"'"), 'Missing survey/GIS action: ' + action);
for (const kind of ['survey-site-board','survey-gis-board','survey-point','survey-boundary','survey-distance','survey-layer','survey-feature','survey-attribute','survey-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing survey/GIS renderer: ' + kind);
assert(app.includes("specialty.id === 'survey'"), 'Survey/GIS workbench must expose native actions');
assert.deepEqual(Array.from(catalog[20].programs), ['نموذج العمل التجاري','خطة الحملة التسويقية']);
assert.equal(catalog[20].programInfo.length, 2, 'Business must document both native engines');
assert(catalog[20].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Business engines must disclose scope and limits');
for (const action of ['biz-model-board','biz-customer','biz-value','biz-channel','biz-cost','biz-revenue','biz-campaign-board','biz-audience','biz-message','biz-campaign-item','biz-metric','biz-schedule']) assert(app.includes("action==='"+action+"'"), 'Missing business action: ' + action);
for (const kind of ['biz-model-board','biz-model-card','biz-customer','biz-value','biz-channel','biz-cost','biz-revenue','biz-campaign-board','biz-campaign-item','biz-audience','biz-message','biz-metric','biz-schedule']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing business renderer: ' + kind);
assert(app.includes("specialty.id === 'business'"), 'Business workbench must expose native actions');
assert.deepEqual(Array.from(catalog[19].programs), ['تصميم خطة تعليمية','مخطط الدرس والأنشطة']);
assert.equal(catalog[19].programInfo.length, 2, 'Education must document both native engines');
assert(catalog[19].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Education engines must disclose scope and limits');
for (const action of ['edu-plan-board','edu-goal','edu-unit','edu-resource','edu-lesson-board','edu-lesson-step','edu-activity','edu-assessment']) assert(app.includes("action==='"+action+"'"), 'Missing education action: ' + action);
for (const kind of ['edu-plan-board','edu-goal','edu-unit','edu-resource','edu-lesson-board','edu-lesson-step','edu-activity','edu-assessment']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing education renderer: ' + kind);
assert(app.includes("specialty.id === 'education'"), 'Education workbench must expose native actions');
assert.deepEqual(Array.from(catalog[18].programs), ['لوحة المشاهد','جدول التصوير']);
assert.equal(catalog[18].programInfo.length, 2, 'Film production must document both native engines');
assert(catalog[18].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Film engines must disclose scope and limits');
for (const action of ['film-scene-board','film-scene','film-shot','film-location','film-schedule-board','film-schedule-row','film-production-note']) assert(app.includes("action==='"+action+"'"), 'Missing film production action: ' + action);
for (const kind of ['film-scene-board','film-scene','film-shot','film-location','film-schedule-board','film-schedule-row','film-production-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing film production renderer: ' + kind);
assert(app.includes("specialty.id === 'film'"), 'Film production workbench must expose native actions');
assert.deepEqual(Array.from(catalog[17].programs), ['تخطيط جلسة التصوير','لوحة القصة البصرية']);
assert.equal(catalog[17].programInfo.length, 2, 'Photography specialty must document both native engines');
assert(catalog[17].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Photography engines must disclose their scope and limits');
for (const action of ['photo-session-board','photo-shot','photo-lighting','photo-storyboard','photo-frame','photo-note']) assert(app.includes("action==='"+action+"'"), 'Missing photography engine action: ' + action);
for (const kind of ['photo-session-board','photo-shot','photo-lighting','photo-storyboard','photo-frame','photo-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing photography canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'photo'"), 'Photography workbench must expose native actions');
assert.deepEqual(Array.from(catalog[16].programs), ['لوحة تصميم الأزياء','تخطيط مجموعة الأزياء']);
assert.equal(catalog[16].programInfo.length, 2, 'Fashion specialty must document both native engines');
assert(catalog[16].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Fashion engines must disclose their scope and limits');
for (const action of ['fashion-design-board','fashion-garment','fashion-detail','fashion-swatch','fashion-collection','fashion-look','fashion-note']) assert(app.includes("action==='"+action+"'"), 'Missing fashion engine action: ' + action);
for (const kind of ['fashion-board','fashion-garment','fashion-piece','fashion-swatch','fashion-collection','fashion-look','fashion-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing fashion canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'fashion'"), 'Fashion workbench must expose native actions');
assert.deepEqual(Array.from(catalog[15].programs), ['مخطط قطعة الأثاث','قائمة القص والتجميع']);
assert.equal(catalog[15].programInfo.length, 2, 'Furniture specialty must document both native engines');
assert(catalog[15].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Furniture engines must disclose their scope and manufacturing limits');
for (const action of ['furniture-plan','furniture-panel','furniture-dimension','furniture-cutlist','furniture-cut-part','furniture-assembly-note']) assert(app.includes("action==='"+action+"'"), 'Missing furniture engine action: ' + action);
for (const kind of ['furniture-board','furniture-panel','furniture-dimension','furniture-cutlist','furniture-cut-part','furniture-assembly-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing furniture canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'furniture'"), 'Furniture workbench must expose native actions');
assert.deepEqual(Array.from(catalog[14].programs), ['تخطيط المنتج ومكوناته','لوحة مواصفات المنتج']);
assert.equal(catalog[14].workModes.length, 2, 'Product design specialty must preserve two declared work modes');
assert.equal(catalog[14].programInfo.length, 2, 'Product design specialty must document both native engines');
assert(catalog[14].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Product design engine scope and limitations must be disclosed');
for (const action of ['product-plan','product-component','product-dimension','product-spec-board','product-material','product-property']) assert(app.includes("action==='"+action+"'"), 'Missing product design action: ' + action);
for (const kind of ['product-component','product-dimension','product-material','product-property','product-board','product-spec-board']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing product design canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'product'"), 'Product design workbench must expose native actions');

assert.equal(catalog[13].workModes.length, 2, 'Environment and energy specialty must preserve two declared work modes');
assert.equal(catalog[13].programInfo.length, 2, 'Environment and energy specialty must document both native engines');
assert(catalog[13].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Environment and energy engine scope and limitations must be disclosed');
for (const action of ['env-impact-map','env-impact','env-mitigation','env-energy-plan','env-source','env-load']) assert(app.includes("action==='"+action+"'"), 'Missing environment/energy action: ' + action);
for (const kind of ['environment-zone','environment-impact','environment-mitigation','energy-source','energy-load','environment-board','energy-board']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing environment/energy canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'environment'"), 'Environment and energy workbench must expose native actions');

assert.equal(catalog[12].workModes.length, 2, 'Industrial specialty must preserve two declared work modes');
assert.equal(catalog[12].programInfo.length, 2, 'Industrial specialty must document both native engines');
assert(catalog[12].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Industrial tool scope and limitations must be disclosed');
for (const action of ['ind-line','ind-station','ind-buffer','ind-flow','ind-process','ind-decision','ind-link']) assert(app.includes("action==='"+action+"'"), 'Missing industrial action: ' + action);
for (const kind of ['industrial-station','industrial-buffer','industrial-node','industrial-decision','industrial-line','industrial-flow','industrial-link']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing industrial canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'industrial'"), 'Industrial workbench must expose native actions');

assert.equal(catalog[11].programInfo.length, 3, 'Electrical specialty must document all three native tools');
assert(catalog[11].programInfo.every(p => p.status && p.detail), 'Electrical tool scope and safety limitations must be disclosed');
for (const action of ['elec-circuit','elec-component','elec-ground','elec-load-board','elec-load','elec-wiring','elec-terminal']) assert(app.includes("action==='"+action+"'"), 'Missing electrical action: ' + action);
for (const kind of ['electrical-symbol','electrical-wire','electrical-load-board','electrical-load-row','electrical-wiring']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing electrical canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'electrical'"), 'Electrical workbench must expose native actions');

assert.equal(catalog[10].programInfo.length, 3, 'Mechanical specialty must document all three native tools');
assert(catalog[10].programInfo.every(p => p.status && p.detail), 'Mechanical tool scope and limitations must be disclosed');
const mechanicalSuiteCheck = fs.readFileSync('mechanical-suite.js', 'utf8');
for (const action of ['mechanical-part','mechanical-assembly','mechanical-note','axial-stress','torque']) assert(mechanicalSuiteCheck.includes(action), 'Missing mechanical suite feature: ' + action);
for (const kind of ['mechanical-part','mechanical-assembly','mechanical-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing mechanical canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'mechanical'"), 'Mechanical workbench must expose native actions');

assert.equal(catalog[9].programInfo.length, 3, 'Science specialty must document all three native engines');
assert(catalog[9].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Science engines must disclose scope and limitations');
const scienceSuiteCheck = fs.readFileSync('science-suite.js', 'utf8');
for (const action of ['science-step','science-table','science-plot','science-plot-point']) assert(scienceSuiteCheck.includes(action), 'Missing science suite element: ' + action);
for (const kind of ['science-step','science-table','science-plot','science-plot-point']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing science canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'science'"), 'Science workbench must expose native actions');

assert.equal(catalog[8].programInfo.length, 3, 'Health specialty must document all three native engines');
assert(catalog[8].programInfo.every(p => p.status.startsWith('محرك LOVA أصلي') && p.detail), 'Health engines must disclose scope and clinical limits');
const healthSuiteCheck = fs.readFileSync('health-suite.js', 'utf8');
for (const action of ['health-care-step','health-decision','health-room','health-service-zone','health-awareness-board','health-poster-title','health-message']) assert(healthSuiteCheck.includes(action), 'Missing health suite element: ' + action);
for (const kind of ['health-room','health-flow','health-poster','health-care-step','health-decision','health-service-zone','health-awareness-board','health-poster-title','health-message']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing specialized health canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'health'"), 'Health workbench must expose native actions');

assert.equal(catalog[7].programInfo.length, 3, 'Agriculture specialty must document all three native engines');
assert(catalog[7].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Agriculture engines must disclose their scope and limits');
for (const action of ['ag-field-plan','ag-irrigation-plan','ag-crop-layout','ag-area-grid','ag-water-zones']) assert(app.includes(action), 'Missing agriculture engine action: ' + action);
for (const kind of ['ag-field','ag-irrigation','ag-crops']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing specialized agriculture canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'agriculture'"), 'Agriculture workbench must expose its native actions');
assert.deepEqual(Array.from(catalog[6].programs), ['مخطط واجهات المستخدم','خريطة تدفق الشاشات','مخطط بنية التطبيق']);
assert.equal(catalog[6].programInfo.length, 3, 'Web and app specialty must document all three native engines');
assert(catalog[6].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Web/app engines must disclose their scope and limits');
for (const action of ['ui-screen','ui-navbar','ui-heading','ui-button','ui-input','ui-card','ui-flow-template','ui-flow-link','app-architecture','app-layer','app-service','app-data']) assert(app.includes(action), 'Missing web/app engine action: ' + action);
assert(app.includes("it.kind==='ui-flow-link'"), 'Screen-flow connectors must render as visible lines');
assert.deepEqual(Array.from(catalog[5].programs), ['محرر المنطق والخوارزميات','مخطط تدفق','تصميم بنية البيانات']);
assert.equal(catalog[5].programInfo.length, 3, 'Programming specialty must provide a native engine for each program');
assert(catalog[5].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Programming engines must disclose their native scope');
for (const action of ['flow-start','flow-input','flow-process','flow-decision','flow-output','flow-end','flow-template','data-entity','data-fields','data-relation','data-template']) assert(app.includes(action), 'Missing programming engine action: ' + action);
assert.equal(catalog[3].programInfo.length, 7, 'Graphic design must document all seven listed programs');
assert(catalog[3].programInfo.every(p => p.status && p.detail), 'Every graphic design program must disclose integration status and limits');
assert.equal(catalog[2].programInfo.length, 8, 'Civil engineering must document all eight listed programs');
assert(catalog[2].programInfo.every(p => p.status && p.detail), 'Every civil program must disclose integration status and limits');
assert.equal(catalog[1].programInfo.length, 8, 'Interior design must document all eight listed programs');
assert(catalog[1].programInfo.every(p => p.status && p.detail), 'Every interior program must disclose integration status and limits');
assert(catalog[0].programInfo.every(p => p.status && p.detail), 'Every architecture program must disclose integration status and limits');

assert(html.includes('architecture-suite.js') && sw.includes('architecture-suite.js'), 'Architecture suite module must load and be cached');
for (const name of ['FreeCAD','Blender','LibreCAD','QGIS','IfcOpenShell','BlenderBIM / Bonsai','Inkscape','Krita']) assert(suiteSource.includes("programName==='"+name+"'"), 'Missing architecture module: '+name);
assert(app.includes("programName === 'OpenSCAD'") && scadSource.includes('window.LOVA_SCAD2D'), 'OpenSCAD LOVA SCAD-2D editor must be mounted separately');
for (const kind of ['freecad-rect','freecad-circle','dxf-line','dxf-circle']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing canvas renderer: '+kind);
assert(app.includes('window.LOVA_ARCH_SUITE.mount'), 'Program-specific architecture workspaces must mount');
assert(suiteSource.includes("schema:'LOVA-MODEL-EXCHANGE-1.0'") && suiteSource.includes("schema:'LOVA-BIM-JSON-1.0'"), 'BIM and model exchange formats must be present');
assert(suiteSource.includes('const head=/#(') && suiteSource.includes('IFC[A-Z0-9_]+'), 'IFC inspector must index IFC STEP entities');

assert(catalog[0].tools.includes('الجدران والأبواب والنوافذ') && catalog[0].tools.includes('الأبعاد والقياسات'), 'Architecture must expose architectural drawing tools');
assert.equal(catalog.reduce((sum, item) => sum + (item.workModes || item.programs).length, 0), 60, 'LOVA must declare 60 work modes');
assert.equal(new Set(catalog.map(item => item.id)).size, 24, 'Specialty IDs must be unique');
assert(catalog.every(item => item.tools.length > 0), 'Every specialty must expose its workbench tool list');
assert.equal(manifest.name, 'LOVA | University Projects');
assert.equal(manifest.dir, 'rtl');
assert(manifest.icons && manifest.icons.length > 0, 'PWA manifest must declare an icon');
assert(app.includes("const pricingDefaults={rate:130,proMonthly:13,proYearly:105,uniYearly:400}"));
assert(app.includes('LWPOLYLINE'), 'DXF export must emit actual CAD polylines');
assert(app.includes('text/csv'), 'CSV report export must be implemented');
assert(app.includes('syncItemProperties'), 'Selected-item property editor must be wired to the canvas');
assert(app.includes("$('applyItemProperties').onclick"), 'Selected-item property updates must be actionable');
assert(app.includes("$('applyItemColor').onclick"), 'Selected-item color changes must be actionable');
assert(app.includes("color:$('itemColor').value"), 'New manually drawn items must use the selected color');
assert(css.includes('.projects-drawer'), 'Saved-project drawer must be styled');
assert(css.includes('.entry-cinema'), 'Cinematic entry scene must be styled');
assert(css.includes('.specialty-workbench'), 'Specialty workbench must be styled');
assert(app.includes('function initCatalog()'), 'Specialty catalog must be wired into the workspace');
assert(app.includes("['room','wall','door','window','furniture','beam','column','slab'].includes(tool)"), 'Architecture, interior and structural drawing tools must start a drawing gesture');
assert(app.includes("const defaults={room:'مساحة',wall:'جدار',door:'باب',window:'نافذة',furniture:'قطعة أثاث',beam:'كمرة',column:'عمود',slab:'بلاطة'}"), 'Architecture, interior and structural tools must create typed elements');
assert(app.includes("['room','wall','door','window','furniture','beam','column','slab'].includes(tool)"), 'Structural beam, column and slab tools must start drawing gestures');
assert(app.includes("beam:'كمرة',column:'عمود',slab:'بلاطة'"), 'Structural primitives must create typed elements');
assert(html.includes('data-tool="beam"') && html.includes('data-tool="column"') && html.includes('data-tool="slab"'), 'Civil structural tools must be accessible in the manual toolbar');
assert(app.includes('workbenchProgramStatus'), 'Selected external program integration status must be visible');
assert(app.includes('function initEntryCinema()'), 'Cinematic entry must be wired to app startup');
assert(app.includes("setSpecialtyAndProgram('','')"), 'Starting a new project must clear both specialty and work mode');
assert(sw.includes('./specialties.js'), 'Service worker must cache the specialty catalog');
assert(app.includes("kind:typeof it.kind==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(it.kind)?it.kind:'brand'"), 'JSON import must preserve valid native engine item kinds and default legacy items safely');
assert(app.includes("data.items.length>10000") && app.includes("Math.abs(Number(it.x))<=100000") && app.includes("Math.abs(Number(it.y))<=100000"), 'JSON import must bound item count and coordinates');
assert(app.includes('function applyAssistantEdit(text)'), 'Arabic assistant edit handler must exist');
assert(app.includes('const count=Math.max(1,Math.min(8,countFor(text,keys)))'), 'Assistant must support bounded multi-item additions');
assert(app.includes('if(edit.handled)'), 'Assistant edit requests must not fall through to project regeneration');
console.log('LOVA static checks passed: DOM references, workspace controls, editable item properties, 24 specialties, 60 work modes, cinematic entry, pricing defaults, exports and PWA assets.');

assert.equal((html.match(/id="externalCatalog"/g)||[]).length, 1, 'External tools directory must not duplicate IDs');
assert(app.includes("if (specialty.id === 'architecture')"), 'Architecture specialty must expose its native LOVA engine');
for (const action of ['arch-plan','arch-room','arch-wall','arch-door','arch-window','arch-dimension','arch-site-grid']) assert(app.includes(action), 'Missing architecture engine action: '+action);
for (const kind of ['arch-room','arch-wall','arch-door','arch-window','arch-dimension','arch-grid']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing architecture canvas renderer: '+kind);
assert(app.includes("if(it.kind==='arch-door')return '<path"), 'Architecture door geometry must be preserved in SVG export');
assert(app.includes("if(it.kind==='arch-window')return '<rect"), 'Architecture window geometry must be preserved in SVG export');

assert(app.includes("specialty.id === 'interior' && programName && window.LOVA_INTERIOR_SUITE"), 'Interior specialty must mount its dedicated LOVA program suite');
assert(html.includes('interior-suite.js')&&sw.includes('interior-suite.js'),'Interior suite must load and cache offline');
assert(app.includes("specialty.id === 'civil' && programName && window.LOVA_CIVIL_SUITE"), 'Civil specialty must mount its dedicated LOVA suite');
assert(html.includes('civil-suite.js')&&sw.includes('civil-suite.js'),'Civil suite must load and cache offline');
assert(app.includes("specialty.id === 'graphic' && programName && window.LOVA_GRAPHIC_SUITE"), 'Graphic specialty must mount its dedicated LOVA suite');
assert(html.includes('graphic-suite.js')&&sw.includes('graphic-suite.js'),'Graphic suite must load and cache offline');
assert(app.includes("if(it.kind==='arch-room')return"), 'Architectural room geometry must be preserved in SVG export');
assert(app.includes("if(it.kind==='arch-grid'){"), 'Architectural axis grid must preserve its grid lines in SVG export');
assert(app.includes("if(it.kind==='arch-dimension')return"), 'Architectural dimension lines and labels must be preserved in SVG export');
assert(app.includes("if(it.kind==='arch-note')return"), 'Architectural notes must retain their label and fill in SVG export');

for (const kind of ['interior-room','interior-wall','interior-sofa','interior-bed','interior-table','interior-storage','interior-light','interior-material-board','interior-material']) assert(app.includes("if(it.kind==='"+kind+"'"), 'Interior element must preserve its distinct geometry in SVG export: '+kind);


const scad = scadSandbox.window.LOVA_SCAD2D;
assert(scad && typeof scad.compile === 'function', 'LOVA SCAD-2D compiler must be available');
const scadModel = scad.compile('square([100,80]); translate([50,40]) { color([1,0,0]) { circle(r=10); } }');
assert.equal(scadModel.length, 2, 'SCAD-2D must compile square and translated circle');
assert.equal(scadModel[0].kind, 'scad-square');
assert.equal(scadModel[1].kind, 'scad-circle');
assert.equal(scadModel[1].x, 400, 'Translated circle must use millimetre-to-canvas scale');
assert.throws(() => scad.compile('cube([10,10,10]);'), /غير مدعومة/, 'Unsupported 3D commands must fail clearly');
assert.throws(() => scad.compile('union() { square([10,10]); }'), /غير مدعومة/, 'Boolean union must not be claimed by the 2D subset');
assert.throws(() => scad.compile('translate([1,2,3]) { square([10,10]); }'), /ثنائي الأبعاد/, 'Z translation must be rejected in the 2D engine');
assert.throws(() => scad.compile('square([-1,10]);'), /موجبة/, 'Negative dimensions must be rejected');
assert( html.includes('architecture-openscad.js') && sw.includes('architecture-openscad.js'), 'SCAD engine must load and be cached offline');
assert(app.includes('window.LOVA_SCAD2D.compile') && app.includes("it.kind==='scad-circle'"), 'OpenSCAD program workspace must compile and render its native 2D output');
assert(catalog[0].programInfo.find(p=>p.name==='OpenSCAD').status.includes('محدود'), 'OpenSCAD catalog must disclose limited LOVA compatibility');

assert.equal((app.match(/window\.LOVA_ARCH_SUITE\.mount\(/g)||[]).length, 1, 'Architecture suite must mount exactly once per render path');
assert(suiteSource.includes("kind:'blender-3d-primitive'"), 'Blender primitives must be stored as project canvas items');
assert(suiteSource.includes("scene=()=>getItems().filter(o=>o.kind==='blender-3d-primitive')"), 'Blender scene must be reconstructed from saved project items');
assert(app.includes("if(it.kind==='blender-3d-primitive')"), 'Blender primitives must render on the shared canvas and SVG export');

assert(blenderSource.includes("o.sceneKind==='box'"), 'Blender preview and OBJ export must branch on the saved primitive type');
assert(blenderSource.includes('const bottom=off+32,top=off+33'), 'Blender cylinder OBJ mesh must include cap center vertices');
assert(blenderSource.includes("fs.push('f '+bottom") && blenderSource.includes("fs.push('f '+top"), 'Blender cylinder OBJ mesh must include triangulated end caps');

assert(suiteSource.includes('تصدير فهرس IFC إلى CSV'), 'IFC inspector must export its indexed records');
assert(suiteSource.includes('recordHistory') && suiteSource.includes('refresh'), 'BIM metadata edits must participate in undo history and redraw');
assert(suiteSource.includes("kind:'qgis-feature'") && suiteSource.includes("kind:'ifc-entity'") && suiteSource.includes("kind:'inkscape-vector'") && suiteSource.includes("kind:'krita-raster'"), 'GIS, IFC, vector and raster authoring must create project-persisted items');
assert(app.includes("it.kind==='qgis-feature'||it.kind==='ifc-entity'||it.kind==='inkscape-vector'||it.kind==='krita-raster'"), 'Architecture native data types must render on the shared project canvas');
assert(app.includes("const g=it.qgis.geometry") && app.includes("g.type==='MultiPoint'"), 'Imported GeoJSON points, lines and polygon geometries must render on the shared canvas');
assert(suiteSource.includes('lova-energy-monthly.csv'), 'OpenStudio estimate must export monthly results');
assert(suiteSource.includes("'blender-3d-primitive'"), 'Model exchange must retain Blender primitive records');

class TestElement {
  constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value='';this.textContent='';this.hidden=false;this.files=[];this.className='';this.style={};}
  setAttribute(name,value){this.attributes[name]=String(value);if(name==='value')this.value=String(value);if(name==='class')this.className=String(value);}
  append(...nodes){this.children.push(...nodes);}
  appendChild(node){this.children.push(node);if(this.tagName==='select'&&!this.value&&node&&node.value!==undefined)this.value=node.value;return node;}
  replaceChildren(...nodes){this.children=[...nodes];}
  add(node){this.children.push(node);if(!this.value&&node&&node.value!==undefined)this.value=node.value;}
  addEventListener(name,fn){this.listeners[name]=fn;}
  click(){if(this.listeners.click)this.listeners.click();}
  remove(){}
  get firstChild(){return this.children[0];}
  getContext(){return {fillStyle:'',strokeStyle:'',lineWidth:1,lineCap:'',lineJoin:'',fillRect(){},clearRect(){},getImageData(){return {data:new Uint8ClampedArray(4)};},putImageData(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};}
  toBlob(callback){callback({type:'image/png'});}
  toDataURL(){return 'data:image/png;base64,TE9WQQ==';}
}
const suiteSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(suiteSource,suiteSandbox);
const suitePrograms=Array.from(catalog[0].programs).filter(name=>name!=='OpenSCAD');
assert.equal(suitePrograms.length,8,'Exactly eight ARCHITECT catalog entries must mount in the architecture suite; OpenSCAD mounts through its dedicated compiler.');
for(const programName of suitePrograms){
  const tools=new TestElement('div');
  suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools,programName,addItems:()=>{},getItems:()=>[],getSelectedItem:()=>null,recordHistory:()=>{},refresh:()=>{}});
  assert(tools.children.length>0,'Architecture module must mount a working panel: '+programName);
  assert(tools.children.some(node=>node.tagName==='section'),'Architecture program must render a dedicated tool panel: '+programName);
}
const architectureActions={
  'FreeCAD':'إنشاء Sketch','Blender':'إضافة للمشهد','LibreCAD':'تصدير DXF R12',
  'BlenderBIM / Bonsai':'إسناد بيانات BIM','QGIS':'تصدير GeoJSON',
  'IfcOpenShell':'تصدير JSON','Inkscape':'تصدير SVG','Krita':'تصدير PNG'
};
for(const [programName,label] of Object.entries(architectureActions)){
  const host=new TestElement('div');
  suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:host,programName,addItems:()=>{},getItems:()=>[],getSelectedItem:()=>null,recordHistory:()=>{},refresh:()=>{}});
  const hasAction=node=>(node.tagName==='button'&&node.textContent===label)||(node.children||[]).some(hasAction);
  assert(hasAction(host),'Missing required ARCHITECT action '+label+' for '+programName);
}
const scadDefaults=scadSandbox.window.LOVA_SCAD2D.compile(scadSandbox.window.LOVA_SCAD2D.defaultSource);
assert.equal(scadDefaults.length,3,'OpenSCAD-compatible LOVA subset must compile its documented default model');
assert.throws(()=>scadSandbox.window.LOVA_SCAD2D.compile('difference() { square([10,10]); }'),/غير مدعومة/,'Unsupported OpenSCAD CSG operations must fail explicitly');
let historyCalls=0,refreshCalls=0;
const cadItems=[],cadTools=new TestElement('div');let cadHistory=0,cadRefresh=0;
suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:cadTools,programName:'FreeCAD',addItems:batch=>cadItems.push(...batch),getItems:()=>cadItems,getSelectedItem:()=>null,recordHistory:()=>cadHistory++,refresh:()=>cadRefresh++});
findButton(cadTools,'حساب مساحة ومحيط Sketch').click();
assert(cadTools.children[0].children.some(node=>node.textContent.includes('240000.00 mm²')&&node.textContent.includes('2000.00 mm')),'FreeCAD sketch calculations must return rectangle area and perimeter');
findButton(cadTools,'إنشاء Sketch').click();
assert.equal(cadItems.length,1,'FreeCAD must add the sketch to the shared project');
assert.equal(cadItems[0].cad.area,240000,'FreeCAD must persist calculated sketch area');
assert.equal(cadItems[0].cad.perimeter,2000,'FreeCAD must persist calculated sketch perimeter');
assert.equal(cadHistory,1,'FreeCAD sketch creation must record project history');
assert.equal(cadRefresh,1,'FreeCAD sketch creation must refresh the shared canvas');
const bimTarget={name:'Test Wall'};
const bimTools=new TestElement('div');
suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:bimTools,programName:'BlenderBIM / Bonsai',addItems:()=>{},getItems:()=>[bimTarget],getSelectedItem:()=>bimTarget,recordHistory:()=>historyCalls++,refresh:()=>refreshCalls++});
const findButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findButton(child,label);if(found)return found;}return null;};
const bimButton=findButton(bimTools,'إسناد بيانات BIM');
assert(bimButton,'BIM assignment action must be present');
bimButton.click();
assert.equal(bimTarget.bim.ifcType,'IfcWall','BIM assignment must write the selected IFC type');
assert.equal(historyCalls,1,'BIM assignment must create an undo-history snapshot');
assert.equal(refreshCalls,1,'BIM assignment must refresh the canvas');
const vectorItems=[],vectorHistory={count:0};
const vectorTools=new TestElement('div');
suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:vectorTools,programName:'Inkscape',addItems:batch=>vectorItems.push(...batch),getItems:()=>vectorItems,getSelectedItem:()=>vectorItems.at(-1)||null,recordHistory:()=>vectorHistory.count++,refresh:()=>{}});
findButton(vectorTools,'إضافة شكل').click();
assert.equal(vectorItems.length,1,'Inkscape vector authoring must save a shape in the shared project');
assert.equal(vectorItems[0].kind,'inkscape-vector');
const rasterTools=new TestElement('div'),rasterItems=[];
suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:rasterTools,programName:'Krita',addItems:batch=>rasterItems.push(...batch),getItems:()=>rasterItems,getSelectedItem:()=>null,recordHistory:()=>vectorHistory.count++,refresh:()=>{}});
findButton(rasterTools,'حفظ الرسم داخل المشروع').click();
assert.equal(rasterItems[0].kind,'krita-raster','Krita raster snapshot must be stored as a project item');
assert(rasterItems[0].raster.startsWith('data:image/png;'),'Krita project item must contain PNG image data');
assert(findButton(rasterTools,'تراجع'),'Krita must expose undo');
assert(findButton(rasterTools,'إعادة'),'Krita must expose redo');
findButton(rasterTools,'تراجع').click();
findButton(rasterTools,'إعادة').click();
findButton(rasterTools,'مسح اللوحة').click();
findButton(rasterTools,'تراجع').click();

assert(vectorHistory.count>=2,'Vector and raster edits must enter shared project history');

const energyTools=new TestElement('div');
suiteSandbox.window.LOVA_ARCH_SUITE.mount({tools:energyTools,programName:'OpenStudio',addItems:()=>{},getItems:()=>[],getSelectedItem:()=>null});
const energyButton=findButton(energyTools,'حساب الطاقة السنوي');
assert(energyButton,'Energy calculation action must be present');
energyButton.click();
assert(energyTools.children[0].children.some(node=>node.className==='arch-energy-results'),'Energy calculation must render monthly results');


const interiorSuiteSource=fs.readFileSync('interior-suite.js','utf8');
const interiorSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(interiorSuiteSource,interiorSandbox);
assert.deepEqual(Array.from(interiorSandbox.window.LOVA_INTERIOR_SUITE.programs),Array.from(catalog[1].programs),'All eight exact interior program names must have engines');
assert(html.includes('interior-suite.js')&&sw.includes('interior-suite.js'),'Interior suite must load and cache offline');
assert(app.includes('window.LOVA_INTERIOR_SUITE.mount('),'Interior workbench must mount its suite');
let interiorHistory=0,interiorItems=[];
const findInteriorButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const hit=findInteriorButton(child,label);if(hit)return hit;}return null;};
for(const program of catalog[1].programs){const host=new TestElement('div');interiorSandbox.window.LOVA_INTERIOR_SUITE.mount({tools:host,programName:program,addItems:b=>interiorItems.push(...b),getItems:()=>interiorItems,getSelectedItem:()=>interiorItems.at(-1)||null,recordHistory:()=>interiorHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Dedicated functional panel missing: '+program);}
const revitHost=new TestElement('div');interiorSandbox.window.LOVA_INTERIOR_SUITE.mount({tools:revitHost,programName:'Revit',addItems:b=>interiorItems.push(...b),getItems:()=>interiorItems,getSelectedItem:()=>interiorItems.at(-1)||null,recordHistory:()=>interiorHistory++,refresh:()=>{}});const revitCreate=findInteriorButton(revitHost,'إنشاء عنصر مع بيانات BIM');assert(revitCreate,'Revit BIM authoring action must exist');revitCreate.click();assert.equal(interiorItems.at(-1).interior.bimType,'IfcSpace');assert(interiorHistory>0,'Interior edits must record undo history');


const civilSuiteSource=fs.readFileSync('civil-suite.js','utf8');
const civilSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(civilSuiteSource,civilSandbox);
assert.deepEqual(Array.from(civilSandbox.window.LOVA_CIVIL_SUITE.programs),Array.from(catalog[2].programs),'All eight exact civil program names must have engines');
let civilItems=[],civilHistory=0,civilRefresh=0;
const findCivilButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findCivilButton(child,label);if(found)return found;}return null;};
for(const program of catalog[2].programs){const host=new TestElement('div');civilSandbox.window.LOVA_CIVIL_SUITE.mount({tools:host,programName:program,addItems:batch=>civilItems.push(...batch),getItems:()=>civilItems,getSelectedItem:()=>civilItems.at(-1)||null,recordHistory:()=>civilHistory++,refresh:()=>civilRefresh++});assert(host.children.length===1&&host.children[0].children.some(node=>node.tagName==='button'),'Dedicated civil engine panel missing: '+program);}
const teklaHost=new TestElement('div');civilSandbox.window.LOVA_CIVIL_SUITE.mount({tools:teklaHost,programName:'Tekla Structures',addItems:batch=>civilItems.push(...batch),getItems:()=>civilItems,getSelectedItem:()=>civilItems.at(-1)||null,recordHistory:()=>civilHistory++,refresh:()=>civilRefresh++});const teklaButton=findCivilButton(teklaHost,'إضافة كمرة فولاذية');assert(teklaButton,'Tekla steel member action must exist');teklaButton.click();assert.equal(civilItems.at(-1).civil.tekla.material,'S275');assert(civilItems.at(-1).civil.tekla.profile);
const revitCivilHost=new TestElement('div');civilSandbox.window.LOVA_CIVIL_SUITE.mount({tools:revitCivilHost,programName:'Revit',addItems:batch=>civilItems.push(...batch),getItems:()=>civilItems,getSelectedItem:()=>civilItems.at(-1)||null,recordHistory:()=>civilHistory++,refresh:()=>civilRefresh++});const bimCivilButton=findCivilButton(revitCivilHost,'إنشاء عنصر BIM');assert(bimCivilButton);bimCivilButton.click();assert.equal(civilItems.at(-1).civil.bim.ifcType,'IfcColumn');


const graphicSuiteSource=fs.readFileSync('graphic-suite.js','utf8');
const graphicSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(graphicSuiteSource,graphicSandbox);
assert.deepEqual(Array.from(graphicSandbox.window.LOVA_GRAPHIC_SUITE.programs),Array.from(catalog[3].programs),'All seven exact graphic program names must have engines');
let graphicItems=[],graphicHistory=0;
const findGraphicButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findGraphicButton(child,label);if(found)return found;}return null;};
for(const program of catalog[3].programs){const host=new TestElement('div');graphicSandbox.window.LOVA_GRAPHIC_SUITE.mount({tools:host,programName:program,addItems:batch=>{graphicHistory++;graphicItems.push(...batch)},getItems:()=>graphicItems,getSelectedItem:()=>graphicItems.at(-1)||null,recordHistory:()=>graphicHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(node=>node.tagName==='button'),'Dedicated graphic engine panel missing: '+program);}
const figmaHost=new TestElement('div');graphicSandbox.window.LOVA_GRAPHIC_SUITE.mount({tools:figmaHost,programName:'Figma',addItems:batch=>{graphicHistory++;graphicItems.push(...batch)},getItems:()=>graphicItems,getSelectedItem:()=>graphicItems.at(-1)||null,recordHistory:()=>graphicHistory++,refresh:()=>{}});const componentButton=findGraphicButton(figmaHost,'إنشاء Component');assert(componentButton,'Figma component creation action must exist');componentButton.click();assert.equal(graphicItems.at(-1).graphic.figma.nodeType,'COMPONENT');
const canvaHost=new TestElement('div');graphicSandbox.window.LOVA_GRAPHIC_SUITE.mount({tools:canvaHost,programName:'Canva',addItems:batch=>{graphicHistory++;graphicItems.push(...batch)},getItems:()=>graphicItems,getSelectedItem:()=>graphicItems.at(-1)||null,recordHistory:()=>graphicHistory++,refresh:()=>{}});const paletteButton=findGraphicButton(canvaHost,'إنشاء لوحة ألوان للعلامة');assert(paletteButton);paletteButton.click();assert.equal(graphicItems.filter(o=>o.graphic?.canva?.role==='brand-color').length,5,'Canva brand palette must add five editable colors');assert(graphicHistory>0,'Graphic authoring must participate in project history');


const brandSuiteSource=fs.readFileSync('branding-suite.js','utf8');
const brandSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(brandSuiteSource,brandSandbox);
assert.deepEqual(Array.from(brandSandbox.window.LOVA_BRAND_SUITE.programs),Array.from(catalog[4].programs),'All three exact brand identity programs must have engines');
let brandItems=[],brandHistory=0;
const findBrandButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findBrandButton(child,label);if(found)return found;}return null;};
for(const program of catalog[4].programs){const host=new TestElement('div');brandSandbox.window.LOVA_BRAND_SUITE.mount({tools:host,programName:program,addItems:batch=>{brandHistory++;brandItems.push(...batch)},getItems:()=>brandItems,getSelectedItem:()=>brandItems.at(-1)||null,recordHistory:()=>brandHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(node=>node.tagName==='button'),'Brand identity engine panel missing: '+program);}
const logoHost=new TestElement('div');brandSandbox.window.LOVA_BRAND_SUITE.mount({tools:logoHost,programName:'استوديو الشعارات',addItems:batch=>{brandHistory++;brandItems.push(...batch)},getItems:()=>brandItems,getSelectedItem:()=>brandItems.at(-1)||null,recordHistory:()=>brandHistory++,refresh:()=>{}});const wordmark=findBrandButton(logoHost,'إضافة اسم العلامة (Wordmark)');assert(wordmark);wordmark.click();assert.equal(brandItems.at(-1).graphic.brand.logo.type,'wordmark');
const guideHost=new TestElement('div');brandSandbox.window.LOVA_BRAND_SUITE.mount({tools:guideHost,programName:'دليل العلامة',addItems:batch=>{brandHistory++;brandItems.push(...batch)},getItems:()=>brandItems,getSelectedItem:()=>brandItems.at(-1)||null,recordHistory:()=>brandHistory++,refresh:()=>{}});const guideCover=findBrandButton(guideHost,'إنشاء غلاف دليل العلامة');assert(guideCover);guideCover.click();assert.equal(brandItems.at(-1).graphic.brand.guide.section,'cover');assert(brandHistory>0,'Brand identity edits must participate in project history');


assert(app.includes("specialty.id === 'programming' && programName && window.LOVA_PROGRAMMING_SUITE"),'Programming specialty must mount its dedicated suite');
assert(html.includes('programming-suite.js')&&sw.includes('programming-suite.js'),'Programming suite must load and cache offline');
const programmingSource=fs.readFileSync('programming-suite.js','utf8');
const programmingSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(programmingSource,programmingSandbox);
assert.deepEqual(Array.from(programmingSandbox.window.LOVA_PROGRAMMING_SUITE.programs),Array.from(catalog[5].programs),'All three exact programming program names must have engines');
let programmingItems=[],programmingHistory=0;
const findProgrammingButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findProgrammingButton(child,label);if(found)return found;}return null;};
for(const program of catalog[5].programs){const host=new TestElement('div');programmingSandbox.window.LOVA_PROGRAMMING_SUITE.mount({tools:host,programName:program,addItems:batch=>{programmingHistory++;programmingItems.push(...batch)},getItems:()=>programmingItems,getSelectedItem:()=>programmingItems.at(-1)||null,recordHistory:()=>programmingHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Programming engine panel missing: '+program);}
const algoHost=new TestElement('div');programmingSandbox.window.LOVA_PROGRAMMING_SUITE.mount({tools:algoHost,programName:'محرر المنطق والخوارزميات',addItems:batch=>{programmingHistory++;programmingItems.push(...batch)},getItems:()=>programmingItems,getSelectedItem:()=>programmingItems.at(-1)||null,recordHistory:()=>programmingHistory++,refresh:()=>{}});const algoTemplate=findProgrammingButton(algoHost,'إنشاء خوارزمية مجموع الأعداد');assert(algoTemplate);algoTemplate.click();assert.equal(programmingItems.filter(o=>o.programming?.algorithm).length,7,'Algorithm template must create seven ordered steps');
const dataHost=new TestElement('div');programmingSandbox.window.LOVA_PROGRAMMING_SUITE.mount({tools:dataHost,programName:'تصميم بنية البيانات',addItems:batch=>{programmingHistory++;programmingItems.push(...batch)},getItems:()=>programmingItems,getSelectedItem:()=>programmingItems.at(-1)||null,recordHistory:()=>programmingHistory++,refresh:()=>{}});const entityButton=findProgrammingButton(dataHost,'إنشاء كيان');assert(entityButton);entityButton.click();assert.equal(programmingItems.at(-1).programming.entity.name,'User');const fieldButton=findProgrammingButton(dataHost,'إضافة حقل للكيان');assert(fieldButton);fieldButton.click();assert.equal(programmingItems.at(-1).programming.entity.type,'INTEGER');assert(programmingHistory>0,'Programming edits must enter project history');


assert(app.includes("specialty.id === 'webapp' && programName && window.LOVA_WEBAPP_SUITE"),'Web app specialty must mount its dedicated suite');
assert(html.includes('webapp-suite.js')&&sw.includes('webapp-suite.js'),'Web app suite must load and cache offline');
const webappSource=fs.readFileSync('webapp-suite.js','utf8');
const webappSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(webappSource,webappSandbox);
assert.deepEqual(Array.from(webappSandbox.window.LOVA_WEBAPP_SUITE.programs),Array.from(catalog[6].programs),'All three exact web app program names must have engines');
let webappItems=[],webappHistory=0;
const findWebappButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findWebappButton(child,label);if(found)return found;}return null;};
for(const program of catalog[6].programs){const host=new TestElement('div');webappSandbox.window.LOVA_WEBAPP_SUITE.mount({tools:host,programName:program,addItems:batch=>{webappHistory++;webappItems.push(...batch)},getItems:()=>webappItems,getSelectedItem:()=>webappItems.at(-1)||null,recordHistory:()=>webappHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Web app engine panel missing: '+program);}
const uiHost=new TestElement('div');webappSandbox.window.LOVA_WEBAPP_SUITE.mount({tools:uiHost,programName:'مخطط واجهات المستخدم',addItems:batch=>{webappHistory++;webappItems.push(...batch)},getItems:()=>webappItems,getSelectedItem:()=>webappItems.at(-1)||null,recordHistory:()=>webappHistory++,refresh:()=>{}});const loginButton=findWebappButton(uiHost,'إنشاء شاشة تسجيل دخول');assert(loginButton);loginButton.click();assert.equal(webappItems.filter(o=>o.webapp?.screen).length,5,'Login wireframe must create a screen and four components');
const flowHost=new TestElement('div');webappSandbox.window.LOVA_WEBAPP_SUITE.mount({tools:flowHost,programName:'خريطة تدفق الشاشات',addItems:batch=>{webappHistory++;webappItems.push(...batch)},getItems:()=>webappItems,getSelectedItem:()=>webappItems.at(-1)||null,recordHistory:()=>webappHistory++,refresh:()=>{}});const pathButton=findWebappButton(flowHost,'إنشاء مسار مستخدم أساسي');assert(pathButton);pathButton.click();assert.equal(webappItems.filter(o=>o.webapp?.screen?.order).length,4,'User flow must create four ordered screens');
const archHost=new TestElement('div');webappSandbox.window.LOVA_WEBAPP_SUITE.mount({tools:archHost,programName:'مخطط بنية التطبيق',addItems:batch=>{webappHistory++;webappItems.push(...batch)},getItems:()=>webappItems,getSelectedItem:()=>webappItems.at(-1)||null,recordHistory:()=>webappHistory++,refresh:()=>{}});const archButton=findWebappButton(archHost,'إنشاء مخطط بنية أساسي');assert(archButton);archButton.click();assert.equal(webappItems.filter(o=>o.webapp?.architecture?.layer).length,4,'Architecture template must create four layers');assert(webappHistory>0,'Web app design edits must enter project history');


assert(app.includes("specialty.id === 'health' && programName && window.LOVA_HEALTH_SUITE"),'Health specialty must mount its dedicated suite');
assert(html.includes('health-suite.js')&&sw.includes('health-suite.js'),'Health suite must load and cache offline');
const healthSource=fs.readFileSync('health-suite.js','utf8');
const healthSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(healthSource,healthSandbox);
assert.deepEqual(Array.from(healthSandbox.window.LOVA_HEALTH_SUITE.programs),Array.from(catalog[8].programs),'All three exact health program names must have engines');
let healthItems=[],healthHistory=0;
const findHealthButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findHealthButton(child,label);if(found)return found;}return null;};
for(const program of catalog[8].programs){const host=new TestElement('div');healthSandbox.window.LOVA_HEALTH_SUITE.mount({tools:host,programName:program,addItems:batch=>{healthHistory++;healthItems.push(...batch)},getItems:()=>healthItems,getSelectedItem:()=>healthItems.at(-1)||null,recordHistory:()=>healthHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Health engine panel missing: '+program);}
const careHost=new TestElement('div');healthSandbox.window.LOVA_HEALTH_SUITE.mount({tools:careHost,programName:'مخطط إجراءات الرعاية',addItems:batch=>{healthHistory++;healthItems.push(...batch)},getItems:()=>healthItems,getSelectedItem:()=>healthItems.at(-1)||null,recordHistory:()=>healthHistory++,refresh:()=>{}});const careButton=findHealthButton(careHost,'إنشاء مسار توثيق عام');assert(careButton);careButton.click();assert.equal(healthItems.filter(o=>o.health?.workflow?.sequence).length,5,'Care documentation template must create five stages');
const clinicHost=new TestElement('div');healthSandbox.window.LOVA_HEALTH_SUITE.mount({tools:clinicHost,programName:'تنظيم مساحة العيادة',addItems:batch=>{healthHistory++;healthItems.push(...batch)},getItems:()=>healthItems,getSelectedItem:()=>healthItems.at(-1)||null,recordHistory:()=>healthHistory++,refresh:()=>{}});const clinicButton=findHealthButton(clinicHost,'إنشاء مخطط عيادة مبدئي');assert(clinicButton);clinicButton.click();assert.equal(healthItems.filter(o=>o.health?.space?.zone).length,5,'Clinic layout must create five spatial zones');
const educationHost=new TestElement('div');healthSandbox.window.LOVA_HEALTH_SUITE.mount({tools:educationHost,programName:'مخطط التوعية الصحية',addItems:batch=>{healthHistory++;healthItems.push(...batch)},getItems:()=>healthItems,getSelectedItem:()=>healthItems.at(-1)||null,recordHistory:()=>healthHistory++,refresh:()=>{}});const boardButton=findHealthButton(educationHost,'إنشاء لوحة توعوية');assert(boardButton);boardButton.click();assert.equal(healthItems.filter(o=>o.health?.education?.reviewStatus==='requires-clinical-review').length,2,'Health education content must require specialist review');assert(healthHistory>0,'Health planning edits must enter project history');


assert(app.includes("specialty.id === 'science' && programName && window.LOVA_SCIENCE_SUITE"),'Science specialty must mount its dedicated suite');
assert(html.includes('science-suite.js')&&sw.includes('science-suite.js'),'Science suite must load and cache offline');
const scienceSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(scienceSuiteCheck,scienceSandbox);
assert.deepEqual(Array.from(scienceSandbox.window.LOVA_SCIENCE_SUITE.programs),Array.from(catalog[9].programs),'All three exact science program names must have engines');
let scienceItems=[],scienceHistory=0;
const findScienceButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findScienceButton(child,label);if(found)return found;}return null;};
for(const program of catalog[9].programs){const host=new TestElement('div');scienceSandbox.window.LOVA_SCIENCE_SUITE.mount({tools:host,programName:program,addItems:batch=>{scienceHistory++;scienceItems.push(...batch)},getItems:()=>scienceItems,getSelectedItem:()=>scienceItems.at(-1)||null,recordHistory:()=>scienceHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Science engine panel missing: '+program);}
const experimentHost=new TestElement('div');scienceSandbox.window.LOVA_SCIENCE_SUITE.mount({tools:experimentHost,programName:'مخطط التجربة العلمية',addItems:batch=>{scienceHistory++;scienceItems.push(...batch)},getItems:()=>scienceItems,getSelectedItem:()=>scienceItems.at(-1)||null,recordHistory:()=>scienceHistory++,refresh:()=>{}});const experimentButton=findScienceButton(experimentHost,'إنشاء مخطط تجربة');assert(experimentButton);experimentButton.click();assert.equal(scienceItems.filter(o=>o.science?.experiment?.order).length,5,'Experiment template must create five ordered steps');
const tableHost=new TestElement('div');scienceSandbox.window.LOVA_SCIENCE_SUITE.mount({tools:tableHost,programName:'تنظيم بيانات التجربة',addItems:batch=>{scienceHistory++;scienceItems.push(...batch)},getItems:()=>scienceItems,getSelectedItem:()=>scienceItems.at(-1)||null,recordHistory:()=>scienceHistory++,refresh:()=>{}});const rowsButton=findScienceButton(tableHost,'إضافة بيانات تجريبية توضيحية');assert(rowsButton);rowsButton.click();assert.equal(scienceItems.filter(o=>o.science?.table?.sample).length,4,'Measurement example must add four rows');
const plotHost=new TestElement('div');scienceSandbox.window.LOVA_SCIENCE_SUITE.mount({tools:plotHost,programName:'رسم العلاقات العلمية',addItems:batch=>{scienceHistory++;scienceItems.push(...batch)},getItems:()=>scienceItems,getSelectedItem:()=>scienceItems.at(-1)||null,recordHistory:()=>scienceHistory++,refresh:()=>{}});const pointsButton=findScienceButton(plotHost,'إضافة مجموعة نقاط توضيحية');assert(pointsButton);pointsButton.click();assert.equal(scienceItems.filter(o=>o.science?.plot?.point?.x!==undefined).length,5,'Plot example must add five points');const regressionButton=findScienceButton(plotHost,'حساب ملخص خطي وصفي');assert(regressionButton);regressionButton.click();assert(scienceHistory>0,'Science edits must enter project history');


assert(app.includes("specialty.id === 'mechanical' && programName && window.LOVA_MECHANICAL_SUITE"),'Mechanical specialty must mount its dedicated suite');
assert(html.includes('mechanical-suite.js')&&sw.includes('mechanical-suite.js'),'Mechanical suite must load and cache offline');
const mechanicalSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(mechanicalSuiteCheck,mechanicalSandbox);
assert.deepEqual(Array.from(mechanicalSandbox.window.LOVA_MECHANICAL_SUITE.programs),Array.from(catalog[10].programs),'All three exact mechanical program names must have engines');
let mechanicalItems=[],mechanicalHistory=0;
const findMechanicalButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findMechanicalButton(child,label);if(found)return found;}return null;};
for(const program of catalog[10].programs){const host=new TestElement('div');mechanicalSandbox.window.LOVA_MECHANICAL_SUITE.mount({tools:host,programName:program,addItems:batch=>{mechanicalHistory++;mechanicalItems.push(...batch)},getItems:()=>mechanicalItems,getSelectedItem:()=>mechanicalItems.at(-1)||null,recordHistory:()=>mechanicalHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Mechanical engine panel missing: '+program);}
const partHost=new TestElement('div');mechanicalSandbox.window.LOVA_MECHANICAL_SUITE.mount({tools:partHost,programName:'رسم أجزاء ميكانيكية 2D',addItems:batch=>{mechanicalHistory++;mechanicalItems.push(...batch)},getItems:()=>mechanicalItems,getSelectedItem:()=>mechanicalItems.at(-1)||null,recordHistory:()=>mechanicalHistory++,refresh:()=>{}});const plateButton=findMechanicalButton(partHost,'إنشاء صفيحة مستطيلة');assert(plateButton);plateButton.click();assert.equal(mechanicalItems.at(-1).mechanical.part.area,6000,'100×60 plate area should equal 6000 mm²');
const assemblyHost=new TestElement('div');mechanicalSandbox.window.LOVA_MECHANICAL_SUITE.mount({tools:assemblyHost,programName:'مخطط التجميع',addItems:batch=>{mechanicalHistory++;mechanicalItems.push(...batch)},getItems:()=>mechanicalItems,getSelectedItem:()=>mechanicalItems.at(-1)||null,recordHistory:()=>mechanicalHistory++,refresh:()=>{}});const assemblyButton=findMechanicalButton(assemblyHost,'إنشاء لوحة تجميع');assert(assemblyButton);assemblyButton.click();assert.equal(mechanicalItems.filter(o=>o.mechanical?.component?.partNumber).length,3,'Assembly template must create three components');
const calcHost=new TestElement('div');mechanicalSandbox.window.LOVA_MECHANICAL_SUITE.mount({tools:calcHost,programName:'حسابات هندسية أولية',addItems:batch=>{mechanicalHistory++;mechanicalItems.push(...batch)},getItems:()=>mechanicalItems,getSelectedItem:()=>mechanicalItems.at(-1)||null,recordHistory:()=>mechanicalHistory++,refresh:()=>{}});const stressButton=findMechanicalButton(calcHost,'حساب الإجهاد المحوري الأولي');assert(stressButton);stressButton.click();assert.equal(mechanicalItems.at(-1).mechanical.calculation.stressMPa,10,'1000 N / 100 mm² should equal 10 MPa');assert(mechanicalHistory>0,'Mechanical edits must enter project history');


assert(app.includes("specialty.id === 'electrical' && programName && window.LOVA_ELECTRICAL_SUITE"),'Electrical suite must mount in the shared workbench');
assert(html.includes('electrical-suite.js')&&sw.includes('electrical-suite.js'),'Electrical suite must load and cache offline');
const electricalSource=fs.readFileSync('electrical-suite.js','utf8');
const electricalSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(electricalSource,electricalSandbox);
assert.deepEqual(Array.from(electricalSandbox.window.LOVA_ELECTRICAL_SUITE.programs),Array.from(catalog[11].programs),'All three electrical program names must have engines');
let electricalItems=[],electricalHistory=0;
const findElectricalButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findElectricalButton(child,label);if(found)return found;}return null;};
for(const program of catalog[11].programs){const host=new TestElement('div');electricalSandbox.window.LOVA_ELECTRICAL_SUITE.mount({tools:host,programName:program,addItems:batch=>{electricalHistory++;electricalItems.push(...batch)},getItems:()=>electricalItems,getSelectedItem:()=>electricalItems.at(-1)||null,recordHistory:()=>electricalHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Electrical engine panel missing: '+program);}
const wireHost=new TestElement('div');electricalSandbox.window.LOVA_ELECTRICAL_SUITE.mount({tools:wireHost,programName:'مخطط التوصيلات',addItems:batch=>{electricalHistory++;electricalItems.push(...batch)},getItems:()=>electricalItems,getSelectedItem:()=>electricalItems.at(-1)||null,recordHistory:()=>electricalHistory++,refresh:()=>{}});const wireButton=findElectricalButton(wireHost,'إضافة وصلة بين طرفين');assert(wireButton);wireButton.click();assert.equal(electricalItems.at(-1).electrical.wiring.from,'A1');assert.equal(electricalItems.at(-1).electrical.wiring.to,'B1');assert(electricalHistory>0,'Electrical changes must enter project history');


assert(app.includes("specialty.id === 'environment' && programName && window.LOVA_ENVIRONMENT_SUITE"),'Environment suite must mount in the shared workbench');
assert(html.includes('environment-suite.js')&&sw.includes('environment-suite.js'),'Environment suite must load and cache offline');
const environmentSource=fs.readFileSync('environment-suite.js','utf8');
const environmentSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(environmentSource,environmentSandbox);
assert.deepEqual(Array.from(environmentSandbox.window.LOVA_ENVIRONMENT_SUITE.programs),Array.from(catalog[13].programs),'Both environment program names must have engines');
let environmentItems=[],environmentHistory=0;
const findEnvironmentButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findEnvironmentButton(child,label);if(found)return found;}return null;};
for(const program of catalog[13].programs){const host=new TestElement('div');environmentSandbox.window.LOVA_ENVIRONMENT_SUITE.mount({tools:host,programName:program,addItems:batch=>{environmentHistory++;environmentItems.push(...batch)},getItems:()=>environmentItems,getSelectedItem:()=>environmentItems.at(-1)||null,recordHistory:()=>environmentHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Environment engine panel missing: '+program);}
const impactHost=new TestElement('div');environmentSandbox.window.LOVA_ENVIRONMENT_SUITE.mount({tools:impactHost,programName:'تقييم الأثر البيئي',addItems:batch=>{environmentHistory++;environmentItems.push(...batch)},getItems:()=>environmentItems,getSelectedItem:()=>environmentItems.at(-1)||null,recordHistory:()=>environmentHistory++,refresh:()=>{}});const impactButton=findEnvironmentButton(impactHost,'إضافة عنصر أثر بيئي');assert(impactButton);impactButton.click();assert.equal(environmentItems.at(-1).environment.impact.status,'unverified');
const energyHost=new TestElement('div');environmentSandbox.window.LOVA_ENVIRONMENT_SUITE.mount({tools:energyHost,programName:'تخطيط موارد الطاقة',addItems:batch=>{environmentHistory++;environmentItems.push(...batch)},getItems:()=>environmentItems,getSelectedItem:()=>environmentItems.at(-1)||null,recordHistory:()=>environmentHistory++,refresh:()=>{}});const supplyButton=findEnvironmentButton(energyHost,'إضافة مصدر طاقة');assert(supplyButton);supplyButton.click();assert.equal(environmentItems.at(-1).environment.energy.role,'supply');assert(environmentHistory>0,'Environment changes must enter project history');


assert(app.includes("specialty.id === 'product' && programName && window.LOVA_PRODUCT_SUITE"),'Product design suite must mount in the shared workbench');
assert(html.includes('product-suite.js')&&sw.includes('product-suite.js'),'Product suite must load and cache offline');
const productSource=fs.readFileSync('product-suite.js','utf8');
const productSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(productSource,productSandbox);
assert.deepEqual(Array.from(productSandbox.window.LOVA_PRODUCT_SUITE.programs),Array.from(catalog[14].programs),'Both product design programs must have engines');
let productItems=[],productHistory=0;
const findProductButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findProductButton(child,label);if(found)return found;}return null;};
for(const program of catalog[14].programs){const host=new TestElement('div');productSandbox.window.LOVA_PRODUCT_SUITE.mount({tools:host,programName:program,addItems:batch=>{productHistory++;productItems.push(...batch)},getItems:()=>productItems,getSelectedItem:()=>productItems.at(-1)||null,recordHistory:()=>productHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Product engine panel missing: '+program);}
const componentHost=new TestElement('div');productSandbox.window.LOVA_PRODUCT_SUITE.mount({tools:componentHost,programName:'تخطيط المنتج ومكوناته',addItems:batch=>{productHistory++;productItems.push(...batch)},getItems:()=>productItems,getSelectedItem:()=>productItems.at(-1)||null,recordHistory:()=>productHistory++,refresh:()=>{}});const groupButton=findProductButton(componentHost,'إنشاء مجموعة مكونات نموذجية');assert(groupButton);groupButton.click();assert.equal(productItems.filter(o=>o.product?.component).length,3,'Product example must create three components');
const specHost=new TestElement('div');productSandbox.window.LOVA_PRODUCT_SUITE.mount({tools:specHost,programName:'لوحة مواصفات المنتج',addItems:batch=>{productHistory++;productItems.push(...batch)},getItems:()=>productItems,getSelectedItem:()=>productItems.at(-1)||null,recordHistory:()=>productHistory++,refresh:()=>{}});const materialButton=findProductButton(specHost,'إضافة بطاقة مادة');assert(materialButton);materialButton.click();assert.equal(productItems.at(-1).product.material.name,'ألمنيوم');assert(productHistory>0,'Product design changes must enter project history');


assert(app.includes("specialty.id === 'furniture' && programName && window.LOVA_FURNITURE_SUITE"),'Furniture suite must mount in the shared workbench');
assert(html.includes('furniture-suite.js')&&sw.includes('furniture-suite.js'),'Furniture suite must load and cache offline');
const furnitureSource=fs.readFileSync('furniture-suite.js','utf8');
const furnitureSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(furnitureSource,furnitureSandbox);
assert.deepEqual(Array.from(furnitureSandbox.window.LOVA_FURNITURE_SUITE.programs),Array.from(catalog[15].programs),'Both furniture program names must have engines');
let furnitureItems=[],furnitureHistory=0;
const findFurnitureButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findFurnitureButton(child,label);if(found)return found;}return null;};
for(const program of catalog[15].programs){const host=new TestElement('div');furnitureSandbox.window.LOVA_FURNITURE_SUITE.mount({tools:host,programName:program,addItems:batch=>{furnitureHistory++;furnitureItems.push(...batch)},getItems:()=>furnitureItems,getSelectedItem:()=>furnitureItems.at(-1)||null,recordHistory:()=>furnitureHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Furniture engine panel missing: '+program);}
const planHost=new TestElement('div');furnitureSandbox.window.LOVA_FURNITURE_SUITE.mount({tools:planHost,programName:'مخطط قطعة الأثاث',addItems:batch=>{furnitureHistory++;furnitureItems.push(...batch)},getItems:()=>furnitureItems,getSelectedItem:()=>furnitureItems.at(-1)||null,recordHistory:()=>furnitureHistory++,refresh:()=>{}});const cabinetButton=findFurnitureButton(planHost,'إنشاء خزانة نموذجية');assert(cabinetButton);cabinetButton.click();assert.equal(furnitureItems.filter(o=>o.furniture?.part).length,3,'Furniture example should create three panels');
furnitureItems=[];const cutHost=new TestElement('div');furnitureSandbox.window.LOVA_FURNITURE_SUITE.mount({tools:cutHost,programName:'قائمة القص والتجميع',addItems:batch=>{furnitureHistory++;furnitureItems.push(...batch)},getItems:()=>furnitureItems,getSelectedItem:()=>furnitureItems.at(-1)||null,recordHistory:()=>furnitureHistory++,refresh:()=>{}});const cutButton=findFurnitureButton(cutHost,'إضافة قطعة للقائمة');assert(cutButton);cutButton.click();assert.equal(furnitureItems.at(-1).furniture.cut.partNumber,'C-1');assert(furnitureHistory>0,'Furniture changes must enter project history');


assert(app.includes("specialty.id === 'fashion' && programName && window.LOVA_FASHION_SUITE"),'Fashion suite must mount in the shared workbench');
assert(html.includes('fashion-suite.js')&&sw.includes('fashion-suite.js'),'Fashion suite must load and cache offline');
const fashionSource=fs.readFileSync('fashion-suite.js','utf8');
const fashionSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(fashionSource,fashionSandbox);
assert.deepEqual(Array.from(fashionSandbox.window.LOVA_FASHION_SUITE.programs),Array.from(catalog[16].programs),'Both fashion program names must have engines');
let fashionItems=[],fashionHistory=0;
const findFashionButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findFashionButton(child,label);if(found)return found;}return null;};
for(const program of catalog[16].programs){const host=new TestElement('div');fashionSandbox.window.LOVA_FASHION_SUITE.mount({tools:host,programName:program,addItems:batch=>{fashionHistory++;fashionItems.push(...batch)},getItems:()=>fashionItems,getSelectedItem:()=>fashionItems.at(-1)||null,recordHistory:()=>fashionHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Fashion engine panel missing: '+program);}
const designHost=new TestElement('div');fashionSandbox.window.LOVA_FASHION_SUITE.mount({tools:designHost,programName:'لوحة تصميم الأزياء',addItems:batch=>{fashionHistory++;fashionItems.push(...batch)},getItems:()=>fashionItems,getSelectedItem:()=>fashionItems.at(-1)||null,recordHistory:()=>fashionHistory++,refresh:()=>{}});const garmentButton=findFashionButton(designHost,'إضافة شكل قطعة ملابس');assert(garmentButton);garmentButton.click();assert.equal(fashionItems.at(-1).fashion.garment.type,'top');
const collectionHost=new TestElement('div');fashionSandbox.window.LOVA_FASHION_SUITE.mount({tools:collectionHost,programName:'تخطيط مجموعة الأزياء',addItems:batch=>{fashionHistory++;fashionItems.push(...batch)},getItems:()=>fashionItems,getSelectedItem:()=>fashionItems.at(-1)||null,recordHistory:()=>fashionHistory++,refresh:()=>{}});const lookButton=findFashionButton(collectionHost,'إضافة إطلالة للمجموعة');assert(lookButton);lookButton.click();assert.equal(fashionItems.at(-1).fashion.look.lookNumber,1);assert(fashionHistory>0,'Fashion changes must enter project history');


assert(app.includes("specialty.id === 'photo' && programName && window.LOVA_PHOTO_SUITE"),'Photo suite must mount in shared workbench');
assert(html.includes('photo-suite.js')&&sw.includes('photo-suite.js'),'Photo suite must load and cache offline');
const photoSource=fs.readFileSync('photo-suite.js','utf8');
const photoSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(photoSource,photoSandbox);
assert.deepEqual(Array.from(photoSandbox.window.LOVA_PHOTO_SUITE.programs),Array.from(catalog[17].programs),'Both photography program names must have engines');
let photoItems=[],photoHistory=0;
const findPhotoButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findPhotoButton(child,label);if(found)return found;}return null;};
for(const program of catalog[17].programs){const host=new TestElement('div');photoSandbox.window.LOVA_PHOTO_SUITE.mount({tools:host,programName:program,addItems:batch=>{photoHistory++;photoItems.push(...batch)},getItems:()=>photoItems,getSelectedItem:()=>photoItems.at(-1)||null,recordHistory:()=>photoHistory++,refresh:()=>{}});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Photo engine panel missing: '+program);}
const shotHost=new TestElement('div');photoSandbox.window.LOVA_PHOTO_SUITE.mount({tools:shotHost,programName:'تخطيط جلسة التصوير',addItems:batch=>{photoHistory++;photoItems.push(...batch)},getItems:()=>photoItems,getSelectedItem:()=>photoItems.at(-1)||null,recordHistory:()=>photoHistory++,refresh:()=>{}});const shotButton=findPhotoButton(shotHost,'إضافة لقطة إلى القائمة');assert(shotButton);shotButton.click();assert.equal(photoItems.at(-1).photo.shot.number,1);
const storyHost=new TestElement('div');photoSandbox.window.LOVA_PHOTO_SUITE.mount({tools:storyHost,programName:'لوحة القصة البصرية',addItems:batch=>{photoHistory++;photoItems.push(...batch)},getItems:()=>photoItems,getSelectedItem:()=>photoItems.at(-1)||null,recordHistory:()=>photoHistory++,refresh:()=>{}});const frameButton=findPhotoButton(storyHost,'إضافة إطار مشهد');assert(frameButton);frameButton.click();assert.equal(photoItems.at(-1).photo.frame.number,1);assert(photoHistory>0,'Photography changes must enter project history');


const photoToolLabels=['إنشاء لوحة جلسة','إضافة لقطة إلى القائمة','إضافة ملاحظة إضاءة','إضافة خطوة لتسلسل التصوير','تصدير قائمة اللقطات CSV'];
const photoPlanHost=new TestElement('div');
photoSandbox.window.LOVA_PHOTO_SUITE.mount({tools:photoPlanHost,programName:'تخطيط جلسة التصوير',addItems:batch=>photoItems.push(...batch),getItems:()=>photoItems,getSelectedItem:()=>photoItems.at(-1)||null,recordHistory:()=>photoHistory++,refresh:()=>{}});
for(const label of photoToolLabels)assert(findPhotoButton(photoPlanHost,label),'Missing photography planning tool: '+label);
const storyToolLabels=['إنشاء لوحة Storyboard','إضافة إطار مشهد','إضافة ملاحظة مشهد','إضافة ملاحظة إضاءة','إضافة خطوة لتسلسل المشاهد','تصدير فهرس Storyboard CSV'];
const photoStoryHost=new TestElement('div');
photoSandbox.window.LOVA_PHOTO_SUITE.mount({tools:photoStoryHost,programName:'لوحة القصة البصرية',addItems:batch=>photoItems.push(...batch),getItems:()=>photoItems,getSelectedItem:()=>photoItems.at(-1)||null,recordHistory:()=>photoHistory++,refresh:()=>{}});
for(const label of storyToolLabels)assert(findPhotoButton(photoStoryHost,label),'Missing visual storyboard tool: '+label);


assert(app.includes("specialty.id === 'film' && programName && window.LOVA_FILM_SUITE"),'Film suite must mount in shared workbench');
assert(html.includes('film-suite.js')&&sw.includes('film-suite.js'),'Film suite must load and cache offline');
const filmSource=fs.readFileSync('film-suite.js','utf8');
const filmSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(filmSource,filmSandbox);
assert.deepEqual(Array.from(filmSandbox.window.LOVA_FILM_SUITE.programs),Array.from(catalog[18].programs),'Both exact film program names must have engines');
let filmItems=[],filmHistory=0;
const findFilmButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findFilmButton(child,label);if(found)return found;}return null;};
for(const program of catalog[18].programs){const host=new TestElement('div');filmSandbox.window.LOVA_FILM_SUITE.mount({tools:host,programName:program,addItems:batch=>{filmHistory++;filmItems.push(...batch)},getItems:()=>filmItems});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Film engine panel missing: '+program);}
const filmBoardHost=new TestElement('div');
filmSandbox.window.LOVA_FILM_SUITE.mount({tools:filmBoardHost,programName:'لوحة المشاهد',addItems:batch=>{filmHistory++;filmItems.push(...batch)},getItems:()=>filmItems});
for(const label of ['إنشاء لوحة المشاهد','إضافة مشهد','إضافة لقطة للمشهد','إضافة موقع تصوير','إضافة خطوة لتسلسل المشاهد','تصدير فهرس المشاهد CSV'])assert(findFilmButton(filmBoardHost,label),'Missing storyboard tool: '+label);
findFilmButton(filmBoardHost,'إضافة مشهد').click();assert(filmItems.at(-1).film.scene.number===1,'Film scene creation must number the scene');
const filmScheduleHost=new TestElement('div');
filmSandbox.window.LOVA_FILM_SUITE.mount({tools:filmScheduleHost,programName:'جدول التصوير',addItems:batch=>{filmHistory++;filmItems.push(...batch)},getItems:()=>filmItems});
for(const label of ['إنشاء جدول الإنتاج','إضافة يوم تصوير','إضافة مشهد إلى الجدول','إضافة موقع إلى الجدول','إضافة ملاحظة إنتاج','تصدير جدول الإنتاج CSV'])assert(findFilmButton(filmScheduleHost,label),'Missing production schedule tool: '+label);
findFilmButton(filmScheduleHost,'إضافة يوم تصوير').click();assert(filmItems.at(-1).film.shootDay.number===1,'Film shoot-day creation must be numbered');assert(filmHistory>0,'Film planning edits must enter project history');


assert(app.includes("specialty.id === 'education' && programName && window.LOVA_EDUCATION_SUITE"),'Education suite must mount in shared workbench');
assert(html.includes('education-suite.js')&&sw.includes('education-suite.js'),'Education suite must load and cache offline');
const educationSource=fs.readFileSync('education-suite.js','utf8');
const educationSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(educationSource,educationSandbox);
assert.deepEqual(Array.from(educationSandbox.window.LOVA_EDUCATION_SUITE.programs),Array.from(catalog[19].programs),'Both exact education program names must have engines');
let educationItems=[],educationHistory=0;
const findEducationButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findEducationButton(child,label);if(found)return found;}return null;};
for(const program of catalog[19].programs){const host=new TestElement('div');educationSandbox.window.LOVA_EDUCATION_SUITE.mount({tools:host,programName:program,addItems:batch=>{educationHistory++;educationItems.push(...batch)},getItems:()=>educationItems});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Education engine panel missing: '+program);}
const educationPlanHost=new TestElement('div');
educationSandbox.window.LOVA_EDUCATION_SUITE.mount({tools:educationPlanHost,programName:'تصميم خطة تعليمية',addItems:batch=>{educationHistory++;educationItems.push(...batch)},getItems:()=>educationItems});
for(const label of ['إنشاء خطة تعليمية','إضافة هدف تعلم','إضافة مخرج تعلم','إضافة وحدة تعليمية','إضافة مورد تعليمي','إضافة أسلوب تقييم','تصدير عناصر البرنامج CSV','تصدير بيانات البرنامج JSON'])assert(findEducationButton(educationPlanHost,label),'Missing education plan tool: '+label);
findEducationButton(educationPlanHost,'إضافة هدف تعلم').click();assert.equal(educationItems.at(-1).education.type,'goal','Education goal action must create a goal record');
const educationLessonHost=new TestElement('div');
educationSandbox.window.LOVA_EDUCATION_SUITE.mount({tools:educationLessonHost,programName:'مخطط الدرس والأنشطة',addItems:batch=>{educationHistory++;educationItems.push(...batch)},getItems:()=>educationItems});
for(const label of ['إنشاء مخطط الدرس','إضافة مرحلة درس','إضافة نشاط تعليمي','إضافة مادة / وسيلة تعليمية','إضافة سؤال تحقق من الفهم','إضافة واجب أو مهمة','تصدير عناصر البرنامج CSV','تصدير بيانات البرنامج JSON'])assert(findEducationButton(educationLessonHost,label),'Missing lesson planning tool: '+label);
findEducationButton(educationLessonHost,'إضافة مرحلة درس').click();assert.equal(educationItems.at(-1).education.type,'stage','Lesson stage action must create a stage record');
assert(educationHistory>0,'Education changes must enter project history');


assert(app.includes("specialty.id === 'business' && programName && window.LOVA_BUSINESS_SUITE"),'Business suite must mount in shared workbench');
assert(html.includes('business-suite.js')&&sw.includes('business-suite.js'),'Business suite must load and cache offline');
const businessSource=fs.readFileSync('business-suite.js','utf8');
const businessSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(businessSource,businessSandbox);
assert.deepEqual(Array.from(businessSandbox.window.LOVA_BUSINESS_SUITE.programs),Array.from(catalog[20].programs),'Both exact business program names must have engines');
let businessItems=[],businessHistory=0;
const findBusinessButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findBusinessButton(child,label);if(found)return found;}return null;};
for(const program of catalog[20].programs){const host=new TestElement('div');businessSandbox.window.LOVA_BUSINESS_SUITE.mount({tools:host,programName:program,addItems:batch=>{businessHistory++;businessItems.push(...batch)},getItems:()=>businessItems});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Business engine panel missing: '+program);}
const modelHost=new TestElement('div');
businessSandbox.window.LOVA_BUSINESS_SUITE.mount({tools:modelHost,programName:'نموذج العمل التجاري',addItems:batch=>{businessHistory++;businessItems.push(...batch)},getItems:()=>businessItems});
for(const label of ['إنشاء نموذج العمل','إضافة شريحة عملاء','إضافة قيمة مقترحة','إضافة قناة توزيع / وصول','إضافة علاقة مع العملاء','إضافة مورد رئيسي','إضافة نشاط رئيسي','إضافة شريك رئيسي','إضافة بند تكلفة','إضافة مصدر إيراد','تصدير تقرير CSV','تصدير بيانات JSON'])assert(findBusinessButton(modelHost,label),'Missing business model tool: '+label);
findBusinessButton(modelHost,'إضافة شريحة عملاء').click();assert.equal(businessItems.at(-1).business.type,'customerSegment','Customer segment action must create a structured record');
const campaignHost=new TestElement('div');
businessSandbox.window.LOVA_BUSINESS_SUITE.mount({tools:campaignHost,programName:'خطة الحملة التسويقية',addItems:batch=>{businessHistory++;businessItems.push(...batch)},getItems:()=>businessItems});
for(const label of ['إنشاء خطة الحملة','إضافة جمهور مستهدف','إضافة رسالة تسويقية','إضافة قناة تسويقية','إضافة قطعة محتوى','إضافة مرحلة زمنية','إضافة مؤشر أداء KPI','إضافة إجراء / مهمة','تصدير تقرير CSV','تصدير بيانات JSON'])assert(findBusinessButton(campaignHost,label),'Missing marketing campaign tool: '+label);
findBusinessButton(campaignHost,'إضافة مؤشر أداء KPI').click();assert.equal(businessItems.at(-1).business.type,'metric','Campaign KPI action must create a metric record');
assert(businessHistory>0,'Business edits must enter project history');


assert(app.includes("specialty.id === 'urban' && programName && window.LOVA_URBAN_SUITE"),'Urban suite must mount in shared workbench');
assert(html.includes('urban-suite.js')&&sw.includes('urban-suite.js'),'Urban suite must load and cache offline');
const urbanSource=fs.readFileSync('urban-suite.js','utf8');
const urbanSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(urbanSource,urbanSandbox);
assert.deepEqual(Array.from(urbanSandbox.window.LOVA_URBAN_SUITE.programs),Array.from(catalog[21].programs),'Both exact urban program names must have engines');
let urbanItems=[],urbanHistory=0;
const findUrbanButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findUrbanButton(child,label);if(found)return found;}return null;};
for(const program of catalog[21].programs){const host=new TestElement('div');urbanSandbox.window.LOVA_URBAN_SUITE.mount({tools:host,programName:program,addItems:batch=>{urbanHistory++;urbanItems.push(...batch)},getItems:()=>urbanItems});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Urban engine panel missing: '+program);}
const landHost=new TestElement('div');
urbanSandbox.window.LOVA_URBAN_SUITE.mount({tools:landHost,programName:'مخطط استعمالات الأراضي',addItems:batch=>{urbanHistory++;urbanItems.push(...batch)},getItems:()=>urbanItems});
for(const label of ['إنشاء مخطط استعمالات الأراضي','إضافة منطقة سكنية','إضافة منطقة تجارية','إضافة منطقة خدمية','إضافة منطقة صناعية','إضافة مساحة خضراء','إضافة طريق / ممر','إضافة عنصر من مفتاح الخريطة','تصدير سجل التخطيط CSV','تصدير بيانات التخطيط JSON'])assert(findUrbanButton(landHost,label),'Missing land-use planning tool: '+label);
findUrbanButton(landHost,'إضافة منطقة سكنية').click();assert.equal(urbanItems.at(-1).urban.type,'residential');assert.equal(urbanItems.at(-1).urban.areaM2,400,'Urban land-use area must be calculated from dimensions');
const districtHost=new TestElement('div');
urbanSandbox.window.LOVA_URBAN_SUITE.mount({tools:districtHost,programName:'تخطيط الأحياء',addItems:batch=>{urbanHistory++;urbanItems.push(...batch)},getItems:()=>urbanItems});
for(const label of ['إنشاء مخطط الحي','إضافة كتلة سكنية','إضافة مدرسة / مرفق تعليمي','إضافة مرفق صحي','إضافة مرفق عام','إضافة شارع / طريق','إضافة حديقة / مساحة عامة','إضافة عنصر من مفتاح الخريطة','تصدير سجل التخطيط CSV','تصدير بيانات التخطيط JSON'])assert(findUrbanButton(districtHost,label),'Missing district planning tool: '+label);
findUrbanButton(districtHost,'إضافة شارع / طريق').click();assert.equal(urbanItems.at(-1).urban.type,'street');assert(urbanHistory>0,'Urban planning edits must enter project history');


assert(app.includes("specialty.id === 'arts' && programName && window.LOVA_ARTS_SUITE"),'Arts suite must mount in shared workbench');
assert(html.includes('arts-suite.js')&&sw.includes('arts-suite.js'),'Arts suite must load and cache offline');
const artsSource=fs.readFileSync('arts-suite.js','utf8');
const artsSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(artsSource,artsSandbox);
assert.deepEqual(Array.from(artsSandbox.window.LOVA_ARTS_SUITE.programs),Array.from(catalog[22].programs),'Both exact arts program names must have engines');
let artsItems=[],artsHistory=0;
const findArtsButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findArtsButton(child,label);if(found)return found;}return null;};
for(const program of catalog[22].programs){const host=new TestElement('div');artsSandbox.window.LOVA_ARTS_SUITE.mount({tools:host,programName:program,addItems:batch=>{artsHistory++;artsItems.push(...batch)},getItems:()=>artsItems});assert(host.children.length===1&&host.children[0].children.some(n=>n.tagName==='button'),'Arts engine panel missing: '+program);}
const drawingHost=new TestElement('div');
artsSandbox.window.LOVA_ARTS_SUITE.mount({tools:drawingHost,programName:'لوحة الرسم والتكوين',addItems:batch=>{artsHistory++;artsItems.push(...batch)},getItems:()=>artsItems});
for(const label of ['إضافة مستطيل','إضافة دائرة / بيضاوي','إضافة خط','إضافة مساحة لونية','إضافة عنصر نصي','إضافة طبقة تكوين','تصدير التكوين SVG','تصدير سجل العناصر CSV','تصدير بيانات العمل JSON'])assert(findArtsButton(drawingHost,label),'Missing drawing tool: '+label);
findArtsButton(drawingHost,'إضافة مستطيل').click();assert.equal(artsItems.at(-1).arts.kind,'rect');assert.equal(artsItems.at(-1).arts.geometry.width,120);
const artsPlanHost=new TestElement('div');
artsSandbox.window.LOVA_ARTS_SUITE.mount({tools:artsPlanHost,programName:'تخطيط العمل الفني',addItems:batch=>{artsHistory++;artsItems.push(...batch)},getItems:()=>artsItems});
for(const label of ['إنشاء مخطط العمل الفني','إضافة منطقة رئيسية','إضافة منطقة ثانوية','إضافة نقطة تركيز','إضافة طبقة خلفية','إضافة طبقة تفاصيل','إضافة ملاحظة تكوين','إضافة عينة لون','تصدير التكوين SVG','تصدير سجل العناصر CSV','تصدير بيانات العمل JSON'])assert(findArtsButton(artsPlanHost,label),'Missing art planning tool: '+label);
findArtsButton(artsPlanHost,'إضافة نقطة تركيز').click();assert.equal(artsItems.at(-1).arts.kind,'focalPoint');assert(artsHistory>0,'Arts edits must enter project history');


assert(app.includes("specialty.id === 'survey' && programName && window.LOVA_SURVEY_SUITE"),'Survey suite must mount in shared workbench');
assert(html.includes('survey-suite.js')&&sw.includes('survey-suite.js'),'Survey suite must load and cache offline');
assert(sw.includes("lova-static-v34"),'Service worker cache version must advance for final specialty engines');
const surveySource=fs.readFileSync('survey-suite.js','utf8');
const surveySandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(surveySource,surveySandbox);
assert.deepEqual(Array.from(surveySandbox.window.LOVA_SURVEY_SUITE.programs),Array.from(catalog[23].programs),'Both exact survey and GIS program names must have engines');
let surveyItems=[],surveyHistory=0;
const findSurveyButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findSurveyButton(child,label);if(found)return found;}return null;};
for(const program of catalog[23].programs){const host=new TestElement('div');surveySandbox.window.LOVA_SURVEY_SUITE.mount({tools:host,programName:program,addItems:batch=>{surveyHistory++;surveyItems.push(...batch)},getItems:()=>surveyItems,updateItem:(previous,next)=>{const index=surveyItems.indexOf(previous);if(index>=0){surveyHistory++;surveyItems[index]=next;}}});assert(host.children.some(n=>n.children?.some(child=>child.tagName==='button')),'Survey/GIS engine panel missing: '+program);}
const siteHost=new TestElement('div');
surveySandbox.window.LOVA_SURVEY_SUITE.mount({tools:siteHost,programName:'مخطط المسح الموقعي',addItems:batch=>{surveyHistory++;surveyItems.push(...batch)},getItems:()=>surveyItems});
for(const label of ['إنشاء مخطط المسح الموقعي','إضافة نقطة مسح','إضافة حد / منطقة','إضافة قياس مسافة','إضافة ملاحظة ميدانية','تصدير معاينة SVG','تصدير سجل العناصر CSV','تصدير GeoJSON','تصدير بيانات المسح JSON'])assert(findSurveyButton(siteHost,label),'Missing site-survey action: '+label);
findSurveyButton(siteHost,'إضافة نقطة مسح').click();assert.equal(surveyItems.at(-1).survey.geometry.type,'Point');assert.deepEqual(Array.from(surveyItems.at(-1).survey.geometry.coordinates),[100,100]);
findSurveyButton(siteHost,'إضافة قياس مسافة').click();assert.equal(surveyItems.at(-1).survey.geometry.type,'LineString');
const gisHost=new TestElement('div');
surveySandbox.window.LOVA_SURVEY_SUITE.mount({tools:gisHost,programName:'طبقات GIS المبسطة',addItems:batch=>{surveyHistory++;surveyItems.push(...batch)},getItems:()=>surveyItems});
for(const label of ['إنشاء لوحة طبقات GIS','إضافة طبقة','إضافة معلم نقطي','إضافة معلم خطي','إضافة معلم منطقة','إضافة سمة للمعلم','إضافة ملاحظة للطبقة','تصدير معاينة SVG','تصدير سجل العناصر CSV','تصدير GeoJSON','تصدير بيانات المسح JSON'])assert(findSurveyButton(gisHost,label),'Missing GIS action: '+label);
findSurveyButton(gisHost,'إضافة معلم منطقة').click();assert.equal(surveyItems.at(-1).survey.geometry.type,'Polygon');
findSurveyButton(gisHost,'إضافة سمة للمعلم').click();assert(Object.hasOwn(surveyItems.at(-1).survey.attributes,'الوصف'),'GIS attributes must be editable on the latest project feature');assert(surveyHistory>=4,'GIS attribute edits must be recorded in project history');
assert(surveyHistory>0,'Survey/GIS edits must enter project history');


assert(app.includes("specialty.id === 'agriculture' && programName && window.LOVA_AGRICULTURE_SUITE"),'Agriculture suite must mount in shared workbench');
assert(html.includes('agriculture-suite.js')&&sw.includes('agriculture-suite.js'),'Agriculture engine must load and be cached offline');
assert(sw.includes("lova-static-v34"),'PWA cache version must advance for agricultural engine');
const agricultureSource=fs.readFileSync('agriculture-suite.js','utf8');
const agricultureSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:function(){}};
vm.runInNewContext(agricultureSource,agricultureSandbox);
assert.deepEqual(Array.from(agricultureSandbox.window.LOVA_AGRICULTURE_SUITE.programs),Array.from(catalog[7].programs),'All exact agricultural program names must have native engines');
let agricultureItems=[],agricultureHistory=0;
const findAgriButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findAgriButton(child,label);if(found)return found;}return null;};
const mountAgri=program=>{const host=new TestElement('div');agricultureSandbox.window.LOVA_AGRICULTURE_SUITE.mount({tools:host,programName:program,addItems:batch=>{agricultureHistory++;agricultureItems.push(...batch)},getItems:()=>agricultureItems});return host;};
const fieldHost=mountAgri('تخطيط الحقول');
for(const label of ['إنشاء مخطط الحقل','إضافة منطقة / قطعة','إضافة منطقة خدمة','تصدير معاينة SVG','تصدير سجل التخطيط CSV','تصدير بيانات التخطيط JSON'])assert(findAgriButton(fieldHost,label),'Missing field-planning action: '+label);
findAgriButton(fieldHost,'إنشاء مخطط الحقل').click();
assert.equal(agricultureItems.at(-1).agriculture.geometry.type,'Polygon');
assert.equal(agricultureItems.at(-1).agriculture.areaM2,6000);
const irrigationHost=mountAgri('تصميم شبكة الري');
for(const label of ['إنشاء مخطط شبكة الري','إضافة خط رئيسي','إضافة خط فرعي','إضافة نقطة توزيع مياه','إضافة قطاع ري','تصدير معاينة SVG','تصدير سجل التخطيط CSV','تصدير بيانات التخطيط JSON'])assert(findAgriButton(irrigationHost,label),'Missing irrigation action: '+label);
findAgriButton(irrigationHost,'إضافة خط فرعي').click();assert.equal(agricultureItems.at(-1).agriculture.geometry.type,'LineString');
findAgriButton(irrigationHost,'إضافة نقطة توزيع مياه').click();assert.equal(agricultureItems.at(-1).agriculture.geometry.type,'Point');
const cropHost=mountAgri('تخطيط المحاصيل وتقدير المساحات');
for(const label of ['إنشاء تخطيط صفوف المحاصيل','إضافة منطقة زراعة','حساب المساحة دون إضافة عنصر','تصدير معاينة SVG','تصدير سجل التخطيط CSV','تصدير بيانات التخطيط JSON'])assert(findAgriButton(cropHost,label),'Missing crop-planning action: '+label);
findAgriButton(cropHost,'إنشاء تخطيط صفوف المحاصيل').click();
assert.equal(agricultureItems.at(-1).agriculture.geometry.type,'MultiLineString');
assert.equal(agricultureItems.at(-1).agriculture.rowCount,13);
assert(agricultureHistory>=3,'Agricultural objects must enter the project history pipeline');

{
const healthSuiteRuntimeSource=fs.readFileSync('health-suite.js','utf8');
const healthBehaviorBlobs=[];
const suiteHealthSandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},URL:{createObjectURL:blob=>{healthBehaviorBlobs.push(blob);return 'blob:health-test';},revokeObjectURL:()=>{}},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';},Option:function(label,value){this.text=label;this.value=value;}};
vm.runInNewContext(healthSuiteRuntimeSource,suiteHealthSandbox);
assert.deepEqual(Array.from(suiteHealthSandbox.window.LOVA_HEALTH_SUITE.programs),Array.from(catalog[8].programs),'Health suite must declare all exact catalog programs');
let healthBehaviorItems=[],healthBehaviorHistory=0;
const findHealthButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findHealthButton(child,label);if(found)return found;}return null;};
const mountHealth=program=>{const host=new TestElement('div');suiteHealthSandbox.window.LOVA_HEALTH_SUITE.mount({tools:host,programName:program,addItems:batch=>{healthBehaviorHistory++;healthBehaviorItems.push(...batch)},getItems:()=>healthBehaviorItems});return host;};
const careHost=mountHealth('مخطط إجراءات الرعاية');
for(const label of ['إنشاء مسار توثيق عام','إضافة مرحلة','إضافة توثيق','إضافة إحالة / تسليم','تصدير جدول الإجراءات CSV','تصدير معاينة SVG','تصدير بيانات مساحة الصحة JSON'])assert(findHealthButton(careHost,label),'Missing care workflow tool: '+label);
findHealthButton(careHost,'إنشاء مسار توثيق عام').click();
const careItems=healthBehaviorItems.filter(o=>o.health?.program==='مخطط إجراءات الرعاية');
assert.equal(careItems.length,5,'Care workflow template must create five stages');
assert.deepEqual(careItems.map(o=>o.health.workflow.sequence),[1,2,3,4,5],'Care workflow stages must be sequential');
assert(careItems.some(o=>o.kind==='health-decision'),'Care workflow must include a decision node');
findHealthButton(careHost,'إضافة مرحلة').click();
assert.equal(healthBehaviorItems.at(-1).health.workflow.sequence,6,'Manually added care stages must continue the sequence');
findHealthButton(careHost,'تصدير معاينة SVG').click();
assert(healthBehaviorBlobs.at(-1).type==='image/svg+xml','Health workflow SVG export must produce SVG content');

const clinicHost=mountHealth('تنظيم مساحة العيادة');
for(const label of ['إنشاء مخطط عيادة مبدئي','إضافة غرفة / قسم','إضافة منطقة خدمات','تصدير جدول المساحات CSV','تصدير معاينة SVG','تصدير بيانات مساحة الصحة JSON'])assert(findHealthButton(clinicHost,label),'Missing clinic planning tool: '+label);
findHealthButton(clinicHost,'إنشاء مخطط عيادة مبدئي').click();
const clinicItems=healthBehaviorItems.filter(o=>o.health?.program==='تنظيم مساحة العيادة');
assert.equal(clinicItems.length,5,'Clinic template must create all five planned spaces');
assert.equal(clinicItems[0].health.space.area,26000,'Clinic room area must be calculated from its dimensions');
assert.equal(clinicItems[0].health.space.unit,'drawing-square-units','Clinic area units must be explicit, not mislabeled as m²');
findHealthButton(clinicHost,'إضافة غرفة / قسم').click();
assert(healthBehaviorItems.at(-1).health.space.zone,'Custom clinic room must preserve its zone category');
findHealthButton(clinicHost,'إضافة منطقة خدمات').click();
assert.equal(healthBehaviorItems.at(-1).kind,'health-service-zone','Clinic service zone must create a renderable project item');
findHealthButton(clinicHost,'تصدير معاينة SVG').click();
assert(healthBehaviorBlobs.at(-1).type==='image/svg+xml','Clinic SVG export must produce SVG content');

const awarenessHost=mountHealth('مخطط التوعية الصحية');
for(const label of ['إنشاء لوحة توعوية','إضافة عنوان توعوي','إضافة مساحة رسالة','تصدير قائمة محتوى التوعية CSV','تصدير معاينة SVG','تصدير بيانات مساحة الصحة JSON'])assert(findHealthButton(awarenessHost,label),'Missing health awareness tool: '+label);
findHealthButton(awarenessHost,'إنشاء لوحة توعوية').click();
const awarenessItems=healthBehaviorItems.filter(o=>o.health?.program==='مخطط التوعية الصحية');
assert.equal(awarenessItems.length,3,'Awareness board template must create a board, headline and message');
assert(awarenessItems.filter(o=>o.health.education.role==='body').every(o=>o.health.education.reviewStatus==='requires-clinical-review'),'Health awareness message content must be flagged for clinical review');
findHealthButton(awarenessHost,'إضافة عنوان توعوي').click();
assert.equal(healthBehaviorItems.at(-1).health.education.role,'headline','Awareness headline must be structured');
findHealthButton(awarenessHost,'إضافة مساحة رسالة').click();
assert.equal(healthBehaviorItems.at(-1).health.education.role,'body','Awareness message must be structured');
findHealthButton(awarenessHost,'تصدير معاينة SVG').click();
assert(healthBehaviorBlobs.at(-1).type==='image/svg+xml','Health awareness SVG export must produce SVG content');
assert(healthBehaviorHistory>=8,'Health suite additions must enter the shared project history callback');

}


{
  // Expanded three-specialty behavior and native SVG export checks.
  const makeRuntime=(source,globalName)=>{const blobs=[];const sandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';blobs.push(this);},URL:{createObjectURL:blob=>'blob:'+blobs.length,revokeObjectURL:()=>{}}};vm.runInNewContext(source,sandbox);return{suite:sandbox.window[globalName],blobs};};
  const button=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=button(child,label);if(found)return found;}return null;};
  const mount=(runtime,program,items,history)=>{const host=new TestElement('div');runtime.suite.mount({tools:host,programName:program,addItems:batch=>{history.count++;items.push(...batch);},getItems:()=>items,getSelectedItem:()=>items.at(-1)||null,recordHistory:()=>history.count++,refresh:()=>{}});return host;};
  const scienceRuntime=makeRuntime(fs.readFileSync('science-suite.js','utf8'),'LOVA_SCIENCE_SUITE'),scienceItems=[],scienceHistory={count:0};
  assert.deepEqual(Array.from(scienceRuntime.suite.programs),Array.from(catalog[9].programs),'Science suite must retain every catalog program');
  const exp=mount(scienceRuntime,catalog[9].programs[0],scienceItems,scienceHistory);
  for(const label of ['إنشاء مخطط تجربة','إضافة خطوة تجربة','إضافة متغير / أداة','تصدير خطوات التجربة CSV','تصدير معاينة SVG','تصدير بيانات المشروع JSON'])assert(button(exp,label),'Science experiment action missing: '+label);
  button(exp,'إنشاء مخطط تجربة').click();button(exp,'إضافة خطوة تجربة').click();button(exp,'إضافة متغير / أداة').click();
  assert.equal(scienceItems.filter(o=>o.science?.experiment?.step).length,6,'Science experiment must create five template steps plus a user step');
  assert(scienceItems.some(o=>o.science?.experiment?.variable),'Science variable/tool action must create structured variable metadata');
  button(exp,'تصدير معاينة SVG').click();assert(scienceRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Science must generate a real SVG export blob');
  const table=mount(scienceRuntime,catalog[9].programs[1],scienceItems,scienceHistory);
  button(table,'إنشاء جدول قياسات').click();button(table,'إضافة صف قياس').click();
  assert(scienceItems.some(o=>o.science?.table?.sample===1&&o.science.table.measurement===0),'Science measurement row must preserve sample and numeric value');
  const plot=mount(scienceRuntime,catalog[9].programs[2],scienceItems,scienceHistory);
  button(plot,'إنشاء لوحة رسم ومحاور').click();button(plot,'إضافة نقطة بيانات').click();button(plot,'حساب ملخص خطي وصفي').click();
  assert(scienceItems.some(o=>o.science?.plot?.point?.x===1),'Science plot must save entered X/Y point data');
  assert(scienceHistory.count>=6,'Science operations must enter project history');

  const mechanicalRuntime=makeRuntime(fs.readFileSync('mechanical-suite.js','utf8'),'LOVA_MECHANICAL_SUITE'),mechanicalItems=[],mechanicalHistory={count:0};
  assert.deepEqual(Array.from(mechanicalRuntime.suite.programs),Array.from(catalog[10].programs),'Mechanical suite must retain every catalog program');
  const part=mount(mechanicalRuntime,catalog[10].programs[0],mechanicalItems,mechanicalHistory);
  button(part,'إنشاء صفيحة مستطيلة').click();button(part,'إضافة نمط ثقوب').click();
  assert.equal(mechanicalItems.find(o=>o.mechanical?.part?.profile==='rectangle').mechanical.part.area,6000,'Mechanical plate area must be calculated from entered dimensions');
  assert.equal(mechanicalItems.filter(o=>o.mechanical?.part?.profile==='hole').length,4,'Mechanical hole-pattern tool must create four default holes');
  const assembly=mount(mechanicalRuntime,catalog[10].programs[1],mechanicalItems,mechanicalHistory);
  button(assembly,'إنشاء لوحة تجميع').click();button(assembly,'إضافة مكوّن إلى التجميع').click();
  assert.equal(mechanicalItems.filter(o=>o.mechanical?.component?.partNumber).length,4,'Mechanical assembly must create three starter components and accept a fourth');
  const calculations=mount(mechanicalRuntime,catalog[10].programs[2],mechanicalItems,mechanicalHistory);
  button(calculations,'حساب الإجهاد المحوري الأولي').click();button(calculations,'حساب عزم الدوران من القدرة').click();
  assert.equal(mechanicalItems.filter(o=>o.mechanical?.calculation?.type==='axial-stress').at(-1).mechanical.calculation.stressMPa,10,'Mechanical axial stress calculation must be numerically correct');
  assert(Math.abs(mechanicalItems.filter(o=>o.mechanical?.calculation?.type==='torque').at(-1).mechanical.calculation.torqueNm-4.77464829275686)<1e-9,'Mechanical torque calculation must be numerically correct');
  button(calculations,'تصدير معاينة SVG').click();assert(mechanicalRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Mechanical suite must generate SVG export');
  assert(mechanicalHistory.count>=6,'Mechanical operations must enter project history');

  const electricalRuntime=makeRuntime(fs.readFileSync('electrical-suite.js','utf8'),'LOVA_ELECTRICAL_SUITE'),electricalItems=[],electricalHistory={count:0};
  assert.deepEqual(Array.from(electricalRuntime.suite.programs),Array.from(catalog[11].programs),'Electrical suite must retain every catalog program');
  const circuit=mount(electricalRuntime,catalog[11].programs[0],electricalItems,electricalHistory);
  button(circuit,'إنشاء لوحة دائرة').click();button(circuit,'إضافة عنصر دائرة').click();button(circuit,'إضافة رمز تأريض').click();button(circuit,'إضافة مسار توصيل').click();
  assert(electricalItems.some(o=>o.electrical?.circuit?.symbol==='source'),'Electrical circuit must store selected component symbols');
  assert(electricalItems.some(o=>o.electrical?.circuit?.symbol==='ground'),'Electrical circuit must store a ground symbol');
  const loads=mount(electricalRuntime,catalog[11].programs[1],electricalItems,electricalHistory);
  button(loads,'إنشاء لوحة أحمال').click();button(loads,'إضافة حمل موثق').click();
  assert(electricalItems.some(o=>o.electrical?.load?.powerW===500&&o.electrical.load.phase==='L1'),'Electrical load must retain entered watts and phase');
  button(loads,'حساب مجموع الأحمال وتوزيع الأطوار').click();
  const wiring=mount(electricalRuntime,catalog[11].programs[2],electricalItems,electricalHistory);
  button(wiring,'إنشاء لوحة توصيلات').click();button(wiring,'إضافة طرف توصيل').click();button(wiring,'إضافة وصلة بين طرفين').click();
  assert(electricalItems.some(o=>o.electrical?.wiring?.from==='A1'&&o.electrical.wiring.to==='B1'),'Electrical wiring must retain both connection endpoints');
  button(wiring,'تصدير معاينة SVG').click();assert(electricalRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Electrical suite must generate SVG export');
  assert(electricalHistory.count>=8,'Electrical operations must enter project history');
  assert(sw.includes("lova-static-v34"),'Offline cache must advance for the three enhanced suites');
  for(const id of ['science','mechanical','electrical']){const start=catalogSource.indexOf('{id:"'+id+'"'),next=catalogSource.indexOf('\n  {id:"',start+1),end=next<0?catalogSource.length:next;assert(catalogSource.slice(start,end).includes('تصدير SVG / CSV / JSON'),'Catalog must document SVG/CSV/JSON for '+id);}
}


{
  // Industrial, environment/energy, and product-design suite behavior and exports.
  const makeSuiteRuntime=(source,key)=>{const blobs=[];const sandbox={window:{},document:{createElement:tag=>new TestElement(tag),body:new TestElement('body')},Option:function(label,value){this.text=label;this.value=value;},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';blobs.push(this);},URL:{createObjectURL:blob=>'blob:'+blobs.length,revokeObjectURL:()=>{}}};vm.runInNewContext(source,sandbox);return{suite:sandbox.window[key],blobs};};
  const findSuiteButton=(node,label)=>{if(node.tagName==='button'&&node.textContent===label)return node;for(const child of node.children||[]){const found=findSuiteButton(child,label);if(found)return found;}return null;};
  const industrialSource=fs.readFileSync('industrial-suite.js','utf8'),industrialRuntime=makeSuiteRuntime(industrialSource,'LOVA_INDUSTRIAL_SUITE');
  assert.deepEqual(Array.from(industrialRuntime.suite.programs),Array.from(catalog[12].programs),'Industrial suite must preserve exact catalog program names');
  assert(app.includes("specialty.id === 'industrial' && programName && window.LOVA_INDUSTRIAL_SUITE"),'Industrial suite must mount in shared workbench');
  assert(html.includes('industrial-suite.js')&&sw.includes('industrial-suite.js'),'Industrial suite must load and cache offline');
  let industrialItems=[],industrialHistory=0;
  const mountIndustrial=program=>{const host=new TestElement('div');industrialRuntime.suite.mount({tools:host,programName:program,addItems:batch=>{industrialHistory++;industrialItems.push(...batch)},getItems:()=>industrialItems});return host;};
  const lineHost=mountIndustrial(catalog[12].programs[0]);
  for(const label of ['إنشاء خط إنتاج مبدئي','إضافة محطة عمل','إضافة منطقة انتظار / تخزين','إضافة مسار تدفق مواد','تصدير قائمة العناصر CSV','تصدير معاينة SVG','تصدير بيانات المشروع JSON'])assert(findSuiteButton(lineHost,label),'Missing production-line action: '+label);
  findSuiteButton(lineHost,'إنشاء خط إنتاج مبدئي').click();
  assert.equal(industrialItems.filter(o=>o.industrial?.label==='محطة عمل').length,4,'Production line template must create four stations');
  findSuiteButton(lineHost,'إضافة محطة عمل').click();
  assert.equal(industrialItems.filter(o=>o.industrial?.label==='محطة عمل').length,5,'Production line must accept an additional station');
  findSuiteButton(lineHost,'تصدير معاينة SVG').click();
  assert(industrialRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Industrial suite must export actual SVG Blob');
  const flowHost=mountIndustrial(catalog[12].programs[1]);
  for(const label of ['إنشاء مخطط سير العمليات','إضافة خطوة عملية','إضافة نقطة قرار','إضافة انتقال بين الخطوات','تصدير قائمة العناصر CSV','تصدير معاينة SVG','تصدير بيانات المشروع JSON'])assert(findSuiteButton(flowHost,label),'Missing process-flow action: '+label);
  findSuiteButton(flowHost,'إنشاء مخطط سير العمليات').click();
  assert(industrialItems.some(o=>o.kind==='industrial-decision'&&o.industrial?.program===catalog[12].programs[1]),'Process-flow template must include a decision node');
  findSuiteButton(flowHost,'إضافة انتقال بين الخطوات').click();
  assert(industrialItems.at(-1).kind==='industrial-link','Process flow must add a link element');
  assert(industrialHistory>=4,'Industrial operations must enter project history');

  const envSource=fs.readFileSync('environment-suite.js','utf8'),envRuntime=makeSuiteRuntime(envSource,'LOVA_ENVIRONMENT_SUITE');
  assert.deepEqual(Array.from(envRuntime.suite.programs),Array.from(catalog[13].programs),'Environment suite must preserve exact catalog names');
  let envItems=[],envHistory=0;
  const mountEnv=program=>{const host=new TestElement('div');envRuntime.suite.mount({tools:host,programName:program,addItems:batch=>{envHistory++;envItems.push(...batch)},getItems:()=>envItems});return host;};
  const impact=mountEnv(catalog[13].programs[0]);
  findSuiteButton(impact,'إنشاء لوحة تقييم').click();findSuiteButton(impact,'إضافة عنصر أثر بيئي').click();findSuiteButton(impact,'إضافة إجراء تخفيف').click();
  assert(envItems.some(o=>o.environment?.impact?.severity),'Environmental impact must store selected severity');
  assert(envItems.some(o=>o.environment?.mitigation?.status==='proposed'),'Mitigation must be stored as a proposed action');
  findSuiteButton(impact,'تصدير معاينة SVG').click();assert(envRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Environment suite must export actual SVG Blob');
  const energy=mountEnv(catalog[13].programs[1]);
  findSuiteButton(energy,'إنشاء لوحة موارد الطاقة').click();findSuiteButton(energy,'إضافة مصدر طاقة').click();findSuiteButton(energy,'إضافة حمل / مورد مستهلك').click();
  assert(envItems.some(o=>o.environment?.energy?.role==='supply'),'Energy source must be stored');
  assert(envItems.some(o=>o.environment?.energy?.role==='load'),'Energy load must be stored');
  assert(envHistory>=5,'Environment operations must enter project history');

  const productSource=fs.readFileSync('product-suite.js','utf8'),productRuntime=makeSuiteRuntime(productSource,'LOVA_PRODUCT_SUITE');
  assert.deepEqual(Array.from(productRuntime.suite.programs),Array.from(catalog[14].programs),'Product suite must preserve exact catalog names');
  let productItems2=[],productHistory2=0;
  const mountProduct=program=>{const host=new TestElement('div');productRuntime.suite.mount({tools:host,programName:program,addItems:batch=>{productHistory2++;productItems2.push(...batch)},getItems:()=>productItems2});return host;};
  const plan=mountProduct(catalog[14].programs[0]);
  findSuiteButton(plan,'إنشاء لوحة المنتج').click();findSuiteButton(plan,'إنشاء مجموعة مكونات نموذجية').click();findSuiteButton(plan,'إضافة بطاقة أبعاد').click();
  assert.equal(productItems2.filter(o=>o.product?.component).length,3,'Product component plan must create three BOM parts');
  assert(productItems2.some(o=>o.product?.dimensionCard?.unit==='mm'),'Product dimension card must preserve mm units');
  findSuiteButton(plan,'تصدير معاينة SVG').click();assert(productRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Product suite must export actual SVG Blob');
  const specs=mountProduct(catalog[14].programs[1]);
  findSuiteButton(specs,'إنشاء لوحة المواصفات').click();findSuiteButton(specs,'إضافة بطاقة مادة').click();findSuiteButton(specs,'إضافة خاصية / مواصفة').click();
  assert(productItems2.some(o=>o.product?.material?.name==='ألمنيوم'),'Product material card must persist');
  assert(productItems2.some(o=>o.product?.property?.verified===false),'Product property must remain explicitly unverified');
  assert(productHistory2>=6,'Product design operations must enter project history');
  assert(sw.includes("lova-static-v34"),'Offline cache must advance for new industrial suite and export features');
}

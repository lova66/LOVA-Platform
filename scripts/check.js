const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
const css = fs.readFileSync('styles.css', 'utf8');
const catalogSource = fs.readFileSync('specialties.js', 'utf8');
const catalogSandbox = { window: {} };
vm.runInNewContext(catalogSource, catalogSandbox);
const catalog = catalogSandbox.window.LOVA_CATALOG;

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const references = [...app.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
const missing = [...new Set(references.filter(id => !ids.has(id)))];
assert.deepEqual(missing, [], 'Every app.js element reference must exist in index.html');

for (const required of ['planCanvas', 'projectsDrawer', 'exportSVG', 'exportDXF', 'exportCSV', 'exportJSON', 'importJSON', 'specialtyName', 'programName', 'itemX', 'itemY', 'itemW', 'itemH', 'itemName', 'itemColor', 'applyItemColor', 'applyItemProperties', 'workbenchProgramStatus', 'entryCinema', 'skipIntro', 'specialtyWorkbench', 'workbenchTitle', 'workbenchDescription', 'workbenchTools']) {
  assert(ids.has(required), 'Missing required interface element: ' + required);
}
for (const required of ['./styles.css', './app.js', './manifest.webmanifest', './icons/lova.svg']) {
  assert(sw.includes(required), 'Service worker asset missing: ' + required);
}
assert(html.includes('<script src="specialties.js"></script>'), 'Specialty catalog must load before app.js');
assert.equal(catalog.length, 24, 'LOVA must declare 24 specialties');
assert.deepEqual(Array.from(catalog[0].programs), ['Blender','FreeCAD','BlenderBIM / Bonsai','LibreCAD','OpenSCAD','OpenStudio','That Open Engine','Speckle']);
assert.equal(catalog[0].programInfo.length, 8, 'Architecture must document all eight listed programs');
assert.deepEqual(Array.from(catalog[1].programs), ['3ds Max + V-Ray','AutoCAD','SketchUp','Revit','Blender','Enscape','Twinmotion','Chief Architect']);
assert.deepEqual(Array.from(catalog[2].programs), ['ETABS','SAP2000','AutoCAD Civil 3D','Revit','Tekla Structures','Autodesk InfraWorks','Robot Structural Analysis','SAFE']);
assert.deepEqual(Array.from(catalog[3].programs), ['Adobe Photoshop','Adobe Illustrator','Adobe InDesign','CorelDRAW','Affinity Designer','Figma','Canva']);
assert.deepEqual(Array.from(catalog[4].programs), ['استوديو الشعارات','نظام الهوية','دليل العلامة']);
assert.equal(catalog[4].programInfo.length, 3, 'Brand identity specialty must provide a native engine for each program');
assert(catalog[4].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Brand identity engines must disclose their native scope');
for (const action of ['logo-grid','logo-symbol','brand-palette','type-specimen','logo-safe-area','brand-applications','brand-cover']) assert(app.includes(action), 'Missing native branding engine action: ' + action);
assert(app.includes('function executeNativeEngine(action)'), 'Brand identity engine actions must be implemented');
assert(app.includes("button.addEventListener('click',()=>executeNativeEngine(action))"), 'Brand identity engine controls must be actionable');
assert.deepEqual(Array.from(catalog[7].programs), ['تخطيط الحقول','تصميم شبكة الري','تخطيط المحاصيل وتقدير المساحات']);
assert.deepEqual(Array.from(catalog[8].programs), ['مخطط إجراءات الرعاية','تنظيم مساحة العيادة','مخطط التوعية الصحية']);
assert.deepEqual(Array.from(catalog[9].programs), ['مخطط التجربة العلمية','تنظيم بيانات التجربة','رسم العلاقات العلمية']);
assert.deepEqual(Array.from(catalog[10].programs), ['رسم أجزاء ميكانيكية 2D','مخطط التجميع','حسابات هندسية أولية']);
assert.deepEqual(Array.from(catalog[11].programs), ['مخطط الدوائر','توزيع الأحمال','مخطط التوصيلات']);
assert.deepEqual(Array.from(catalog[12].programs), ['تخطيط خطوط الإنتاج','مخطط سير العمليات']);

assert.deepEqual(Array.from(catalog[13].programs), ['تقييم الأثر البيئي','تخطيط موارد الطاقة']);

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
for (const action of ['mech-part','mech-hole','mech-assembly','mech-component','mech-calculation','mech-input']) assert(app.includes("action==='"+action+"'"), 'Missing mechanical action: ' + action);
for (const kind of ['mechanical-part','mechanical-assembly','mechanical-note']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing mechanical canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'mechanical'"), 'Mechanical workbench must expose native actions');

assert.equal(catalog[9].programInfo.length, 3, 'Science specialty must document all three native engines');
assert(catalog[9].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Science engines must disclose scope and limitations');
for (const action of ['science-experiment','science-step','science-variable','science-data-table','science-data-row','science-relationship-plot','science-plot-point']) assert(app.includes("action==='"+action+"'"), 'Missing science engine action: ' + action);
for (const kind of ['science-step','science-table','science-plot']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing science canvas renderer: ' + kind);
assert(app.includes("specialty.id === 'science'"), 'Science workbench must expose native actions');

assert.equal(catalog[8].programInfo.length, 3, 'Health specialty must document all three native engines');
assert(catalog[8].programInfo.every(p => p.status === 'محرك LOVA أصلي' && p.detail), 'Health engines must disclose scope and clinical limits');
for (const action of ['health-care-flow','health-care-step','health-decision','health-clinic-plan','health-room','health-service-zone','health-awareness-board','health-poster-title','health-message']) assert(app.includes(action), 'Missing health engine action: ' + action);
for (const kind of ['health-room','health-flow','health-poster']) assert(app.includes("it.kind==='"+kind+"'"), 'Missing specialized health canvas renderer: ' + kind);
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
assert(catalog[0].tools.includes('رسم الجدران') && catalog[0].tools.includes('إضافة الأبواب والنوافذ'), 'Architecture must expose architectural drawing tools');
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
assert(app.includes('function applyAssistantEdit(text)'), 'Arabic assistant edit handler must exist');
assert(app.includes('const count=Math.max(1,Math.min(8,countFor(text,keys)))'), 'Assistant must support bounded multi-item additions');
assert(app.includes('if(edit.handled)'), 'Assistant edit requests must not fall through to project regeneration');
console.log('LOVA static checks passed: DOM references, workspace controls, editable item properties, 24 specialties, 60 work modes, cinematic entry, pricing defaults, exports and PWA assets.');

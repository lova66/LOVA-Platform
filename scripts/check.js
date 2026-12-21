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

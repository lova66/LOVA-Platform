const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
class TestElement{constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value='';this.textContent='';this.style={};this.files=[];this.classList={add(){},remove(){}};}setAttribute(k,v){this.attributes[k]=v;this[k]=v;}append(...nodes){this.children.push(...nodes);}appendChild(n){this.children.push(n);return n;}add(n){this.children.push(n);if(this.value===''&&n&&n.value!==undefined)this.value=n.value;}replaceChildren(...nodes){this.children=[...nodes];}addEventListener(k,f){(this.listeners[k]??=[]).push(f);}click(){for(const f of this.listeners.click||[])f();}getContext(){return new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:0}):(o[k]??(()=>{})),set:(o,k,v)=>(o[k]=v,true)});}getBoundingClientRect(){return{left:0,top:0,width:900,height:560};}toDataURL(){return'data:image/png;base64,';}remove(){} }
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8'),sw=fs.readFileSync('sw.js','utf8');assert(app.includes("ctx.fill('evenodd')")&&app.includes('addPaths'),'Workspace GIS renderer must preserve multipart boundaries and polygon holes');const appSource=fs.readFileSync('app.js','utf8');for(const kind of ['interior-sketch-rect','interior-sketch-circle','interior-vector','interior-image-layer','interior-krita-raster','interior-material','landscape-path','landscape-raster-stats','landscape-vector','landscape-feature','scad-polygon'])assert(appSource.includes(kind),'Workspace renderer missing '+kind);

const serializationSandbox={window:{}};
vm.runInNewContext(fs.readFileSync('project-serialization.js','utf8'),serializationSandbox);
const serialization=serializationSandbox.window.LOVA_PROJECT_SERIALIZATION;
const richProject={name:'Metadata round-trip',specialty:'ARCHITECT',program:'FreeCAD',zoom:1.35,items:[
 {x:1,y:2,w:30,h:40,name:'CAD sketch',color:'#123456',kind:'freecad-rect',cad:{shape:'rectangle',area:1200,perimeter:140,units:'mm'},custom:{nested:{revision:7}}},
 {x:5,y:6,w:70,h:80,name:'GIS polygon',color:'#abcdef',kind:'qgis-feature',qgis:{geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]},properties:{zone:'A',owner:'LOVA'}}},
 {x:9,y:10,w:11,h:12,name:'Raster layer',kind:'interior-krita-raster',raster:'data:image/png;base64,AAAA',interior:{layer:{opacity:0.65,blend:'multiply'}}}
]};
const restored=serialization.importProject(JSON.parse(JSON.stringify(richProject)),'fallback','#687342');
assert.equal(JSON.stringify(restored.items.map(it=>it.cad||it.qgis||it.interior)),JSON.stringify(richProject.items.map(it=>it.cad||it.qgis||it.interior)),'JSON import must preserve nested CAD, GIS, and raster metadata');
assert.equal(restored.items[0].custom.nested.revision,7,'Unknown nested extension fields must survive import');
assert.equal(restored.items[0].x,1,'Shared geometry must remain numeric after normalization');
assert.equal(restored.items[0].color,'#123456','Valid user-selected colors must remain intact');
assert.equal(restored.zoom,1.35,'Project zoom must survive import');
assert.equal(restored.specialty,'ARCHITECT');assert.equal(restored.program,'FreeCAD');
assert.throws(()=>serialization.importProject({items:[{x:0,y:0,w:0,h:1,name:'bad'}]},'bad','#000000'),'Invalid geometry must be rejected');
assert.throws(()=>serialization.importProject({items:[{x:0,y:0,w:1,h:1,name:'x'.repeat(121)}]},'bad','#000000'),'Overlong item names must be rejected');

const deletionCollection={
  older:{name:'Older project',savedAt:'2026-12-20T10:00:00.000Z',items:[{name:'old'}]},
  newer:{name:'Newer project',savedAt:'2026-12-24T10:00:00.000Z',items:[{name:'new'}]}
};
const deleteOlder=serialization.removeProjectFromCollection(deletionCollection,'older');
assert.deepEqual(JSON.parse(JSON.stringify(deleteOlder.projects)),{newer:deletionCollection.newer},'Deleting one project must preserve other saved projects');
assert.equal(deleteOlder.latestProject.name,'Newer project','Legacy fallback must point to the newest remaining project');
assert.equal(Object.keys(deletionCollection).length,2,'Project deletion helper must not mutate the source collection');
const deleteNewest=serialization.removeProjectFromCollection(deletionCollection,'newer');
assert.deepEqual(JSON.parse(JSON.stringify(deleteNewest.projects)),{older:deletionCollection.older},'Deleting newest project must retain the older project');
assert.equal(deleteNewest.latestProject.name,'Older project','Legacy fallback must move to the newest remaining project');
const deleteLast=serialization.removeProjectFromCollection({only:{name:'Only project',savedAt:'2026-12-24T12:00:00.000Z'}},'only');
assert.deepEqual(JSON.parse(JSON.stringify(deleteLast.projects)),{},'Deleting the last project must leave an empty collection');
assert.equal(deleteLast.latestProject,null,'Deleting the last project must clear the legacy fallback');
assert.throws(()=>serialization.removeProjectFromCollection([], 'x'),'Invalid collection input must be rejected');
assert.throws(()=>serialization.removeProjectFromCollection({}, ''),'Invalid project IDs must be rejected');
const legacyWorkspaceState={
  version:2,
  local_project_id:'local-project-42',
  project:{
    id:'local-project-42',
    name:'Legacy full workspace',
    specialty:'INTERIOR',
    drawing:'legacy-drawing-string:do-not-parse',
    decor3d:{objects:[{id:'chair-1',material:{roughness:0.4}}]},
    tasks:[{id:'task-1',done:false,custom:{priority:2}}],
    notes:'keep these notes',
    cloudAssetCache:{assetA:{status:'cached'}},
    remoteId:'opaque-remote-id',
    remoteSyncedAt:'2026-12-20T10:00:00.000Z',
    remoteSyncedLocalUpdatedAt:'2026-12-20T09:59:00.000Z'
  },
  legacyWrapperFlag:{source:'v2',retain:true}
};
const readLegacyWorkspace=serialization.fromWorkspaceState(JSON.parse(JSON.stringify(legacyWorkspaceState)));
assert.equal(readLegacyWorkspace.sourceVersion,2,'Existing workspace wrapper version 2 must remain readable');
assert.equal(readLegacyWorkspace.project.drawing,legacyWorkspaceState.project.drawing,'Legacy drawing strings must not be parsed or rewritten');
assert.equal(readLegacyWorkspace.project.remoteId,legacyWorkspaceState.project.remoteId,'Legacy remote metadata must be preserved as opaque project data');
assert.equal(readLegacyWorkspace.project.decor3d.objects[0].material.roughness,0.4,'Nested 3D metadata must survive workspace decoding');
assert.equal(readLegacyWorkspace.project.tasks[0].custom.priority,2,'Task extensions must survive workspace decoding');
assert.equal(readLegacyWorkspace.wrapperExtensions.legacyWrapperFlag.retain,true,'Unknown wrapper extensions must survive workspace decoding');
const upgradedWorkspace=serialization.toWorkspaceState(readLegacyWorkspace.project,readLegacyWorkspace.localProjectId,readLegacyWorkspace.wrapperExtensions);
assert.equal(upgradedWorkspace.version,3,'New full workspace writes must use wrapper version 3');
assert.equal(upgradedWorkspace.project.drawing,legacyWorkspaceState.project.drawing,'Workspace v3 must preserve the legacy drawing string exactly');
const restoredWorkspace=serialization.fromWorkspaceState(JSON.parse(JSON.stringify(upgradedWorkspace)));
assert.deepEqual(JSON.parse(JSON.stringify(restoredWorkspace.project)),legacyWorkspaceState.project,'Workspace v2-to-v3 adapter must preserve the entire project object');
assert.deepEqual(JSON.parse(JSON.stringify(restoredWorkspace.wrapperExtensions)),legacyWorkspaceState.legacyWrapperFlag?{legacyWrapperFlag:legacyWorkspaceState.legacyWrapperFlag}:{},'Workspace wrapper extensions must round-trip');
assert.throws(()=>serialization.fromWorkspaceState({...legacyWorkspaceState,version:99}),'Unknown workspace wrapper versions must be rejected');
assert.throws(()=>serialization.toWorkspaceState({...legacyWorkspaceState.project,id:'different-id'},'local-project-42'),'Mismatched local project IDs must be rejected');
assert.throws(()=>serialization.toWorkspaceState({id:'local-project-42',fn(){return true;}},'local-project-42'),'Non-JSON workspace project data must be rejected');
// The current local app stores the stable project ID as the collection key, not inside currentProject().
const localAppProject={
  name:'Project from currentProject()',
  specialty:'الهندسة المعمارية',
  program:'CAD',
  items:[{x:1,y:2,w:3,h:4,kind:'arch-wall',cad:{area:12}}],
  zoom:1.25,
  savedAt:'2026-12-24T12:00:00.000Z'
};
assert.equal(Object.prototype.hasOwnProperty.call(localAppProject,'id'),false,'Current local project payload must not be assumed to contain its collection ID');
const localAppWorkspace=serialization.toWorkspaceState(localAppProject,'p-local-collection-key-123');
assert.equal(localAppWorkspace.local_project_id,'p-local-collection-key-123','Collection key must be stored as the wrapper local ID');
assert.equal(Object.prototype.hasOwnProperty.call(localAppWorkspace.project,'id'),false,'Adapter must not inject a synthetic project.id into existing local project data');
const localAppRestored=serialization.fromWorkspaceState(JSON.parse(JSON.stringify(localAppWorkspace)));
assert.equal(localAppRestored.localProjectId,'p-local-collection-key-123','Restoration must return the original collection key separately');
assert.deepEqual(JSON.parse(JSON.stringify(localAppRestored.project)),localAppProject,'Current local project shape must round-trip without adding or dropping fields');
const remotePayload=serialization.toRemoteProjectPayload(localAppProject,'p-local-collection-key-123',{
  creationMode:'professional',
  status:'active',
  specializationSlug:null
});
assert.equal(remotePayload.name,localAppProject.name,'Remote row name must come from the project');
assert.equal(remotePayload.description,'','Missing local description must map to the database empty-string default');
assert.equal(remotePayload.creation_mode,'professional');
assert.equal(remotePayload.status,'active');
assert.equal(remotePayload.specialization_slug,null,'Unmapped specialty must remain null rather than guessing from a display label');
assert.equal(remotePayload.workspace_state.local_project_id,'p-local-collection-key-123');
assert.equal(Object.prototype.hasOwnProperty.call(remotePayload,'user_id'),false,'Client adapter must never assign remote ownership');
assert.equal(Object.prototype.hasOwnProperty.call(remotePayload,'id'),false,'Client adapter must never assign remote row identity');
assert.equal(Object.prototype.hasOwnProperty.call(remotePayload,'updated_at'),false,'Client adapter must never assign server timestamps');
assert.throws(()=>serialization.toRemoteProjectPayload(localAppProject,'p-local-collection-key-123',{creationMode:'auto',status:'active',specializationSlug:null}),'Unsupported creation mode must be rejected');
assert.throws(()=>serialization.toRemoteProjectPayload(localAppProject,'p-local-collection-key-123',{creationMode:'professional',status:'active'}),'Specialty mapping must be explicit, including explicit null');
assert.throws(()=>serialization.toRemoteProjectPayload({...localAppProject,name:' '.repeat(3)},'p-local-collection-key-123',{creationMode:'professional',status:'active',specializationSlug:null}),'Blank remote project names must be rejected');
const remoteRowFixture={
  id:'11111111-2222-4333-8444-555555555555',
  updated_at:'2026-12-24T12:30:00.000Z',
  name:remotePayload.name,
  description:remotePayload.description,
  creation_mode:remotePayload.creation_mode,
  status:remotePayload.status,
  specialization_slug:remotePayload.specialization_slug,
  workspace_state:remotePayload.workspace_state
};
const remoteRestored=serialization.fromRemoteProjectRow(JSON.parse(JSON.stringify(remoteRowFixture)));
assert.equal(remoteRestored.remoteId,remoteRowFixture.id,'Remote row UUID must be returned separately');
assert.equal(remoteRestored.localProjectId,'p-local-collection-key-123','Remote adapter must retain the local collection key');
assert.deepEqual(JSON.parse(JSON.stringify(remoteRestored.project)),localAppProject,'Remote row adapter must restore the complete local project payload');
assert.equal(remoteRestored.updatedAt,remoteRowFixture.updated_at,'Server updated_at must be returned as the concurrency token');
assert.throws(()=>serialization.fromRemoteProjectRow({...remoteRowFixture,creation_mode:'automatic-ish'}),'Invalid remote creation mode must be rejected');
const transportSource={...richProject,savedAt:'2026-12-24T12:34:56.000Z',customTopLevel:{source:'legacy',revision:3},extensions:{vendor:{flag:true}}};
const transport=serialization.toTransportEnvelope(transportSource);
assert.equal(transport.schemaVersion,1,'Transport envelope must declare schema version 1');
assert.equal(transport.savedAt,transportSource.savedAt,'Transport envelope must preserve the original savedAt string');
assert.equal(transport.extensions.topLevel.customTopLevel.revision,3,'Unknown top-level project fields must move into extensions');
assert.equal(transport.extensions.project.vendor.flag,true,'Existing extension fields must survive envelope creation');
const restoredTransport=serialization.fromTransportEnvelope(JSON.parse(JSON.stringify(transport)));
assert.deepEqual(JSON.parse(JSON.stringify(restoredTransport)),JSON.parse(JSON.stringify(transportSource)),'Versioned envelope must round-trip all project fields without loss');
const emptyTransport=serialization.toTransportEnvelope({name:'Empty',specialty:'ARCHITECT',program:'FreeCAD',items:[],zoom:1,savedAt:'legacy-time'});
assert.equal(emptyTransport.items.length,0,'Empty projects must be transportable');
assert.throws(()=>serialization.fromTransportEnvelope({...transport,schemaVersion:2}),'Unknown transport schema versions must be rejected');
assert.throws(()=>serialization.toTransportEnvelope({...richProject,zoom:Infinity}),'Non-finite zoom must be rejected from transport');
assert.throws(()=>serialization.fromTransportEnvelope({...transport,extensions:{name:'shadow'}}),'Extensions must not shadow reserved envelope fields');
assert.throws(()=>serialization.toTransportEnvelope({...richProject,items:[{...richProject.items[0],unsupported:()=>{}}]}),'Non-JSON item payloads must be rejected');

console.log('PASS: lossless LOVA JSON import preserves CAD/GIS/raster and unknown nested metadata while validating geometry.');

const catalogSandbox={window:{}};vm.runInNewContext(fs.readFileSync('specialties.js','utf8'),catalogSandbox);const catalog=catalogSandbox.window.LOVA_CATALOG;
const externalSandbox={window:{}};vm.runInNewContext(fs.readFileSync('external-tools.js','utf8'),externalSandbox);const external=externalSandbox.window.LOVA_EXTERNAL_TOOLS;
assert.equal(catalog.length,24,'LOVA must contain exactly 24 specialties');
const expected=[
['architecture',['FreeCAD','Blender','LibreCAD','OpenSCAD','QGIS','IfcOpenShell','BlenderBIM / Bonsai','Inkscape','Krita']],
['interior',['Blender','FreeCAD','Sweet Home 3D','Inkscape','GIMP','Krita','Material Maker','OpenMaterialIO']],
['landscape',['QGIS','Blender','FreeCAD','OpenStreetMap tools','GRASS GIS','Inkscape']]
];
for(let i=0;i<expected.length;i++){const [id,names]=expected[i],s=catalog[i];assert.equal(s.id,id,'First three specialties must preserve source order');assert.deepEqual(Array.from(s.programs),names,'Program names must match the master reference for '+id);assert.equal(s.programInfo.length,names.length,'Every listed entry needs documented LOVA scope: '+id);assert.deepEqual(Array.from(s.programInfo.map(p=>p.name)),names,'Program information must match catalog names: '+id);}
assert.equal(external.length,24,'External directory groups must remain intact');
assert.equal(external.reduce((n,g)=>n+g.tools.length,0),173,'External directory assignments must remain intact');
assert.equal(new Set(external.flatMap(g=>g.tools.map(t=>t.name_en.trim().toLowerCase()))).size,131,'External directory unique names must remain intact');
const mapped=external.filter(g=>g.lova_specialty_id),unmapped=external.filter(g=>!g.lova_specialty_id);
assert.equal(mapped.length,20,'Only valid groups may map to active LOVA specialties');assert.equal(unmapped.length,4,'Four external database groups remain explicitly unmapped');
assert(mapped.every(g=>catalog.some(s=>s.id===g.lova_specialty_id)),'Mapped external groups must reference real specialties');
assert(unmapped.every(g=>['landscape','agriculture','game-development','transport-automotive'].includes(g.slug)),'Only known unmatched groups may remain unmapped');
for(const required of ['./styles.css','./app.js','./manifest.webmanifest','./icons/lova.svg','./architecture-suite.js','./interior-suite.js','./landscape-suite.js'])assert(sw.includes(required),'Missing offline asset '+required);
for(const file of ['architecture-suite.js','interior-suite.js','landscape-suite.js'])assert(html.includes(file),'Missing script include '+file);
assert(sw.includes('lova-static-v68'),'Offline cache must be versioned for the account/auth and gated sync assets');
assert(sw.includes("'./project-sync.js'"),'Offline cache must include the gated project sync adapter');
assert(html.includes('<script src="project-sync.js"></script>'),'Workspace must load the isolated project sync adapter after serialization');
assert(html.includes('<script src="auth-config.js"></script>')&&html.includes('<script src="auth-client.js"></script>'),'Workspace must load the gated Auth factory without creating a session');
assert(sw.includes("'./project-serialization.js'"),'Offline cache must include the lossless project import helper');
assert(app.includes('localStorage.setItem(projectsKey,JSON.stringify(all))'),'Project save must write the project collection to local device storage');
assert(app.includes('removeProjectFromCollection(p,id)')&&app.includes("else localStorage.removeItem('lova-project-v1')"),'Deleting the last saved project must clear the legacy single-project fallback');
assert(app.includes('function openProject(id)')&&app.includes('items=p.items'),'Saved projects must restore project items when opened');
assert(app.includes("specialty.id === 'landscape' && programName && window.LOVA_LANDSCAPE_SUITE"),'Landscape suite must mount in the shared workbench');
function makeRuntime(file,key){const blobs=[];const sandbox={window:{},document:{createElement:t=>new TestElement(t),body:new TestElement('body')},Option:function(text,value){this.text=text;this.value=value;},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';blobs.push(this);},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},alert(){},setTimeout(){}};vm.runInNewContext(fs.readFileSync(file,'utf8'),sandbox);return{suite:sandbox.window[key],blobs};}
function mount(runtime,program,items,history){const host=new TestElement('div');runtime.suite.mount({tools:host,programName:program,addItems:batch=>{items.push(...batch);history.count++;},getItems:()=>items,getSelectedItem:()=>items.at(-1)||null,recordHistory:()=>history.count++,refresh(){}});assert(host.children.length>0,'Missing engine panel for '+program);const buttons=[];const walk=n=>{if(n.tagName==='button')buttons.push(n);for(const c of n.children||[])if(c&&typeof c==='object')walk(c);};walk(host);assert(buttons.length>0,'No working actions rendered for '+program);return{host,buttons};}
const scadSandbox={window:{}};vm.runInNewContext(fs.readFileSync('architecture-openscad.js','utf8'),scadSandbox);const scad= scadSandbox.window.LOVA_SCAD2D.compile(scadSandbox.window.LOVA_SCAD2D.defaultSource);assert.equal(scad.length,3,'OpenSCAD work mode must compile the documented default 2D model');assert(scad.every(o=>['scad-square','scad-circle'].includes(o.kind)),'SCAD compiler must produce editable project geometry');const polygon=scadSandbox.window.LOVA_SCAD2D.compile('polygon(points=[[0,0],[40,0],[30,25],[10,30]]);');assert.equal(polygon[0].kind,'scad-polygon');assert.equal(polygon[0].points.length,4);assert.throws(()=>scadSandbox.window.LOVA_SCAD2D.compile('polygon(points=[[0,0],[1,1]]);'),'Polygons with fewer than three points must be rejected');assert.throws(()=>scadSandbox.window.LOVA_SCAD2D.compile('difference() { square([10,10]); }'),'Unsupported CSG must be rejected explicitly');
const suites=[['architecture-suite.js','LOVA_ARCH_SUITE',catalog[0]],['interior-suite.js','LOVA_INTERIOR_SUITE',catalog[1]],['landscape-suite.js','LOVA_LANDSCAPE_SUITE',catalog[2]]];
for(const [file,key,specialty] of suites){const rt=makeRuntime(file,key);assert(rt.suite&&typeof rt.suite.mount==='function','Suite mount missing '+file);if(rt.suite.programs)assert.deepEqual(Array.from(rt.suite.programs),Array.from(specialty.programs),'Suite program names mismatch '+specialty.id);const items=[],history={count:0};for(const program of specialty.programs){if(specialty.id==='architecture'&&program==='OpenSCAD')continue;mount(rt,program,items,history);}}
const findInteriorAction=(n,label)=>{if(n.tagName==='button'&&n.textContent===label)return n;for(const c of n.children||[]){if(c&&typeof c==='object'){const found=findInteriorAction(c,label);if(found)return found;}}return null;};const interior=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE');const interiorActions={'Blender':'إنشاء Cube Mesh','FreeCAD':'إنشاء مستطيل بارامتري','Sweet Home 3D':'إنشاء غرفة بمقاساتها','Inkscape':'إنشاء مستطيل متجهي','GIMP':'إنشاء طبقة خلفية','Krita':'حفظ لوحة الرسم داخل المشروع','Material Maker':'إنشاء مادة PBR','OpenMaterialIO':'إنشاء إعداد لون ACEScg'};for(const [program,label] of Object.entries(interiorActions)){const items=[],history={count:0},panel=mount(interior,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing native action '+label);action.click();assert(items.length>0,'Action must persist a project item for '+program);assert(String(items[0].kind).startsWith('interior-'),'Program item must use interior project type: '+program);if(program==='FreeCAD'){findInteriorAction(panel.host,'تصدير DXF R12').click();assert(interior.blobs.some(b=>b.type==='application/dxf'),'FreeCAD interior must export DXF');}if(program==='Blender'){findInteriorAction(panel.host,'تصدير Mesh OBJ').click();assert(interior.blobs.some(b=>b.type==='text/plain'),'Blender interior must export OBJ');}}
const architecture=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE');const archActions={'FreeCAD':'إنشاء Sketch','Blender':'إضافة للمشهد','Inkscape':'إضافة شكل','Krita':'حفظ الرسم داخل المشروع'};for(const [program,label] of Object.entries(archActions)){const items=[],history={count:0},panel=mount(architecture,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing ARCHITECT action '+label);action.click();if(program==='QGIS')assert(architecture.blobs.some(b=>b.type==='application/geo+json'),'QGIS export must create GeoJSON');else assert(items.length>0,'ARCHITECT action must persist project data: '+program);if(program==='FreeCAD'){assert.equal(items[0].cad.area,240000);assert.equal(items[0].cad.perimeter,2000);findInteriorAction(panel.host,'تصدير Sketch إلى DXF R12').click();const dxf=architecture.blobs.find(b=>b.type==='application/dxf');assert(dxf&&String(dxf.parts[0]).includes('0\nLINE'),'Architecture FreeCAD must export rectangle edges as DXF LINE entities');}if(program==='Blender'){findInteriorAction(panel.host,'تصدير OBJ').click();const obj=architecture.blobs.find(b=>b.type==='text/plain');assert(obj,'Architecture Blender must export OBJ geometry');assert(String(obj.parts[0]).includes('v -1 -1 -1'),'Blender OBJ must use model-space XYZ coordinates');assert(!String(obj.parts[0]).includes('undefined'),'Blender OBJ vertices must be finite');}if(program==='Inkscape'){findInteriorAction(panel.host,'تصدير SVG').click();assert(architecture.blobs.some(b=>b.type==='image/svg+xml'&&String(b.parts[0]).includes('<rect')),'Inkscape must export its project vector shape');const reloaded=mount(architecture,'Inkscape',items,history);findInteriorAction(reloaded.host,'تصدير SVG').click();assert(architecture.blobs.filter(b=>b.type==='image/svg+xml').length>=2,'Inkscape must export existing saved vector items after workspace remount');}}
const circleRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),circleItems=[],circleHistory={count:0},circlePanel=mount(circleRuntime,'FreeCAD',circleItems,circleHistory);const cadShape=(function findSelect(n){if(n.tagName==='select')return n;for(const child of n.children||[]){const found=findSelect(child);if(found)return found;}return null;})(circlePanel.host);cadShape.value='circle';findInteriorAction(circlePanel.host,'إنشاء Sketch').click();assert.equal(circleItems[0].cad.shape,'circle');assert(Math.abs(circleItems[0].cad.area-Math.PI*90000)<.001);findInteriorAction(circlePanel.host,'تصدير Sketch إلى DXF R12').click();assert(circleRuntime.blobs.some(b=>b.type==='application/dxf'&&String(b.parts[0]).includes('CIRCLE')),'Architecture FreeCAD must export circle geometry as DXF CIRCLE');
const qgisRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),qgisItems=[{x:80,y:80,w:160,h:120,name:'Persisted GIS polygon',kind:'qgis-feature',color:'#3d8290',qgis:{geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]},properties:{name:'Persisted GIS polygon',zone:'A'}}}],qgisHistory={count:0},qgisPanel=mount(qgisRuntime,'QGIS',qgisItems,qgisHistory);findInteriorAction(qgisPanel.host,'تصدير GeoJSON').click();const qgisExport=qgisRuntime.blobs.find(b=>b.type==='application/geo+json');assert(qgisExport,'Architecture QGIS must export restored project features');const qgisDoc=JSON.parse(String(qgisExport.parts[0]));assert.equal(qgisDoc.features[0].geometry.type,'Polygon');assert.equal(qgisDoc.features[0].properties.zone,'A');
const bimRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),bimItems=[{x:20,y:30,w:120,h:80,name:'BIM wall',kind:'arch-wall'}],bimHistory={count:0},bimPanel=mount(bimRuntime,'BlenderBIM / Bonsai',bimItems,bimHistory);const bimType=(function findSelect(n){if(n.tagName==='select')return n;for(const child of n.children||[]){const found=findSelect(child);if(found)return found;}return null;})(bimPanel.host);assert(bimType,'BIM manager must expose IFC entity types');bimType.value='IfcWall';findInteriorAction(bimPanel.host,'إسناد بيانات BIM').click();assert.equal(bimItems[0].bim.ifcType,'IfcWall');assert.equal(bimItems[0].bim.propertySet,'LOVA_Pset_Architecture');findInteriorAction(bimPanel.host,'تصدير BIM JSON').click();const bimBlob=bimRuntime.blobs.find(b=>b.type==='application/json');assert(bimBlob,'BIM metadata must export as JSON');assert.equal(JSON.parse(String(bimBlob.parts[0])).elements[0].ifcType,'IfcWall');
const ifcRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),ifcItems=[],ifcHistory={count:0},ifcPanel=mount(ifcRuntime,'IfcOpenShell',ifcItems,ifcHistory);const ifcText=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(ifcPanel.host);assert(ifcText,'IFC inspector must accept pasted STEP text');ifcText.value="ISO-10303-21;\nDATA;\n#1=IFCPROJECT('0abc','Project Name',$,$,$,$,$,$,$);\n#2=IFCWALL('1def','Wall A',$,$,$,$,$,$,$);\n#3=IFCRELDEFINESBYPROPERTIES('2ghi',$,$,$,(#2),#4);\n#4=IFCPROPERTYSET('3jkl','Pset_WallCommon',$,$,());\nENDSEC;\nEND-ISO-10303-21;";findInteriorAction(ifcPanel.host,'تحليل نص IFC').click();findInteriorAction(ifcPanel.host,'إضافة فهرس IFC إلى المشروع').click();assert.equal(ifcItems.length,4,'IFC inspector must index STEP objects, relations and property sets into the project');assert.equal(ifcItems[1].ifc.type,'IFCWALL');assert.equal(ifcItems[1].ifc.name,'Wall A');assert.equal(JSON.stringify(ifcItems[2].ifc.references),JSON.stringify(['2','4']),'IFC relationship must preserve references to related wall and property set');findInteriorAction(ifcPanel.host,'تصدير JSON').click();const ifcBlob=ifcRuntime.blobs.find(b=>b.type==='application/json');assert(ifcBlob,'IFC index must export JSON');assert.equal(JSON.parse(String(ifcBlob.parts[0])).records.length,4);assert(fs.readFileSync('architecture-suite.js','utf8').includes("name,references"),'IFC CSV export source must include relationship references');
const dxfRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),dxfItems=[],dxfHistory={count:0},dxfPanel=mount(dxfRuntime,'LibreCAD',dxfItems,dxfHistory);const dxfText=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(dxfPanel.host);assert(dxfText,'LibreCAD interchange must accept pasted DXF ASCII');dxfText.value='0\nSECTION\n2\nENTITIES\n0\nLINE\n10\n1\n20\n2\n11\n5\n21\n6\n0\nCIRCLE\n10\n10\n20\n20\n40\n3\n0\nENDSEC\n0\nEOF';findInteriorAction(dxfPanel.host,'تحليل نص DXF').click();assert.equal(dxfItems.length,2,'DXF import must preserve supported LINE and CIRCLE entities');assert.deepEqual(Array.from(dxfItems[0].dxf.start),[1,2]);assert.equal(dxfItems[1].dxf.radius,3);findInteriorAction(dxfPanel.host,'تصدير DXF R12').click();const dxfRoundtrip=dxfRuntime.blobs.find(b=>b.type==='application/dxf');assert(dxfRoundtrip&&String(dxfRoundtrip.parts[0]).includes('LINE')&&String(dxfRoundtrip.parts[0]).includes('CIRCLE'),'LibreCAD interchange must export both supported entity types');
const invalidDxfRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),invalidDxfItems=[],invalidDxfPanel=mount(invalidDxfRuntime,'LibreCAD',invalidDxfItems,{count:0});const invalidDxfText=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(invalidDxfPanel.host);invalidDxfText.value='bad DXF';findInteriorAction(invalidDxfPanel.host,'تحليل نص DXF').click();assert.equal(invalidDxfItems.length,0,'Malformed DXF must not create project geometry');
const landscape=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE');const landscapeActions={'QGIS':'إضافة عنصر إلى مخطط الموقع','Blender':'إنشاء كتلة تضاريس Mesh','FreeCAD':'إنشاء مسار بارامتري','OpenStreetMap tools':'إضافة معلم OSM محلي','GRASS GIS':'تحليل شبكة ارتفاعات محلية','Inkscape':'إنشاء رمز شجرة متجهي'};for(const [program,label] of Object.entries(landscapeActions)){const items=[],history={count:0},panel=mount(landscape,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing LANDSCAPE action '+label);action.click();assert(items.length>0,'LANDSCAPE action must persist project data: '+program);if(program==='Inkscape'){findInteriorAction(panel.host,'تصدير مخطط SVG').click();const svg=landscape.blobs.find(b=>b.type==='image/svg+xml');assert(svg&&String(svg.parts[0]).includes('<circle'),'Landscape Inkscape must export its tree symbol as a circle path.');}}
const geoRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),geoItems=[],geoHistory={count:0},geoPanel=mount(geoRuntime,'QGIS',geoItems,geoHistory);const geoInput=geoPanel.host.children.flatMap(n=>n.children||[]).find(n=>n.tagName==='textarea');assert(geoInput,'QGIS must expose local GeoJSON import');geoInput.value=JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Test polygon'},geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]}},{type:'Feature',properties:{name:'Test route'},geometry:{type:'MultiLineString',coordinates:[[[0,0],[2,2]],[[3,3],[4,4]]] }},{type:'Feature',properties:{name:'Test marker'},geometry:{type:'Point',coordinates:[2,3]}}]});findInteriorAction(geoPanel.host,'استيراد GeoJSON محلي').click();assert.equal(geoItems.length,3,'GeoJSON import must persist polygon, multi-line and point features');assert.equal(geoItems[0].landscape.geometry.type,'Polygon','Imported GeoJSON geometry must be retained');findInteriorAction(geoPanel.host,'تصدير طبقات GeoJSON').click();const geoExport=geoRuntime.blobs.find(b=>b.type==='application/geo+json');assert(geoExport,'Imported GIS features must export GeoJSON');const geoDoc=JSON.parse(String(geoExport.parts[0]));assert.equal(JSON.stringify(geoDoc.features[0].geometry.coordinates),JSON.stringify(geoItems[0].landscape.geometry.coordinates),'GeoJSON export must preserve source geometry coordinates');assert.equal(geoDoc.features[0].properties.name,'Test polygon');assert.equal(geoDoc.features[1].geometry.type,'MultiLineString');assert.equal(geoDoc.features[2].geometry.type,'Point');findInteriorAction(geoPanel.host,'تصدير CSV').click();const geoCsv=geoRuntime.blobs.find(b=>b.type==='text/csv');assert(geoCsv,'GIS imports must be included in landscape CSV export');assert(!String(geoCsv.parts[0]).includes('undefined'),'Landscape CSV must not emit missing coordinates as undefined');assert(String(geoCsv.parts[0]).includes('source-coordinate'));assert.equal(String(geoCsv.parts[0]).split(String.fromCharCode(10)).length,4,'Landscape CSV must emit a separate line for each imported GIS feature');assert.equal(JSON.stringify(geoDoc.features[1].geometry.coordinates),JSON.stringify(geoItems[1].landscape.geometry.coordinates));assert.equal(JSON.stringify(geoDoc.features[2].geometry.coordinates),JSON.stringify(geoItems[2].landscape.geometry.coordinates));
const land=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),landItems=[],landHistory={count:0};const landPanel=mount(land,'QGIS',landItems,landHistory);const find=(n,label)=>{if(n.tagName==='button'&&n.textContent===label)return n;for(const c of n.children||[]){const x=find(c,label);if(x)return x;}return null;};find(landPanel.host,'إضافة عنصر إلى مخطط الموقع').click();assert.equal(landItems.length,1,'Landscape add action must create a project element');assert.equal(landItems[0].kind,'landscape-zone','Landscape element must be typed for rendering');find(landPanel.host,'حساب المساحة والمحيط').click();find(landPanel.host,'تصدير طبقات GeoJSON').click();assert(land.blobs.some(b=>b.type==='application/geo+json'),'Landscape GeoJSON export must create a real file blob');
console.log('PASS: LOVA catalog + ARCHITECT/INTERIOR/LANDSCAPE suite mounts and landscape add/measure/export behavior.');

function findFileInput(root,acceptPart){if(root.tagName==='input'&&String(root.accept||'').includes(acceptPart))return root;for(const child of root.children||[]){const found=findFileInput(child,acceptPart);if(found)return found;}return null;}
(async()=>{
 const roomRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),roomItems=[],roomHistory={count:0},roomPanel=mount(roomRuntime,'Sweet Home 3D',roomItems,roomHistory);
 findInteriorAction(roomPanel.host,'إنشاء غرفة بمقاساتها').click();
 assert.equal(roomItems[0].interior.room.widthCm,180);assert.equal(roomItems[0].interior.room.depthCm,100);
 assert.equal(roomItems[0].interior.room.areaM2,1.8);assert.equal(roomItems[0].interior.room.perimeterM,5.6);
 findInteriorAction(roomPanel.host,'إضافة جدار داخلي').click();assert.equal(roomItems[1].kind,'interior-wall');assert.equal(roomItems[1].interior.wall.thicknessCm,12);
 findInteriorAction(roomPanel.host,'إضافة قطعة أثاث').click();assert.equal(roomItems[2].kind,'interior-furniture');assert.equal(roomItems[2].interior.furniture.heightCm,280);
 findInteriorAction(roomPanel.host,'تصدير جدول الغرف والأثاث CSV').click();
 const roomCsv=roomRuntime.blobs.find(b=>String(b.type).startsWith('text/csv'));assert(roomCsv&&String(roomCsv.parts[0]).includes('width_cm')&&String(roomCsv.parts[0]).includes('interior-room'),'Sweet Home 3D must export its created room/furniture schedule');assert(String(roomCsv.parts[0]).includes('180')&&String(roomCsv.parts[0]).includes('100')&&String(roomCsv.parts[0]).includes('280'),'Sweet Home 3D CSV must preserve room dimensions in centimetres');assert(String(roomCsv.parts[0]).split(String.fromCharCode(10)).length>=2,'Sweet Home CSV must contain real row separators: '+JSON.stringify(roomCsv.parts[0]));
 findInteriorAction(roomPanel.host,'تصدير مخطط أرضي SVG').click();
 assert(roomRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Sweet Home 3D must create SVG export blob: '+JSON.stringify(roomRuntime.blobs.map(b=>({type:b.type,content:String(b.parts?.[0]||'').slice(0,100)}))));
 const interiorBlenderRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),interiorBlenderItems=[],interiorBlenderPanel=mount(interiorBlenderRuntime,'Blender',interiorBlenderItems,{count:0});
 findInteriorAction(interiorBlenderPanel.host,'إنشاء Cube Mesh').click();findInteriorAction(interiorBlenderPanel.host,'إنشاء Cylinder Mesh').click();assert.equal(interiorBlenderItems.length,2);assert.equal(interiorBlenderItems[0].interior.mesh,'cube');findInteriorAction(interiorBlenderPanel.host,'تصدير Mesh OBJ').click();const interiorObj=interiorBlenderRuntime.blobs.find(b=>b.type==='text/plain');assert(interiorObj&&String(interiorObj.parts[0]).includes('f 1 2 3 4'),'Interior Blender must export vertices and mesh faces');const interiorObjText=String(interiorObj.parts[0]);assert.equal((interiorObjText.match(/^v /gm)||[]).length,40,'Interior Blender must export 8 cube vertices plus 32 cylinder ring vertices');assert.equal((interiorObjText.match(/^f /gm)||[]).length,24,'Interior Blender must export cube faces and cylinder caps/sides');
 const interiorCadRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),interiorCadItems=[],interiorCadPanel=mount(interiorCadRuntime,'FreeCAD',interiorCadItems,{count:0});findInteriorAction(interiorCadPanel.host,'إنشاء مستطيل بارامتري').click();findInteriorAction(interiorCadPanel.host,'إنشاء دائرة بارامترية').click();assert.equal(interiorCadItems[0].interior.constraints.width,180);assert.equal(interiorCadItems[0].interior.areaCm2,18000);findInteriorAction(interiorCadPanel.host,'تصدير DXF R12').click();const interiorDxf=interiorCadRuntime.blobs.find(b=>b.type==='application/dxf');assert(interiorDxf&&String(interiorDxf.parts[0]).includes('LINE')&&String(interiorDxf.parts[0]).includes('CIRCLE')&&!String(interiorDxf.parts[0]).includes('LWPOLYLINE'),'Interior FreeCAD must export both parametric sketch shapes');assert(String(interiorDxf.parts[0]).split(String.fromCharCode(10)).length>40,'Interior DXF R12 must use separate group-code lines');
 const interiorVectorRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),interiorVectorItems=[],interiorVectorPanel=mount(interiorVectorRuntime,'Inkscape',interiorVectorItems,{count:0});findInteriorAction(interiorVectorPanel.host,'إنشاء مستطيل متجهي').click();findInteriorAction(interiorVectorPanel.host,'إنشاء دائرة متجهية').click();assert.equal(interiorVectorItems.length,2);findInteriorAction(interiorVectorPanel.host,'تصدير لوحة SVG').click();const interiorSvg=interiorVectorRuntime.blobs.find(b=>b.type==='image/svg+xml');assert(interiorSvg&&String(interiorSvg.parts[0]).includes('<rect')&&String(interiorSvg.parts[0]).includes('<circle'),'Interior Inkscape must export saved vector rectangles and circles');
 const gimpRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),gimpItems=[],gimpHistory={count:0},gimpPanel=mount(gimpRuntime,'GIMP',gimpItems,gimpHistory);
 findInteriorAction(gimpPanel.host,'إنشاء طبقة خلفية').click();
 const gimpSelect=(function findSelect(n){if(n.tagName==='select')return n;for(const child of n.children||[]){const found=findSelect(child);if(found)return found;}return null;})(gimpPanel.host);assert(gimpSelect,'GIMP must expose layer blend modes');gimpSelect.value='multiply';
 findInteriorAction(gimpPanel.host,'تغيير خصائص الطبقة المحددة').click();
 assert.equal(gimpItems[0].interior.layer.opacity,.5,'GIMP mode must update selected layer opacity');
 assert.equal(gimpItems[0].interior.layer.blendMode,'multiply','GIMP mode must store selected blend mode');
 findInteriorAction(gimpPanel.host,'تصدير بنية الطبقات JSON').click();
 assert(gimpRuntime.blobs.some(b=>String(b.parts[0]).includes('"opacity": 0.5')),'GIMP layer export must preserve opacity metadata');
 const terrainRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),terrainItems=[],terrainHistory={count:0},terrainPanel=mount(terrainRuntime,'Blender',terrainItems,terrainHistory);
 findInteriorAction(terrainPanel.host,'إنشاء كتلة تضاريس Mesh').click();
 assert.equal(terrainItems[0].landscape.width,12);assert.equal(terrainItems[0].landscape.length,8);
 findInteriorAction(terrainPanel.host,'تصدير تضاريس OBJ').click();
 const terrainObj=terrainRuntime.blobs.find(b=>b.type==='text/plain');assert(terrainObj,'Landscape Blender mode must export OBJ');
 assert(!String(terrainObj.parts[0]).includes('undefined'),'Terrain OBJ vertices must contain valid coordinates and dimensions');
 const pathRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),pathItems=[],pathHistory={count:0},pathPanel=mount(pathRuntime,'FreeCAD',pathItems,pathHistory);
 findInteriorAction(pathPanel.host,'إنشاء مسار بارامتري').click();
 assert.equal(pathItems[0].landscape.x,20);assert.equal(pathItems[0].landscape.y,20);
 findInteriorAction(pathPanel.host,'تصدير حدود DXF R12').click();
 const pathDxf=pathRuntime.blobs.find(b=>b.type==='application/dxf');assert(pathDxf,'Landscape FreeCAD mode must export DXF');const pathDxfText=String(pathDxf.parts[0]);assert(pathDxfText.includes('LINE')&&!pathDxfText.includes('LWPOLYLINE'),'Landscape FreeCAD DXF R12 must use LINE entities');assert.equal((pathDxfText.match(/LINE/g)||[]).length,4,'Landscape path boundary must export four line segments');
 assert(!String(pathDxf.parts[0]).includes('undefined'),'Landscape DXF coordinates must be finite');
 const grassRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),grassItems=[],grassHistory={count:0},grassPanel=mount(grassRuntime,'GRASS GIS',grassItems,grassHistory);
 findInteriorAction(grassPanel.host,'تحليل شبكة ارتفاعات محلية').click();
 const grid=grassItems[0].landscape;assert.equal(grid.cells,grid.rows*grid.columns);assert.equal(grid.values.length,grid.cells);
 assert(grid.min<=grid.mean&&grid.mean<=grid.max,'Elevation grid statistics must be internally consistent');
 assert.equal(grid.analysis,'synthetic-example-grid-not-survey-data');
 const grassImportRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),grassImportItems=[],grassImportHistory={count:0},grassImportPanel=mount(grassImportRuntime,'GRASS GIS',grassImportItems,grassImportHistory);
 const grassCsv=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(grassImportPanel.host);assert(grassCsv,'GRASS GIS must accept user elevation CSV');
 grassCsv.value='10,11,12\n13,14,15';findInteriorAction(grassImportPanel.host,'استيراد شبكة ارتفاعات CSV').click();
 assert.equal(grassImportItems.length,1);assert.equal(grassImportItems[0].landscape.analysis,'user-supplied-elevation-csv');
 assert.equal(grassImportItems[0].landscape.min,10);assert.equal(grassImportItems[0].landscape.max,15);assert.equal(grassImportItems[0].landscape.mean,12.5);
 findInteriorAction(grassImportPanel.host,'تصدير شبكة الارتفاعات CSV').click();
 assert(grassImportRuntime.blobs.some(b=>b.type==='text/csv;charset=utf-8'&&String(b.parts[0]).includes('10,11,12')),'GRASS GIS must export the imported elevation grid');
 const terrainFromGridRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),terrainFromGridPanel=mount(terrainFromGridRuntime,'Blender',grassImportItems,{count:0});findInteriorAction(terrainFromGridPanel.host,'إنشاء كتلة تضاريس Mesh').click();const importedTerrain=grassImportItems.find(o=>o.kind==='landscape-mesh');assert.equal(importedTerrain.landscape.rows,2);assert.equal(importedTerrain.landscape.columns,3);assert.deepEqual(Array.from(importedTerrain.landscape.values),[10,11,12,13,14,15]);findInteriorAction(terrainFromGridPanel.host,'تصدير تضاريس OBJ').click();const gridObj=terrainFromGridRuntime.blobs.find(b=>b.type==='text/plain');assert(gridObj,'Blender must export a terrain mesh from imported elevation data');const gridObjText=String(gridObj.parts[0]);assert.equal((gridObjText.match(/^v /gm)||[]).length,6,'A 2×3 elevation grid must export six vertices');assert.equal((gridObjText.match(/^f /gm)||[]).length,4,'A 2×3 elevation grid must triangulate into four faces');assert(gridObjText.includes('v 20 20 10')&&gridObjText.includes('v 32 20 12'),'Terrain mesh must preserve imported elevations and dimensions: '+gridObjText);
const badGrassRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),badGrassItems=[],badGrassHistory={count:0},badGrassPanel=mount(badGrassRuntime,'GRASS GIS',badGrassItems,badGrassHistory);
 const badGrassCsv=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(badGrassPanel.host);badGrassCsv.value='1,2\n3,nope';
 findInteriorAction(badGrassPanel.host,'استيراد شبكة ارتفاعات CSV').click();assert.equal(badGrassItems.length,0,'Invalid elevation values must be rejected');
 const osmRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),osmItems=[],osmHistory={count:0},osmPanel=mount(osmRuntime,'OpenStreetMap tools',osmItems,osmHistory);
 const osmText=osmPanel.host.children.flatMap(n=>n.children||[]).find(n=>n.tagName==='textarea');assert(osmText,'OSM tools must accept local GeoJSON');
 osmText.value=JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Local park'},geometry:{type:'Point',coordinates:[2,3]}}]});
 findInteriorAction(osmPanel.host,'استيراد GeoJSON محلي').click();
 assert.equal(osmItems.length,1);assert.equal(osmItems[0].landscape.geometry.type,'Point');findInteriorAction(osmPanel.host,'تصدير طبقات GeoJSON').click();const osmExport=osmRuntime.blobs.find(b=>b.type==='application/geo+json');assert(osmExport,'OSM local data must export as GeoJSON');const osmDoc=JSON.parse(String(osmExport.parts[0]));assert.equal(osmDoc.features[0].geometry.type,'Point');assert.equal(JSON.stringify(osmDoc.features[0].geometry.coordinates),JSON.stringify([2,3]));
 const materialRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),materialItems=[],materialHistory={count:0},materialPanel=mount(materialRuntime,'Material Maker',materialItems,materialHistory);
 findInteriorAction(materialPanel.host,'توليد خامة إجرائية PNG').click();
 assert.equal(materialItems.length,1);assert.equal(materialItems[0].kind,'interior-material');
 assert.equal(materialItems[0].material.pattern,'noise-grid');assert(String(materialItems[0].material.textureData).startsWith('data:image/png;base64,'),'Material Maker must store a PNG data URL');
 assert.equal(materialItems[0].material.width,256);assert.equal(materialItems[0].material.height,256);findInteriorAction(materialPanel.host,'تصدير مكتبة المواد JSON').click();const materialJson=materialRuntime.blobs.find(b=>b.type==='application/json');assert(materialJson&&String(materialJson.parts[0]).includes('textureData'),'Material Maker JSON export must include the generated texture payload');
 const ocioRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),ocioItems=[],ocioHistory={count:0},ocioPanel=mount(ocioRuntime,'OpenMaterialIO',ocioItems,ocioHistory);
 findInteriorAction(ocioPanel.host,'حساب تحويل sRGB إلى Linear RGB').click();
 assert.equal(ocioItems.length,1);assert.equal(ocioItems[0].interior.colorConfig.from,'sRGB');assert.equal(ocioItems[0].interior.colorConfig.to,'Linear-sRGB');
 assert.equal(ocioItems[0].interior.colorConfig.linearRGB.length,3);assert(ocioItems[0].interior.colorConfig.linearRGB.every(v=>Number.isFinite(v)&&v>=0&&v<=1));findInteriorAction(ocioPanel.host,'تصدير إعدادات إدارة اللون').click();const ocioJson=ocioRuntime.blobs.find(b=>b.type==='application/json');assert(ocioJson&&String(ocioJson.parts[0]).includes('Linear-sRGB'),'OpenMaterialIO configuration export must preserve computed color space settings');
 const kritaRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),kritaItems=[],kritaHistory={count:0},kritaPanel=mount(kritaRuntime,'Krita',kritaItems,kritaHistory);
 assert(findInteriorAction(kritaPanel.host,'تراجع'),'Interior Krita must expose undo');
 assert(findInteriorAction(kritaPanel.host,'إعادة'),'Interior Krita must expose redo');
 const paintCanvas=(function findCanvas(n){if(n.tagName==='canvas')return n;for(const child of n.children||[]){const found=findCanvas(child);if(found)return found;}return null;})(kritaPanel.host);assert(paintCanvas&&paintCanvas.listeners.pointerdown,'Interior Krita must accept brush pointer input');
 paintCanvas.listeners.pointerdown[0]({clientX:12,clientY:18});paintCanvas.listeners.pointerup[0]();
 findInteriorAction(kritaPanel.host,'تراجع').click();findInteriorAction(kritaPanel.host,'إعادة').click();findInteriorAction(kritaPanel.host,'حفظ لوحة الرسم داخل المشروع').click();assert.equal(kritaItems[0].kind,'interior-krita-raster');assert(String(kritaItems[0].raster).startsWith('data:image/png;base64,'),'Krita must persist raster PNG data in the project');
 const qgisRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),qgisItems=[],qgisHistory={count:0},qgisPanel=mount(qgisRuntime,'QGIS',qgisItems,qgisHistory);
 const geoInput=findFileInput(qgisPanel.host,'.geojson');assert(geoInput,'Architecture QGIS must expose GeoJSON import');
 geoInput.files=[{text:async()=>JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Site boundary'},geometry:{type:'Polygon',coordinates:[[[0,0],[6,0],[6,4],[0,4],[0,0]]]}}]})}];await geoInput.listeners.change[0]();
 assert.equal(qgisItems.length,1,'Architecture QGIS import must persist the feature');
 assert.equal(qgisItems[0].kind,'qgis-feature');assert.equal(qgisItems[0].qgis.geometry.type,'Polygon');
 findInteriorAction(qgisPanel.host,'تصدير GeoJSON').click();
 assert(qgisRuntime.blobs.some(b=>b.type==='application/geo+json'),'QGIS must export the imported GeoJSON feature');
 const qgisReloadRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),qgisReloadPanel=mount(qgisReloadRuntime,'QGIS',qgisItems,{count:0});findInteriorAction(qgisReloadPanel.host,'تصدير GeoJSON').click();assert(qgisReloadRuntime.blobs.some(b=>b.type==='application/geo+json'&&String(b.parts[0]).includes('Site boundary')),'QGIS must restore and export GeoJSON features from saved project items');
 const dxfRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),dxfItems=[],dxfHistory={count:0},dxfPanel=mount(dxfRuntime,'LibreCAD',dxfItems,dxfHistory);
 const dxfInput=findFileInput(dxfPanel.host,'.dxf');assert(dxfInput,'LibreCAD must expose a DXF import input');
 const dxfText=['0','SECTION','2','ENTITIES','0','LINE','10','1','20','2','11','5','21','8','0','LINE','10','8','20','9','11','3','21','4','0','LINE','10','NaN','20','0','11','1','21','1','0','CIRCLE','10','10','20','12','40','2','0','ENDSEC','0','EOF'].join('\n');
 dxfInput.files=[{text:async()=>dxfText}];await dxfInput.listeners.change[0]();
 assert.equal(dxfItems.length,3,'LibreCAD must import valid LINE and CIRCLE entities while skipping invalid coordinates');
 assert.equal(dxfItems[0].kind,'dxf-line');assert.equal(dxfItems[0].x,10);assert.equal(dxfItems[0].y,20);assert.equal(dxfItems[0].w,40);assert.equal(dxfItems[0].h,60);
 assert.equal(dxfItems[1].kind,'dxf-line');assert.equal(dxfItems[1].x,30);assert.equal(dxfItems[1].y,40);assert.equal(dxfItems[1].w,50);assert.equal(dxfItems[1].h,50);assert.deepEqual(Array.from(dxfItems[1].dxf.start),[8,9]);
 assert.equal(dxfItems[2].kind,'dxf-circle');assert.equal(dxfItems[2].w,40,'DXF circle radius must be converted to a diameter');
 findInteriorAction(dxfPanel.host,'تصدير DXF R12').click();
 const dxfExport=dxfRuntime.blobs.find(b=>b.type==='application/dxf');assert(dxfExport,'LibreCAD must export DXF R12');
 assert(String(dxfExport.parts[0]).includes('10\n8\n20\n9\n30\n0\n11\n3\n21\n4'),'DXF export must preserve the original reversed LINE endpoints');
 const ifcRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),ifcItems=[],ifcHistory={count:0},ifcPanel=mount(ifcRuntime,'IfcOpenShell',ifcItems,ifcHistory);
 const ifcInput=findFileInput(ifcPanel.host,'.ifc');assert(ifcInput,'IfcOpenShell mode must expose IFC STEP import');
 const ifcText="ISO-10303-21;\nDATA;\n#1=IFCWALL('2aBcGlobalId','External Wall',$,$,$,$,$,$,$);\n#2=IFCDOOR('door-guid','Entry Door',$,$,$,$,$,$,$);\nENDSEC;\nEND-ISO-10303-21;";
 ifcInput.files=[{text:async()=>ifcText}];await ifcInput.listeners.change[0]();
 findInteriorAction(ifcPanel.host,'إضافة فهرس IFC إلى المشروع').click();
 assert.equal(ifcItems.length,2,'IFC index action must add imported records to the project');
 assert.equal(ifcItems[0].ifc.type,'IFCWALL');assert.equal(ifcItems[1].ifc.name,'Entry Door');
 const ifcReloadRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),ifcReloadPanel=mount(ifcReloadRuntime,'IfcOpenShell',ifcItems,{count:0});findInteriorAction(ifcReloadPanel.host,'تصدير JSON').click();assert(ifcReloadRuntime.blobs.some(b=>b.type==='application/json'&&String(b.parts[0]).includes('External Wall')),'IfcOpenShell index must restore and export saved project entities');
 const bimRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),bimItems=[{x:10,y:20,w:80,h:40,name:'Test wall',kind:'arch-wall'}],bimHistory={count:0},bimPanel=mount(bimRuntime,'BlenderBIM / Bonsai',bimItems,bimHistory);
 findInteriorAction(bimPanel.host,'إسناد بيانات BIM').click();
 assert.equal(bimItems[0].bim.ifcType,'IfcWall','BIM action must attach metadata to an existing selected project item');
 assert.equal(bimItems[0].bim.propertySet,'LOVA_Pset_Architecture');
 findInteriorAction(bimPanel.host,'تصدير BIM JSON').click();
 const bimBlob=bimRuntime.blobs.find(b=>b.type==='application/json'&&String(b.parts[0]).includes('LOVA-BIM-JSON-1.0'));
 assert(bimBlob,'BIM export must serialize the assigned item metadata');
 console.log('PASS: ARCHITECT DXF LINE/CIRCLE import, IFC STEP entity indexing, BIM metadata assignment and JSON export.');
})().catch(error=>{console.error(error);process.exitCode=1;});

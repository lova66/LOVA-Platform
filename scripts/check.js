const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
class TestElement{constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value='';this.textContent='';this.style={};this.files=[];this.classList={add(){},remove(){}};}setAttribute(k,v){this.attributes[k]=v;this[k]=v;}append(...nodes){this.children.push(...nodes);}appendChild(n){this.children.push(n);return n;}add(n){this.children.push(n);if(this.value===''&&n&&n.value!==undefined)this.value=n.value;}replaceChildren(...nodes){this.children=[...nodes];}addEventListener(k,f){(this.listeners[k]??=[]).push(f);}click(){for(const f of this.listeners.click||[])f();}getContext(){return new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:0}):(o[k]??(()=>{})),set:(o,k,v)=>(o[k]=v,true)});}getBoundingClientRect(){return{left:0,top:0,width:900,height:560};}toDataURL(){return'data:image/png;base64,';}remove(){} }
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8'),sw=fs.readFileSync('sw.js','utf8');const appSource=fs.readFileSync('app.js','utf8');for(const kind of ['interior-sketch-rect','interior-sketch-circle','interior-vector','interior-image-layer','interior-krita-raster','interior-material','landscape-path','landscape-raster-stats','landscape-vector','landscape-feature'])assert(appSource.includes(kind),'Workspace renderer missing '+kind);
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
assert(sw.includes('lova-static-v46'),'Offline cache must be versioned for the three-specialty work');
assert(app.includes('localStorage.setItem(projectsKey,JSON.stringify(all))'),'Project save must write the project collection to local device storage');
assert(app.includes('function openProject(id)')&&app.includes('items=p.items'),'Saved projects must restore project items when opened');
assert(app.includes("specialty.id === 'landscape' && programName && window.LOVA_LANDSCAPE_SUITE"),'Landscape suite must mount in the shared workbench');
function makeRuntime(file,key){const blobs=[];const sandbox={window:{},document:{createElement:t=>new TestElement(t),body:new TestElement('body')},Option:function(text,value){this.text=text;this.value=value;},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';blobs.push(this);},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},alert(){},setTimeout(){}};vm.runInNewContext(fs.readFileSync(file,'utf8'),sandbox);return{suite:sandbox.window[key],blobs};}
function mount(runtime,program,items,history){const host=new TestElement('div');runtime.suite.mount({tools:host,programName:program,addItems:batch=>{items.push(...batch);history.count++;},getItems:()=>items,getSelectedItem:()=>items.at(-1)||null,recordHistory:()=>history.count++,refresh(){}});assert(host.children.length>0,'Missing engine panel for '+program);const buttons=[];const walk=n=>{if(n.tagName==='button')buttons.push(n);for(const c of n.children||[])if(c&&typeof c==='object')walk(c);};walk(host);assert(buttons.length>0,'No working actions rendered for '+program);return{host,buttons};}
const scadSandbox={window:{}};vm.runInNewContext(fs.readFileSync('architecture-openscad.js','utf8'),scadSandbox);const scad= scadSandbox.window.LOVA_SCAD2D.compile(scadSandbox.window.LOVA_SCAD2D.defaultSource);assert.equal(scad.length,3,'OpenSCAD work mode must compile the documented default 2D model');assert(scad.every(o=>['scad-square','scad-circle'].includes(o.kind)),'SCAD compiler must produce editable project geometry');assert.throws(()=>scadSandbox.window.LOVA_SCAD2D.compile('difference() { square([10,10]); }'),'Unsupported CSG must be rejected explicitly');
const suites=[['architecture-suite.js','LOVA_ARCH_SUITE',catalog[0]],['interior-suite.js','LOVA_INTERIOR_SUITE',catalog[1]],['landscape-suite.js','LOVA_LANDSCAPE_SUITE',catalog[2]]];
for(const [file,key,specialty] of suites){const rt=makeRuntime(file,key);assert(rt.suite&&typeof rt.suite.mount==='function','Suite mount missing '+file);if(rt.suite.programs)assert.deepEqual(Array.from(rt.suite.programs),Array.from(specialty.programs),'Suite program names mismatch '+specialty.id);const items=[],history={count:0};for(const program of specialty.programs){if(specialty.id==='architecture'&&program==='OpenSCAD')continue;mount(rt,program,items,history);}}
const findInteriorAction=(n,label)=>{if(n.tagName==='button'&&n.textContent===label)return n;for(const c of n.children||[]){if(c&&typeof c==='object'){const found=findInteriorAction(c,label);if(found)return found;}}return null;};const interior=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE');const interiorActions={'Blender':'إنشاء Cube Mesh','FreeCAD':'إنشاء مستطيل بارامتري','Sweet Home 3D':'إنشاء غرفة بمقاساتها','Inkscape':'إنشاء مستطيل متجهي','GIMP':'إنشاء طبقة خلفية','Krita':'حفظ لوحة الرسم داخل المشروع','Material Maker':'إنشاء مادة PBR','OpenMaterialIO':'إنشاء إعداد لون ACEScg'};for(const [program,label] of Object.entries(interiorActions)){const items=[],history={count:0},panel=mount(interior,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing native action '+label);action.click();assert(items.length>0,'Action must persist a project item for '+program);assert(String(items[0].kind).startsWith('interior-'),'Program item must use interior project type: '+program);if(program==='FreeCAD'){findInteriorAction(panel.host,'تصدير DXF R12').click();assert(interior.blobs.some(b=>b.type==='application/dxf'),'FreeCAD interior must export DXF');}if(program==='Blender'){findInteriorAction(panel.host,'تصدير Mesh OBJ').click();assert(interior.blobs.some(b=>b.type==='text/plain'),'Blender interior must export OBJ');}}
const architecture=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE');const archActions={'FreeCAD':'إنشاء Sketch','Blender':'إضافة للمشهد','Inkscape':'إضافة شكل','Krita':'حفظ الرسم داخل المشروع'};for(const [program,label] of Object.entries(archActions)){const items=[],history={count:0},panel=mount(architecture,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing ARCHITECT action '+label);action.click();if(program==='QGIS')assert(architecture.blobs.some(b=>b.type==='application/geo+json'),'QGIS export must create GeoJSON');else assert(items.length>0,'ARCHITECT action must persist project data: '+program);if(program==='FreeCAD'){assert.equal(items[0].cad.area,240000);assert.equal(items[0].cad.perimeter,2000);findInteriorAction(panel.host,'تصدير Sketch إلى DXF R12').click();const dxf=architecture.blobs.find(b=>b.type==='application/dxf');assert(dxf&&String(dxf.parts[0]).includes('0\nLINE'),'Architecture FreeCAD must export rectangle edges as DXF LINE entities');}if(program==='Blender'){findInteriorAction(panel.host,'تصدير OBJ').click();const obj=architecture.blobs.find(b=>b.type==='text/plain');assert(obj,'Architecture Blender must export OBJ geometry');assert(String(obj.parts[0]).includes('v -1 -1 -1'),'Blender OBJ must use model-space XYZ coordinates');assert(!String(obj.parts[0]).includes('undefined'),'Blender OBJ vertices must be finite');}if(program==='Inkscape'){findInteriorAction(panel.host,'تصدير SVG').click();assert(architecture.blobs.some(b=>b.type==='image/svg+xml'&&String(b.parts[0]).includes('<rect')),'Inkscape must export its project vector shape');const reloaded=mount(architecture,'Inkscape',items,history);findInteriorAction(reloaded.host,'تصدير SVG').click();assert(architecture.blobs.filter(b=>b.type==='image/svg+xml').length>=2,'Inkscape must export existing saved vector items after workspace remount');}}
const circleRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),circleItems=[],circleHistory={count:0},circlePanel=mount(circleRuntime,'FreeCAD',circleItems,circleHistory);const cadShape=(function findSelect(n){if(n.tagName==='select')return n;for(const child of n.children||[]){const found=findSelect(child);if(found)return found;}return null;})(circlePanel.host);cadShape.value='circle';findInteriorAction(circlePanel.host,'إنشاء Sketch').click();assert.equal(circleItems[0].cad.shape,'circle');assert(Math.abs(circleItems[0].cad.area-Math.PI*90000)<.001);findInteriorAction(circlePanel.host,'تصدير Sketch إلى DXF R12').click();assert(circleRuntime.blobs.some(b=>b.type==='application/dxf'&&String(b.parts[0]).includes('CIRCLE')),'Architecture FreeCAD must export circle geometry as DXF CIRCLE');
const qgisRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),qgisItems=[{x:80,y:80,w:160,h:120,name:'Persisted GIS polygon',kind:'qgis-feature',color:'#3d8290',qgis:{geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]},properties:{name:'Persisted GIS polygon',zone:'A'}}}],qgisHistory={count:0},qgisPanel=mount(qgisRuntime,'QGIS',qgisItems,qgisHistory);findInteriorAction(qgisPanel.host,'تصدير GeoJSON').click();const qgisExport=qgisRuntime.blobs.find(b=>b.type==='application/geo+json');assert(qgisExport,'Architecture QGIS must export restored project features');const qgisDoc=JSON.parse(String(qgisExport.parts[0]));assert.equal(qgisDoc.features[0].geometry.type,'Polygon');assert.equal(qgisDoc.features[0].properties.zone,'A');
const bimRuntime=makeRuntime('architecture-suite.js','LOVA_ARCH_SUITE'),bimItems=[{x:20,y:30,w:120,h:80,name:'BIM wall',kind:'arch-wall'}],bimHistory={count:0},bimPanel=mount(bimRuntime,'BlenderBIM / Bonsai',bimItems,bimHistory);const bimType=(function findSelect(n){if(n.tagName==='select')return n;for(const child of n.children||[]){const found=findSelect(child);if(found)return found;}return null;})(bimPanel.host);assert(bimType,'BIM manager must expose IFC entity types');bimType.value='IfcWall';findInteriorAction(bimPanel.host,'إسناد بيانات BIM').click();assert.equal(bimItems[0].bim.ifcType,'IfcWall');assert.equal(bimItems[0].bim.propertySet,'LOVA_Pset_Architecture');findInteriorAction(bimPanel.host,'تصدير BIM JSON').click();const bimBlob=bimRuntime.blobs.find(b=>b.type==='application/json');assert(bimBlob,'BIM metadata must export as JSON');assert.equal(JSON.parse(String(bimBlob.parts[0])).elements[0].ifcType,'IfcWall');
const landscape=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE');const landscapeActions={'QGIS':'إضافة عنصر إلى مخطط الموقع','Blender':'إنشاء كتلة تضاريس Mesh','FreeCAD':'إنشاء مسار بارامتري','OpenStreetMap tools':'إضافة معلم OSM محلي','GRASS GIS':'تحليل شبكة ارتفاعات محلية','Inkscape':'إنشاء رمز شجرة متجهي'};for(const [program,label] of Object.entries(landscapeActions)){const items=[],history={count:0},panel=mount(landscape,program,items,history),action=findInteriorAction(panel.host,label);assert(action,'Missing LANDSCAPE action '+label);action.click();assert(items.length>0,'LANDSCAPE action must persist project data: '+program);}
const geoRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),geoItems=[],geoHistory={count:0},geoPanel=mount(geoRuntime,'QGIS',geoItems,geoHistory);const geoInput=geoPanel.host.children.flatMap(n=>n.children||[]).find(n=>n.tagName==='textarea');assert(geoInput,'QGIS must expose local GeoJSON import');geoInput.value=JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Test polygon'},geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]}}]});findInteriorAction(geoPanel.host,'استيراد GeoJSON محلي').click();assert.equal(geoItems.length,1,'GeoJSON import must persist one feature');assert.equal(geoItems[0].landscape.geometry.type,'Polygon','Imported GeoJSON geometry must be retained');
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
 assert(roomRuntime.blobs.some(b=>b.type==='text/csv'&&String(b.parts[0]).includes('width_cm')&&String(b.parts[0]).includes('interior-room')),'Sweet Home 3D must export its created room/furniture schedule');
 findInteriorAction(roomPanel.host,'تصدير مخطط أرضي SVG').click();
 assert(roomRuntime.blobs.some(b=>b.type==='image/svg+xml'),'Sweet Home 3D must create SVG export blob: '+JSON.stringify(roomRuntime.blobs.map(b=>({type:b.type,content:String(b.parts?.[0]||'').slice(0,100)}))));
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
 const pathDxf=pathRuntime.blobs.find(b=>b.type==='application/dxf');assert(pathDxf,'Landscape FreeCAD mode must export DXF');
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
 const badGrassRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),badGrassItems=[],badGrassHistory={count:0},badGrassPanel=mount(badGrassRuntime,'GRASS GIS',badGrassItems,badGrassHistory);
 const badGrassCsv=(function findTextarea(n){if(n.tagName==='textarea')return n;for(const child of n.children||[]){const found=findTextarea(child);if(found)return found;}return null;})(badGrassPanel.host);badGrassCsv.value='1,2\n3,nope';
 findInteriorAction(badGrassPanel.host,'استيراد شبكة ارتفاعات CSV').click();assert.equal(badGrassItems.length,0,'Invalid elevation values must be rejected');
 const osmRuntime=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),osmItems=[],osmHistory={count:0},osmPanel=mount(osmRuntime,'OpenStreetMap tools',osmItems,osmHistory);
 const osmText=osmPanel.host.children.flatMap(n=>n.children||[]).find(n=>n.tagName==='textarea');assert(osmText,'OSM tools must accept local GeoJSON');
 osmText.value=JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Local park'},geometry:{type:'Point',coordinates:[2,3]}}]});
 findInteriorAction(osmPanel.host,'استيراد GeoJSON محلي').click();
 assert.equal(osmItems.length,1);assert.equal(osmItems[0].landscape.geometry.type,'Point');
 const materialRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),materialItems=[],materialHistory={count:0},materialPanel=mount(materialRuntime,'Material Maker',materialItems,materialHistory);
 findInteriorAction(materialPanel.host,'توليد خامة إجرائية PNG').click();
 assert.equal(materialItems.length,1);assert.equal(materialItems[0].kind,'interior-material');
 assert.equal(materialItems[0].material.pattern,'noise-grid');assert(String(materialItems[0].material.textureData).startsWith('data:image/png;base64,'),'Material Maker must store a PNG data URL');
 assert.equal(materialItems[0].material.width,256);assert.equal(materialItems[0].material.height,256);
 const ocioRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),ocioItems=[],ocioHistory={count:0},ocioPanel=mount(ocioRuntime,'OpenMaterialIO',ocioItems,ocioHistory);
 findInteriorAction(ocioPanel.host,'حساب تحويل sRGB إلى Linear RGB').click();
 assert.equal(ocioItems.length,1);assert.equal(ocioItems[0].interior.colorConfig.from,'sRGB');assert.equal(ocioItems[0].interior.colorConfig.to,'Linear-sRGB');
 assert.equal(ocioItems[0].interior.colorConfig.linearRGB.length,3);assert(ocioItems[0].interior.colorConfig.linearRGB.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 const kritaRuntime=makeRuntime('interior-suite.js','LOVA_INTERIOR_SUITE'),kritaItems=[],kritaHistory={count:0},kritaPanel=mount(kritaRuntime,'Krita',kritaItems,kritaHistory);
 assert(findInteriorAction(kritaPanel.host,'تراجع'),'Interior Krita must expose undo');
 assert(findInteriorAction(kritaPanel.host,'إعادة'),'Interior Krita must expose redo');
 const paintCanvas=(function findCanvas(n){if(n.tagName==='canvas')return n;for(const child of n.children||[]){const found=findCanvas(child);if(found)return found;}return null;})(kritaPanel.host);assert(paintCanvas&&paintCanvas.listeners.pointerdown,'Interior Krita must accept brush pointer input');
 paintCanvas.listeners.pointerdown[0]({clientX:12,clientY:18});paintCanvas.listeners.pointerup[0]();
 findInteriorAction(kritaPanel.host,'تراجع').click();findInteriorAction(kritaPanel.host,'إعادة').click();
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

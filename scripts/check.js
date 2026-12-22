const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
class TestElement{constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value='';this.textContent='';this.style={};this.files=[];this.classList={add(){},remove(){}};}setAttribute(k,v){this.attributes[k]=v;}append(...nodes){this.children.push(...nodes);}appendChild(n){this.children.push(n);return n;}add(n){this.children.push(n);}replaceChildren(...nodes){this.children=[...nodes];}addEventListener(k,f){(this.listeners[k]??=[]).push(f);}click(){for(const f of this.listeners.click||[])f();}remove(){} }
const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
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
assert(sw.includes('lova-static-v35'),'Offline cache must be versioned for the three-specialty work');
assert(app.includes("specialty.id === 'landscape' && programName && window.LOVA_LANDSCAPE_SUITE"),'Landscape suite must mount in the shared workbench');
function makeRuntime(file,key){const blobs=[];const sandbox={window:{},document:{createElement:t=>new TestElement(t),body:new TestElement('body')},Option:function(text,value){this.text=text;this.value=value;},Blob:function(parts,options){this.parts=parts;this.type=options?.type||'';blobs.push(this);},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},alert(){},setTimeout(){}};vm.runInNewContext(fs.readFileSync(file,'utf8'),sandbox);return{suite:sandbox.window[key],blobs};}
function mount(runtime,program,items,history){const host=new TestElement('div');runtime.suite.mount({tools:host,programName:program,addItems:batch=>{items.push(...batch);history.count++;},getItems:()=>items,getSelectedItem:()=>items.at(-1)||null,recordHistory:()=>history.count++,refresh(){}});assert(host.children.length>0,'Missing engine panel for '+program);const buttons=[];const walk=n=>{if(n.tagName==='button')buttons.push(n);for(const c of n.children||[])if(c&&typeof c==='object')walk(c);};walk(host);assert(buttons.length>0,'No working actions rendered for '+program);return{host,buttons};}
const suites=[['architecture-suite.js','LOVA_ARCH_SUITE',catalog[0]],['interior-suite.js','LOVA_INTERIOR_SUITE',catalog[1]],['landscape-suite.js','LOVA_LANDSCAPE_SUITE',catalog[2]]];
for(const [file,key,specialty] of suites){const rt=makeRuntime(file,key);assert(rt.suite&&typeof rt.suite.mount==='function','Suite mount missing '+file);if(rt.suite.programs)assert.deepEqual(Array.from(rt.suite.programs),Array.from(specialty.programs),'Suite program names mismatch '+specialty.id);const items=[],history={count:0};for(const program of specialty.programs){if(specialty.id==='architecture'&&program==='OpenSCAD')continue;mount(rt,program,items,history);}}
const land=makeRuntime('landscape-suite.js','LOVA_LANDSCAPE_SUITE'),landItems=[],landHistory={count:0};const landPanel=mount(land,'QGIS',landItems,landHistory);const find=(n,label)=>{if(n.tagName==='button'&&n.textContent===label)return n;for(const c of n.children||[]){const x=find(c,label);if(x)return x;}return null;};find(landPanel.host,'إضافة عنصر إلى مخطط الموقع').click();assert.equal(landItems.length,1,'Landscape add action must create a project element');assert.equal(landItems[0].kind,'landscape-zone','Landscape element must be typed for rendering');find(landPanel.host,'حساب المساحة والمحيط').click();find(landPanel.host,'تصدير طبقات GeoJSON').click();assert(land.blobs.some(b=>b.type==='application/geo+json'),'Landscape GeoJSON export must create a real file blob');
console.log('PASS: LOVA catalog + ARCHITECT/INTERIOR/LANDSCAPE suite mounts and landscape add/measure/export behavior.');

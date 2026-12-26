const fs=require('node:fs');
const assert=require('node:assert/strict');
global.LOVA_CATALOG=[{id:'architecture',programs:['FreeCAD','Blender','QGIS']},{id:'civil',programs:['ETABS','Revit']},{id:'mechanical',programs:['حسابات هندسية أولية']},{id:'graphic',programs:['Generic Layout']},{id:'photo',programs:['Photoshop']},{id:'film',programs:['Timeline']},{id:'electrical',programs:['توزيع الأحمال']},{id:'unknown',programs:['Custom Program']}];
for(const key of ['LOVA_GEOMETRY','LOVA_MESH','LOVA_MATERIALS','LOVA_PROJECT_CORE','LOVA_SCENE','LOVA_FILE_FORMAT','LOVA_CAD_CORE','LOVA_GIS','LOVA_BIM','LOVA_STRUCTURAL','LOVA_MODELING','LOVA_RENDERING','LOVA_STRUCTURAL_ANALYSIS','LOVA_MECHANICAL_SIM','LOVA_CIRCUIT','LOVA_IMAGE_PROCESSING','LOVA_AUDIO_PROCESSING','LOVA_VIDEO_TIMELINE','LOVA_TYPOGRAPHY','LOVA_UNITS','LOVA_NUMERICAL','LOVA_FEM_TRIANGLE','LOVA_PIPE_FLOW'])global[key]={name:key};
const Registry=require('../program-engine-registry.js');
const cad=Registry.resolve('architecture','FreeCAD');assert.equal(cad.ready,true);assert.deepEqual(cad.engineNames,['cad','geometry','project','file']);assert.equal(cad.engines.cad.name,'LOVA_CAD_CORE');
const blender=Registry.resolve('architecture','Blender');assert.ok(blender.engineNames.includes('modeling'));assert.equal(blender.engines.modeling.name,'LOVA_MODELING');
const graphic=Registry.resolve('graphic','Generic Layout');assert.ok(graphic.engineNames.includes('image'));assert.ok(graphic.engineNames.includes('typography'));
const qgis=Registry.resolve('architecture','QGIS');assert.deepEqual(qgis.engineNames,['gis','project','file']);
const etabs=Registry.resolve('civil','ETABS');assert.deepEqual(etabs.engineNames,['structural','structuralAnalysis','fem','units','numerical','project','file']);
const fallback=Registry.resolve('unknown','Custom Program');assert.deepEqual(fallback.engineNames,['project','file']);
assert.throws(()=>Registry.resolve('architecture','AutoCAD'),/not present/);
delete global.LOVA_GIS;const partial=Registry.resolve('architecture','QGIS');assert.equal(partial.ready,false);assert.deepEqual(partial.missing.map(x=>x.key),['gis']);
const mechanical=Registry.resolve('mechanical','حسابات هندسية أولية');assert.ok(mechanical.engineNames.includes('mechanicalSim'));assert.ok(mechanical.engineNames.includes('structuralAnalysis'));assert.ok(mechanical.engineNames.includes('fem'));assert.ok(mechanical.engineNames.includes('pipeFlow'));
const electrical=Registry.resolve('electrical','توزيع الأحمال');assert.ok(electrical.engineNames.includes('circuit'));assert.ok(electrical.engineNames.includes('structuralAnalysis'));assert.ok(electrical.engineNames.includes('units'));
assert.ok(blender.engineNames.includes('rendering'));
assert.equal(Registry.report().length,11);console.log('PASS: LOVA exact catalog names resolve to declared engine dependencies and report missing runtimes.');

const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
for(const file of ['geometry-kernel','mesh-core','materials-core','project-core','vector-core','file-format-core','scene-core','workflow-core','collaboration-core','identity-permissions-core','storage-core','compute-scheduler-core','bim-core','parametric-core','gis-core','structural-model-core','rendering-core','structural-analysis-core','mechanical-sim-core','circuit-core'])assert.ok(html.includes('engines/'+file+'.js'),'Runtime must load '+file);
assert.ok(html.includes('engines/modeling-core.js'),'Runtime must load 3D modeling engine');
for(const file of ['rendering-core','structural-analysis-core','mechanical-sim-core','circuit-core','image-processing-core','audio-processing-core','video-timeline-core','typography-layout-core','units-core','numerical-core','fem-triangle-core','pipe-flow-core'])assert.ok(html.includes('engines/'+file+'.js'),'Runtime must load '+file);
assert.ok(html.includes('program-engine-registry.js'),'Runtime must load program registry');
assert.ok(app.includes('window.LOVA_PROGRAM_ENGINE_REGISTRY.resolve'),'Workbench must resolve selected program dependencies');
assert.ok(app.includes('engines:window.LOVA_ACTIVE_ENGINE_CONTEXT'),'Suite mounts must receive active engine context');

assert.ok(html.includes('program-engine-panel.js'),'Runtime must load specialty engine panel');
assert.ok(app.includes('window.LOVA_ENGINE_PANEL.mount'),'Workbench must mount active specialty engine panel');

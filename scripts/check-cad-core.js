const assert=require('node:assert/strict');
const CAD=require('../engines/cad-core.js');
assert.equal(CAD.version,'1.0.0');
const line=CAD.normalizeEntity({type:'line',start:{x:0,y:0},end:{x:3,y:4}});
assert.equal(CAD.metrics(line).length,5);
const circle=CAD.normalizeEntity({type:'circle',center:{x:10,y:20},radius:5});
assert.ok(Math.abs(CAD.metrics(circle).area-78.53981633974483)<1e-10);
const arc=CAD.normalizeEntity({type:'arc',center:{x:0,y:0},radius:2,startAngle:0,endAngle:90});
assert.ok(Math.abs(CAD.metrics(arc).length-Math.PI)<1e-10);
const poly=CAD.normalizeEntity({type:'polyline',points:[{x:0,y:0},{x:4,y:0},{x:4,y:3},{x:0,y:3}],closed:true});
assert.equal(CAD.metrics(poly).area,12);
assert.equal(CAD.metrics(poly).perimeter,14);
assert.deepEqual(CAD.snap({x:2.4,y:3.6},1),{x:2,y:4});
const moved=CAD.transform(line,{dx:10,dy:-2});
assert.deepEqual(moved.start,{x:10,y:-2});
assert.deepEqual(moved.end,{x:13,y:2});
const rotated=CAD.transform(line,{rotation:90});
assert.ok(Math.abs(rotated.end.x+4)<1e-10&&Math.abs(rotated.end.y-3)<1e-10);
assert.throws(()=>CAD.transform(circle,{scaleX:2,scaleY:1}),/Non-uniform/);
assert.throws(()=>CAD.normalizeEntity({type:'line',start:{x:0,y:0},end:{x:0,y:0}}),/differ/);
assert.throws(()=>CAD.normalizeEntity({type:'circle',center:{x:0,y:0},radius:-1}),/greater/);
const doc=CAD.createDocument({unit:'mm',grid:5});
const a=doc.add({type:'line',start:{x:0,y:0},end:{x:100,y:0},layer:'Walls'});
const b=doc.add({type:'circle',center:{x:50,y:50},radius:10});
assert.equal(doc.entities.length,2);
assert.equal(doc.metrics(a.id).length,100);
doc.update(a.id,{layer:'Grid'});
assert.equal(doc.entities[0].layer,'Grid');
assert.equal(doc.undo(),true);
assert.equal(doc.entities[0].layer,'Walls');
assert.equal(doc.redo(),true);
assert.equal(doc.entities[0].layer,'Grid');
assert.equal(doc.remove(b.id),true);
assert.equal(doc.entities.length,1);
const saved=doc.toJSON(),loaded=CAD.createDocument();
loaded.load(saved);
assert.equal(loaded.entities.length,1);
assert.equal(loaded.entities[0].id,a.id);
const dxf=CAD.exportDxf([
 {id:'l1',type:'line',start:{x:1,y:2},end:{x:5,y:8},layer:'A-WALL'},
 {id:'c1',type:'circle',center:{x:10,y:12},radius:3,layer:'A-OPEN'},
 {id:'a1',type:'arc',center:{x:0,y:0},radius:4,startAngle:30,endAngle:120,layer:'A-ARC'},
 {id:'p1',type:'polyline',points:[{x:0,y:0},{x:2,y:0},{x:2,y:2}],closed:true,layer:'A-BOUNDARY'}
]);
assert.match(dxf,/\$ACADVER\n1\nAC1009/);
const parsed=CAD.parseDxf(dxf);
assert.equal(parsed.length,7,'DXF R12 export/import must preserve line, circle, arc and polygon edges');
assert.equal(parsed[0].layer,'A-WALL');
assert.equal(parsed[1].type,'circle');
assert.equal(parsed[2].type,'arc');
assert.throws(()=>CAD.parseDxf('not a DXF'),/group code/);
assert.throws(()=>doc.add({type:'unknown'}),/Unsupported/);
console.log('PASS: LOVA CAD Core geometry, metrics, transforms, document history, persistence and DXF R12 round-trip.');

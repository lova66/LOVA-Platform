(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.LOVA_CAD_CORE=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const VERSION='1.0.0', TYPES=new Set(['line','circle','arc','polyline']);
  const finite=(v,label)=>{const n=Number(v);if(!Number.isFinite(n))throw new TypeError(label+' must be finite');return n;};
  const point=(p,label)=>{if(!p||typeof p!=='object')throw new TypeError(label+' is required');return{x:finite(p.x,label+'.x'),y:finite(p.y,label+'.y')};};
  const positive=(v,label)=>{const n=finite(v,label);if(n<=0)throw new RangeError(label+' must be greater than zero');return n;};
  const clone=v=>JSON.parse(JSON.stringify(v));
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const polygonArea=pts=>Math.abs(pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p.x*q.y-q.x*p.y;},0))/2;
  function normalizeEntity(input){
    if(!input||typeof input!=='object')throw new TypeError('Entity is required');
    const type=String(input.type||'');
    if(!TYPES.has(type))throw new TypeError('Unsupported CAD entity: '+type);
    const e={id:String(input.id||''),type,layer:String(input.layer||'0'),color:String(input.color||'#3F4A22')};
    if(type==='line'){e.start=point(input.start,'start');e.end=point(input.end,'end');if(distance(e.start,e.end)===0)throw new RangeError('Line endpoints must differ');}
    if(type==='circle'||type==='arc'){e.center=point(input.center,'center');e.radius=positive(input.radius,'radius');if(type==='arc'){e.startAngle=finite(input.startAngle,'startAngle');e.endAngle=finite(input.endAngle,'endAngle');if(e.startAngle===e.endAngle)throw new RangeError('Arc angles must differ');}}
    if(type==='polyline'){if(!Array.isArray(input.points)||input.points.length<(input.closed?3:2))throw new RangeError('Polyline has too few points');e.points=input.points.map((p,i)=>point(p,'points['+i+']'));e.closed=!!input.closed;if(e.closed&&polygonArea(e.points)===0)throw new RangeError('Closed polyline must enclose area');}
    return e;
  }
  function bounds(e){
    if(e.type==='line'||e.type==='polyline'){const pts=e.type==='line'?[e.start,e.end]:e.points;return{minX:Math.min(...pts.map(p=>p.x)),minY:Math.min(...pts.map(p=>p.y)),maxX:Math.max(...pts.map(p=>p.x)),maxY:Math.max(...pts.map(p=>p.y))};}
    if(e.type==='circle')return{minX:e.center.x-e.radius,minY:e.center.y-e.radius,maxX:e.center.x+e.radius,maxY:e.center.y+e.radius};
    const a=e.startAngle*Math.PI/180,b=e.endAngle*Math.PI/180,angles=[a,b];
    for(let k=0;k<4;k++){const t=k*Math.PI/2;if(angleOnArc(t,a,b))angles.push(t);}
    const pts=angles.map(t=>({x:e.center.x+e.radius*Math.cos(t),y:e.center.y+e.radius*Math.sin(t)}));
    return{minX:Math.min(...pts.map(p=>p.x)),minY:Math.min(...pts.map(p=>p.y)),maxX:Math.max(...pts.map(p=>p.x)),maxY:Math.max(...pts.map(p=>p.y))};
  }
  function normAngle(a){return((a%(Math.PI*2))+(Math.PI*2))%(Math.PI*2);}
  function angleOnArc(t,a,b){const span=normAngle(b-a),pos=normAngle(t-a);return pos<=span+1e-10;}
  function metrics(e){
    if(e.type==='line')return{length:distance(e.start,e.end),area:0,perimeter:distance(e.start,e.end),bounds:bounds(e)};
    if(e.type==='circle')return{length:2*Math.PI*e.radius,area:Math.PI*e.radius*e.radius,perimeter:2*Math.PI*e.radius,bounds:bounds(e)};
    if(e.type==='arc'){const sweep=normAngle((e.endAngle-e.startAngle)*Math.PI/180),length=e.radius*sweep;return{length,area:0,perimeter:length,bounds:bounds(e)};}
    let length=0;for(let i=1;i<e.points.length;i++)length+=distance(e.points[i-1],e.points[i]);if(e.closed)length+=distance(e.points[e.points.length-1],e.points[0]);
    return{length,area:e.closed?polygonArea(e.points):0,perimeter:length,bounds:bounds(e)};
  }
  function snap(p,grid){const g=positive(grid,'grid');return{x:Math.round(finite(p.x,'x')/g)*g,y:Math.round(finite(p.y,'y')/g)*g};}
  function transform(entity,options){
    const e=normalizeEntity(entity),o=options||{},dx=finite(o.dx||0,'dx'),dy=finite(o.dy||0,'dy'),angle=finite(o.rotation||0,'rotation')*Math.PI/180,sx=positive(o.scaleX===undefined?1:o.scaleX,'scaleX'),sy=positive(o.scaleY===undefined?1:o.scaleY,'scaleY');
    if(e.type==='circle'||e.type==='arc'){if(Math.abs(sx-sy)>1e-10)throw new RangeError('Non-uniform scaling of circles and arcs is not supported');}
    const move=p=>{const x=p.x*sx,y=p.y*sy;return{x:x*Math.cos(angle)-y*Math.sin(angle)+dx,y:x*Math.sin(angle)+y*Math.cos(angle)+dy};};
    if(e.type==='line'){e.start=move(e.start);e.end=move(e.end);}
    if(e.type==='polyline')e.points=e.points.map(move);
    if(e.type==='circle'||e.type==='arc'){e.center=move(e.center);e.radius*=sx;if(e.type==='arc'){e.startAngle+=o.rotation||0;e.endAngle+=o.rotation||0;}}
    return normalizeEntity(e);
  }
  function createDocument(options){
    const opts=options||{},unit=String(opts.unit||'mm'),grid=positive(opts.grid===undefined?1:opts.grid,'grid');
    let entities=[],undo=[],redo=[],revision=0,nextId=1;
    const snapshot=()=>clone(entities);
    function commit(next){undo.push(snapshot());if(undo.length>100)undo.shift();entities=next;redo=[];revision++;}
    function add(input){const e=normalizeEntity({...input,id:input.id||'cad-'+nextId++});if(entities.some(x=>x.id===e.id))throw new Error('Duplicate entity id: '+e.id);commit([...entities,e]);return clone(e);}
    function update(id,patch){const i=entities.findIndex(e=>e.id===id);if(i<0)throw new Error('Entity not found: '+id);const next=entities.slice();next[i]=normalizeEntity({...next[i],...patch,id});commit(next);return clone(next[i]);}
    function remove(id){const next=entities.filter(e=>e.id!==id);if(next.length===entities.length)return false;commit(next);return true;}
    function undoOnce(){if(!undo.length)return false;redo.push(snapshot());entities=undo.pop();revision++;return true;}
    function redoOnce(){if(!redo.length)return false;undo.push(snapshot());entities=redo.pop();revision++;return true;}
    return{version:VERSION,unit,grid,get revision(){return revision;},get entities(){return snapshot();},add,update,remove,undo:undoOnce,redo:redoOnce,clear(){if(entities.length)commit([]);},metrics(id){const e=entities.find(x=>x.id===id);if(!e)throw new Error('Entity not found: '+id);return metrics(e);},toJSON(){return{schema:'LOVA-CAD-DOCUMENT',version:VERSION,unit,grid,revision,entities:snapshot()};},load(data){if(!data||data.schema!=='LOVA-CAD-DOCUMENT'||!Array.isArray(data.entities))throw new TypeError('Invalid LOVA CAD document');const next=data.entities.map(normalizeEntity);const ids=new Set();for(const e of next){if(!e.id||ids.has(e.id))throw new Error('Missing or duplicate entity id');ids.add(e.id);}commit(next);}};
  }
  function parseDxf(source){
    if(typeof source!=='string'||source.length>20*1024*1024)throw new TypeError('DXF source must be text under 20 MB');
    const lines=source.replace(/\r/g,'').split('\n');if(lines.length%2){if(lines[lines.length-1].trim()==='')lines.pop();else throw new Error('Invalid DXF group code/value pair at end of file');}const pairs=[];
    for(let i=0;i<lines.length;i+=2){const code=lines[i].trim();if(!/^\d+$/.test(code))throw new Error('Invalid DXF group code at line '+(i+1));pairs.push([Number(code),lines[i+1].trim()]);}
    const out=[];let inEntities=false,sectionPending=false,current=null;
    const flush=()=>{if(!current)return;try{if(current.type==='line')out.push(normalizeEntity({id:'dxf-'+(out.length+1),...current}));else if(current.type==='circle'||current.type==='arc')out.push(normalizeEntity({id:'dxf-'+(out.length+1),...current}));}catch(_){ }current=null;};
    for(const [code,value] of pairs){
      if(code===0){flush();if(value==='SECTION'){sectionPending=true;continue;}if(value==='ENDSEC'){inEntities=false;sectionPending=false;continue;}if(value==='EOF')break;if(!inEntities)continue;
        if(value==='LINE')current={type:'line',start:{},end:{},layer:'0'};
        else if(value==='CIRCLE')current={type:'circle',center:{},layer:'0'};
        else if(value==='ARC')current={type:'arc',center:{},layer:'0'};
        continue;
      }
      if(sectionPending&&code===2){inEntities=value==='ENTITIES';sectionPending=false;continue;}
      if(!inEntities||!current)continue;
      if(code===8)current.layer=value;
      if(current.type==='line'){if(code===10)current.start.x=Number(value);if(code===20)current.start.y=Number(value);if(code===11)current.end.x=Number(value);if(code===21)current.end.y=Number(value);}
      else{if(code===10)current.center.x=Number(value);if(code===20)current.center.y=Number(value);if(code===40)current.radius=Number(value);if(current.type==='arc'&&code===50)current.startAngle=Number(value);if(current.type==='arc'&&code===51)current.endAngle=Number(value);}
    }
    flush();return out;
  }
  function exportDxf(entities){
    if(!Array.isArray(entities))throw new TypeError('entities must be an array');
    const rows=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','0','ENDSEC','0','SECTION','2','ENTITIES'];
    const pair=(c,v)=>rows.push(String(c),String(v));
    const line=(a,b,layer)=>{pair(0,'LINE');pair(8,layer);pair(10,a.x);pair(20,a.y);pair(30,0);pair(11,b.x);pair(21,b.y);pair(31,0);};
    for(const raw of entities){const e=normalizeEntity(raw);if(e.type==='line')line(e.start,e.end,e.layer);
      else if(e.type==='circle'){pair(0,'CIRCLE');pair(8,e.layer);pair(10,e.center.x);pair(20,e.center.y);pair(30,0);pair(40,e.radius);}
      else if(e.type==='arc'){pair(0,'ARC');pair(8,e.layer);pair(10,e.center.x);pair(20,e.center.y);pair(30,0);pair(40,e.radius);pair(50,e.startAngle);pair(51,e.endAngle);}
      else{for(let i=0;i<e.points.length-(e.closed?0:1);i++)line(e.points[i],e.points[(i+1)%e.points.length],e.layer);}
    }
    rows.push('0','ENDSEC','0','EOF');return rows.join('\n')+'\n';
  }
  return Object.freeze({version:VERSION,types:Object.freeze(Array.from(TYPES)),normalizeEntity,metrics,bounds,snap,transform,createDocument,parseDxf,exportDxf});
});
(function(root,factory){
  const api=factory(root&&root.LOVA_CAD_CORE);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.LOVA_CAD_PROJECT=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(CAD){
  'use strict';
  if(!CAD)throw new Error('LOVA_CAD_CORE must load before the CAD project adapter.');
  const SCHEMA='LOVA-CAD-PROJECT-1.0', DEFAULT_SCALE=10;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const scaleValue=value=>{
    const n=Number(value===undefined?DEFAULT_SCALE:value);
    if(!Number.isFinite(n)||n<=0||n>1000)throw new RangeError('Canvas scale must be between 0 and 1000.');
    return n;
  };
  function toCanvasItem(input,scale){
    const entity=CAD.normalizeEntity(input),factor=scaleValue(scale),box=CAD.bounds(entity);
    return {
      x:box.minX*factor,y:box.minY*factor,
      w:Math.max((box.maxX-box.minX)*factor,1),
      h:Math.max((box.maxY-box.minY)*factor,1),
      name:entity.id+' · '+entity.type,
      color:entity.color,kind:'cad-core-entity',
      cad:{schema:SCHEMA,unit:'mm',scale:factor,entity:clone(entity)}
    };
  }
  function fromCanvasItem(item){
    if(!item||item.kind!=='cad-core-entity'||!item.cad||item.cad.schema!==SCHEMA)throw new TypeError('Invalid LOVA CAD project item.');
    const entity=CAD.normalizeEntity({...clone(item.cad.entity),color:item.color||item.cad.entity.color});
    const factor=scaleValue(item.cad.scale),box=CAD.bounds(entity);
    const baseWidth=Math.max((box.maxX-box.minX)*factor,1),baseHeight=Math.max((box.maxY-box.minY)*factor,1);
    const sx=Number(item.w)/baseWidth,sy=Number(item.h)/baseHeight;
    if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<=0||sy<=0)throw new RangeError('CAD canvas bounds must remain positive.');
    const dx=Number(item.x)/factor-box.minX*sx,dy=Number(item.y)/factor-box.minY*sy;
    return CAD.transform(entity,{dx,dy,scaleX:sx,scaleY:sy});
  }
  function toCanvasItems(entities,scale){
    if(!Array.isArray(entities))throw new TypeError('CAD entities must be an array.');
    return entities.map(entity=>toCanvasItem(entity,scale));
  }
  function collectEntities(items){
    if(!Array.isArray(items))throw new TypeError('Project items must be an array.');
    return items.filter(item=>item&&item.kind==='cad-core-entity').map(fromCanvasItem);
  }
  function exportDXF(items){return CAD.exportDxf(collectEntities(items));}
  function importDXF(source,scale){return toCanvasItems(CAD.parseDxf(source),scale);}
  function exportJSON(items){
    return JSON.stringify({schema:SCHEMA,version:1,unit:'mm',entities:collectEntities(items)},null,2);
  }
  function importJSON(source,scale){
    const data=typeof source==='string'?JSON.parse(source):source;
    if(!data||data.schema!==SCHEMA||!Array.isArray(data.entities)||data.entities.length>100000)throw new TypeError('Invalid LOVA CAD project schema or entity list.');
    const ids=new Set();
    const entities=data.entities.map(entity=>{
      const normalized=CAD.normalizeEntity(entity);
      if(!normalized.id||ids.has(normalized.id))throw new Error('CAD project entity IDs must be unique and non-empty.');
      ids.add(normalized.id);return normalized;
    });
    return toCanvasItems(entities,scale);
  }
  return Object.freeze({schema:SCHEMA,toCanvasItem,fromCanvasItem,toCanvasItems,collectEntities,exportDXF,importDXF,exportJSON,importJSON});
});

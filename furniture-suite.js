/* LOVA Furniture Suite — furniture plan and cut-list planning. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel furniture-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك تخطيط أثاث وقوائم قص أصلي. الأبعاد تقديرية وتحتاج مراجعة نجار أو مهندس قبل التصنيع.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم القطعة / اللوح','جانب الخزانة'),detail=F('المادة / الملاحظة','خشب رقائقي'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),w=F('العرض mm',600,'number'),h=F('الارتفاع mm',400,'number'),th=F('السماكة mm',18,'number'),qty=F('الكمية',1,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap,th.wrap,qty.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.furniture?.suite==='LOVA-FURNITURE');
const q=()=>{const a=[x,y,w,h,th,qty].map(f=>Number(f.input.value));if(!a.every(Number.isFinite)||a[2]<=0||a[3]<=0||a[4]<=0||a[5]<=0||a[2]>5000||a[3]>5000)throw Error('الأبعاد والسماكة والكمية يجب أن تكون أرقاماً موجبة ضمن الحدود.');return{X:a[0],Y:a[1],W:a[2],H:a[3],T:a[4],Q:a[5]};};
const add=(kind,label,meta={})=>{const v=q();addItems([{x:v.X,y:v.Y,w:v.W,h:v.H,name:name.input.value||label,color:meta.color||'#d7c7a5',kind,furniture:{suite:'LOVA-FURNITURE',program:programName,label,material:detail.input.value,dimensions:{width:v.W,height:v.H,thickness:v.T,unit:'mm'},quantity:v.Q,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-furniture-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-FURNITURE-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'furniture';
if(programName==='مخطط قطعة الأثاث'){
act('إنشاء لوحة مسقط الأثاث',()=>add('furniture-board','لوحة مسقط',{w:520,h:340,plan:{views:['top','front','side'],scale:'schematic'}}));
act('إضافة لوح / جزء',()=>add('furniture-panel','لوح أثاث',{part:{partNumber:'F-'+(items().length+1),grainDirection:'length',edgeBanding:'not-set'}}));
act('إضافة بطاقة أبعاد',()=>add('furniture-dimension','بطاقة أبعاد',{dimensionCard:{width:Number(w.input.value),height:Number(h.input.value),thickness:Number(th.input.value),unit:'mm'}}));
act('إنشاء خزانة نموذجية',()=>{const v=q(),parts=[['الجانب الأيسر',v.W/2,v.H],['الجانب الأيمن',v.W/2,v.H],['الرف',v.W,v.T]];addItems(parts.map((p,i)=>({x:v.X+i*160,y:v.Y,w:p[1],h:p[2],name:p[0],color:['#d7c7a5','#c5b98d','#687342'][i],kind:'furniture-panel',furniture:{suite:'LOVA-FURNITURE',program:programName,part:{partNumber:'F-'+(i+1)},material:detail.input.value,dimensions:{width:p[1],height:p[2],thickness:v.T,unit:'mm'},quantity:1}})));status.textContent='أضيفت أجزاء خزانة نموذجية.';});
act('تصدير قائمة الأجزاء CSV',()=>D('lova-furniture-parts.csv',csv([['Part','Name','Material','Width mm','Height mm','Thickness mm','Quantity'],...items().filter(o=>o.furniture.part).map(o=>[o.furniture.part.partNumber,o.name,o.furniture.material,o.furniture.dimensions.width,o.furniture.dimensions.height,o.furniture.dimensions.thickness,o.furniture.quantity])]),'text/csv'));
}else if(programName==='قائمة القص والتجميع'){
act('إنشاء قائمة قص',()=>add('furniture-cutlist-board','قائمة القص',{cutlist:{status:'draft',optimization:'not-calculated'}}));
act('إضافة قطعة للقائمة',()=>add('furniture-cut-part','قطعة قص',{cut:{partNumber:'C-'+(items().length+1),edgeTreatment:'manual',grainDirection:'length'}}));
act('إضافة ملاحظة تجميع',()=>add('furniture-assembly-note','ملاحظة تجميع',{assembly:{step:items().length+1,note:detail.input.value,status:'manual-review'}}));
act('تصدير قائمة القص CSV',()=>D('lova-furniture-cutlist.csv',csv([['Part','Material','Width mm','Height mm','Thickness mm','Quantity','Note'],...items().map(o=>[o.furniture.cut?.partNumber||o.furniture.part?.partNumber||'',o.furniture.material,o.furniture.dimensions.width,o.furniture.dimensions.height,o.furniture.dimensions.thickness,o.furniture.quantity,o.furniture.assembly?.note||''])]),'text/csv'));
}
act('تصدير بيانات الأثاث JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_FURNITURE_SUITE={mount,programs:['مخطط قطعة الأثاث','قائمة القص والتجميع']};
})();
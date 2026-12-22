/* LOVA Product Design Suite — component planning and specification boards. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel product-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك تخطيط وتوثيق منتج أصلي. القيم والأبعاد مدخلات وصفية أولية وليست تحققاً تصنيعياً أو اعتماداً معيارياً.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم المنتج / العنصر','منتج جديد'),detail=F('الوصف / الملاحظة','وصف العنصر'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),w=F('العرض mm',120,'number'),h=F('الارتفاع mm',80,'number'),value=F('القيمة / السماكة',2,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap,value.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.product?.suite==='LOVA-PRODUCT');
const pos=()=>{const X=Number(x.input.value),Y=Number(y.input.value),W=Number(w.input.value),H=Number(h.input.value),V=Number(value.input.value);if(![X,Y,W,H,V].every(Number.isFinite)||W<=0||H<=0||W>10000||H>10000||V<0)throw Error('أدخل أبعاداً موجبة وقيمة غير سالبة ضمن الحدود.');return{X,Y,W,H,V};};
const add=(kind,label,meta={})=>{const q=pos();addItems([{x:q.X,y:q.Y,w:q.W,h:q.H,name:name.input.value||label,color:meta.color||'#d7dfc5',kind,product:{suite:'LOVA-PRODUCT',program:programName,label,description:detail.input.value,dimensions:{width:q.W,height:q.H,unit:'mm'},value:q.V,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-product-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-PRODUCT-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'product';
if(programName==='تخطيط المنتج ومكوناته'){
act('إنشاء لوحة المنتج',()=>add('product-board','لوحة المنتج',{w:520,h:360,design:{boardType:'product-overview',revision:'A'}}));
act('إضافة مكوّن',()=>add('product-component','مكوّن',{component:{partNumber:'P-'+(items().length+1),quantity:1,material:'غير محدد',assemblyGroup:name.input.value}}));
act('إضافة بطاقة أبعاد',()=>add('product-dimension','بطاقة أبعاد',{dimensionCard:{width:Number(w.input.value),height:Number(h.input.value),thickness:Number(value.input.value),unit:'mm'}}));
act('إنشاء مجموعة مكونات نموذجية',()=>{const q=pos(),parts=[['الغلاف',120,80,3],['القاعدة',110,70,4],['الغطاء',120,80,2]];addItems(parts.map((v,i)=>({x:q.X+i*150,y:q.Y,w:v[1],h:v[2],name:v[0],color:['#687342','#d7c7a5','#d47b3d'][i],kind:'product-component',product:{suite:'LOVA-PRODUCT',program:programName,label:v[0],component:{partNumber:'P-'+(i+1),quantity:1,material:'غير محدد'},dimensions:{width:v[1],height:v[2],thickness:v[3],unit:'mm'}}})));status.textContent='أضيفت ثلاثة مكونات نموذجية.';});
act('تصدير قائمة المكونات CSV',()=>D('lova-product-components.csv',csv([['Part','Name','Quantity','Material','Width mm','Height mm','Thickness mm'],...items().filter(o=>o.product.component).map(o=>[o.product.component.partNumber,o.name,o.product.component.quantity,o.product.component.material,o.product.dimensions.width,o.product.dimensions.height,o.product.dimensions.thickness||''])]),'text/csv'));
}else if(programName==='لوحة مواصفات المنتج'){
const material=F('المادة','ألمنيوم'),property=F('اسم الخاصية','اللون'),propertyValue=F('قيمة الخاصية','فضي');p.append(material.wrap,property.wrap,propertyValue.wrap);
act('إنشاء لوحة المواصفات',()=>add('product-spec-board','لوحة المواصفات',{w:520,h:340,specification:{revision:'A',status:'draft'}}));
act('إضافة بطاقة مادة',()=>add('product-material','مادة المنتج',{material:{name:material.input.value,grade:'غير محدد',thickness:Number(value.input.value),unit:'mm'}}));
act('إضافة خاصية / مواصفة',()=>add('product-property','خاصية المنتج',{property:{name:property.input.value,value:propertyValue.input.value,source:'user-entered',verified:false}}));
act('تصدير جدول المواصفات CSV',()=>D('lova-product-specifications.csv',csv([['Name','Material','Property','Value','Description'],...items().map(o=>[o.name,o.product.material?.name||'',o.product.property?.name||'',o.product.property?.value||'',o.product.description])]),'text/csv'));
}
const svg=()=>{const rows=items().map(o=>'<g><rect x="'+Number(o.x||0)+'" y="'+Number(o.y||0)+'" width="'+Number(o.w||180)+'" height="'+Number(o.h||70)+'" rx="5" fill="'+String(o.color||'#d7dfc5')+'" stroke="#59663c"/><text x="'+(Number(o.x||0)+Number(o.w||180)/2)+'" y="'+(Number(o.y||0)+24)+'" text-anchor="middle" font-size="13" fill="#303728">'+String(o.name||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</text></g>').join('');return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">'+rows+'</svg>';};
act('تصدير معاينة SVG',()=>D('lova-product-preview.svg',svg(),'image/svg+xml'));
act('تصدير بيانات المنتج JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_PRODUCT_SUITE={mount,programs:['تخطيط المنتج ومكوناته','لوحة مواصفات المنتج']};
})();
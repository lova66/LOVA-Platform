/* LOVA Fashion Suite — garment concept boards and collection planning. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel fashion-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك تصميم وتخطيط أزياء أصلي. الرسومات مفاهيمية وليست باترونات خياطة أو قياسات إنتاجية معتمدة.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم القطعة / الإطلالة','قميص'),detail=F('الوصف / الملاحظات','قصة التصميم'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),w=F('العرض',220,'number'),h=F('الارتفاع',300,'number'),material=F('الخامة','قطن'),color=E('input',{type:'color',value:'#687342'}),cl=E('label',{class:'arch-field'},'اللون');cl.appendChild(color);
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap,material.wrap,cl].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.fashion?.suite==='LOVA-FASHION');
const pos=()=>{const a=[x,y,w,h].map(f=>Number(f.input.value));if(!a.every(Number.isFinite)||a[2]<=0||a[3]<=0||a[2]>5000||a[3]>5000)throw Error('تحقق من موضع اللوحة وأبعادها.');return{X:a[0],Y:a[1],W:a[2],H:a[3]};};
const add=(kind,label,meta={})=>{const q=pos();addItems([{x:q.X,y:q.Y,w:meta.w||q.W,h:meta.h||q.H,name:name.input.value||label,color:color.value,kind,fashion:{suite:'LOVA-FASHION',program:programName,label,description:detail.input.value,material:material.input.value,color:color.value,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-fashion-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-FASHION-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'fashion';
if(programName==='لوحة تصميم الأزياء'){
act('إنشاء لوحة تصميم القطعة',()=>add('fashion-board','لوحة تصميم',{w:520,h:520,design:{type:'garment-concept',views:['front','back'],status:'concept'}}));
act('إضافة شكل قطعة ملابس',()=>add('fashion-garment','قطعة ملابس',{garment:{type:'top',view:'front',silhouette:'custom'}}));
act('إضافة تفصيل / جزء',()=>add('fashion-detail','تفصيل ملابس',{garmentPart:{partType:'collar-or-sleeve',note:detail.input.value}}));
act('إضافة خامة / لون',()=>add('fashion-swatch','عينة خامة',{swatch:{material:material.input.value,hex:color.value,finish:'unspecified'}}));
act('تصدير قائمة القطع والخامات CSV',()=>D('lova-fashion-design.csv',csv([['Name','Type','Material','Color','Description'],...items().map(o=>[o.name,o.kind,o.fashion.material,o.fashion.color,o.fashion.description])]),'text/csv'));
}else if(programName==='تخطيط مجموعة الأزياء'){
act('إنشاء لوحة مجموعة أزياء',()=>add('fashion-collection-board','لوحة المجموعة',{w:620,h:420,collection:{season:'غير محدد',range:'concept',lookCount:0}}));
act('إضافة إطلالة للمجموعة',()=>add('fashion-look','إطلالة',{look:{lookNumber:items().filter(o=>o.fashion.look).length+1,garment:name.input.value,material:material.input.value,color:color.value}}));
act('إضافة خامة / لون',()=>add('fashion-swatch','عينة خامة',{swatch:{material:material.input.value,hex:color.value}}));
act('إضافة ملاحظة تصميم',()=>add('fashion-note','ملاحظة',{note:{text:detail.input.value,review:'pending'}}));
act('تصدير فهرس المجموعة CSV',()=>D('lova-fashion-collection.csv',csv([['Look','Garment','Material','Color','Note'],...items().filter(o=>o.fashion.look).map(o=>[o.fashion.look.lookNumber,o.name,o.fashion.material,o.fashion.color,o.fashion.description])]),'text/csv'));
}
act('تصدير بيانات الأزياء JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_FASHION_SUITE={mount,programs:['لوحة تصميم الأزياء','تخطيط مجموعة الأزياء']};
})();
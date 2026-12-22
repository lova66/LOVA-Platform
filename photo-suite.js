/* LOVA Photo Planning Suite — shot lists and visual storyboards. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel photo-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك تخطيط جلسات وStoryboard. لا يتحكم بالكاميرا أو يعالج الصور أو الفيديو.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم اللقطة / المشهد','لقطة رئيسية'),detail=F('الوصف / التكوين','وصف المشهد'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),w=F('عرض الإطار',240,'number'),h=F('ارتفاع الإطار',160,'number'),lens=F('البعد البؤري mm',50,'number'),light=F('ملاحظة الإضاءة','ضوء ناعم');
const angle=E('select',{class:'arch-select'});[['eye-level','مستوى العين'],['high','زاوية علوية'],['low','زاوية سفلية'],['overhead','من الأعلى'],['dutch','زاوية مائلة']].forEach(([v,t])=>angle.appendChild(new Option(t,v)));const angleLabel=E('label',{class:'arch-field'},'زاوية التصوير');angleLabel.appendChild(angle);const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap,lens.wrap,light.wrap,angleLabel].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.photo?.suite==='LOVA-PHOTO');
const pos=()=>{const a=[x,y,w,h,lens].map(f=>Number(f.input.value));if(!a.every(Number.isFinite)||a[2]<=0||a[3]<=0||a[2]>5000||a[3]>5000||a[4]<=0||a[4]>1000)throw Error('تحقق من موضع الإطار وأبعاده والبعد البؤري.');return{X:a[0],Y:a[1],W:a[2],H:a[3],L:a[4]};};
const add=(kind,label,meta={})=>{const q=pos();addItems([{x:q.X,y:q.Y,w:meta.w||q.W,h:meta.h||q.H,name:name.input.value||label,color:meta.color||'#d7c7a5',kind,photo:{suite:'LOVA-PHOTO',program:programName,label,description:detail.input.value,lensMM:q.L,lighting:light.input.value,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-photo-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-PHOTO-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'photo';
if(programName==='تخطيط جلسة التصوير'){
const framing=E('select',{class:'arch-select'});[['wide','واسعة'],['medium','متوسطة'],['close','قريبة'],['detail','تفصيلية']].forEach(([v,t])=>framing.appendChild(new Option(t,v)));const fl=E('label',{class:'arch-field'},'حجم الكادر');fl.appendChild(framing);p.appendChild(fl);
act('إنشاء لوحة جلسة',()=>add('photo-session-board','لوحة الجلسة',{w:560,h:360,session:{status:'planned',shotCount:0}}));
act('إضافة لقطة إلى القائمة',()=>add('photo-shot','لقطة تصوير',{shot:{number:items().filter(o=>o.photo.shot).length+1,framing:framing.value,angle:angle.value,lensMM:Number(lens.input.value),lighting:light.input.value}}));
act('إضافة ملاحظة إضاءة',()=>add('photo-lighting-note','ملاحظة إضاءة',{lightingPlan:{note:light.input.value,source:'manual',review:'pending'}}));
act('إضافة خطوة لتسلسل التصوير',()=>add('photo-sequence-step','خطوة تسلسل',{sequence:{number:items().filter(o=>o.photo.sequence).length+1,angle:angle.value,framing:framing.value}}));
act('تصدير قائمة اللقطات CSV',()=>D('lova-shot-list.csv',csv([['Shot','Name','Framing','Angle','Lens mm','Lighting','Description'],...items().filter(o=>o.photo.shot).map(o=>[o.photo.shot.number,o.name,o.photo.shot.framing,o.photo.shot.angle,o.photo.shot.lensMM,o.photo.lighting,o.photo.description])]),'text/csv'));
}else if(programName==='لوحة القصة البصرية'){
act('إنشاء لوحة Storyboard',()=>add('photo-storyboard','لوحة القصة',{w:560,h:360,storyboard:{revision:'A',frames:0}}));
act('إضافة إطار مشهد',()=>add('photo-frame','إطار مشهد',{frame:{number:items().filter(o=>o.photo.frame).length+1,scene:name.input.value,sequence:items().length+1}}));
act('إضافة ملاحظة مشهد',()=>add('photo-scene-note','ملاحظة المشهد',{sceneNote:{text:detail.input.value,lighting:light.input.value}}));
act('إضافة ملاحظة إضاءة',()=>add('photo-lighting-note','ملاحظة إضاءة',{lightingPlan:{note:light.input.value,source:'manual',review:'pending'}}));
act('إضافة خطوة لتسلسل المشاهد',()=>add('photo-sequence-step','خطوة تسلسل المشاهد',{sequence:{number:items().filter(o=>o.photo.sequence).length+1,scene:name.input.value}}));
act('تصدير فهرس Storyboard CSV',()=>D('lova-storyboard-index.csv',csv([['Frame','Scene','Description','Lighting','Sequence'],...items().filter(o=>o.photo.frame).map(o=>[o.photo.frame.number,o.photo.frame.scene,o.photo.description,o.photo.lighting,o.photo.frame.sequence])]),'text/csv'));
}
act('تصدير بيانات التصوير JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_PHOTO_SUITE={mount,programs:['تخطيط جلسة التصوير','لوحة القصة البصرية']};
})();
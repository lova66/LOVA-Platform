/* LOVA Industrial Engineering Suite — editable line layouts and process-flow maps. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function mount({tools,programName,addItems,getItems}){
const p=E('section',{class:'arch-suite-panel industrial-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرر تخطيطي قابل للتعديل لمحطات الإنتاج أو خطوات العمليات. لا ينفذ محاكاة زمنية أو موازنة تلقائية أو اعتماد سلامة صناعية.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم المحطة / الخطوة','محطة جديدة'),detail=F('الوصف','وصف العملية'),x=F('موضع X',80,'number'),y=F('موضع Y',80,'number'),w=F('العرض',130,'number'),h=F('الارتفاع',76,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.industrial?.suite==='LOVA-INDUSTRIAL');
const pos=()=>{const q={x:Number(x.input.value),y:Number(y.input.value),w:Number(w.input.value),h:Number(h.input.value)};if(!Object.values(q).every(Number.isFinite)||q.w<=0||q.h<=0||q.w>2000||q.h>2000||Math.abs(q.x)>10000||Math.abs(q.y)>10000)throw Error('تحقق من مواضع وأبعاد العنصر.');return q;};
const add=(kind,label,meta={})=>{const q=pos();addItems([{...q,name:name.input.value||label,color:meta.color||'#d7dfc5',kind,industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label,description:detail.input.value,...meta}}]);status.textContent='أضيف '+label+' إلى المشروع.';};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'industrial';
const json=()=>D('lova-industrial-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-INDUSTRIAL-1',program:programName,items:items()},null,2));
const svg=()=>{const shapes=items().map(o=>{const x=Number(o.x||0),y=Number(o.y||0),w=Number(o.w||160),h=Number(o.h||80);return '<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="'+esc(o.color||'#d7dfc5')+'" stroke="#59663c" stroke-width="2"/><text x="'+(x+w/2)+'" y="'+(y+h/2)+'" text-anchor="middle" dominant-baseline="middle" font-size="13" fill="#303728">'+esc(o.name)+'</text></g>';}).join('');return '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900">'+shapes+'</svg>';};
if(programName==='تخطيط خطوط الإنتاج'){
act('إنشاء خط إنتاج مبدئي',()=>{const q=pos(),stations=[['استلام المواد',0],['التجهيز',180],['التشغيل',360],['الفحص والتسليم',540]];const batch=[{...q,x:q.x,y:q.y,w:740,h:250,name:'خط إنتاج مبدئي',color:'#eee7d7',kind:'industrial-line',industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:'خط إنتاج',description:detail.input.value,layout:'linear'}}];stations.forEach(([n,dx],i)=>{batch.push({x:q.x+20+dx,y:q.y+88,w:150,h:76,name:n,color:i%2?'#c5b98d':'#d7dfc5',kind:'industrial-station',industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:'محطة عمل',sequence:i+1}});if(i<stations.length-1)batch.push({x:q.x+170+dx,y:q.y+122,w:30,h:8,name:'',color:'#3d8290',kind:'industrial-link',industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:'انتقال مواد'}});});addItems(batch);status.textContent='تم إنشاء خط بأربع محطات وثلاث وصلات.';});
act('إضافة محطة عمل',()=>add('industrial-station','محطة عمل',{station:{sequence:items().filter(o=>o.kind==='industrial-station').length+1}}));
act('إضافة منطقة انتظار / تخزين',()=>add('industrial-buffer','منطقة انتظار / تخزين',{buffer:{type:'WIP'}}));
act('إضافة مسار تدفق مواد',()=>add('industrial-link','مسار تدفق مواد',{flow:{direction:'left-to-right'}}));
}else if(programName==='مخطط سير العمليات'){
act('إنشاء مخطط سير العمليات',()=>{const q=pos(),nodes=[['بداية',0,'industrial-node'],['تنفيذ العملية',190,'industrial-node'],['فحص / قرار',380,'industrial-decision'],['نهاية',570,'industrial-node']];const batch=[{...q,x:q.x,y:q.y,w:760,h:250,name:'مخطط سير العمليات',color:'#eee7d7',kind:'industrial-flow',industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:'لوحة سير العمليات'}}];nodes.forEach(([n,dx,k],i)=>{batch.push({x:q.x+20+dx,y:q.y+88,w:150,h:72,name:n,color:'#d7dfc5',kind:k,industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:k==='industrial-decision'?'قرار':'خطوة',sequence:i+1}});if(i<nodes.length-1)batch.push({x:q.x+170+dx,y:q.y+120,w:40,h:8,name:'',color:'#3d8290',kind:'industrial-link',industrial:{suite:'LOVA-INDUSTRIAL',program:programName,label:'انتقال',from:i+1,to:i+2}});});addItems(batch);status.textContent='تم إنشاء مخطط من أربع عقد وثلاثة انتقالات.';});
act('إضافة خطوة عملية',()=>add('industrial-node','خطوة عملية',{process:{sequence:items().filter(o=>o.kind==='industrial-node').length+1}}));
act('إضافة نقطة قرار',()=>add('industrial-decision','نقطة قرار',{decision:{branches:['نعم','لا']}}));
act('إضافة انتقال بين الخطوات',()=>add('industrial-link','انتقال',{transition:{from:'',to:''}}));
}
act('تصدير قائمة العناصر CSV',()=>D('lova-industrial-items.csv',csv([['Name','Kind','X','Y','Width','Height','Description'],...items().map(o=>[o.name,o.kind,o.x,o.y,o.w,o.h,o.industrial.description||''])]),'text/csv'));
act('تصدير معاينة SVG',()=>D('lova-industrial-preview.svg',svg(),'image/svg+xml'));
act('تصدير بيانات المشروع JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_INDUSTRIAL_SUITE={mount,programs:['تخطيط خطوط الإنتاج','مخطط سير العمليات']};
})();
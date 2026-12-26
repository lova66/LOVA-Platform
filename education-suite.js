/* LOVA Education Planning Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'education';
const download=(name,data,type='application/json')=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems}){
 const plan=programName==='تصميم خطة تعليمية',kind=plan?'plan':'lesson';
 const panel=E('section',{class:'arch-suite-panel education-suite-panel'}),heading=E('h3',{},'LOVA · '+programName);
 const note=E('p',{class:'arch-suite-note'},plan?'محرك بناء خطة تعليمية: أهداف ومخرجات ووحدات وموارد وتقييمات.':'محرك تخطيط الدرس: مراحل زمنية وأنشطة ومواد وأسئلة تحقق من الفهم.');
 const title=field(plan?'اسم الخطة / الوحدة':'عنوان الدرس','تعلم المفاهيم الأساسية'),description=field('الوصف والملاحظات',''),duration=field('المدة بالدقائق','15','number'),owner=field(plan?'المستوى / الفئة':'المادة / الصف','عام');
 const fields=E('div',{class:'interior-engine-fields'});[title.wrap,description.wrap,duration.wrap,owner.wrap].forEach(n=>fields.appendChild(n));
 const status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
 const entries=()=>getItems().filter(x=>x.education?.suite==='LOVA-EDU'&&x.education?.program===programName);
 const add=(type,label,extra={})=>{const minutes=Number(duration.input.value);if(!Number.isFinite(minutes)||minutes<0||minutes>10000){status.textContent='أدخل مدة صحيحة بين صفر و10000 دقيقة.';return;}
 const number=entries().filter(x=>x.education?.type===type).length+1;
 addItems([{x:50+(number%4)*150,y:50+Math.floor(number/4)*105,w:235,h:88,name:title.input.value||label,color:'#d7c7a5',kind:'education-'+type,education:{suite:'LOVA-EDU',program:programName,type,number,title:title.input.value,description:description.input.value,durationMinutes:minutes,category:owner.input.value,...extra}}]);
 status.textContent='أضيف '+label+' رقم '+number+' إلى مساحة المشروع.';};
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(e){status.textContent=e.message||'تعذر تنفيذ العملية.';}}));
 panel.append(heading,note,fields);
 if(plan){
  act('إنشاء خطة تعليمية',()=>add('plan','خطة تعليمية',{outcomes:[],revision:1}));
  act('إضافة هدف تعلم',()=>add('goal','هدف تعلم'));
  act('إضافة مخرج تعلم',()=>add('outcome','مخرج تعلم'));
  act('إضافة وحدة تعليمية',()=>add('unit','وحدة تعليمية'));
  act('إضافة مورد تعليمي',()=>add('resource','مورد تعليمي'));
  act('إضافة أسلوب تقييم',()=>add('assessment','أسلوب تقييم'));
 }else{
  act('إنشاء مخطط الدرس',()=>add('lesson','مخطط درس',{lesson:{revision:1}}));
  act('إضافة مرحلة درس',()=>add('stage','مرحلة درس'));
  act('إضافة نشاط تعليمي',()=>add('activity','نشاط تعليمي'));
  act('إضافة مادة / وسيلة تعليمية',()=>add('material','مادة تعليمية'));
  act('إضافة سؤال تحقق من الفهم',()=>add('question','سؤال تحقق'));
  act('إضافة واجب أو مهمة',()=>add('assignment','واجب / مهمة'));
 }
 act('تصدير عناصر البرنامج CSV',()=>{const rows=entries().map(x=>[x.education.number,x.education.type,x.education.title,x.education.description,x.education.category,x.education.durationMinutes]);const data=csv([['Number','Type','Title','Description','Category','Duration minutes'],...rows]);download('lova-'+slug(programName)+'.csv',data,'text/csv');});
 act('تصدير بيانات البرنامج JSON',()=>download('lova-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-EDU-1',program:programName,items:entries()},null,2)));
 panel.appendChild(status);tools.appendChild(panel);
}
window.LOVA_EDUCATION_SUITE={mount,programs:['تصميم خطة تعليمية','مخطط الدرس والأنشطة']};
})();
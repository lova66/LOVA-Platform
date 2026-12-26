/* LOVA Business & Marketing Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'business';
const download=(name,data,type='application/json')=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems}){
 const model=programName==='نموذج العمل التجاري',panel=E('section',{class:'arch-suite-panel business-suite-panel'});
 const heading=E('h3',{},'LOVA · '+programName),note=E('p',{class:'arch-suite-note'},model?'لوحة نموذج العمل التجاري: شرائح العملاء والقيمة والقنوات والعلاقات والموارد والأنشطة والشركاء والتكاليف والإيرادات.':'مخطط حملة تسويقية: الجمهور والرسائل والقنوات والمحتوى والجدول الزمني ومؤشرات الأداء.');
 const name=field(model?'اسم المشروع / البند':'اسم الحملة / البند',model?'مشروع جديد':'حملة جديدة'),detail=field('الوصف والتفاصيل',''),target=field(model?'شريحة / فئة':'الجمهور المستهدف','عملاء محتملون'),amount=field(model?'القيمة / التكلفة':'الهدف الرقمي','0','number'),date=field('التاريخ / الموعد','2026-12-22','date');
 const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,target.wrap,amount.wrap,date.wrap].forEach(x=>fields.appendChild(x));
 const status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
 const entries=()=>getItems().filter(x=>x.business?.suite==='LOVA-BIZ'&&x.business?.program===programName);
 const add=(type,label)=>{const n=Number(amount.input.value);if(!Number.isFinite(n)){status.textContent='أدخل قيمة رقمية صحيحة.';return;}
 const number=entries().filter(x=>x.business.type===type).length+1;
 addItems([{x:45+(number%4)*155,y:45+Math.floor(number/4)*105,w:240,h:92,name:name.input.value||label,color:'#d7c7a5',kind:'business-'+type,business:{suite:'LOVA-BIZ',program:programName,type,number,title:name.input.value,description:detail.input.value,target:target.input.value,value:n,date:date.input.value}}]);
 status.textContent='أضيف '+label+' إلى لوحة العمل.';};
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(e){status.textContent=e.message||'تعذر تنفيذ العملية.';}}));
 panel.append(heading,note,fields);
 const groups=model?[
  ['إنشاء نموذج العمل','businessModel'],
  ['إضافة شريحة عملاء','customerSegment'],
  ['إضافة قيمة مقترحة','valueProposition'],
  ['إضافة قناة توزيع / وصول','channel'],
  ['إضافة علاقة مع العملاء','customerRelationship'],
  ['إضافة مورد رئيسي','keyResource'],
  ['إضافة نشاط رئيسي','keyActivity'],
  ['إضافة شريك رئيسي','keyPartner'],
  ['إضافة بند تكلفة','cost'],
  ['إضافة مصدر إيراد','revenue']
 ]:[
  ['إنشاء خطة الحملة','campaign'],
  ['إضافة جمهور مستهدف','audience'],
  ['إضافة رسالة تسويقية','message'],
  ['إضافة قناة تسويقية','marketingChannel'],
  ['إضافة قطعة محتوى','content'],
  ['إضافة مرحلة زمنية','milestone'],
  ['إضافة مؤشر أداء KPI','metric'],
  ['إضافة إجراء / مهمة','task']
 ];
 groups.forEach(([label,type])=>act(label,()=>add(type,label)));
 act('تصدير تقرير CSV',()=>{const rows=entries().map(x=>[x.business.number,x.business.type,x.business.title,x.business.description,x.business.target,x.business.value,x.business.date]);download('lova-'+slug(programName)+'.csv',csv([['Number','Type','Title','Description','Target','Value','Date'],...rows]),'text/csv');});
 act('تصدير بيانات JSON',()=>download('lova-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-BIZ-1',program:programName,items:entries()},null,2)));
 panel.appendChild(status);tools.appendChild(panel);
}
window.LOVA_BUSINESS_SUITE={mount,programs:['نموذج العمل التجاري','خطة الحملة التسويقية']};
})();
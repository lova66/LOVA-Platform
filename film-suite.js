/* LOVA Film & Visual Production Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const download=(name,data,type='application/json')=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'film';
function mount({tools,programName,addItems,getItems}){
 const panel=E('section',{class:'arch-suite-panel film-suite-panel'}),heading=E('h3',{},'LOVA · '+programName),note=E('p',{class:'arch-suite-note'},'محرك تخطيط الإنتاج السينمائي: مشاهد وتسلسل ومواقع وجدولة. لا ينشئ أو يحرر الفيديو ولا يدير حجوزات فعلية.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
 const title=field('اسم المشهد / البند','مشهد رئيسي'),description=field('الوصف وملاحظات الإخراج','وصف المشهد'),location=field('موقع التصوير','موقع خارجي'),day=field('يوم / تاريخ التصوير','2026-12-22','date'),duration=field('المدة التقديرية بالدقائق','60','number');
 const fields=E('div',{class:'interior-engine-fields'});[title.wrap,description.wrap,location.wrap,day.wrap,duration.wrap].forEach(n=>fields.appendChild(n));panel.append(heading,note,fields);
 const entries=()=>getItems().filter(x=>x.film?.suite==='LOVA-FILM');
 const add=(kind,label,extra={})=>{const minutes=Number(duration.input.value);if(!Number.isFinite(minutes)||minutes<0||minutes>100000){status.textContent='أدخل مدة تقديرية صحيحة.';return;}const number=entries().filter(x=>x.film?.[kind]).length+1;addItems([{x:60+(number%4)*140,y:60+Math.floor(number/4)*100,w:220,h:90,name:title.input.value||label,color:'#d7c7a5',kind,film:{suite:'LOVA-FILM',program:programName,label,description:description.input.value,location:location.input.value,day:day.input.value,durationMinutes:minutes,...extra}}]);status.textContent='أضيف '+label+' إلى المشروع.';};
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(e){status.textContent=e.message||'تعذر تنفيذ العملية.';}}));
 const json=()=>download('lova-film-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-FILM-1',program:programName,items:entries()},null,2));
 if(programName==='لوحة المشاهد'){
  act('إنشاء لوحة المشاهد',()=>add('storyboard','لوحة المشاهد',{storyboard:{revision:'A',sceneCount:0}}));
  act('إضافة مشهد',()=>add('scene','مشهد',{scene:{number:entries().filter(x=>x.film.scene).length+1,sequence:entries().length+1}}));
  act('إضافة لقطة للمشهد',()=>add('shot','لقطة',{shot:{number:entries().filter(x=>x.film.shot).length+1,shotType:'عام'}}));
  act('إضافة موقع تصوير',()=>add('location','موقع تصوير',{locationCard:{name:location.input.value,review:'pending'}}));
  act('إضافة خطوة لتسلسل المشاهد',()=>add('sequence','خطوة تسلسل',{sequence:{number:entries().filter(x=>x.film.sequence).length+1,scene:title.input.value}}));
  act('تصدير فهرس المشاهد CSV',()=>download('lova-storyboard-scenes.csv',csv([['Scene','Name','Description','Location','Day','Duration'],...entries().filter(x=>x.film.scene).map(x=>[x.film.scene.number,x.name,x.film.description,x.film.location,x.film.day,x.film.durationMinutes])]),'text/csv'));
 }else if(programName==='جدول التصوير'){
  act('إنشاء جدول الإنتاج',()=>add('productionSchedule','جدول الإنتاج',{schedule:{revision:'A',entryCount:0}}));
  act('إضافة يوم تصوير',()=>add('shootDay','يوم تصوير',{shootDay:{number:entries().filter(x=>x.film.shootDay).length+1,date:day.input.value}}));
  act('إضافة مشهد إلى الجدول',()=>add('scheduledScene','مشهد مجدول',{scheduledScene:{number:entries().filter(x=>x.film.scheduledScene).length+1,scene:title.input.value}}));
  act('إضافة موقع إلى الجدول',()=>add('location','موقع تصوير',{locationCard:{name:location.input.value,review:'pending'}}));
  act('إضافة ملاحظة إنتاج',()=>add('productionNote','ملاحظة إنتاج',{productionNote:{text:description.input.value}}));
  act('تصدير جدول الإنتاج CSV',()=>download('lova-production-schedule.csv',csv([['Day','Date','Scene','Location','Duration min','Notes'],...entries().filter(x=>x.film.shootDay||x.film.scheduledScene||x.film.productionNote).map(x=>[x.film.shootDay?.number||'',x.film.day,x.film.scheduledScene?.scene||x.name,x.film.location,x.film.durationMinutes,x.film.description])]),'text/csv'));
 }
 act('تصدير بيانات البرنامج JSON',json);panel.appendChild(status);tools.appendChild(panel);
}
window.LOVA_FILM_SUITE={mount,programs:['لوحة المشاهد','جدول التصوير']};
})();
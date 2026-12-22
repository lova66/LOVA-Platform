/* LOVA Urban Geography & Planning Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'urban';
const download=(name,data,type='application/json')=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems}){
 const land=programName==='مخطط استعمالات الأراضي';
 const panel=E('section',{class:'arch-suite-panel urban-suite-panel'});
 const heading=E('h3',{},'LOVA · '+programName);
 const note=E('p',{class:'arch-suite-note'},land?'مخطط استعمالات الأراضي: أنشئ مناطق سكنية وتجارية وخدمية وصناعية وخضراء، وسجّل مواقعها ومساحاتها وملاحظاتها.':'تخطيط الأحياء: وزّع الكتل السكنية والمرافق والطرق والمساحات العامة، وسجّل شبكة الحي وقياسات عناصره.');
 const title=field(land?'اسم المنطقة / الاستعمال':'اسم العنصر / المرفق',land?'منطقة سكنية':'مرفق الحي');
 const category=field(land?'نوع استعمال الأرض':'نوع عنصر الحي',land?'سكني':'مرفق تعليمي');
 const x=field('الموقع X (متر)','0','number'),y=field('الموقع Y (متر)','0','number');
 const width=field('العرض (متر)','20','number'),height=field('الطول (متر)','20','number');
 const detail=field('ملاحظات التخطيط','');
 const fields=E('div',{class:'interior-engine-fields'});
 [title.wrap,category.wrap,x.wrap,y.wrap,width.wrap,height.wrap,detail.wrap].forEach(n=>fields.appendChild(n));
 const status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز. الوحدات بالمتر؛ المساحة مستطيلة تقديرية.');
 const entries=()=>getItems().filter(item=>item.urban?.suite==='LOVA-URBAN'&&item.urban?.program===programName);
 const add=(type,label)=>{
  const px=Number(x.input.value),py=Number(y.input.value),w=Number(width.input.value),h=Number(height.input.value);
  if(![px,py,w,h].every(Number.isFinite)||w<=0||h<=0||Math.abs(px)>10000000||Math.abs(py)>10000000||w>10000000||h>10000000){status.textContent='تحقق من الإحداثيات والأبعاد؛ يجب أن يكون العرض والطول أكبر من صفر.';return;}
  const number=entries().filter(item=>item.urban.type===type).length+1,area=Number((w*h).toFixed(2));
  addItems([{x:45+(number%4)*155,y:45+Math.floor(number/4)*105,w:240,h:92,name:title.input.value||label,color:land?'#d7c7a5':'#c9d7bd',kind:'urban-'+type,urban:{suite:'LOVA-URBAN',program:programName,type,number,title:title.input.value||label,category:category.input.value,position:{x:px,y:py},dimensions:{width:w,length:h},areaM2:area,notes:detail.input.value}}]);
  status.textContent='أضيف '+label+' رقم '+number+'؛ المساحة المستطيلة '+area+' م² إلى مساحة المشروع.';
 };
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(error){status.textContent=error.message||'تعذر تنفيذ العملية.';}}));
 panel.append(heading,note,fields);
 if(land){
  act('إنشاء مخطط استعمالات الأراضي',()=>add('landUsePlan','مخطط استعمالات الأراضي'));
  act('إضافة منطقة سكنية',()=>add('residential','منطقة سكنية'));
  act('إضافة منطقة تجارية',()=>add('commercial','منطقة تجارية'));
  act('إضافة منطقة خدمية',()=>add('services','منطقة خدمية'));
  act('إضافة منطقة صناعية',()=>add('industrial','منطقة صناعية'));
  act('إضافة مساحة خضراء',()=>add('green','مساحة خضراء'));
  act('إضافة طريق / ممر',()=>add('road','طريق / ممر'));
 }else{
  act('إنشاء مخطط الحي',()=>add('districtPlan','مخطط الحي'));
  act('إضافة كتلة سكنية',()=>add('residentialBlock','كتلة سكنية'));
  act('إضافة مدرسة / مرفق تعليمي',()=>add('educationFacility','مرفق تعليمي'));
  act('إضافة مرفق صحي',()=>add('healthFacility','مرفق صحي'));
  act('إضافة مرفق عام',()=>add('publicFacility','مرفق عام'));
  act('إضافة شارع / طريق',()=>add('street','شارع / طريق'));
  act('إضافة حديقة / مساحة عامة',()=>add('publicSpace','مساحة عامة'));
 }
 act('إضافة عنصر من مفتاح الخريطة',()=>add('mapLegendItem','عنصر مفتاح الخريطة'));
 act('تصدير سجل التخطيط CSV',()=>{const rows=entries().map(item=>[item.urban.number,item.urban.type,item.urban.title,item.urban.category,item.urban.position.x,item.urban.position.y,item.urban.dimensions.width,item.urban.dimensions.length,item.urban.areaM2,item.urban.notes]);download('lova-'+slug(programName)+'.csv',csv([['Number','Type','Title','Category','X m','Y m','Width m','Length m','Area m2','Notes'],...rows]),'text/csv');});
 act('تصدير بيانات التخطيط JSON',()=>download('lova-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-URBAN-1',program:programName,units:'metres',items:entries()},null,2)));
 const list=E('p',{class:'arch-suite-note'},'عناصر هذا المخطط: ');
 const refreshCount=()=>{list.textContent='عناصر هذا المخطط: '+entries().length+' · المساحة المسجلة: '+entries().reduce((sum,item)=>sum+(Number(item.urban.areaM2)||0),0).toFixed(2)+' م²';};
 refreshCount();
 const originalAdd=addItems;
 const wrappedAdd=batch=>{originalAdd(batch);refreshCount();};
 // All action callbacks use the shared addItems contract; count is refreshed after each action below.
 panel.append(list,status);tools.appendChild(panel);
 // Refresh the live summary after each native action without changing the host's project state.
 panel.querySelectorAll('button').forEach(control=>control.addEventListener('click',refreshCount));
}
window.LOVA_URBAN_SUITE={mount,programs:['مخطط استعمالات الأراضي','تخطيط الأحياء']};
})();
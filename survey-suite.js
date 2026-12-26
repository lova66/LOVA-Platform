/* LOVA Survey & Lightweight GIS Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'survey';
const download=(name,data,type)=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems,updateItem}){
 const site=programName==='مخطط المسح الموقعي';
 const panel=E('section',{class:'arch-suite-panel survey-suite-panel'});
 const heading=E('h3',{},'LOVA · '+programName);
 const note=E('p',{class:'arch-suite-note'},site?'سجل مسح محلي ثنائي الأبعاد: أضف نقاطاً وحدوداً وقياسات بمراجع X/Y محلية.':'نظم طبقات GIS محلية ومعالم نقطية وخطية ومناطق مع سمات وصفية قابلة للتصدير.');
 const name=field('اسم النقطة / المعلم / الطبقة',site?'نقطة مسح':'طبقة جديدة');
 const category=field('التصنيف / نوع المعلم',site?'نقطة ضبط':'نقاط');
 const x=field('الإحداثي X','100','number'),y=field('الإحداثي Y','100','number');
 const width=field('العرض / ΔX','50','number'),height=field('الطول / ΔY','30','number');
 const attrKey=field('اسم السمة','الوصف'),attrValue=field('قيمة السمة','');
 const fields=E('div',{class:'interior-engine-fields'});
 [name.wrap,category.wrap,x.wrap,y.wrap,width.wrap,height.wrap,attrKey.wrap,attrValue.wrap].forEach(n=>fields.appendChild(n));
 const status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز · إحداثيات محلية افتراضية وليست إحداثيات جيوديسية.');
 const summary=E('p',{class:'arch-suite-note'},'العناصر: 0');
 const entries=()=>getItems().filter(item=>item.survey?.suite==='LOVA-SURVEY'&&item.survey.program===programName);
 const refresh=()=>{const rows=entries();summary.textContent='العناصر: '+rows.length+' · نقاط: '+rows.filter(i=>i.survey.geometry.type==='Point').length+' · خطوط: '+rows.filter(i=>i.survey.geometry.type==='LineString').length+' · مناطق: '+rows.filter(i=>i.survey.geometry.type==='Polygon').length;};
 const num=()=>[x.input.value,y.input.value,width.input.value,height.input.value].map(Number);
 const add=(kind,label,geometryType)=>{
  const [px,py,w,h]=num();
  if(![px,py,w,h].every(Number.isFinite)||Math.abs(px)>1e7||Math.abs(py)>1e7||Math.abs(w)>1e7||Math.abs(h)>1e7||(geometryType!=='Point'&&(w<=0||h<=0))){status.textContent='إحداثيات أو أبعاد غير صالحة. أدخل أرقاماً ضمن ±10,000,000، وأبعاداً موجبة.';return;}
  const number=entries().length+1;
  const geometry=geometryType==='Point'?{type:'Point',coordinates:[px,py]}:geometryType==='LineString'?{type:'LineString',coordinates:[[px,py],[px+w,py+h]]}:{type:'Polygon',coordinates:[[[px,py],[px+w,py],[px+w,py+h],[px,py+h],[px,py]]]};
  const attributes={[attrKey.input.value||'description']:attrValue.input.value,category:category.input.value};
  const meta={suite:'LOVA-SURVEY',program:programName,kind,number,title:name.input.value||label,geometry,attributes,localReference:true};
  addItems([{x:px,y:py,w:Math.max(12,w),h:Math.max(12,h),name:meta.title,color:geometryType==='Point'?'#d97736':geometryType==='LineString'?'#647b45':'#c7b58e',kind:'survey-'+kind,survey:meta}]);
  status.textContent='تمت إضافة '+label+' رقم '+number+' إلى مساحة المشروع.';refresh();
 };
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(error){status.textContent=error.message||'تعذر تنفيذ العملية.';}}));
 panel.append(heading,note,fields);
 if(site){
  act('إنشاء مخطط المسح الموقعي',()=>add('sitePlan','مخطط المسح','Polygon'));
  act('إضافة نقطة مسح',()=>add('surveyPoint','نقطة مسح','Point'));
  act('إضافة حد / منطقة',()=>add('boundary','حد / منطقة','Polygon'));
  act('إضافة قياس مسافة',()=>add('distance','قياس مسافة','LineString'));
  act('إضافة ملاحظة ميدانية',()=>add('fieldNote','ملاحظة ميدانية','Point'));
 }else{
  act('إنشاء لوحة طبقات GIS',()=>add('gisProject','مشروع GIS','Polygon'));
  act('إضافة طبقة',()=>add('layer','طبقة','Point'));
  act('إضافة معلم نقطي',()=>add('pointFeature','معلم نقطي','Point'));
  act('إضافة معلم خطي',()=>add('lineFeature','معلم خطي','LineString'));
  act('إضافة معلم منطقة',()=>add('polygonFeature','معلم منطقة','Polygon'));
  act('إضافة سمة للمعلم',()=>{const last=entries().at(-1);if(!last){status.textContent='أضف معلماً أولاً ثم أضف سماته.';return;}const key=attrKey.input.value||'description';const updated={...last,survey:{...last.survey,attributes:{...last.survey.attributes,[key]:attrValue.input.value}}};if(typeof updateItem==='function'){updateItem(last,updated);status.textContent='تم تحديث السمة '+key+' مع تسجيل التعديل في سجل المشروع.';}else{addItems([updated]);status.textContent='أضيف إصدار محدث للمعلم مع السمة '+key+' إلى المشروع.';}refresh();});
  act('إضافة ملاحظة للطبقة',()=>add('layerNote','ملاحظة طبقة','Point'));
 }
 act('تصدير معاينة SVG',()=>{const shapes=entries().map(item=>{const g=item.survey.geometry,c=item.color||'#647b45',label=esc(item.survey.title);if(g.type==='Point'){const [px,py]=g.coordinates;return '<circle cx="'+px+'" cy="'+py+'" r="5" fill="'+c+'"><title>'+label+'</title></circle><text x="'+(px+8)+'" y="'+(py-8)+'" font-size="12">'+label+'</text>';}if(g.type==='LineString'){const p=g.coordinates;return '<line x1="'+p[0][0]+'" y1="'+p[0][1]+'" x2="'+p[1][0]+'" y2="'+p[1][1]+'" stroke="'+c+'" stroke-width="3"><title>'+label+'</title></line>';}const p=g.coordinates[0];return '<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+c+'" fill-opacity=".25" stroke="'+c+'"><title>'+label+'</title></polygon>';}).join('');download('lova-'+slug(programName)+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700">'+shapes+'</svg>','image/svg+xml');});
 act('تصدير سجل العناصر CSV',()=>{const rows=entries().map(i=>[i.survey.number,i.survey.kind,i.survey.title,i.survey.geometry.type,JSON.stringify(i.survey.geometry.coordinates),JSON.stringify(i.survey.attributes)]);download('lova-'+slug(programName)+'.csv',csv([['Number','Kind','Title','Geometry','Coordinates local','Attributes',...[]],...rows]),'text/csv');});
 act('تصدير GeoJSON',()=>{const features=entries().map(item=>({type:'Feature',geometry:item.survey.geometry,properties:{id:item.survey.number,kind:item.survey.kind,title:item.survey.title,...item.survey.attributes,coordinateReference:'LOCAL-XY (not geodetic)'}}));download('lova-'+slug(programName)+'.geojson',JSON.stringify({type:'FeatureCollection',name:programName,coordinateReference:'LOCAL-XY (not geodetic)',features},null,2),'application/geo+json');});
 act('تصدير بيانات المسح JSON',()=>download('lova-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-SURVEY-1',program:programName,spatialReference:'LOCAL-XY (not geodetic)',items:entries()},null,2),'application/json'));
 panel.append(summary,status);tools.appendChild(panel);refresh();
}
window.LOVA_SURVEY_SUITE={mount,programs:['مخطط المسح الموقعي','طبقات GIS المبسطة']};
})();
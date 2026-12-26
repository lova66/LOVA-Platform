/* LOVA Agricultural Planning Suite */
(()=>{'use strict';
const el=(tag,attrs={},text='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text)n.textContent=text;return n;};
const field=(label,value,type='text')=>{const l=el('label',{class:'arch-field'},label),i=el('input',{type,value});l.appendChild(i);return{wrap:l,input:i};};
const btn=(label,fn)=>{const b=el('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'farm-plan';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const download=(name,data,type)=>{const url=URL.createObjectURL(new Blob([data],{type})),a=el('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems}){
 const fieldMode=programName==='تخطيط الحقول',irrigation=programName==='تصميم شبكة الري',cropMode=programName==='تخطيط المحاصيل وتقدير المساحات';
 const panel=el('section',{class:'arch-suite-panel agriculture-suite-panel'});
 panel.append(el('h3',{},'LOVA · '+programName),el('p',{class:'arch-suite-note'},fieldMode?'ارسم حدود الحقل وقسّمه إلى قطع ومناطق خدمة باستخدام أبعاد محلية.':irrigation?'خطط الخطوط الرئيسية والفرعية ونقاط التوزيع ومناطق الري على مخطط الحقل.':'أنشئ صفوفاً ومناطق للمحاصيل واحسب المساحة الهندسية الأولية وفق أبعاد الرسم.'));
 const name=field('اسم العنصر',fieldMode?'الحقل الرئيسي':irrigation?'خط الري الرئيسي':'منطقة المحصول');
 const kind=field(fieldMode?'نوع المنطقة':irrigation?'نوع الخط / نقطة التوزيع':'نوع المحصول','عام');
 const x=field('الموضع X','40','number'),y=field('الموضع Y','40','number');
 const w=field(fieldMode?'عرض المنطقة (م)':irrigation?'امتداد X (م)':'عرض المنطقة (م)','100','number');
 const h=field(fieldMode?'طول المنطقة (م)':irrigation?'امتداد Y (م)':'طول المنطقة (م)','60','number');
 const spacing=field('التباعد / المسافة (م)','5','number');
 const fs=el('div',{class:'interior-engine-fields'});[name.wrap,kind.wrap,x.wrap,y.wrap,w.wrap,h.wrap,spacing.wrap].forEach(n=>fs.appendChild(n));panel.appendChild(fs);
 const status=el('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز · القياسات بوحدات محلية بالمتر افتراضياً؛ لا تمثل رفعاً مساحياً.');
 const summary=el('p',{class:'arch-suite-note'},'العناصر: 0 · المساحة: 0 م²');
 const entries=()=>getItems().filter(i=>i.agriculture?.suite==='LOVA-AGRI'&&i.agriculture.program===programName);
 const refresh=()=>{const rows=entries(),area=rows.reduce((s,i)=>s+(i.agriculture.areaM2||0),0);summary.textContent='العناصر: '+rows.length+' · مجموع المساحات المسجلة: '+area.toFixed(2)+' م²';};
 const values=()=>[x.input.value,y.input.value,w.input.value,h.input.value,spacing.input.value].map(Number);
 const add=(type,label,geometry,area=0,extra={})=>{const [px,py]=values();if(![px,py,...values().slice(2)].every(Number.isFinite)||[px,py,...values().slice(2)].some(v=>Math.abs(v)>1e7)||w.input.value.trim()===''||h.input.value.trim()===''||Number(w.input.value)<=0||Number(h.input.value)<=0||Number(spacing.input.value)<=0){status.textContent='تحقق من الإحداثيات والأبعاد والتباعد؛ يجب أن تكون الأبعاد والتباعد موجبة.';return;}
 const n=entries().length+1,meta={suite:'LOVA-AGRI',program:programName,number:n,type,title:name.input.value||label,category:kind.input.value,geometry,areaM2:area,spacingM:Number(spacing.input.value),...extra};
 addItems([{x:px,y:py,w:Math.max(12,Number(w.input.value)),h:Math.max(12,Number(h.input.value)),name:meta.title,color:fieldMode?'#71834b':irrigation?'#438ca0':'#d28b45',kind:'agriculture-'+type,agriculture:meta}]);
 status.textContent='أضيف '+label+' إلى المشروع. '+(area?'المساحة المحسوبة: '+area.toFixed(2)+' م².':'');refresh();};
 const act=(label,fn)=>panel.appendChild(btn(label,()=>{try{fn();}catch(e){status.textContent=e.message||'تعذر إتمام العملية.';}}));
 if(fieldMode){
  act('إنشاء مخطط الحقل',()=>{const [px,py,b,d]=values();add('field','مخطط حقل',{type:'Polygon',coordinates:[[[px,py],[px+b,py],[px+b,py+d],[px,py+d],[px,py]]]},b*d);});
  act('إضافة منطقة / قطعة',()=>{const [px,py,b,d]=values();add('fieldZone','منطقة حقل',{type:'Polygon',coordinates:[[[px,py],[px+b,py],[px+b,py+d],[px,py+d],[px,py]]]},b*d);});
  act('إضافة منطقة خدمة',()=>{const [px,py,b,d]=values();add('serviceZone','منطقة خدمة',{type:'Polygon',coordinates:[[[px,py],[px+b,py],[px+b,py+d],[px,py+d],[px,py]]]},b*d);});
 }else if(irrigation){
  act('إنشاء مخطط شبكة الري',()=>{const [px,py,b,d]=values();add('irrigationMain','خط رئيسي',{type:'LineString',coordinates:[[px,py],[px+b,py+d]]},0,{lineRole:'main'});});
  act('إضافة خط رئيسي',()=>{const [px,py,b,d]=values();add('mainLine','خط رئيسي',{type:'LineString',coordinates:[[px,py],[px+b,py+d]]},0,{lineRole:'main'});});
  act('إضافة خط فرعي',()=>{const [px,py,b,d]=values();add('branchLine','خط فرعي',{type:'LineString',coordinates:[[px,py],[px+b,py+d]]},0,{lineRole:'branch'});});
  act('إضافة نقطة توزيع مياه',()=>{const [px,py]=values();add('waterPoint','نقطة توزيع',{type:'Point',coordinates:[px,py]});});
  act('إضافة قطاع ري',()=>{const [px,py,b,d]=values();add('irrigationZone','قطاع ري',{type:'Polygon',coordinates:[[[px,py],[px+b,py],[px+b,py+d],[px,py+d],[px,py]]]},b*d);});
 }else if(cropMode){
  act('إنشاء تخطيط صفوف المحاصيل',()=>{const [px,py,b,d,g]=values(),count=Math.max(1,Math.floor(d/g)+1);add('cropRows','صفوف محاصيل',{type:'MultiLineString',coordinates:Array.from({length:count},(_,i)=>[[px,py+i*g],[px+b,py+i*g]])},b*d,{rowCount:count});});
  act('إضافة منطقة زراعة',()=>{const [px,py,b,d]=values();add('cropZone','منطقة زراعة',{type:'Polygon',coordinates:[[[px,py],[px+b,py],[px+b,py+d],[px,py+d],[px,py]]]},b*d);});
  act('حساب المساحة دون إضافة عنصر',()=>{const [px,py,b,d]=values();status.textContent='المساحة الهندسية للمنطقة المدخلة: '+(b*d).toFixed(2)+' م² ('+(b*d/10000).toFixed(4)+' هكتار).';});
 }
 act('تصدير معاينة SVG',()=>{const shapes=entries().map(i=>{const g=i.agriculture.geometry,c=i.color||'#71834b',t=esc(i.agriculture.title);if(g.type==='Point'){const [a,b]=g.coordinates;return '<circle cx="'+a+'" cy="'+b+'" r="5" fill="'+c+'"><title>'+t+'</title></circle>';}if(g.type==='LineString'){const p=g.coordinates;return '<line x1="'+p[0][0]+'" y1="'+p[0][1]+'" x2="'+p[1][0]+'" y2="'+p[1][1]+'" stroke="'+c+'" stroke-width="3"><title>'+t+'</title></line>';}if(g.type==='MultiLineString')return g.coordinates.map(p=>'<line x1="'+p[0][0]+'" y1="'+p[0][1]+'" x2="'+p[1][0]+'" y2="'+p[1][1]+'" stroke="'+c+'" stroke-width="2"><title>'+t+'</title></line>').join('');const p=g.coordinates[0];return '<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+c+'" fill-opacity=".22" stroke="'+c+'"><title>'+t+'</title></polygon>';}).join('');download('lova-'+slug(programName)+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700">'+shapes+'</svg>','image/svg+xml');});
 act('تصدير سجل التخطيط CSV',()=>{const rows=entries().map(i=>[i.agriculture.number,i.agriculture.type,i.agriculture.title,i.agriculture.category,i.agriculture.areaM2,i.agriculture.spacingM,JSON.stringify(i.agriculture.geometry)]);download('lova-agriculture.csv',csv([['No','Type','Title','Category','Area m2','Spacing m','Geometry'],...rows]),'text/csv');});
 act('تصدير بيانات التخطيط JSON',()=>download('lova-agriculture.json',JSON.stringify({format:'LOVA-AGRI-1',program:programName,units:'local metres',items:entries()},null,2),'application/json'));
 panel.append(summary,status);tools.appendChild(panel);refresh();
}
window.LOVA_AGRICULTURE_SUITE={mount,programs:['تخطيط الحقول','تصميم شبكة الري','تخطيط المحاصيل وتقدير المساحات']};
})();
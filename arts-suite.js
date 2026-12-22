/* LOVA Arts & Drawing Suite */
(()=>{'use strict';
const E=(tag,attrs={},value='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(value)n.textContent=value;return n;};
const field=(label,value,type='text')=>{const wrap=E('label',{class:'arch-field'},label),input=E('input',{type,value});wrap.appendChild(input);return{wrap,input};};
const button=(label,fn)=>{const b=E('button',{type:'button',class:'engine-action'},label);b.addEventListener('click',fn);return b;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const csv=rows=>rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'arts';
const download=(name,data,type)=>{const url=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);};
function mount({tools,programName,addItems,getItems}){
 const drawing=programName==='لوحة الرسم والتكوين';
 const panel=E('section',{class:'arch-suite-panel arts-suite-panel'});
 const heading=E('h3',{},'LOVA · '+programName);
 const note=E('p',{class:'arch-suite-note'},drawing?'لوحة متجهية مبسطة: أضف الأشكال والعناصر النصية، اختر اللون والحجم والموضع، ثم صدّر تكوينك بصيغة SVG أو JSON.':'مخطط تحضيري للعمل الفني: نظّم مناطق التكوين والطبقات والعناصر والألوان والملاحظات قبل التنفيذ.');
 const title=field('اسم العنصر / المنطقة',drawing?'شكل جديد':'منطقة التكوين');
 const kind=field(drawing?'نوع الشكل':'نوع الطبقة',drawing?'مستطيل':'خلفية');
 const x=field('الموضع الأفقي X','40','number'),y=field('الموضع العمودي Y','40','number');
 const width=field('العرض','120','number'),height=field('الارتفاع','80','number');
 const color=field('اللون','#c5a56b','color'),notes=field('ملاحظات','');
 const fields=E('div',{class:'interior-engine-fields'});
 [title.wrap,kind.wrap,x.wrap,y.wrap,width.wrap,height.wrap,color.wrap,notes.wrap].forEach(n=>fields.appendChild(n));
 const status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز. مساحة الرسم الافتراضية 800 × 600 وحدة.');
 const summary=E('p',{class:'arch-suite-note'},'العناصر: 0');
 const entries=()=>getItems().filter(item=>item.arts?.suite==='LOVA-ARTS'&&item.arts?.program===programName);
 const updateSummary=()=>{const all=entries();summary.textContent='العناصر: '+all.length+' · الطبقات/الأنواع: '+new Set(all.map(item=>item.arts.kind)).size;};
 const add=(shape,label)=>{
  const px=Number(x.input.value),py=Number(y.input.value),w=Number(width.input.value),h=Number(height.input.value);
  if(![px,py,w,h].every(Number.isFinite)||px<0||py<0||w<=0||h<=0||px>800||py>600||w>800||h>600||px+w>800||py+h>600){status.textContent='تحقق من الموضع والأبعاد ضمن مساحة 800 × 600، والأبعاد أكبر من صفر.';return;}
  const number=entries().length+1,fill=/^#[0-9a-f]{6}$/i.test(color.input.value)?color.input.value:'#c5a56b';
  const meta={suite:'LOVA-ARTS',program:programName,kind:shape,number,title:title.input.value||label,layer:kind.input.value,geometry:{x:px,y:py,width:w,height:h},color:fill,notes:notes.input.value};
  addItems([{x:px,y:py,w,h,name:meta.title,color:fill,kind:'arts-'+shape,arts:meta}]);
  status.textContent='أضيف '+label+' إلى مساحة المشروع.';updateSummary();
 };
 const act=(label,fn)=>panel.appendChild(button(label,()=>{try{fn();}catch(error){status.textContent=error.message||'تعذر تنفيذ العملية.';}}));
 panel.append(heading,note,fields);
 if(drawing){
  act('إضافة مستطيل',()=>add('rect','مستطيل'));
  act('إضافة دائرة / بيضاوي',()=>add('ellipse','دائرة / بيضاوي'));
  act('إضافة خط',()=>add('line','خط'));
  act('إضافة مساحة لونية',()=>add('colorArea','مساحة لونية'));
  act('إضافة عنصر نصي',()=>add('text','عنصر نصي'));
  act('إضافة طبقة تكوين',()=>add('layer','طبقة تكوين'));
 }else{
  act('إنشاء مخطط العمل الفني',()=>add('artPlan','مخطط العمل الفني'));
  act('إضافة منطقة رئيسية',()=>add('mainZone','منطقة رئيسية'));
  act('إضافة منطقة ثانوية',()=>add('secondaryZone','منطقة ثانوية'));
  act('إضافة نقطة تركيز',()=>add('focalPoint','نقطة تركيز'));
  act('إضافة طبقة خلفية',()=>add('backgroundLayer','طبقة خلفية'));
  act('إضافة طبقة تفاصيل',()=>add('detailLayer','طبقة تفاصيل'));
  act('إضافة ملاحظة تكوين',()=>add('compositionNote','ملاحظة تكوين'));
  act('إضافة عينة لون',()=>add('colorSwatch','عينة لون'));
 }
 act('تصدير التكوين SVG',()=>{
  const shapes=entries().map(item=>{const a=item.arts,g=a.geometry,c=a.color,label=esc(a.title);
   if(a.kind==='ellipse')return '<ellipse cx="'+(g.x+g.width/2)+'" cy="'+(g.y+g.height/2)+'" rx="'+(g.width/2)+'" ry="'+(g.height/2)+'" fill="'+c+'"><title>'+label+'</title></ellipse>';
   if(a.kind==='line')return '<line x1="'+g.x+'" y1="'+g.y+'" x2="'+(g.x+g.width)+'" y2="'+(g.y+g.height)+'" stroke="'+c+'" stroke-width="3"><title>'+label+'</title></line>';
   if(a.kind==='text')return '<text x="'+g.x+'" y="'+(g.y+Math.min(g.height,24))+'" fill="'+c+'" font-size="20">'+label+'</text>';
   return '<rect x="'+g.x+'" y="'+g.y+'" width="'+g.width+'" height="'+g.height+'" fill="'+c+'"><title>'+label+'</title></rect>';
  }).join('');
  download('lova-'+slug(programName)+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">'+shapes+'</svg>','image/svg+xml');
 });
 act('تصدير سجل العناصر CSV',()=>{const rows=entries().map(item=>{const a=item.arts,g=a.geometry;return[a.number,a.kind,a.title,a.layer,g.x,g.y,g.width,g.height,a.color,a.notes];});download('lova-'+slug(programName)+'.csv',csv([['Number','Kind','Title','Layer','X','Y','Width','Height','Color','Notes'],...rows]),'text/csv');});
 act('تصدير بيانات العمل JSON',()=>download('lova-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-ARTS-1',program:programName,canvas:{width:800,height:600},items:entries()},null,2),'application/json'));
 panel.append(summary,status);tools.appendChild(panel);updateSummary();
}
window.LOVA_ARTS_SUITE={mount,programs:['لوحة الرسم والتكوين','تخطيط العمل الفني']};
})();
/* LOVA Natural Science Suite — experiment planning, measurement tables and data plots. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel science-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك علمي تخطيطي لتحرير إجراءات التجربة والقياسات والرسوم. النتائج الوصفية ليست إثباتاً علمياً ولا بديلاً عن التحقق الإحصائي أو معايرة الأدوات.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم العنصر','تجربة جديدة'),detail=F('الوصف / الملاحظة','وصف الخطوة أو القياس'),x=F('قيمة X',1,'number'),y=F('قيمة Y',2,'number'),unit=F('الوحدة','unit');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,unit.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.science?.suite==='LOVA-SCIENCE');
const pos=()=>{const X=Number(x.input.value),Y=Number(y.input.value);if(!Number.isFinite(X)||!Number.isFinite(Y))throw Error('أدخل قيماً رقمية صحيحة.');return{X,Y};};
const add=(kind,label,meta={})=>{const q=pos(),n=items().length;addItems([{x:60+(n%4)*250,y:60+Math.floor(n/4)*100,w:meta.w||230,h:meta.h||62,name:name.input.value||label,color:meta.color||'#eee7d7',kind,science:{suite:'LOVA-SCIENCE',program:programName,label,description:detail.input.value,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-science-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-SCIENCE-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace';
if(programName==='مخطط التجربة العلمية'){
const role=E('select',{class:'arch-select'});[['independent','متغير مستقل'],['dependent','متغير تابع'],['control','متغير مضبوط'],['equipment','أداة']].forEach(([v,t])=>role.appendChild(new Option(t,v)));const rl=E('label',{class:'arch-field'},'نوع المتغير / الأداة');rl.appendChild(role);p.appendChild(rl);
act('إنشاء مخطط تجربة',()=>{const steps=[['فرضية','hypothesis'],['تجهيز الأدوات','equipment'],['تنفيذ القياسات','measurement'],['تسجيل النتائج','record'],['مراجعة الملاحظات','review']];addItems(steps.map((s,i)=>({x:60,y:60+i*90,w:260,h:66,name:s[0],color:['#687342','#d7dfc5','#d47b3d','#eee7d7','#263b2d'][i],kind:'science-step',science:{suite:'LOVA-SCIENCE',program:programName,experiment:{step:s[1],order:i+1,note:'',requiresMethodReview:true}}})));status.textContent='تم إنشاء مخطط تجربة بخمس خطوات.';});
act('إضافة خطوة تجربة',()=>add('science-step','خطوة '+name.input.value,{experiment:{step:'procedure',order:items().filter(o=>o.science.experiment).length+1,note:detail.input.value,requiresMethodReview:true}}));
act('إضافة متغير / أداة',()=>add('science-variable','متغير '+name.input.value,{experiment:{variable:role.value,unit:unit.input.value,description:detail.input.value}}));
act('تصدير خطوات التجربة CSV',()=>D('lova-experiment-procedure.csv',csv([['Order','Step','Note','Review'],...items().filter(o=>o.science.experiment?.step).map(o=>[o.science.experiment.order,o.name,o.science.experiment.note,o.science.experiment.requiresMethodReview?'yes':'no'])]),'text/csv'));
}else if(programName==='تنظيم بيانات التجربة'){
const column=F('اسم العمود','measurement'),value=F('قيمة القياس',0,'number'),row=F('رقم العينة',1,'number');p.append(column.wrap,value.wrap,row.wrap);
act('إنشاء جدول قياسات',()=>{addItems([{x:60,y:60,w:520,h:300,name:'جدول القياسات',color:'#eee7d7',kind:'science-data-table',science:{suite:'LOVA-SCIENCE',program:programName,table:{columns:['sample','measurement','unit','notes'],rows:[],version:1}}}]);status.textContent='أنشئ جدول القياسات.';});
act('إضافة عمود',()=>{const c=column.input.value.trim();if(!/^[A-Za-z_][A-Za-z0-9_ ]{0,39}$/.test(c))throw Error('اسم العمود غير صالح.');add('science-data-table','عمود '+c,{w:180,h:42,table:{column:c,unit:unit.input.value}});});
act('إضافة صف قياس',()=>{const v=Number(value.input.value),r=Number(row.input.value);if(!Number.isFinite(v)||!Number.isInteger(r)||r<1)throw Error('رقم العينة يجب أن يكون عدداً صحيحاً موجباً والقياس رقمياً.');add('science-data-row','عينة '+r,{w:360,h:42,table:{sample:r,measurement:v,unit:unit.input.value,notes:detail.input.value}});});
act('إضافة بيانات تجريبية توضيحية',()=>{const rows=[[1,12.4],[2,14.1],[3,15.7],[4,17.9]];addItems(rows.map(r=>({x:60,y:100+r[0]*52,w:340,h:38,name:'عينة '+r[0],color:'#d7dfc5',kind:'science-data-row',science:{suite:'LOVA-SCIENCE',program:programName,table:{sample:r[0],measurement:r[1],unit:unit.input.value,notes:'بيانات توضيحية وليست قياساً فعلياً'}}})));status.textContent='أضيفت أربع عينات توضيحية؛ استبدلها بقياساتك الفعلية.';});
act('تصدير جدول القياسات CSV',()=>D('lova-measurements.csv',csv([['Sample','Measurement','Unit','Notes'],...items().filter(o=>o.science.table?.sample).map(o=>[o.science.table.sample,o.science.table.measurement,o.science.table.unit,o.science.table.notes])]),'text/csv'));
}else if(programName==='رسم العلاقات العلمية'){
const plot=E('select',{class:'arch-select'});[['scatter','مبعثر'],['line','خطي']].forEach(([v,t])=>plot.appendChild(new Option(t,v)));const pl=E('label',{class:'arch-field'},'نوع الرسم');pl.appendChild(plot);p.appendChild(pl);
act('إنشاء لوحة رسم ومحاور',()=>add('science-relationship-plot','رسم العلاقة العلمية',{w:520,h:340,plot:{chartType:plot.value,xLabel:'X',yLabel:'Y',points:[],unit:unit.input.value}}));
act('إضافة نقطة بيانات',()=>{const q=pos();add('science-plot-point','نقطة ('+q.X+', '+q.Y+')',{w:24,h:24,plot:{point:{x:q.X,y:q.Y},unit:unit.input.value}});});
act('إضافة مجموعة نقاط توضيحية',()=>{const pts=[[1,2],[2,3.1],[3,4.2],[4,5.1],[5,6.2]];addItems(pts.map((v,i)=>({x:100+i*70,y:200-v[1]*18,w:14,h:14,name:'P'+(i+1),color:'#d47b3d',kind:'science-plot-point',science:{suite:'LOVA-SCIENCE',program:programName,plot:{point:{x:v[0],y:v[1]},unit:unit.input.value,illustrative:true}}})));status.textContent='أضيفت خمس نقاط توضيحية؛ ليست نتيجة بحث أو دلالة إحصائية.';});
act('حساب ملخص خطي وصفي',()=>{const pts=items().map(o=>o.science.plot?.point).filter(Boolean);if(pts.length<2)throw Error('أضف نقطتين على الأقل.');const n=pts.length,sx=pts.reduce((a,p)=>a+p.x,0),sy=pts.reduce((a,p)=>a+p.y,0),sxx=pts.reduce((a,p)=>a+p.x*p.x,0),sxy=pts.reduce((a,p)=>a+p.x*p.y,0),den=n*sxx-sx*sx;if(!den)throw Error('قيم X متطابقة؛ لا يمكن حساب ميل وصفي.');const slope=(n*sxy-sx*sy)/den,intercept=(sy-slope*sx)/n;status.textContent='ملخص وصفي فقط: y = '+slope.toFixed(4)+'x + '+intercept.toFixed(4)+' · n='+n;});
act('تصدير نقاط الرسم CSV',()=>D('lova-science-points.csv',csv([['X','Y','Unit','Illustrative'],...items().filter(o=>o.science.plot?.point).map(o=>[o.science.plot.point.x,o.science.plot.point.y,o.science.plot.unit,o.science.plot.illustrative?'yes':'no'])]),'text/csv'));
}
act('تصدير بيانات المشروع JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_SCIENCE_SUITE={mount,programs:['مخطط التجربة العلمية','تنظيم بيانات التجربة','رسم العلاقات العلمية']};
})();
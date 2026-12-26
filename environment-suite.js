/* LOVA Environment & Energy Suite — manual impact registers and resource planning. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=r=>r.map(a=>a.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel environment-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'أدوات تخطيط وتسجيل يدوي للمؤشرات البيئية وموارد الطاقة. لا تنفذ قياسات ميدانية أو محاكاة هندسية أو اعتماداً تنظيمياً.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم العنصر','منطقة / مصدر'),detail=F('الوصف','ملاحظة'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),value=F('القيمة',1,'number'),unit=F('الوحدة','unit');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,value.wrap,unit.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.environment?.suite==='LOVA-ENVIRONMENT');
const position=()=>{const X=Number(x.input.value),Y=Number(y.input.value),V=Number(value.input.value);if(![X,Y,V].every(Number.isFinite)||Math.abs(X)>10000||Math.abs(Y)>10000)throw Error('أدخل موضعاً وقيمة رقمية صالحة.');return{X,Y,V};};
const add=(kind,label,meta={})=>{const q=position();addItems([{x:q.X,y:q.Y,w:meta.w||230,h:meta.h||82,name:name.input.value||label,color:meta.color||'#d7dfc5',kind,environment:{suite:'LOVA-ENVIRONMENT',program:programName,label,description:detail.input.value,value:q.V,unit:unit.input.value,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-environment-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-ENVIRONMENT-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace';
if(programName==='تقييم الأثر البيئي'){
const severity=E('select',{class:'arch-select'});[['low','منخفض'],['medium','متوسط'],['high','مرتفع']].forEach(([v,t])=>severity.appendChild(new Option(t,v)));const l=E('label',{class:'arch-field'},'شدة الأثر');l.appendChild(severity);p.appendChild(l);
act('إنشاء لوحة تقييم',()=>add('env-impact-board','لوحة تقييم الأثر',{w:520,h:340,assessment:{type:'screening-register',approval:'pending'}}));
act('إضافة عنصر أثر بيئي',()=>add('env-impact','عنصر أثر',{impact:{severity:severity.value,category:'manual-entry',status:'unverified'}}));
act('إضافة إجراء تخفيف',()=>add('env-mitigation','إجراء تخفيف',{mitigation:{linkedImpact:name.input.value,measure:detail.input.value,status:'proposed'}}));
act('تصدير سجل الآثار CSV',()=>D('lova-impact-register.csv',csv([['Name','Description','Severity','Mitigation','Status'],...items().map(o=>[o.name,o.environment.description,o.environment.impact?.severity||'',o.environment.mitigation?.measure||'',o.environment.impact?.status||o.environment.mitigation?.status||''])]),'text/csv'));
}else if(programName==='تخطيط موارد الطاقة'){
const kind=E('select',{class:'arch-select'});[['solar','شمسي'],['wind','رياح'],['grid','شبكة'],['storage','تخزين'],['other','آخر']].forEach(([v,t])=>kind.appendChild(new Option(t,v)));const l=E('label',{class:'arch-field'},'نوع المورد');l.appendChild(kind);p.appendChild(l);
act('إنشاء لوحة موارد الطاقة',()=>add('env-energy-board','لوحة الموارد',{w:520,h:340,energy:{plan:'resource-map',balance:'not-calculated'}}));
act('إضافة مصدر طاقة',()=>add('env-source','مصدر طاقة',{energy:{resourceType:kind.value,role:'supply'}}));
act('إضافة حمل / مورد مستهلك',()=>add('env-load','حمل أو استهلاك',{energy:{resourceType:'demand',role:'load'}}));
act('تصدير سجل موارد الطاقة CSV',()=>D('lova-energy-resources.csv',csv([['Name','Role','Type','Value','Unit','Description'],...items().map(o=>[o.name,o.environment.energy?.role||'',o.environment.energy?.resourceType||'',o.environment.value,o.environment.unit,o.environment.description])]),'text/csv'));
}

/* Quantitative sustainability tools — explicit user-supplied factors/limits. */
if(window.LOVA_CARBON_ACCOUNTING&&window.LOVA_AIR_QUALITY&&window.LOVA_WATER_QUALITY&&window.LOVA_WASTE_MANAGEMENT){
const panel=E('section',{class:'arch-suite-panel'}),h=E('h4',{},'محركات الاستدامة والبيئة · المجموعة 17'),note=E('p',{class:'arch-suite-note'},'أدخل معاملات الانبعاث وحدود القياس المعتمدة لمشروعك؛ النتائج حسابية ولا تستبدل أخذ العينات أو اعتماد الجهة المختصة.'),out=E('pre',{class:'arch-suite-status'},'بانتظار البيانات.'),kind=E('select',{class:'arch-select'});[['carbon','بصمة الكربون'],['air','مؤشر جودة الهواء'],['water','جودة المياه والامتثال'],['waste','توازن النفايات']].forEach(([v,t])=>kind.add(new Option(t,v)));
const fields=E('textarea',{class:'arch-textarea',rows:'7','aria-label':'بيانات الحساب بصيغة JSON'});fields.value=JSON.stringify([{scope:'scope1',activity:100,factorKgCO2ePerUnit:2.5},{scope:'scope2',activity:40,factorKgCO2ePerUnit:.4}],null,2);
const run=()=>{const data=JSON.parse(fields.value);let result;if(kind.value==='carbon')result=window.LOVA_CARBON_ACCOUNTING.inventory(data);else if(kind.value==='air')result=window.LOVA_AIR_QUALITY.calculate(data);else if(kind.value==='water')result=window.LOVA_WATER_QUALITY.weightedIndex(data);else result=window.LOVA_WASTE_MANAGEMENT.assess(data);out.textContent=JSON.stringify(result,null,2);};
const action=B('احسب النتائج',()=>{try{run();}catch(e){out.textContent='خطأ في المدخلات: '+e.message;}});panel.append(h,note,kind,fields,action,out);tools.appendChild(panel);
kind.addEventListener('change',()=>{const samples={carbon:[{scope:'scope1',activity:100,factorKgCO2ePerUnit:2.5}],air:{pm25:12,pm10:54},water:[{name:'Turbidity',value:5,standard:10,weight:1}],waste:[{name:'Mixed',massKg:100,recycledFraction:.4,compostedFraction:.2}]};fields.value=JSON.stringify(samples[kind.value],null,2);out.textContent='أدخل بياناتك ثم احسب.';});
}
\nconst svg=()=>{const rows=items().map(o=>'<g><rect x="'+Number(o.x||0)+'" y="'+Number(o.y||0)+'" width="'+Number(o.w||180)+'" height="'+Number(o.h||70)+'" rx="6" fill="'+String(o.color||'#d7dfc5')+'" stroke="#59663c"/><text x="'+(Number(o.x||0)+Number(o.w||180)/2)+'" y="'+(Number(o.y||0)+24)+'" text-anchor="middle" font-size="13" fill="#303728">'+String(o.name||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</text></g>').join('');return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">'+rows+'</svg>';};
act('تصدير معاينة SVG',()=>D('lova-environment-preview.svg',svg(),'image/svg+xml'));
act('تصدير بيانات المشروع JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_ENVIRONMENT_SUITE={mount,programs:['تقييم الأثر البيئي','تخطيط موارد الطاقة']};
})();
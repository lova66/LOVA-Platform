/* LOVA Mechanical Suite — 2D parts, assemblies/BOM and elementary calculations. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel mechanical-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'أدوات رسم وتجميع وحسابات أولية فقط. لا تمثل تصميماً تنفيذياً معتمداً ولا تحل محل التحقق الهندسي أو معايير السلامة.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم الجزء / المكوّن','Part A'),detail=F('الوصف','مكوّن ميكانيكي'),width=F('العرض (mm)',100,'number'),height=F('الارتفاع (mm)',60,'number'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,width.wrap,height.wrap,x.wrap,y.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.mechanical?.suite==='LOVA-MECHANICAL');
const nums=()=>{const W=Number(width.input.value),H=Number(height.input.value),X=Number(x.input.value),Y=Number(y.input.value);if(![W,H,X,Y].every(Number.isFinite)||W<=0||H<=0||W>10000||H>10000)throw Error('الأبعاد يجب أن تكون أكبر من صفر وأقل من 10000 mm.');return{W,H,X,Y};};
const add=(kind,label,meta={})=>{const q=nums();addItems([{x:q.X,y:q.Y,w:meta.w||q.W*2,h:meta.h||q.H*2,name:name.input.value||label,color:meta.color||'#c5b98d',kind,mechanical:{suite:'LOVA-MECHANICAL',program:programName,label,description:detail.input.value,dimensions:{width:q.W,height:q.H,unit:'mm'},...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-mechanical-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-MECHANICAL-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace';
const xml=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const exportSVG=()=>{const rows=items(),maxX=Math.max(640,...rows.map(o=>Number(o.x||0)+Number(o.w||0)+30)),maxY=Math.max(420,...rows.map(o=>Number(o.y||0)+Number(o.h||0)+50));const shapes=rows.map(o=>{const x=Number(o.x||0),y=Number(o.y||0),w=Math.max(1,Number(o.w||120)),h=Math.max(1,Number(o.h||60)),fill=xml(o.color||'#d7dfc5'),label=xml(o.name);if(o.mechanical?.part?.profile==='hole')return '<circle cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" r="'+Math.max(4,Math.min(w,h)/2)+'" fill="none" stroke="#d47b3d" stroke-width="2"/>';
return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="'+fill+'" stroke="#687342" stroke-width="2"/><text x="'+(x+w/2)+'" y="'+(y+h/2)+'" text-anchor="middle" dominant-baseline="middle" font-size="13" fill="#263b2d">'+label+'</text>';}).join('');
D('lova-mechanical-'+slug(programName)+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+maxX+' '+maxY+'"><rect width="100%" height="100%" fill="#fffdf6"/>'+shapes+'</svg>','image/svg+xml');};

if(programName==='رسم أجزاء ميكانيكية 2D'){
const holes=F('عدد الثقوب',4,'number'),diameter=F('قطر الثقب (mm)',10,'number');p.append(holes.wrap,diameter.wrap);
act('إنشاء صفيحة مستطيلة',()=>{const q=nums();add('mechanical-part','صفيحة مستطيلة',{part:{profile:'rectangle',area:q.W*q.H,perimeter:2*(q.W+q.H),drawingUnits:'mm'}});});
act('إضافة نمط ثقوب',()=>{const q=nums(),n=Number(holes.input.value),d=Number(diameter.input.value);if(!Number.isInteger(n)||n<1||n>32||!Number.isFinite(d)||d<=0||d>=Math.min(q.W,q.H))throw Error('عدد الثقوب 1–32 وقطر الثقب موجب وأصغر من أصغر ضلع.');addItems(Array.from({length:n},(_,i)=>({x:q.X+20+(i%4)*Math.max(24,q.W/5),y:q.Y+20+Math.floor(i/4)*Math.max(24,q.H/5),w:d*2,h:d*2,name:'ثقب '+(i+1),color:'#d47b3d',kind:'mechanical-part',mechanical:{suite:'LOVA-MECHANICAL',program:programName,part:{profile:'hole',diameter:d,centerIndex:i+1}}})));status.textContent='أضيف نمط '+n+' ثقوب.';});
act('حساب مساحة الصفيحة الإجمالية',()=>{const q=nums();status.textContent='المساحة الإجمالية = '+(q.W*q.H).toFixed(2)+' mm² · المحيط = '+(2*(q.W+q.H)).toFixed(2)+' mm';});
act('تصدير قائمة الأجزاء والأبعاد CSV',()=>D('lova-mechanical-parts.csv',csv([['Name','Profile','Width mm','Height mm','Area mm2'],...items().filter(o=>o.mechanical.part).map(o=>[o.name,o.mechanical.part.profile,o.mechanical.dimensions?.width||o.mechanical.part.diameter,o.mechanical.dimensions?.height||'',o.mechanical.part.area||''])]),'text/csv'));
}else if(programName==='مخطط التجميع'){
const qty=F('الكمية',1,'number'),partNo=F('رقم الجزء','P-001');p.append(qty.wrap,partNo.wrap);
act('إنشاء لوحة تجميع',()=>{const q=nums(),parts=[['قاعدة','BASE'],['عمود','SHAFT'],['غطاء','COVER']];addItems([{x:q.X,y:q.Y,w:360,h:190,name:'مجموعة ميكانيكية',color:'#c5b98d',kind:'mechanical-assembly',mechanical:{suite:'LOVA-MECHANICAL',program:programName,assembly:{name:name.input.value,revision:'A',exploded:true}}},...parts.map((v,i)=>({x:q.X+25+i*105,y:q.Y+210,w:90,h:52,name:v[0],color:['#687342','#d7dfc5','#d47b3d'][i],kind:'mechanical-part',mechanical:{suite:'LOVA-MECHANICAL',program:programName,component:{partNumber:v[1],quantity:1,material:'unspecified',position:i+1}}}))]);status.textContent='أنشئ تجميع مبدئي وثلاثة مكونات.';});
act('إضافة مكوّن إلى التجميع',()=>{const n=Number(qty.input.value);if(!Number.isInteger(n)||n<1||n>10000)throw Error('الكمية يجب أن تكون عدداً صحيحاً من 1 إلى 10000.');add('mechanical-part','مكوّن '+name.input.value,{component:{partNumber:partNo.input.value,quantity:n,material:detail.input.value||'غير محدد',position:items().length+1}});});
act('تصدير قائمة المواد BOM CSV',()=>D('lova-assembly-bom.csv',csv([['Part Number','Name','Quantity','Material','Position'],...items().filter(o=>o.mechanical.component).map(o=>[o.mechanical.component.partNumber,o.name,o.mechanical.component.quantity,o.mechanical.component.material,o.mechanical.component.position])]),'text/csv'));
}else if(programName==='حسابات هندسية أولية'){
const force=F('القوة المحورية (N)',1000,'number'),area=F('مساحة المقطع (mm²)',100,'number'),power=F('القدرة (W)',750,'number'),rpm=F('السرعة (rpm)',1500,'number');[force.wrap,area.wrap,power.wrap,rpm.wrap].forEach(n=>p.appendChild(n));
act('حساب الإجهاد المحوري الأولي',()=>{const Fv=Number(force.input.value),A=Number(area.input.value);if(!Number.isFinite(Fv)||!Number.isFinite(A)||A<=0)throw Error('أدخل قوة رقمية ومساحة موجبة.');const stress=Fv/A;add('mechanical-note','إجهاد محوري أولي',{w:300,h:100,calculation:{type:'axial-stress',forceN:Fv,areaMm2:A,stressMPa:stress,formula:'σ = F / A',unit:'MPa',notForCertification:true}});status.textContent='الإجهاد الاسمي = '+stress.toFixed(3)+' MPa (حساب أولي فقط).';});
act('حساب عزم الدوران من القدرة',()=>{const P=Number(power.input.value),N=Number(rpm.input.value);if(!Number.isFinite(P)||!Number.isFinite(N)||P<0||N<=0)throw Error('القدرة غير سالبة والسرعة أكبر من صفر.');const T=P*60/(2*Math.PI*N);add('mechanical-note','عزم دوران أولي',{w:300,h:100,calculation:{type:'torque',powerW:P,speedRPM:N,torqueNm:T,formula:'T = P·60 / (2πn)',unit:'N·m',notForCertification:true}});status.textContent='عزم الدوران = '+T.toFixed(3)+' N·m (دون احتساب الفواقد).';});
act('تصدير سجل الحسابات CSV',()=>D('lova-mechanical-calculations.csv',csv([['Type','Force N','Area mm2','Stress MPa','Power W','Speed rpm','Torque Nm'],...items().filter(o=>o.mechanical.calculation).map(o=>{const c=o.mechanical.calculation;return[c.type,c.forceN||'',c.areaMm2||'',c.stressMPa||'',c.powerW||'',c.speedRPM||'',c.torqueNm||''];})]),'text/csv'));
}
if(programName==='حسابات هندسية أولية'&&window.LOVA_SHAFT_DESIGN&&window.LOVA_SPUR_GEAR&&window.LOVA_BEARING_LIFE&&window.LOVA_TOLERANCE_STACK){
const calc=E('section',{class:'arch-suite-panel'}),head=E('h4',{},'محركات التصميم الميكانيكي المتقدم · المجموعة 18'),mode=E('select',{class:'arch-select'}),input=E('textarea',{class:'arch-textarea',rows:'8','aria-label':'مدخلات الحساب بصيغة JSON'}),result=E('pre',{class:'arch-suite-status','aria-live':'polite'},'أدخل البيانات ثم نفّذ الحساب.');
[['shaft','تصميم عمود ومحاكاة الإجهاد'],['gear','تصميم تروس مستقيمة'],['bearing','عمر المحامل L10'],['tolerance','تحليل تراكم السماحات']].forEach(([v,t])=>mode.add(new Option(t,v)));
const samples={shaft:{diameterMm:30,bendingMomentNmm:80000,torqueNmm:45000,axialForceN:1000,yieldStrengthMPa:250,Kb:1.5,Kt:1.3},gear:{moduleMm:2,teethPinion:20,teethGear:40,faceWidthMm:20,pressureAngleDeg:20,torqueNm:10},bearing:{dynamicRatingN:18000,equivalentDynamicLoadN:2500,speedRpm:1450,exponent:3},tolerance:[{name:'Housing',nominal:80,tolerancePlus:.05,toleranceMinus:.05},{name:'Shaft',nominal:30,tolerancePlus:.02,toleranceMinus:.02,sign:-1}]};
input.value=JSON.stringify(samples.shaft,null,2);
mode.addEventListener('change',()=>{input.value=JSON.stringify(samples[mode.value],null,2);result.textContent='راجع المدخلات ثم نفّذ الحساب.';});
const run=()=>{const d=JSON.parse(input.value);let v;if(mode.value==='shaft')v=window.LOVA_SHAFT_DESIGN.analyse(d);else if(mode.value==='gear')v=window.LOVA_SPUR_GEAR.design(d);else if(mode.value==='bearing')v=window.LOVA_BEARING_LIFE.life(d);else v=window.LOVA_TOLERANCE_STACK.calculate(d);result.textContent=JSON.stringify(v,null,2);};
const runButton=B('تنفيذ الحساب الهندسي',()=>{try{run();}catch(e){result.textContent='خطأ في المدخلات: '+e.message;}});
calc.append(head,E('p',{class:'arch-suite-note'},'أدوات حساب قابلة لإعادة الاستخدام مع مدخلات JSON واضحة ووحدات موثقة في النتائج.'),mode,input,runButton,result);p.appendChild(calc);
}
act('تصدير معاينة SVG',exportSVG);
act('تصدير بيانات المشروع JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_MECHANICAL_SUITE={mount,programs:['رسم أجزاء ميكانيكية 2D','مخطط التجميع','حسابات هندسية أولية']};
})();
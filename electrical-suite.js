/* LOVA Electrical Suite — schematic drafting, load schedules and connection maps. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel electrical-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'أدوات رسم وتوثيق كهربائي أولية فقط. لا تحاكي الدوائر ولا تحسب الحماية أو مقاطع الكابلات ولا تثبت السلامة أو مطابقة الكود.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم العنصر / الدائرة','عنصر جديد'),detail=F('الوصف / ملاحظة','وصف العنصر'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number'),w=F('العرض',320,'number'),h=F('الارتفاع',180,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,x.wrap,y.wrap,w.wrap,h.wrap].forEach(n=>fields.appendChild(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.electrical?.suite==='LOVA-ELECTRICAL');
const pos=()=>{const X=Number(x.input.value),Y=Number(y.input.value),W=Number(w.input.value),H=Number(h.input.value);if(![X,Y,W,H].every(Number.isFinite)||W<=0||H<=0||W>5000||H>5000||Math.abs(X)>10000||Math.abs(Y)>10000)throw Error('تحقق من الموضع والأبعاد.');return{X,Y,W,H};};
const add=(kind,label,meta={})=>{const q=pos();addItems([{x:q.X,y:q.Y,w:meta.w||q.W,h:meta.h||q.H,name:name.input.value||label,color:meta.color||'#d7dfc5',kind,electrical:{suite:'LOVA-ELECTRICAL',program:programName,label,description:detail.input.value,...meta}}]);status.textContent='أضيف '+label;};
const act=(s,fn)=>p.appendChild(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-electrical-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-ELECTRICAL-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace';
const xml=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const exportSVG=()=>{const rows=items(),maxX=Math.max(640,...rows.map(o=>Number(o.x||0)+Number(o.w||0)+30)),maxY=Math.max(420,...rows.map(o=>Number(o.y||0)+Number(o.h||0)+50));const shapes=rows.map(o=>{const x=Number(o.x||0),y=Number(o.y||0),w=Math.max(1,Number(o.w||120)),h=Math.max(1,Number(o.h||60)),fill=xml(o.color||'#d7dfc5'),label=xml(o.name);if(o.kind==='electrical-wire')return '<path d="M '+x+' '+(y+h/2)+' H '+(x+w)+'" stroke="'+fill+'" stroke-width="4" fill="none"/><circle cx="'+x+'" cy="'+(y+h/2)+'" r="4" fill="'+fill+'"/><circle cx="'+(x+w)+'" cy="'+(y+h/2)+'" r="4" fill="'+fill+'"/>';
return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="'+fill+'" stroke="#687342" stroke-width="2"/><text x="'+(x+w/2)+'" y="'+(y+h/2)+'" text-anchor="middle" dominant-baseline="middle" font-size="13" fill="#263b2d">'+label+'</text>';}).join('');
D('lova-electrical-'+slug(programName)+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+maxX+' '+maxY+'"><rect width="100%" height="100%" fill="#fffdf6"/>'+shapes+'</svg>','image/svg+xml');};

if(programName==='مخطط الدوائر'){
const component=E('select',{class:'arch-select'});[['source','مصدر'],['resistor','مقاومة'],['capacitor','مكثف'],['switch','مفتاح'],['lamp','مصباح'],['ground','تأريض']].forEach(([v,t])=>component.appendChild(new Option(t,v)));const cl=E('label',{class:'arch-field'},'نوع العنصر');cl.appendChild(component);p.appendChild(cl);
act('إنشاء لوحة دائرة',()=>add('electrical-wiring','لوحة الدائرة',{w:420,h:260,circuit:{diagram:true,notation:'generic-schematic'}}));
act('إضافة عنصر دائرة',()=>add('electrical-symbol','رمز '+component.value,{w:76,h:76,color:'#c5b98d',circuit:{symbol:component.value,reference:'U'+(items().length+1),value:detail.input.value}}));
act('إضافة رمز تأريض',()=>add('electrical-symbol','تأريض',{w:76,h:58,circuit:{symbol:'ground',reference:'GND'}}));
act('إضافة مسار توصيل',()=>add('electrical-wire','سلك توصيل',{w:180,h:12,color:'#3d8290',circuit:{wireId:'W'+(items().length+1),from:'node-A',to:'node-B'}}));
act('تصدير قائمة عناصر الدائرة CSV',()=>D('lova-circuit-components.csv',csv([['Reference','Symbol','Value','Description'],...items().filter(o=>o.electrical.circuit?.symbol).map(o=>[o.electrical.circuit.reference,o.electrical.circuit.symbol,o.electrical.circuit.value,o.electrical.description])]),'text/csv'));
}else if(programName==='توزيع الأحمال'){
const power=F('القدرة الاسمية (W)',500,'number'),phase=E('select',{class:'arch-select'});[['L1','Phase L1'],['L2','Phase L2'],['L3','Phase L3']].forEach(([v,t])=>phase.appendChild(new Option(t,v)));const pl=E('label',{class:'arch-field'},'الطور');pl.appendChild(phase);p.append(power.wrap,pl);
act('إنشاء لوحة أحمال',()=>add('electrical-load-board','جدول توزيع الأحمال',{w:440,h:280,loadSchedule:{name:name.input.value,entries:[]}}));
act('إضافة حمل موثق',()=>{const P=Number(power.input.value);if(!Number.isFinite(P)||P<0||P>100000000)throw Error('أدخل قدرة غير سالبة ضمن النطاق.');add('electrical-load-row','حمل '+name.input.value,{w:350,h:48,load:{name:name.input.value,powerW:P,phase:phase.value,notes:detail.input.value}});});
act('حساب مجموع الأحمال وتوزيع الأطوار',()=>{const loads=items().map(o=>o.electrical.load).filter(Boolean),totals={L1:0,L2:0,L3:0};loads.forEach(l=>totals[l.phase]+=l.powerW);const total=Object.values(totals).reduce((a,b)=>a+b,0);status.textContent='الإجمالي '+total.toFixed(1)+' W · L1 '+totals.L1.toFixed(1)+' W · L2 '+totals.L2.toFixed(1)+' W · L3 '+totals.L3.toFixed(1)+' W. جمع وصفي فقط.';});
act('تصدير جدول الأحمال CSV',()=>D('lova-load-schedule.csv',csv([['Load','Power W','Phase','Notes'],...items().filter(o=>o.electrical.load).map(o=>[o.electrical.load.name,o.electrical.load.powerW,o.electrical.load.phase,o.electrical.load.notes])]),'text/csv'));
}else if(programName==='مخطط التوصيلات'){
const terminal=F('اسم الطرف','TB1'),from=F('من','A1'),to=F('إلى','B1');p.append(terminal.wrap,from.wrap,to.wrap);
act('إنشاء لوحة توصيلات',()=>add('electrical-wiring','مخطط التوصيلات',{w:440,h:260,wiring:{diagram:true,revision:'A'}}));
act('إضافة طرف توصيل',()=>add('electrical-symbol','طرف '+terminal.input.value,{w:80,h:68,color:'#c5b98d',wiring:{terminal:terminal.input.value,tag:name.input.value}}));
act('إضافة وصلة بين طرفين',()=>{const a=from.input.value.trim(),b=to.input.value.trim();if(!a||!b||a===b)throw Error('أدخل طرفين مختلفين.');add('electrical-wire','وصلة '+a+' → '+b,{w:220,h:12,color:'#3d8290',wiring:{wireId:'C'+(items().length+1),from:a,to:b,description:detail.input.value}});});
act('تصدير جدول التوصيلات CSV',()=>D('lova-wiring-list.csv',csv([['Wire ID','From','To','Description'],...items().filter(o=>o.electrical.wiring?.wireId).map(o=>[o.electrical.wiring.wireId,o.electrical.wiring.from,o.electrical.wiring.to,o.electrical.wiring.description])]),'text/csv'));
}
act('تصدير معاينة SVG',exportSVG);\nact('تصدير بيانات المشروع JSON',json);p.appendChild(status);tools.appendChild(p);
}
window.LOVA_ELECTRICAL_SUITE={mount,programs:['مخطط الدوائر','توزيع الأحمال','مخطط التوصيلات']};
})();
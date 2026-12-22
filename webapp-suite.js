/* LOVA Web & App Design Suite — UI wireframes, screen flows and architecture maps. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.appendChild(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const panel=E('section',{class:'arch-suite-panel webapp-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك LOVA أصلي لتخطيط واجهات وتجارب المستخدم وبنية التطبيقات. يحفظ العناصر داخل المشروع ولا ينشئ تطبيقاً منشوراً تلقائياً.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم الشاشة / العنصر','الرئيسية'),detail=F('العنوان أو الوصف','اكتب المحتوى'),width=F('العرض',390,'number'),height=F('الارتفاع',844,'number'),x=F('موضع X',60,'number'),y=F('موضع Y',60,'number');
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,detail.wrap,width.wrap,height.wrap,x.wrap,y.wrap].forEach(n=>fields.appendChild(n));panel.append(title,desc,fields);
const items=()=>getItems().filter(o=>o.webapp?.suite==='LOVA-WEBAPP');
const position=()=>{const X=Number(x.input.value),Y=Number(y.input.value);if(!Number.isFinite(X)||!Number.isFinite(Y)||Math.abs(X)>10000||Math.abs(Y)>10000)throw Error('الموضع غير صالح.');return{X,Y};};
const add=(kind,label,meta={})=>{const {X,Y}=position(),w=meta.w??Math.max(120,Math.min(1200,Number(width.input.value)||390)),h=meta.h??Math.max(32,Math.min(2000,Number(height.input.value)||844));addItems([{x:X,y:Y,w,h,name:name.input.value||label,color:meta.color||'#eee7d7',kind,webapp:{suite:'LOVA-WEBAPP',program:programName,label,content:detail.input.value,...meta}}]);status.textContent='أضيف '+label+' إلى مساحة المشروع.';};
const act=(label,fn)=>panel.appendChild(B(label,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-webapp-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-WEBAPP-1',program:programName,items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'design';
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
if(programName==='مخطط واجهات المستخدم'){
const device=E('select',{class:'arch-select'});[['mobile','هاتف'],['tablet','لوحي'],['desktop','حاسوب']].forEach(([v,t])=>device.appendChild(new Option(t,v)));const dl=E('label',{class:'arch-field'},'نوع الشاشة');dl.appendChild(device);panel.appendChild(dl);
act('إنشاء شاشة Wireframe',()=>{const d={mobile:[390,844],tablet:[820,1180],desktop:[1440,900]}[device.value];add('ui-screen','إطار الشاشة',{w:d[0],h:d[1],screen:{device:device.value,viewport:d,orientation:'portrait'}});});
act('إضافة شريط تنقل',()=>add('ui-navbar','شريط التنقل',{w:Number(width.input.value)||390,h:56,component:{type:'navigation',items:['الرئيسية','بحث','حساب']}}));
act('إضافة عنوان',()=>add('ui-heading','عنوان واجهة',{w:Number(width.input.value)||390,h:56,component:{type:'heading',text:detail.input.value}}));
act('إضافة بطاقة محتوى',()=>add('ui-card','بطاقة محتوى',{w:Number(width.input.value)||390,h:150,component:{type:'card',title:name.input.value,body:detail.input.value}}));
act('إضافة زر إجراء',()=>add('ui-button','زر إجراء',{w:180,h:48,component:{type:'button',label:detail.input.value,action:'prototype-only'}}));
act('إضافة حقل إدخال',()=>add('ui-input','حقل إدخال',{w:Number(width.input.value)||300,h:48,component:{type:'input',placeholder:detail.input.value,inputType:'text'}}));
act('إنشاء شاشة تسجيل دخول',()=>{const {X,Y}=position(),d=Number(width.input.value)||390;const parts=[['ui-screen','تسجيل الدخول',d,600,'#eee7d7',{device:'mobile',viewport:[d,600]}],['ui-heading','مرحباً بعودتك',d-48,54,'#d7dfc5',{component:{type:'heading'}}],['ui-input','البريد الإلكتروني',d-48,48,'#eee7d7',{component:{type:'input',inputType:'email'}}],['ui-input','كلمة المرور',d-48,48,'#eee7d7',{component:{type:'input',inputType:'password'}}],['ui-button','تسجيل الدخول',d-48,52,'#d47b3d',{component:{type:'button',action:'prototype-only'}}]];addItems(parts.map((p,i)=>({x:X+(i?24:0),y:Y+(i?70+(i-1)*74:0),w:p[2],h:p[3],name:p[1],color:p[4],kind:p[0],webapp:{suite:'LOVA-WEBAPP',program:programName,label:p[1],screen:p[5]}})));status.textContent='تم إنشاء مخطط شاشة تسجيل الدخول.';});
act('تصدير قائمة مكونات الواجهة CSV',()=>D('lova-ui-components.csv',csv([['Type','Name','X','Y','Width','Height'],...items().map(o=>[o.kind,o.name,o.x,o.y,o.w,o.h])]),'text/csv'));
}else if(programName==='خريطة تدفق الشاشات'){
const from=F('الشاشة المصدر','الرئيسية'),to=F('الشاشة الهدف','التفاصيل');panel.append(from.wrap,to.wrap);
act('إضافة عقدة شاشة',()=>add('ui-screen','شاشة: '+name.input.value,{w:220,h:300,screen:{screenId:slug(name.input.value)}}));
act('إضافة انتقال بين شاشتين',()=>{const a=from.input.value.trim(),b=to.input.value.trim();if(!a||!b||a===b)throw Error('أدخل اسم شاشتين مختلفتين.');const {X,Y}=position();addItems([{x:X,y:Y,w:240,h:70,name:a,color:'#687342',kind:'ui-screen',webapp:{suite:'LOVA-WEBAPP',program:programName,screen:{screenId:slug(a)}}},{x:X+340,y:Y,w:240,h:70,name:b,color:'#d7dfc5',kind:'ui-screen',webapp:{suite:'LOVA-WEBAPP',program:programName,screen:{screenId:slug(b)}}},{x:X+240,y:Y+20,w:100,h:28,name:'انتقال',color:'#d47b3d',kind:'ui-flow-link',webapp:{suite:'LOVA-WEBAPP',program:programName,transition:{from:a,to:b,trigger:'ON_CLICK'}}}]);status.textContent='أضيف انتقال '+a+' ← '+b;});
act('إنشاء مسار مستخدم أساسي',()=>{const {X,Y}=position(),steps=['الرئيسية','تسجيل الدخول','لوحة التحكم','تفاصيل المشروع'];addItems(steps.map((s,i)=>({x:X,y:Y+i*105,w:250,h:68,name:s,color:['#687342','#d47b3d','#d7dfc5','#eee7d7'][i],kind:'ui-screen',webapp:{suite:'LOVA-WEBAPP',program:programName,screen:{screenId:slug(s),order:i+1},transition:i?{from:steps[i-1],to:s,trigger:'NEXT'}:null}})));status.textContent='تم إنشاء مسار مستخدم من أربع شاشات.';});
act('تصدير خريطة الانتقالات CSV',()=>D('lova-screen-transitions.csv',csv([['From','To','Trigger'],...items().filter(o=>o.webapp.transition).map(o=>[o.webapp.transition.from,o.webapp.transition.to,o.webapp.transition.trigger])]),'text/csv'));
}else if(programName==='مخطط بنية التطبيق'){
const layer=E('select',{class:'arch-select'});[['presentation','واجهة المستخدم'],['domain','منطق الأعمال'],['data','البيانات'],['integration','التكاملات']].forEach(([v,t])=>layer.appendChild(new Option(t,v)));const ll=E('label',{class:'arch-field'},'نوع الطبقة');ll.appendChild(layer);panel.appendChild(ll);
act('إنشاء مخطط بنية أساسي',()=>{const {X,Y}=position(),parts=[['واجهة المستخدم','presentation','#687342'],['منطق الأعمال','domain','#d47b3d'],['طبقة البيانات','data','#9a9b83'],['التكاملات','integration','#d7dfc5']];addItems(parts.map((p,i)=>({x:X,y:Y+i*105,w:330,h:66,name:p[0],color:p[2],kind:'app-layer',webapp:{suite:'LOVA-WEBAPP',program:programName,architecture:{layer:p[1],responsibilities:detail.input.value||p[0],order:i+1}}})));status.textContent='أنشئت بنية تطبيق من أربع طبقات.';});
act('إضافة طبقة',()=>add('app-layer','طبقة '+layer.options?.[layer.selectedIndex]?.text||layer.value,{w:330,h:66,color:'#687342',architecture:{layer:layer.value,kind:'layer'}}));
act('إضافة خدمة API',()=>add('app-layer','خدمة '+name.input.value,{w:280,h:62,color:'#d47b3d',architecture:{layer:'domain',kind:'service',endpoint:detail.input.value||'/api/resource',method:'GET'}}));
act('إضافة مخزن بيانات',()=>add('app-layer','مخزن '+name.input.value,{w:280,h:62,color:'#9a9b83',architecture:{layer:'data',kind:'datastore',storageType:'relational'}}));
act('إضافة موصل تكامل',()=>add('app-connector','موصل '+name.input.value,{w:220,h:38,color:'#eee7d7',architecture:{layer:'integration',kind:'adapter',target:detail.input.value}}));
act('تصدير وثيقة البنية JSON',json);
}
act('تصدير بيانات التصميم JSON',json);
panel.appendChild(status);tools.appendChild(panel);
}
window.LOVA_WEBAPP_SUITE={mount,programs:['مخطط واجهات المستخدم','خريطة تدفق الشاشات','مخطط بنية التطبيق']};
})();
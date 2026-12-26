/* LOVA Civil & Structural Suite: native planning/model-data tools, not commercial solvers. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='number')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v),step:'any'});l.append(i);return{wrap:l,input:i};};
const N=(f,s,max=100000)=>{const v=Number(f.input.value);if(!Number.isFinite(v)||v<=0||v>max)throw Error(s+' يجب أن يكون موجباً وأقل من '+max+'.');return v;};
const D=(name,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:name});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);};
const note='محرك LOVA مستقل للتخطيط ونمذجة البيانات والكميات الأولية. لا ينفذ تحليلاً إنشائياً أو FEA أو تصميماً معتمداً ولا يفتح ملفات البرامج التجارية.';
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel civil-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},note),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز للعمل.');
const name=F('اسم العنصر','عنصر إنشائي','text'),length=F('الطول (م)',6),width=F('العرض (م)',0.3),depth=F('الارتفاع / السماكة (م)',0.5),story=F('المنسوب / الطابق','Level 1','text'),profile=F('المقطع / الرمز','C30x60','text');
const color=E('input',{type:'color',value:'#687342'}),cl=E('label',{class:'arch-field'},'لون العنصر');cl.append(color);
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,length.wrap,width.wrap,depth.wrap,story.wrap,profile.wrap,cl].forEach(x=>fields.append(x));p.append(title,desc,fields);
const items=()=>getItems().filter(x=>String(x.kind||'').startsWith('civil-'));
const add=(kind,label,meta={})=>{const L=N(length,'الطول'),W=N(width,'العرض'),H=N(depth,'الارتفاع');addItems([{x:35+(getItems().length%6)*34,y:40+(getItems().length%5)*30,w:Math.max(12,L*24),h:Math.max(12,W*24),name:name.input.value||label,color:color.value,kind,civil:{program:programName,lengthM:L,widthM:W,heightM:H,story:story.input.value,profile:profile.input.value,unit:'m',...meta}}]);status.textContent='أضيف '+label+' إلى نموذج المشروع.';};
const action=(s,fn)=>p.append(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'model';
const json=(extra={})=>D('lova-civil-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-CIVIL-1',program:programName,model:items(),...extra},null,2));
const csv=(filename,rows)=>D(filename,rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv');
const grid=()=>{const a=[{x:30,y:35,w:430,h:270,name:'شبكة المحاور · '+programName,color:'#fffdf8',kind:'civil-grid',civil:{program:programName}}];for(let i=0;i<4;i++)a.push({x:60+i*110,y:50,w:2,h:230,name:'محور '+String.fromCharCode(65+i),color:'#9a9b83',kind:'civil-axis',civil:{axis:'vertical',index:i}});for(let i=0;i<3;i++)a.push({x:45,y:85+i*85,w:400,h:2,name:'محور '+(i+1),color:'#9a9b83',kind:'civil-axis',civil:{axis:'horizontal',index:i}});return a;};
if(programName==='ETABS'){
const load=E('select',{class:'arch-select'});[['DEAD','Dead Load'],['LIVE','Live Load'],['WIND','Wind'],['EQX','Earthquake X'],['EQY','Earthquake Y']].forEach(([v,t])=>load.add(new Option(t,v)));const ll=E('label',{class:'arch-field'},'حالة الحمل');ll.append(load);p.append(ll);
action('إنشاء شبكة طوابق ومحاور',()=>{addItems(grid().map(o=>({...o,civil:{...o.civil,stories:story.input.value,modelType:'LOVA analytical layout'}})));status.textContent='أضيفت شبكة المحاور.';});
action('إضافة عمود خرساني',()=>add('civil-column','عمود ETABS',{element:'frame-column',material:'Concrete C30',section:profile.input.value,loadCase:load.value}));
action('إضافة كمرة خرسانية',()=>add('civil-beam','كمرة ETABS',{element:'frame-beam',material:'Concrete C30',section:profile.input.value,loadCase:load.value}));
action('إضافة بلاطة',()=>add('civil-slab','بلاطة ETABS',{element:'shell-area',material:'Concrete C30',loadCase:load.value}));
action('إسناد حالة حمل للعنصر المحدد',()=>{const o=getSelectedItem();if(!o){status.textContent='حدد عنصراً أولاً.';return;}recordHistory();o.civil={...(o.civil||{}),loadCase:load.value};refresh();status.textContent='تم إسناد حالة الحمل كبيانات وصفية فقط.';});
action('تصدير نموذج التحليل الوصفي JSON',()=>json({analysisEngine:'not included',loadCases:['DEAD','LIVE','WIND','EQX','EQY']}));
}else if(programName==='SAP2000'){
const restraint=E('select',{class:'arch-select'});[['fixed','Fixed'],['pinned','Pinned'],['roller','Roller']].forEach(([v,t])=>restraint.add(new Option(t,v)));const rl=E('label',{class:'arch-field'},'نوع الإسناد');rl.append(restraint);p.append(rl);
action('إضافة عمود إطار',()=>add('civil-column','Frame Column',{element:'frame',axis:'Z',restraint:restraint.value,section:profile.input.value}));
action('إضافة كمرة إطار',()=>add('civil-beam','Frame Beam',{element:'frame',axis:'X',restraint:restraint.value,section:profile.input.value}));
action('إضافة دعامة قطرية',()=>add('civil-beam','Brace',{element:'brace',axis:'diagonal',restraint:restraint.value,section:profile.input.value}));
action('إضافة عقدة / نقطة ارتكاز',()=>add('civil-footing','Joint Support',{element:'joint-restraint',restraint:restraint.value}));
action('تصدير إطار SAP-style JSON',()=>json({modelKind:'frame-analysis-input',solver:'not included',restraint:restraint.value}));
}else if(programName==='AutoCAD Civil 3D'){
action('إنشاء محور طريق',()=>add('civil-beam','Alignment',{civil3d:{entity:'ALIGNMENT',stationStart:0,stationEnd:N(length,'طول المحور')*1000,curveModel:'straight-segment'}}));
action('إضافة نقطة سطح أرضي',()=>add('civil-column','Surface Point',{civil3d:{entity:'TIN_POINT',elevation:N(depth,'منسوب الأرض'),northing:N(width,'الإحداثي الشمالي'),easting:N(length,'الإحداثي الشرقي')}}));
action('إنشاء مساحة سطح TIN وصفية',()=>add('civil-slab','Terrain Surface',{civil3d:{entity:'TIN_SURFACE',triangulation:'not computed',contours:'schematic'}}));
action('إضافة محطة قياس',()=>add('civil-dimension','Station',{civil3d:{entity:'STATION',station:N(length,'المحطة')*1000,format:'0+000'}}));
action('تصدير DXF R12',()=>{const a=['0','SECTION','2','ENTITIES'];items().forEach(o=>a.push('0','LINE','8',o.civil?.civil3d?.entity||o.civil?.element||'C-PLAN','10',o.x,'20',o.y,'30','0','11',o.x+o.w,'21',o.y+o.h,'31','0'));a.push('0','ENDSEC','0','EOF');D('lova-civil3d-plan.dxf',a.join('\n'),'application/dxf');});
}else if(programName==='Revit'){
const cat=E('select',{class:'arch-select'});['IfcColumn','IfcBeam','IfcSlab','IfcFooting','IfcPile','IfcWall'].forEach(v=>cat.add(new Option(v,v)));const l=E('label',{class:'arch-field'},'تصنيف BIM');l.append(cat);p.append(l);
action('إنشاء عنصر BIM',()=>{const k=cat.value.includes('Column')?'civil-column':cat.value.includes('Beam')?'civil-beam':cat.value.includes('Footing')||cat.value.includes('Pile')?'civil-footing':'civil-slab';add(k,'عنصر BIM',{bim:{ifcType:cat.value,level:story.input.value,mark:'STR-'+(items().length+1),phase:'New Construction',material:profile.input.value}});});
action('تحديث خصائص BIM للعنصر المحدد',()=>{const o=getSelectedItem();if(!o){status.textContent='حدد عنصراً أولاً.';return;}recordHistory();o.civil={...(o.civil||{}),bim:{ifcType:cat.value,level:story.input.value,mark:'STR-'+(items().length+1),material:profile.input.value}};refresh();status.textContent='تم تحديث خصائص BIM.';});
action('تصدير جدول BIM CSV',()=>csv('lova-revit-structural-schedule.csv',[['Mark','Name','IFC Type','Level','Section','Length m','Width m','Height m'],...items().map((o,i)=>[o.civil?.bim?.mark||'STR-'+(i+1),o.name,o.civil?.bim?.ifcType||o.kind,o.civil?.bim?.level||o.civil?.story,o.civil?.profile,o.civil?.lengthM,o.civil?.widthM,o.civil?.heightM])]));
}else if(programName==='Tekla Structures'){
const steel=E('select',{class:'arch-select'});['S275','S355','S460','A992'].forEach(v=>steel.add(new Option(v,v)));const sl=E('label',{class:'arch-field'},'درجة الفولاذ');sl.append(steel);p.append(sl);
action('إضافة عمود فولاذي',()=>add('civil-column','Steel Column',{tekla:{part:'BEAM',orientation:'column',profile:profile.input.value,material:steel.value,assembly:'ASSEMBLY-'+(items().length+1)}}));
action('إضافة كمرة فولاذية',()=>add('civil-beam','Steel Beam',{tekla:{part:'BEAM',orientation:'beam',profile:profile.input.value,material:steel.value,assembly:'ASSEMBLY-'+(items().length+1)}}));
action('إضافة صفيحة اتصال',()=>add('civil-footing','Connection Plate',{tekla:{part:'PLATE',thicknessM:N(depth,'السماكة'),material:steel.value,assembly:'CONN-'+(items().length+1)}}));
action('إضافة مجموعة مسامير',()=>add('civil-dimension','Bolt Group',{tekla:{part:'BOLT_ARRAY',boltCount:4,boltDiameterMm:20,material:steel.value}}));
action('تصدير قائمة قص CSV',()=>csv('lova-tekla-cut-list.csv',[['Part','Name','Profile','Steel','Length m','Assembly'],...items().map(o=>[o.civil?.tekla?.part||o.kind,o.name,o.civil?.tekla?.profile||o.civil?.profile,o.civil?.tekla?.material||'',o.civil?.lengthM,o.civil?.tekla?.assembly||''])]));
}else if(programName==='Autodesk InfraWorks'){
const weather=E('select',{class:'arch-select'});[['clear','سماء صافية'],['cloudy','غائم'],['rain','ممطر']].forEach(([v,t])=>weather.add(new Option(t,v)));const wl=E('label',{class:'arch-field'},'حالة البيئة');wl.append(weather);p.append(wl);
action('إنشاء سطح تضاريس',()=>add('civil-grid','Terrain',{infraworks:{feature:'terrain',elevation:N(depth,'منسوب'),environment:weather.value}}));
action('إضافة طريق',()=>add('civil-beam','Road Corridor',{infraworks:{feature:'road',lanes:2,widthM:N(width,'عرض الطريق'),surface:'asphalt',environment:weather.value}}));
action('إضافة جسر',()=>add('civil-slab','Bridge Deck',{infraworks:{feature:'bridge',deckWidthM:N(width,'عرض الجسر'),spanM:N(length,'البحر'),environment:weather.value}}));
action('إضافة مجرى مائي',()=>add('civil-slab','Water Feature',{infraworks:{feature:'water',environment:weather.value}}));
action('إضافة تشجير',()=>add('civil-column','Landscape Tree',{infraworks:{feature:'vegetation',environment:weather.value}}));
action('تصدير مشهد بنية تحتية JSON',()=>json({environment:weather.value,sceneType:'conceptual-infrastructure',renderEngine:'not included'}));
}else if(programName==='Robot Structural Analysis'){
const support=E('select',{class:'arch-select'});[['fixed','Fixed'],['pinned','Pinned'],['free','Free']].forEach(([v,t])=>support.add(new Option(t,v)));const sl=E('label',{class:'arch-field'},'شرط الإسناد');sl.append(support);p.append(sl);
action('إنشاء عقدة نموذجية',()=>add('civil-footing','Node',{robot:{entity:'NODE',support:support.value}}));
action('إضافة عضو رأسي',()=>add('civil-column','Bar Vertical',{robot:{entity:'BAR',orientation:'vertical',support:support.value,section:profile.input.value}}));
action('إضافة عضو أفقي',()=>add('civil-beam','Bar Horizontal',{robot:{entity:'BAR',orientation:'horizontal',support:support.value,section:profile.input.value}}));
action('إضافة حالة تحميل',()=>add('civil-dimension','Load Case',{robot:{entity:'LOAD_CASE',caseName:'LC-'+(items().length+1),loadType:'Dead'}}));
action('تصدير نموذج Robot الوصفي',()=>json({analysisSolver:'not included',model:'nodes-bars-supports-load-cases'}));
}else if(programName==='SAFE'){
action('إضافة بلاطة أساس حصيرية',()=>add('civil-slab','Mat Foundation',{safe:{element:'MAT',thicknessM:N(depth,'السماكة'),concrete:profile.input.value}}));
action('إضافة قاعدة منفردة',()=>add('civil-footing','Spread Footing',{safe:{element:'FOOTING',thicknessM:N(depth,'السماكة'),concrete:profile.input.value}}));
action('إضافة عمود / نقطة تحميل',()=>add('civil-column','Column Load Point',{safe:{element:'COLUMN_LOAD',tributaryWidthM:N(width,'العرض التابع')}}));
action('حساب محيط هندسي توضيحي',()=>{const perimeter=2*(N(length,'الطول')+N(width,'العرض'));add('civil-dimension','Perimeter Check',{safe:{element:'CHECK_PERIMETER',perimeterM:+perimeter.toFixed(3),note:'محيط هندسي فقط، ليس فحص قص ثاقب أو تصميماً كودياً'}});});
action('تصدير جدول البلاطات والقواعد CSV',()=>csv('lova-safe-foundation-schedule.csv',[['Type','Name','Thickness m','Length m','Width m','Note'],...items().filter(o=>o.civil?.safe).map(o=>[o.civil.safe.element,o.name,o.civil.safe.thicknessM,o.civil.lengthM,o.civil.widthM,o.civil.safe.note||'Preliminary geometry'])]));
}
action('تصدير بيانات البرنامج JSON',()=>json());
p.append(status);tools.append(p);
}
window.LOVA_CIVIL_SUITE={mount,programs:['ETABS','SAP2000','AutoCAD Civil 3D','Revit','Tekla Structures','Autodesk InfraWorks','Robot Structural Analysis','SAFE']};
})();
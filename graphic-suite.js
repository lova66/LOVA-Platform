/* LOVA Graphic Studio Suite — seven native design workspaces. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.append(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);};
const note='محرك LOVA مستقل للتصميم ثنائي الأبعاد وإدارة عناصر المشروع. لا يشغّل التطبيق التجاري ولا يفتح ملفاته الأصلية.';
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel graphic-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},note),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز للتصميم.');
const name=F('اسم العنصر','عنصر تصميم'),x=F('X',40,'number'),y=F('Y',40,'number'),w=F('العرض',240,'number'),h=F('الارتفاع',120,'number'),text=F('النص / المحتوى','عنوان جديد');
const color=E('input',{type:'color',value:'#687342'}),cl=E('label',{class:'arch-field'},'لون التعبئة');cl.append(color);
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,x.wrap,y.wrap,w.wrap,h.wrap,text.wrap,cl].forEach(n=>fields.append(n));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>String(o.kind||'').startsWith('graphic-'));
const add=(kind,label,meta={})=>{const X=Number(x.input.value),Y=Number(y.input.value),W=Number(w.input.value),H=Number(h.input.value);if(![X,Y,W,H].every(Number.isFinite)||W<=0||H<=0||W>5000||H>5000)throw Error('تحقق من موضع العنصر وأبعاده (أكبر من صفر وأقل من 5000).');addItems([{x:X,y:Y,w:W,h:H,name:name.input.value||label,color:color.value,kind,graphic:{program:programName,text:text.input.value,fill:color.value,createdBy:'LOVA',...meta}}]);status.textContent='أضيف '+label+' إلى لوحة التصميم.';};
const act=(label,fn)=>p.append(B(label,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>D('lova-graphic-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-GRAPHIC-1',program:programName,artwork:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'design';
const svg=()=>{const body=items().map(o=>{const c=o.color||'#687342',label=esc(o.graphic?.text||o.name||'');if(o.kind==='graphic-circle')return '<ellipse cx="'+(o.x+o.w/2)+'" cy="'+(o.y+o.h/2)+'" rx="'+o.w/2+'" ry="'+o.h/2+'" fill="'+c+'"/>';if(o.kind==='graphic-line')return '<path d="M '+o.x+' '+o.y+' L '+(o.x+o.w)+' '+(o.y+o.h)+'" fill="none" stroke="'+c+'" stroke-width="3"/>';if(o.kind==='graphic-title'||o.kind==='graphic-text')return '<text x="'+o.x+'" y="'+(o.y+24)+'" fill="'+c+'" font-size="'+(o.graphic?.fontSize||22)+'">'+label+'</text>';return '<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'" fill="'+c+'" stroke="#59663c" stroke-width="1"/>';}).join('');D('lova-artwork.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">'+body+'</svg>','image/svg+xml');};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
if(programName==='Adobe Photoshop'){
const blend=E('select',{class:'arch-select'});[['normal','Normal'],['multiply','Multiply'],['screen','Screen'],['overlay','Overlay']].forEach(([v,t])=>blend.add(new Option(t,v)));const l=E('label',{class:'arch-field'},'نمط دمج الطبقة');l.append(blend);p.append(l);
act('إنشاء طبقة خلفية',()=>add('graphic-background','Background Layer',{layerType:'pixel-background',blendMode:blend.value,opacity:100,locked:false}));
act('إضافة طبقة شكل',()=>add('graphic-shape','Shape Layer',{layerType:'shape',blendMode:blend.value,opacity:100}));
act('إضافة طبقة نص',()=>add('graphic-text','Text Layer',{layerType:'text',blendMode:blend.value,fontSize:28}));
act('إضافة دائرة / فرشاة دائرية',()=>add('graphic-circle','Round Brush Mark',{layerType:'raster-mark-placeholder',brush:{shape:'round',diameter:Number(w.input.value),hardness:75},blendMode:blend.value}));
act('تصدير بنية الطبقات JSON',json);
}else if(programName==='Adobe Illustrator'){
const path=F('نقاط المسار','0,0 100,0 100,80 0,80');p.append(path.wrap);
act('إنشاء لوحة Artboard',()=>add('graphic-board','Illustrator Artboard',{artboard:{width:Number(w.input.value),height:Number(h.input.value),units:'px'}}));
act('إنشاء مسار Pen',()=>add('graphic-line','Pen Path',{vector:{tool:'pen',points:path.input.value,closed:false,stroke:color.value}}));
act('إضافة شكل متجهي',()=>add('graphic-shape','Vector Shape',{vector:{type:'rectangle',fill:color.value,stroke:'#263b2d'}}));
act('إضافة دائرة متجهية',()=>add('graphic-circle','Ellipse Path',{vector:{type:'ellipse',fill:color.value}}));
act('تصدير SVG متجهي',svg);
}else if(programName==='Adobe InDesign'){
const pages=F('رقم الصفحة',1,'number'),cols=F('عدد الأعمدة',2,'number'),gutter=F('المسافة بين الأعمدة (px)',24,'number');[pages.wrap,cols.wrap,gutter.wrap].forEach(n=>p.append(n));
act('إنشاء صفحة تخطيط',()=>add('graphic-board','صفحة InDesign',{page:{number:Math.max(1,Number(pages.input.value)||1),width:Number(w.input.value),height:Number(h.input.value),columns:Math.max(1,Number(cols.input.value)||1),gutter:Number(gutter.input.value)||0,master:'A-Master'}}));
act('إضافة إطار نص',()=>add('graphic-text','Text Frame',{frame:{type:'text',columns:Math.max(1,Number(cols.input.value)||1),gutter:Number(gutter.input.value)||0},text:text.input.value}));
act('إضافة صورة مكانية / إطار صورة',()=>add('graphic-shape','Image Frame',{frame:{type:'image-placeholder',fit:'contain',linkStatus:'empty'}}));
act('تصدير قائمة الصفحات والإطارات CSV',()=>{const rows=[['Page/Frame','Name','X','Y','Width','Height','Type'],...items().map(o=>[o.graphic?.page?.number||'',o.name,o.x,o.y,o.w,o.h,o.graphic?.frame?.type||o.kind])];D('lova-indesign-layout.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv');});
}else if(programName==='CorelDRAW'){
const outline=F('سماكة الحد (px)',2,'number');p.append(outline.wrap);
act('إنشاء منحنى Bézier',()=>add('graphic-line','Bezier Curve',{curve:{type:'bezier',nodes:[{x:0,y:0},{x:80,y:30},{x:150,y:0}],closed:false,outlineWidth:Number(outline.input.value)||2}}));
act('إنشاء مستطيل بزوايا',()=>add('graphic-shape','Corel Rectangle',{curve:{type:'rectangle',cornerRadius:12,outlineWidth:Number(outline.input.value)||2}}));
act('إنشاء قطع ناقص',()=>add('graphic-circle','Ellipse',{curve:{type:'ellipse',outlineWidth:Number(outline.input.value)||2}}));
act('إضافة نص فني',()=>add('graphic-title','Artistic Text',{textObject:{kind:'artistic',fontSize:30}}));
act('تصدير SVG',svg);
}else if(programName==='Affinity Designer'){
const persona=E('select',{class:'arch-select'});[['vector','Vector'],['pixel','Pixel'],['export','Export']].forEach(([v,t])=>persona.add(new Option(t,v)));const l=E('label',{class:'arch-field'},'مساحة الأدوات');l.append(persona);p.append(l);
act('إنشاء لوحة عمل',()=>add('graphic-board','Affinity Artboard',{artboard:{persona:persona.value,width:Number(w.input.value),height:Number(h.input.value)}}));
act('إنشاء شكل متجهي',()=>add('graphic-shape','Vector Object',{affinity:{persona:persona.value,objectType:'vector-shape',stroke:color.value}}));
act('إنشاء مسار منحني',()=>add('graphic-line','Curve Object',{affinity:{persona:persona.value,objectType:'curve',nodes:3}}));
act('إنشاء نص فني',()=>add('graphic-text','Artistic Text',{affinity:{persona:persona.value,objectType:'text',fontSize:24}}));
act('تصدير SVG',svg);
}else if(programName==='Figma'){
const component=F('اسم المكوّن','Button');const gap=F('Auto Layout gap (px)',12,'number');p.append(component.wrap,gap.wrap);
act('إنشاء Frame',()=>add('graphic-board','Figma Frame',{figma:{nodeType:'FRAME',layoutMode:'VERTICAL',itemSpacing:Number(gap.input.value)||0,clipsContent:true}}));
act('إنشاء Component',()=>add('graphic-shape','Figma Component',{figma:{nodeType:'COMPONENT',componentName:component.input.value,layoutMode:'HORIZONTAL',itemSpacing:Number(gap.input.value)||0}}));
act('إضافة Text Node',()=>add('graphic-text','Figma Text Node',{figma:{nodeType:'TEXT',characters:text.input.value,fontSize:16}}));
act('إضافة Ellipse Node',()=>add('graphic-circle','Figma Ellipse',{figma:{nodeType:'ELLIPSE',fills:[color.value]}}));
act('إضافة Prototype Link',()=>add('graphic-line','Prototype Connector',{figma:{nodeType:'PROTOTYPE_CONNECTION',trigger:'ON_CLICK',action:'NAVIGATE'}}));
act('تصدير شجرة Nodes JSON',json);
}else if(programName==='Canva'){
const format=E('select',{class:'arch-select'});[['post','منشور 1080×1080'],['story','قصة 1080×1920'],['presentation','عرض 1920×1080'],['poster','ملصق A4']].forEach(([v,t])=>format.add(new Option(t,v)));const l=E('label',{class:'arch-field'},'قالب التصميم');l.append(format);p.append(l);
act('إنشاء تصميم بالقالب',()=>{const dims={post:[1080,1080],story:[1080,1920],presentation:[1920,1080],poster:[794,1123]}[format.value];add('graphic-board','Canva Template',{canva:{template:format.value,width:dims[0],height:dims[1],brandKit:'LOVA olive/beige/orange'}});});
act('إضافة عنوان جاهز',()=>add('graphic-title','Template Heading',{canva:{role:'heading',fontSize:48},textObject:{text:text.input.value}}));
act('إضافة بطاقة / شكل',()=>add('graphic-shape','Template Card',{canva:{role:'content-card',cornerRadius:18}}));
act('إنشاء لوحة ألوان للعلامة',()=>{const palette=[['زيتوني','#687342'],['بيج','#d7c7a5'],['برتقالي','#d47b3d'],['عاجي','#eee7d7'],['أخضر داكن','#263b2d']];addItems(palette.map((v,i)=>({x:40+i*90,y:40,w:72,h:90,name:v[0],color:v[1],kind:'graphic-swatch',graphic:{program:programName,canva:{role:'brand-color',index:i}}})));status.textContent='تم إنشاء لوحة ألوان العلامة.';});
act('تصدير تصميم SVG',svg);
}
act('تصدير بيانات هذا المسار JSON',json);
p.append(status);tools.append(p);
}
window.LOVA_GRAPHIC_SUITE={mount,programs:['Adobe Photoshop','Adobe Illustrator','Adobe InDesign','CorelDRAW','Affinity Designer','Figma','Canva']};
})();
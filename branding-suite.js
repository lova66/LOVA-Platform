/* LOVA Brand Identity Suite — native logo, identity-system and brand-guideline tools. */
(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='text')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v)});l.append(i);return{wrap:l,input:i};};
const D=(n,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:n});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);};
const palette=[['زيتوني','#687342'],['بيج','#d7c7a5'],['برتقالي','#d47b3d'],['عاجي','#eee7d7'],['أخضر داكن','#263b2d']];
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel brand-suite-panel'}),title=E('h3',{},'LOVA · '+programName),desc=E('p',{class:'arch-suite-note'},'محرك هوية بصرية مستقل: عناصر الشعار والهوية والدليل تُحفظ داخل المشروع ويمكن تعديلها وتصديرها.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const brand=F('اسم العلامة','LOVA'),tagline=F('الوصف المختصر','University Projects'),font=F('اسم الخط','IBM Plex Sans Arabic'),color=E('input',{type:'color',value:'#687342'}),cl=E('label',{class:'arch-field'},'لون أساسي');cl.append(color);
const fields=E('div',{class:'interior-engine-fields'});[brand.wrap,tagline.wrap,font.wrap,cl].forEach(x=>fields.append(x));p.append(title,desc,fields);
const items=()=>getItems().filter(o=>String(o.kind||'').startsWith('graphic-'));
const add=(kind,label,meta={})=>{addItems([{x:35+(getItems().length%5)*32,y:40+(getItems().length%4)*28,w:meta.width||250,h:meta.height||110,name:label,color:color.value,kind,graphic:{program:programName,brandName:brand.input.value,tagline:tagline.input.value,font:font.input.value,brand:meta}}]);status.textContent='أضيف '+label+' إلى المشروع.';};
const act=(s,fn)=>p.append(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const paletteItems=()=>addItems(palette.map((v,i)=>({x:35+i*82,y:190,w:68,h:70,name:v[0],color:v[1],kind:'graphic-swatch',graphic:{program:programName,brandName:brand.input.value,brand:{role:'brand-color',token:v[0],hex:v[1],order:i}}})));
const json=()=>D('lova-brand-'+slug(programName)+'.json',JSON.stringify({format:'LOVA-BRAND-1',program:programName,brand:{name:brand.input.value,tagline:tagline.input.value,font:font.input.value,palette},items:items()},null,2));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'identity';
const svg=()=>{const nodes=items().map(o=>o.kind==='graphic-circle'?'<circle cx="'+(o.x+o.w/2)+'" cy="'+(o.y+o.h/2)+'" r="'+Math.min(o.w,o.h)/2+'" fill="'+o.color+'"/>':o.kind==='graphic-title'||o.kind==='graphic-text'?'<text x="'+o.x+'" y="'+(o.y+25)+'" fill="'+o.color+'" font-size="22">'+esc(o.graphic?.brandName||o.name)+'</text>':'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'" fill="'+o.color+'" stroke="#59663c"/>').join('');D('lova-brand-identity.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">'+nodes+'</svg>','image/svg+xml');};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
if(programName==='استوديو الشعارات'){
act('إنشاء شبكة بناء الشعار',()=>add('graphic-board','Logo Construction Grid',{logo:{type:'construction-grid',grid:'modular',safeArea:'1x',baseline:true}}));
act('تكوين رمز الشعار',()=>{add('graphic-circle','Brand Symbol',{logo:{type:'symbol',geometry:'circle',grid:'modular'}});add('graphic-shape','Symbol Geometry',{logo:{type:'symbol-geometry',geometry:'geometric'}});});
act('إضافة اسم العلامة (Wordmark)',()=>add('graphic-title','Wordmark',{logo:{type:'wordmark',text:brand.input.value,font:font.input.value}}));
act('إضافة مساحة الأمان',()=>add('graphic-shape','Logo Clear Space',{logo:{type:'clear-space',marginUnit:'x',margin:1}}));
act('إنشاء لوحة ألوان',paletteItems);
act('تصدير الشعار SVG',svg);
}else if(programName==='نظام الهوية'){
act('بناء لوحة الألوان الكاملة',paletteItems);
act('إضافة بطاقة نظام الخطوط',()=>add('graphic-text','Typography System',{identity:{role:'type-scale',font:font.input.value,scale:['Display','H1','H2','Body','Caption']}}));
act('إنشاء تطبيق بطاقة أعمال',()=>add('graphic-board','Business Card Application',{identity:{application:'business-card',frontBack:true,brandName:brand.input.value}}));
act('إنشاء تطبيق ورق رسمي',()=>add('graphic-board','Letterhead Application',{identity:{application:'letterhead',header:true,footer:true}}));
act('إضافة قواعد الشعار',()=>add('graphic-shape','Logo Usage Rules',{identity:{role:'logo-rules',clearSpace:'1x',minimumSize:'20mm',backgrounds:['light','dark']}}));
act('تصدير نظام الهوية JSON',json);
}else if(programName==='دليل العلامة'){
act('إنشاء غلاف دليل العلامة',()=>add('graphic-board','Brand Guide Cover',{guide:{page:1,section:'cover',brandName:brand.input.value,tagline:tagline.input.value}}));
act('إضافة صفحة الشعار وقواعده',()=>add('graphic-board','Logo Guidelines',{guide:{page:2,section:'logo',clearSpace:'1x',minimumSize:'20mm',variants:['primary','mono','reverse']}}));
act('إضافة صفحة الألوان',()=>{add('graphic-board','Color Standards',{guide:{page:3,section:'colors',palette}});paletteItems();});
act('إضافة صفحة الخطوط',()=>add('graphic-board','Typography Guidelines',{guide:{page:4,section:'typography',font:font.input.value,scale:['Display','Heading','Body','Caption']}}));
act('إضافة صفحة التطبيقات',()=>add('graphic-board','Brand Applications',{guide:{page:5,section:'applications',items:['business-card','letterhead','social-post']}}));
act('تصدير فهرس الدليل CSV',()=>{const rows=[['Page','Section','Title'],...items().filter(o=>o.graphic?.brand?.guide||o.graphic?.guide).map(o=>[o.graphic?.guide?.page||'',o.graphic?.guide?.section||'',o.name])];D('lova-brand-guidelines-index.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv');});
}
act('تصدير بيانات الهوية JSON',json);
p.append(status);tools.append(p);
}
window.LOVA_BRAND_SUITE={mount,programs:['استوديو الشعارات','نظام الهوية','دليل العلامة']};
})();
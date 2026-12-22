(()=>{'use strict';
const E=(t,a={},s='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));if(s)n.textContent=s;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v,t='number')=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:t,value:String(v),step:'any'});l.append(i);return{wrap:l,input:i};};
const N=(f,s)=>{const v=Number(f.input.value);if(!Number.isFinite(v)||v<=0||v>5000)throw Error(s+' يجب أن يكون موجباً وأقل من 5000.');return v;};
const save=(name,data,type='application/json')=>{const u=URL.createObjectURL(new Blob([data],{type})),a=E('a',{href:u,download:name});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);};
function mount({tools,programName,addItems,getItems,getSelectedItem,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel interior-engine'}),h=E('h3',{},'LOVA · '+programName),note=E('p',{class:'arch-suite-note'},'محرك LOVA مستقل لهذا المسار. عناصره تحفظ داخل المشروع وتدعم التراجع والتصدير؛ ليس نسخة حرفية أو مشغلاً لملفات البرنامج التجاري.'),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
const name=F('اسم العنصر','عنصر جديد','text'),w=F('العرض / X',180),d=F('العمق / Y',100),z=F('الارتفاع / Z',280),segments=F('التقسيمات',16),color=E('input',{type:'color',value:'#87936a'}),cl=E('label',{class:'arch-field'},'اللون');cl.append(color);
const fields=E('div',{class:'interior-engine-fields'});[name.wrap,w.wrap,d.wrap,z.wrap,segments.wrap,cl].forEach(x=>fields.append(x));p.append(h,note,fields);
const all=()=>getItems().filter(x=>String(x.kind||'').startsWith('interior-'));
const add=(kind,label,meta={})=>{const W=N(w,'العرض'),D=N(d,'العمق'),H=N(z,'الارتفاع');recordHistory();addItems([{x:35+(getItems().length%5)*28,y:35+(getItems().length%4)*24,w:W,h:D,name:name.input.value||label,color:color.value,kind,interior:{program:programName,width:W,depth:D,height:H,segments:Math.max(1,Math.min(128,+segments.input.value||16)),unit:'cm',...meta}}]);status.textContent='أضيف '+label+' إلى عناصر المشروع.';};
const act=(s,fn)=>p.append(B(s,()=>{try{fn();}catch(e){status.textContent=e.message;}}));
const json=()=>save('lova-'+programName.replace(/[^a-z0-9]+/gi,'-')+'.json',JSON.stringify({format:'LOVA-INTERIOR-1',program:programName,items:all()},null,2));
if(programName==='3ds Max + V-Ray'){
act('إنشاء صندوق Mesh',()=>add('interior-sofa','صندوق ثلاثي الأبعاد',{primitive:'box',renderer:'mesh'}));
act('إنشاء أسطوانة Mesh',()=>add('interior-table','أسطوانة',{primitive:'cylinder',renderer:'mesh'}));
act('إنشاء أرضية المشهد',()=>add('interior-room','أرضية',{primitive:'plane',renderer:'mesh'}));
act('تصدير OBJ',()=>{let v=[],f=[],o=1;all().forEach((x,i)=>{let a=x.x/100,b=x.y/100,c=(x.interior.height||100)/100,sx=x.w/200,sy=x.h/200;[[-sx,-sy,0],[sx,-sy,0],[sx,sy,0],[-sx,sy,0],[-sx,-sy,c],[sx,-sy,c],[sx,sy,c],[-sx,sy,c]].forEach(q=>v.push('v '+(a+q[0])+' '+(b+q[1])+' '+q[2]));[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]].forEach(q=>f.push('f '+q.map(k=>k+o).join(' ')));o+=8;});save('lova-max-scene.obj','# LOVA OBJ\n'+v.join('\n')+'\n'+f.join('\n'),'text/plain');});
}else if(programName==='AutoCAD'){
act('رسم جدار CAD',()=>add('interior-wall','جدار',{cadEntity:'LINE',layer:'A-WALL'}));act('فتحة باب',()=>add('interior-door','باب',{cadEntity:'INSERT',layer:'A-DOOR'}));act('نافذة',()=>add('interior-window','نافذة',{cadEntity:'INSERT',layer:'A-WINDOW'}));act('قياس',()=>add('interior-dimension','قياس',{cadEntity:'DIMENSION',layer:'A-ANNO'}));
act('تصدير DXF R12',()=>{let a=['0','SECTION','2','ENTITIES'];all().forEach(x=>a.push('0','LINE','8',x.interior.layer||'0','10',x.x,'20',x.y,'30','0','11',x.x+x.w,'21',x.y+x.h,'31','0'));a.push('0','ENDSEC','0','EOF');save('lova-interior.dxf',a.join('\n'),'application/dxf');});
}else if(programName==='SketchUp'){
act('إنشاء كتلة Push/Pull',()=>add('interior-room','كتلة',{operation:'push-pull',extrusion:+z.input.value||280}));act('إضافة وجه / سطح',()=>add('interior-material','سطح',{operation:'face'}));act('تجميع مكونات',()=>add('interior-storage','مجموعة',{operation:'group',component:true}));act('تصدير نموذج OBJ',()=>save('lova-sketchup.obj',all().map(x=>'o '+x.name+'\nv '+x.x/100+' '+x.y/100+' 0\nv '+(x.x+x.w)/100+' '+x.y/100+' 0\nv '+(x.x+x.w)/100+' '+(x.y+x.h)/100+' 0\nv '+x.x/100+' '+(x.y+x.h)/100+' 0\nf 1 2 3 4').join('\n'),'text/plain'));
}else if(programName==='Revit'){
const t=E('select',{class:'arch-select'});['IfcSpace','IfcWall','IfcDoor','IfcWindow','IfcFurniture','IfcLightingFixture'].forEach(v=>t.add(new Option(v,v)));const l=E('label',{class:'arch-field'},'تصنيف BIM');l.append(t);p.append(l);
act('إنشاء عنصر مع بيانات BIM',()=>add('interior-room','عنصر BIM',{bimType:t.value,level:'Level 1',phase:'New Construction',mark:'INT-'+(all().length+1)}));
act('تحديث خصائص العنصر المحدد',()=>{const x=getSelectedItem();if(!x){status.textContent='حدد عنصراً أولاً.';return;}recordHistory();x.interior={...(x.interior||{}),bimType:t.value,level:'Level 1',mark:'INT-'+all().length};refresh();status.textContent='تم تحديث بيانات BIM.';});
act('تصدير جدول BIM CSV',()=>{const rows=[['Mark','Name','Category','Width cm','Depth cm','Height cm','Level'],...all().map((x,i)=>[x.interior.mark||'INT-'+i,x.name,x.interior.bimType||'IfcFurniture',x.w,x.h,x.interior.height,x.interior.level||'Level 1'])];save('lova-revit-schedule.csv',rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv');});
}else if(programName==='Blender'){
act('إنشاء Cube Mesh',()=>add('interior-sofa','Cube',{mesh:'cube',vertices:8,faces:6}));act('إنشاء Cylinder Mesh',()=>add('interior-table','Cylinder',{mesh:'cylinder',radialSegments:Math.max(3,+segments.input.value||32)}));act('إنشاء Plane Mesh',()=>add('interior-room','Plane',{mesh:'plane',vertices:4}));act('تصدير Mesh JSON',json);
}else if(programName==='Enscape'){
const q=E('select',{class:'arch-select'});[['draft','مسودة'],['balanced','متوازن'],['high','تفصيلي']].forEach(([v,s])=>q.add(new Option(s,v)));const l=E('label',{class:'arch-field'},'جودة المعاينة');l.append(q);p.append(l);
act('إضافة كاميرا منظور',()=>add('interior-light','كاميرا',{camera:{projection:'perspective',quality:q.value,fov:60}}));act('إضافة ضوء Area',()=>add('interior-light','مصدر ضوء',{light:{type:'area',intensity:800,unit:'lm'}}));act('تصدير إعدادات المعاينة',()=>save('lova-enscape-preview.json',JSON.stringify({renderer:'LOVA Preview',quality:q.value,scene:all()},null,2)));
}else if(programName==='Twinmotion'){
const env=E('select',{class:'arch-select'});[['day','نهاري'],['sunset','غروب'],['night','ليلي']].forEach(([v,s])=>env.add(new Option(s,v)));const l=E('label',{class:'arch-field'},'بيئة المشهد');l.append(env);p.append(l);
act('إضافة خامة PBR',()=>add('interior-material','خامة PBR',{material:{type:'PBR',roughness:.55,metalness:.05,environment:env.value}}));act('إضافة عنصر ديكوري',()=>add('interior-storage','عنصر ديكوري',{assetCategory:'decor',environment:env.value}));act('حفظ إعدادات المشهد',()=>save('lova-twinmotion-scene.json',JSON.stringify({environment:env.value,objects:all()},null,2)));
}else if(programName==='Chief Architect'){
act('إنشاء غرفة وحساب المساحة',()=>add('interior-room','غرفة',{roomAreaM2:+((N(w,'العرض')*N(d,'العمق'))/10000).toFixed(2),roomPerimeterM:+(2*(+w.input.value + +d.input.value)/100).toFixed(2),roomType:'Living'}));act('إضافة جدار',()=>add('interior-wall','جدار',{wallType:'interior',thickness:15}));act('إضافة باب',()=>add('interior-door','باب',{openingWidth:90,openingHeight:210}));act('إضافة نافذة',()=>add('interior-window','نافذة',{openingWidth:120,openingHeight:120,sillHeight:90}));act('تصدير جدول الغرف CSV',()=>{const rows=[['Room','Width cm','Depth cm','Area m2','Perimeter m'],...all().filter(x=>x.kind==='interior-room').map(x=>[x.name,x.w,x.h,(x.w*x.h/10000).toFixed(2),(2*(x.w+x.h)/100).toFixed(2)])];save('lova-chief-rooms.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv');});
}
else {
const type=programName;
act('إنشاء عنصر عمل',()=>add(type==='Sweet Home 3D'?'interior-room':type==='Inkscape'?'interior-vector':type==='GIMP'?'interior-image-layer':type==='Material Maker'?'interior-material':'interior-material',type,{engine:type,operation:'create',color:color.value,material:{baseColor:color.value,roughness:.5,metalness:0}}));
act('إضافة مكوّن / طبقة',()=>add(type==='GIMP'?'interior-image-layer':type==='Inkscape'?'interior-vector':'interior-component','مكوّن جديد',{engine:type,operation:'component',layer:all().length+1,material:{baseColor:color.value,roughness:.5,metalness:0}}));
act('حساب مساحة العنصر',()=>{const W=N(w,'العرض'),D=N(d,'العمق');status.textContent='المساحة: '+(W*D/10000).toFixed(3)+' م² · المحيط: '+(2*(W+D)/100).toFixed(2)+' م';});
act('تصدير قائمة العناصر CSV',()=>{const rows=[['name','kind','width_cm','depth_cm','height_cm','engine'],...all().map(o=>[o.name,o.kind,o.w,o.h,o.interior.height,type])];save('lova-'+type.replace(/[^a-z0-9]+/gi,'-')+'.csv',rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\\n'),'text/csv');});
}act('تصدير عناصر هذا البرنامج JSON',json);p.append(status);tools.append(p);
}
window.LOVA_INTERIOR_SUITE={mount,programs:['3ds Max + V-Ray','AutoCAD','SketchUp','Revit','Blender','Enscape','Twinmotion','Chief Architect']};
})();
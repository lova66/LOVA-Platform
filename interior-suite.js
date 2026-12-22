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
act('إنشاء Cube Mesh',()=>add('interior-sofa','Cube',{mesh:'cube',vertices:8,faces:6}));act('إنشاء Cylinder Mesh',()=>add('interior-table','Cylinder',{mesh:'cylinder',radialSegments:Math.max(3,+segments.input.value||32)}));act('إنشاء Plane Mesh',()=>add('interior-room','Plane',{mesh:'plane',vertices:4}));act('تصدير Mesh OBJ',()=>{const verts=[],faces=[];let offset=1;all().filter(o=>o.interior.mesh||o.interior.primitive).forEach(o=>{const sx=o.w/200,sy=o.h/200,zv=(o.interior.height||o.interior.depth||100)/100,xx=o.x/100,yy=o.y/100;[[-sx,-sy,0],[sx,-sy,0],[sx,sy,0],[-sx,sy,0],[-sx,-sy,zv],[sx,-sy,zv],[sx,sy,zv],[-sx,sy,zv]].forEach(v=>verts.push('v '+(xx+v[0])+' '+(yy+v[1])+' '+v[2]));[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]].forEach(face=>faces.push('f '+face.map(n=>n+offset).join(' ')));offset+=8;});save('lova-interior-mesh.obj','# LOVA interior mesh\\n'+verts.join('\\n')+'\\n'+faces.join('\\n'),'text/plain');});
act('تصدير بيانات Mesh JSON',json);
}else if(programName==='Enscape'){
const q=E('select',{class:'arch-select'});[['draft','مسودة'],['balanced','متوازن'],['high','تفصيلي']].forEach(([v,s])=>q.add(new Option(s,v)));const l=E('label',{class:'arch-field'},'جودة المعاينة');l.append(q);p.append(l);
act('إضافة كاميرا منظور',()=>add('interior-light','كاميرا',{camera:{projection:'perspective',quality:q.value,fov:60}}));act('إضافة ضوء Area',()=>add('interior-light','مصدر ضوء',{light:{type:'area',intensity:800,unit:'lm'}}));act('تصدير إعدادات المعاينة',()=>save('lova-enscape-preview.json',JSON.stringify({renderer:'LOVA Preview',quality:q.value,scene:all()},null,2)));
}else if(programName==='Twinmotion'){
const env=E('select',{class:'arch-select'});[['day','نهاري'],['sunset','غروب'],['night','ليلي']].forEach(([v,s])=>env.add(new Option(s,v)));const l=E('label',{class:'arch-field'},'بيئة المشهد');l.append(env);p.append(l);
act('إضافة خامة PBR',()=>add('interior-material','خامة PBR',{material:{type:'PBR',roughness:.55,metalness:.05,environment:env.value}}));act('إضافة عنصر ديكوري',()=>add('interior-storage','عنصر ديكوري',{assetCategory:'decor',environment:env.value}));act('حفظ إعدادات المشهد',()=>save('lova-twinmotion-scene.json',JSON.stringify({environment:env.value,objects:all()},null,2)));
}else if(programName==='Chief Architect'){
act('إنشاء غرفة وحساب المساحة',()=>add('interior-room','غرفة',{roomAreaM2:+((N(w,'العرض')*N(d,'العمق'))/10000).toFixed(2),roomPerimeterM:+(2*(+w.input.value + +d.input.value)/100).toFixed(2),roomType:'Living'}));act('إضافة جدار',()=>add('interior-wall','جدار',{wallType:'interior',thickness:15}));act('إضافة باب',()=>add('interior-door','باب',{openingWidth:90,openingHeight:210}));act('إضافة نافذة',()=>add('interior-window','نافذة',{openingWidth:120,openingHeight:120,sillHeight:90}));act('تصدير جدول الغرف CSV',()=>{const rows=[['Room','Width cm','Depth cm','Area m2','Perimeter m'],...all().filter(x=>x.kind==='interior-room').map(x=>[x.name,x.w,x.h,(x.w*x.h/10000).toFixed(2),(2*(x.w+x.h)/100).toFixed(2)])];save('lova-chief-rooms.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv');});
}
else if(programName==='FreeCAD'){
act('إنشاء مستطيل بارامتري',()=>{const W=N(w,'العرض'),D=N(d,'العمق');add('interior-sketch-rect','مستطيل CAD',{geometry:'rectangle',areaCm2:W*D,perimeterCm:2*(W+D),constraints:{width:W,depth:D,unit:'cm'}});});
act('إنشاء دائرة بارامترية',()=>{const R=N(w,'نصف القطر');add('interior-sketch-circle','دائرة CAD',{geometry:'circle',radiusCm:R,areaCm2:Math.PI*R*R,perimeterCm:2*Math.PI*R});});
act('تصدير DXF R12',()=>{const out=['0','SECTION','2','ENTITIES'];all().filter(o=>o.kind==='interior-sketch-rect'||o.kind==='interior-sketch-circle').forEach(o=>{if(o.kind==='interior-sketch-circle'){const r=o.interior.radiusCm||o.w/20;out.push('0','CIRCLE','8','INTERIOR-SKETCH','10',String(o.x/10),'20',String(o.y/10),'30','0','40',String(r*10));}else out.push('0','LWPOLYLINE','8','INTERIOR-SKETCH','90','4','70','1','10',String(o.x/10),'20',String(o.y/10),'10',String((o.x+o.w)/10),'20',String(o.y/10),'10',String((o.x+o.w)/10),'20',String((o.y+o.h)/10),'10',String(o.x/10),'20',String((o.y+o.h)/10));});out.push('0','ENDSEC','0','EOF');save('lova-interior-sketch.dxf',out.join('\\n'),'application/dxf');});
act('تصدير قيود الرسم JSON',json);
}else if(programName==='Sweet Home 3D'){
act('إنشاء غرفة بمقاساتها',()=>{const W=N(w,'العرض'),D=N(d,'العمق'),H=N(z,'الارتفاع');add('interior-room','غرفة',{room:{widthCm:W,depthCm:D,heightCm:H,areaM2:W*D/10000,perimeterM:2*(W+D)/100}});});
act('إضافة جدار داخلي',()=>add('interior-wall','جدار داخلي',{wall:{thicknessCm:12,lengthCm:N(w,'الطول'),heightCm:N(z,'الارتفاع')}}));
act('إضافة قطعة أثاث',()=>add('interior-furniture','قطعة أثاث',{furniture:{widthCm:N(w,'العرض'),depthCm:N(d,'العمق'),heightCm:N(z,'الارتفاع'),category:'custom'}}));
act('تصدير جدول الغرف والأثاث CSV',()=>{const rows=[['name','kind','width_cm','depth_cm','height_cm','area_m2'],...all().map(o=>[o.name,o.kind,o.w,o.h,o.interior.height,o.interior.room?.areaM2||''])];save('lova-sweet-home-schedule.csv',rows.map(r=>r.join(',')).join('\\n'),'text/csv');});
}else if(programName==='Inkscape'){
act('إنشاء مستطيل متجهي',()=>add('interior-vector','مستطيل SVG',{vector:{shape:'rect',fill:color.value,width:N(w,'العرض'),height:N(d,'الارتفاع')}}));
act('إنشاء دائرة متجهية',()=>add('interior-vector','دائرة SVG',{vector:{shape:'circle',fill:color.value,radius:N(w,'نصف القطر')}}));
act('تصدير لوحة SVG',()=>{const shapes=all().filter(o=>o.interior.vector).map(o=>{const v=o.interior.vector;return v.shape==='circle'?'<circle cx="'+o.x+'" cy="'+o.y+'" r="'+v.radius+'" fill="'+v.fill+'"/>':'<rect x="'+o.x+'" y="'+o.y+'" width="'+v.width+'" height="'+v.height+'" fill="'+v.fill+'"/>';}).join('');save('lova-interior-vector.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">'+shapes+'</svg>','image/svg+xml');});
}else if(programName==='GIMP'){
act('إنشاء طبقة خلفية',()=>add('interior-image-layer','طبقة خلفية',{layer:{role:'background',opacity:1,blendMode:'normal',fill:color.value}}));
act('إنشاء طبقة شكل',()=>add('interior-image-layer','طبقة شكل',{layer:{role:'shape',opacity:1,blendMode:'normal',fill:color.value,geometry:'rectangle'}}));
act('تغيير شفافية الطبقة المحددة',()=>{const o=getSelectedItem();if(!o||!String(o.kind).startsWith('interior-image-layer'))throw Error('حدد طبقة صور أولاً.');recordHistory();o.interior.layer={...(o.interior.layer||{}),opacity:.5};refresh();status.textContent='تم ضبط شفافية الطبقة إلى 50%.';});
act('تصدير بنية الطبقات JSON',json);
}else if(programName==='Krita'){
const canvas=E('canvas',{width:'900',height:'560','aria-label':'لوحة رسم التصميم الداخلي'});canvas.style.cssText='width:100%;height:auto;max-height:420px;background:#fff;touch-action:none;border:1px solid #d8d9c9';const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);const brush=E('input',{type:'color',value:'#87936a'}),brushSize=F('حجم الفرشاة',8),paintMode=E('select',{class:'arch-select'});[['brush','فرشاة'],['erase','ممحاة']].forEach(([v,t])=>paintMode.add(new Option(t,v)));let drawing=false;const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};canvas.addEventListener('pointerdown',e=>{drawing=true;const q=point(e);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineWidth=Math.max(1,Math.min(80,+brushSize.input.value||8));ctx.lineCap='round';ctx.strokeStyle=paintMode.value==='erase'?'#ffffff':brush.value;});canvas.addEventListener('pointermove',e=>{if(!drawing)return;const q=point(e);ctx.lineTo(q.x,q.y);ctx.stroke();});const stop=()=>drawing=false;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);p.append(paintMode,brush,brushSize.wrap,canvas);
act('حفظ لوحة الرسم داخل المشروع',()=>{recordHistory();addItems([{x:40,y:40,w:450,h:280,name:'Interior Krita artwork',kind:'interior-krita-raster',color:'#ffffff',raster:canvas.toDataURL('image/png'),interior:{program:'Krita',format:'PNG',width:canvas.width,height:canvas.height}}]);refresh();status.textContent='تم حفظ لقطة الرسم داخل المشروع.';});
act('تصدير لوحة PNG',()=>{const a=E('a',{href:canvas.toDataURL('image/png'),download:'lova-interior-artwork.png'});document.body.append(a);a.click();a.remove();});
}else if(programName==='Material Maker'){
act('إنشاء مادة PBR',()=>add('interior-material','مادة PBR',{material:{model:'metallic-roughness',baseColor:color.value,roughness:Math.max(0,Math.min(1,+segments.input.value/100)),metalness:.15,normalScale:1,uvScale:[1,1]}}));
act('إنشاء خامة إجرائية',()=>add('interior-material','خامة إجرائية',{material:{model:'procedural',baseColor:color.value,pattern:'noise',frequency:Math.max(1,+segments.input.value||16),roughness:.7,metalness:0}}));
act('تصدير مكتبة المواد JSON',json);
}else if(programName==='OpenMaterialIO'){
act('إنشاء إعداد لون ACEScg',()=>add('interior-material','إعداد لون',{colorConfig:{space:'ACEScg',display:'sRGB',view:'ACES 1.0 SDR-video',inputColor:color.value}}));
act('إضافة تحويل لون',()=>add('interior-material','تحويل لون',{colorConfig:{from:'sRGB',to:'ACEScg',transform:'display-referred-to-scene-linear',inputColor:color.value}}));
act('تصدير إعدادات إدارة اللون',json);
}else {
const type=programName;
act('إنشاء عنصر عمل',()=>add('interior-component',type,{engine:type,operation:'create',color:color.value}));
act('تصدير عناصر البرنامج JSON',json);
}act('تصدير عناصر هذا البرنامج JSON',json);p.append(status);tools.append(p);
}
window.LOVA_INTERIOR_SUITE={mount,programs:['Blender','FreeCAD','Sweet Home 3D','Inkscape','GIMP','Krita','Material Maker','OpenMaterialIO']};
})();
(()=>{'use strict';
const E=(t,a={},v='')=>{const n=document.createElement(t);Object.entries(a).forEach(([k,x])=>n.setAttribute(k,x));if(v)n.textContent=v;return n;};
const B=(s,f)=>{const b=E('button',{type:'button',class:'engine-action'},s);b.addEventListener('click',f);return b;};
const F=(s,v)=>{const l=E('label',{class:'arch-field'},s),i=E('input',{type:'number',value:String(v),min:'0',step:'any'});l.append(i);return{wrap:l,input:i};};
const save=(n,d,t='application/json')=>{const u=URL.createObjectURL(new Blob([d],{type:t})),a=E('a',{href:u,download:n});document.body.append(a);a.click();a.remove();URL.revokeObjectURL(u);};
function mount({tools,programName,addItems,getItems,recordHistory,refresh}){
const p=E('section',{class:'arch-suite-panel landscape-engine'}),h=E('h3',{},'LOVA · '+programName),desc=E('p',{},'مخطط موقع محلي؛ لا اتصال بخدمات خارجية.'),name=E('input',{type:'text',value:'عنصر موقع'}),x=F('X / شرق',20),y=F('Y / شمال',20),w=F('العرض بالمتر',12),d=F('الطول بالمتر',8),kind=E('select',{class:'arch-select'}),color=E('input',{type:'color',value:'#71834d'}),status=E('p',{class:'arch-suite-status','aria-live':'polite'},'جاهز.');
[['landscape-zone','منطقة خضراء'],['landscape-path','مسار'],['landscape-water','عنصر مائي'],['landscape-tree','شجرة رمزية'],['landscape-building','منشأة'],['landscape-feature','معلم GIS']].forEach(([v,t])=>kind.add(new Option(t,v)));
const all=()=>getItems().filter(o=>String(o.kind||'').startsWith('landscape-'));
p.append(h,desc,name,x.wrap,y.wrap,w.wrap,d.wrap,kind,color);
p.append(B('إضافة عنصر إلى مخطط الموقع',()=>{try{const A=+w.input.value,D=+d.input.value,X=+x.input.value,Y=+y.input.value;if(![A,D,X,Y].every(Number.isFinite)||A<=0||D<=0||A>100000||D>100000)throw Error('أدخل قياسات موجبة وصحيحة.');recordHistory();addItems([{x:X*10,y:Y*10,w:A*10,h:D*10,name:name.value||'عنصر موقع',kind:kind.value,color:color.value,landscape:{unit:'m',x:X,y:Y,width:A,length:D,program:programName}}]);refresh();status.textContent='تمت إضافة العنصر إلى المشروع.';}catch(e){status.textContent=e.message;}}));
p.append(B('حساب المساحة والمحيط',()=>{const A=+w.input.value,D=+d.input.value;status.textContent=A>0&&D>0?'المساحة: '+(A*D).toFixed(2)+' م² · المحيط: '+(2*(A+D)).toFixed(2)+' م':'أدخل قياسات موجبة.';}));
p.append(B('تصدير طبقات GeoJSON',()=>{const features=all().map((o,i)=>({type:'Feature',id:i+1,properties:{name:o.name,kind:o.kind,color:o.color,...o.landscape},geometry:{type:'Polygon',coordinates:[[[o.landscape.x,o.landscape.y],[o.landscape.x+o.landscape.width,o.landscape.y],[o.landscape.x+o.landscape.width,o.landscape.y+o.landscape.length],[o.landscape.x,o.landscape.y+o.landscape.length],[o.landscape.x,o.landscape.y]]]}}));save('lova-landscape.geojson',JSON.stringify({type:'FeatureCollection',name:'LOVA landscape local XY',features},null,2),'application/geo+json');}));
p.append(B('تصدير CSV',()=>{const rows=[['name','kind','x_m','y_m','width_m','length_m','area_m2'],...all().map(o=>[o.name,o.kind,o.landscape.x,o.landscape.y,o.landscape.width,o.landscape.length,o.landscape.width*o.landscape.length])];save('lova-landscape.csv',rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv');}));
p.append(B('تصدير JSON',()=>save('lova-landscape.json',JSON.stringify({format:'LOVA-LANDSCAPE-1',program:programName,coordinateSystem:'LOCAL-XY metres',items:all()},null,2))));
p.append(status);tools.append(p);
}
window.LOVA_LANDSCAPE_SUITE={mount,programs:['QGIS','Blender','FreeCAD','OpenStreetMap tools','GRASS GIS','Inkscape']};
})();
(() => {
  const canvas = document.getElementById('planCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  let items = [], selected = -1, tool = 'select', zoom = 1, pointer = null, dragOffset = null;
  let mode = 'مساعد';
  const colors = ['#7b8956','#c98752','#8a9b9c','#b2a17d','#9b8caa'];
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  };
  const dims = () => ({w:canvas.clientWidth,h:canvas.clientHeight});
  function draw(){
    const {w,h}=dims(); ctx.clearRect(0,0,w,h); ctx.save();
    ctx.translate(w/2,h/2); ctx.scale(zoom,zoom); ctx.translate(-w/2,-h/2);
    items.forEach((it,i)=>{
      ctx.fillStyle = (it.color || colors[i%colors.length]) + '30';
      ctx.strokeStyle = i===selected ? '#d47b3d' : '#59663c';
      ctx.lineWidth = i===selected ? 3 : 2;
      ctx.fillRect(it.x,it.y,it.w,it.h); ctx.strokeRect(it.x,it.y,it.w,it.h);
      ctx.fillStyle='#303728'; ctx.font='12px IBM Plex Sans Arabic, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);
      if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}
    });
    if(pointer && tool==='room' && pointer.current){
      const x=Math.min(pointer.start.x,pointer.current.x),y=Math.min(pointer.start.y,pointer.current.y);
      ctx.setLineDash([5,4]);ctx.strokeStyle='#d47b3d';ctx.strokeRect(x,y,Math.abs(pointer.current.x-pointer.start.x),Math.abs(pointer.current.y-pointer.start.y));ctx.setLineDash([]);
    }
    ctx.restore(); $('elementCount').textContent=items.length;
  }
  function point(e){
    const r=canvas.getBoundingClientRect(), {w,h}=dims();
    return {x:(e.clientX-r.left-w/2)/zoom+w/2,y:(e.clientY-r.top-h/2)/zoom+h/2};
  }
  function hit(p){for(let i=items.length-1;i>=0;i--){const a=items[i];if(p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h)return i;}return -1;}
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=point(e);
    if(tool==='room'){pointer={start:p,current:p};draw();return;}
    const idx=hit(p);
    if(tool==='erase'){if(idx>=0)items.splice(idx,1);selected=-1;draw();return;}
    selected=idx;
    if(idx>=0)dragOffset={x:p.x-items[idx].x,y:p.y-items[idx].y};
    draw();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointer && !(dragOffset && selected>=0 && e.buttons))return;
    const p=point(e);
    if(pointer){pointer.current=p;draw();}
    else if(dragOffset && selected>=0 && e.buttons){items[selected].x=p.x-dragOffset.x;items[selected].y=p.y-dragOffset.y;draw();}
  });
  function endPointer(){
    if(pointer){const x=Math.min(pointer.start.x,pointer.current.x),y=Math.min(pointer.start.y,pointer.current.y);
      const w=Math.abs(pointer.current.x-pointer.start.x),h=Math.abs(pointer.current.y-pointer.start.y);
      if(w>12&&h>12)items.push({x,y,w,h,name:$('roomLabel').value.trim()||'عنصر',color:colors[items.length%colors.length]});
    }
    pointer=null;dragOffset=null;draw();
  }
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
  document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===btn));
    const assistant=btn.dataset.tab==='assistant';
    $('assistantPanel').hidden=!assistant;$('manualPanel').hidden=assistant;
    mode=assistant?'مساعد':'يدوي';$('modeLabel').textContent=mode;
  }));
  document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>{
    tool=btn.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===btn));
    $('canvasMessage').textContent=tool==='room'?'اسحب على الشبكة لرسم عنصر جديد.':tool==='erase'?'المس العنصر لحذفه.':'اختر عنصراً لتحريكه.';
  }));
  $('deleteSelected').onclick=()=>{if(selected>=0){items.splice(selected,1);selected=-1;draw();}};
  $('resetPlan').onclick=()=>{if(confirm('هل تريد مسح عناصر المخطط الحالية؟')){items=[];selected=-1;draw();}};
  $('zoomIn').onclick=()=>{zoom=Math.min(2.2,zoom+.15);draw();};
  $('zoomOut').onclick=()=>{zoom=Math.max(.55,zoom-.15);draw();};
  $('fitView').onclick=()=>{zoom=1;draw();};
  $('newProject').onclick=$('newProjectTop').onclick=()=>{if(items.length&&!confirm('بدء مشروع جديد؟ سيتم استبدال المخطط الحالي.'))return;items=[];selected=-1;$('projectName').value='مشروع جديد';$('projectPrompt').value='';$('saveStatus').textContent='مشروع جديد';draw();};
  $('saveProject').onclick=()=>{
    const data={name:$('projectName').value,items,zoom,savedAt:new Date().toISOString()};
    try{localStorage.setItem('lova-project-v1',JSON.stringify(data));$('saveStatus').textContent='تم الحفظ على هذا الجهاز';}
    catch(e){$('saveStatus').textContent='تعذر الحفظ في المتصفح';}
  };
  function loadSaved(){
    try{const raw=localStorage.getItem('lova-project-v1');if(!raw)return;const d=JSON.parse(raw);if(Array.isArray(d.items)){items=d.items;$('projectName').value=d.name||'مشروعي الأول';zoom=d.zoom||1;}}
    catch(e){/* Ignore invalid local browser data. */}
  }
  function countArabic(text, word){
    const re=new RegExp('(?:'+word.join('|')+')\\s*(\\d{1,2}|واحدة|واحد|اثنتين|اثنان|ثلاث|ثلاثة|اربع|أربع|خمسة|خمس|ست|ستة|سبع|سبعة|ثمان|ثمانية)','i');
    const m=text.match(re);if(!m)return null;
    const nums={'واحدة':1,'واحد':1,'اثنتين':2,'اثنان':2,'ثلاث':3,'ثلاثة':3,'اربع':4,'أربع':4,'خمسة':5,'خمس':5,'ست':6,'ستة':6,'سبع':7,'سبعة':7,'ثمان':8,'ثمانية':8};
    return Number(m[1])||nums[m[1]]||null;
  }
  function deriveRooms(text){
    const rooms=[];
    const bedrooms=countArabic(text,['غرف نوم','غرفة نوم','غرفه نوم'])||(/ثلاث غرف نوم|ثلاثة غرف نوم/.test(text)?3:0);
    const living=countArabic(text,['صالات','صالة','مجلس'])||(/صالة|مجلس/.test(text)?1:0);
    const kitchens=countArabic(text,['مطابخ','مطبخ'])||(/مطبخ/.test(text)?1:0);
    const baths=countArabic(text,['حمامات','حمام'])||(/حمام/.test(text)?1:0);
    for(let i=0;i<Math.min(bedrooms,8);i++)rooms.push('غرفة نوم '+(i+1));
    for(let i=0;i<Math.min(living,3);i++)rooms.push(i?'صالة '+(i+1):'صالة');
    for(let i=0;i<Math.min(kitchens,2);i++)rooms.push('مطبخ');
    for(let i=0;i<Math.min(baths,4);i++)rooms.push('حمام '+(i+1));
    if(/مكتبة/.test(text))rooms.push('مكتبة');
    if(/مختبر/.test(text))rooms.push('مختبر');
    if(/فناء|حديقة/.test(text))rooms.push('فناء');
    if(!rooms.length)rooms.push('مساحة رئيسية','غرفة','خدمات');
    return rooms.slice(0,16);
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  $('generatePlan').onclick=async()=>{
    const text=$('projectPrompt').value.trim();
    if(!text){$('canvasMessage').textContent='اكتب وصف المشروع أولاً.';$('projectPrompt').focus();return;}
    const names=deriveRooms(text), box=$('generation'), steps=$('generationSteps');
    box.hidden=false;steps.innerHTML='';items=[];selected=-1;draw();
    const planSteps=['قراءة الوصف واستخراج العناصر','تحديد توزيع المساحات','إنشاء عناصر المخطط','إكمال المخطط وإتاحته للتعديل'];
    planSteps.forEach(s=>{const li=document.createElement('li');li.textContent=s;steps.appendChild(li);});
    const lis=[...steps.children];$('generatePlan').disabled=true;
    $('canvasMessage').textContent='يتم تكوين العناصر من الوصف الأولي.';
    const {w,h}=dims();const cols=Math.min(4,Math.ceil(Math.sqrt(names.length))), cellW=Math.min(150,(w-90)/cols), cellH=90;
    for(let i=0;i<names.length;i++){
      const col=i%cols,row=Math.floor(i/cols);
      items.push({x:35+col*(cellW+12),y:35+row*(cellH+14),w:cellW,h:cellH,name:names[i],color:colors[i%colors.length]});
      if(i===0)lis[0].classList.add('done');
      if(i===Math.max(1,Math.floor(names.length/3)))lis[1].classList.add('done');
      if(i===Math.max(2,Math.floor(names.length*2/3)))lis[2].classList.add('done');
      $('generationPercent').textContent=Math.round((i+1)/names.length*100)+'%';
      $('progressBar').style.width=((i+1)/names.length*100)+'%';draw();
      await wait(100);
    }
    lis[3].classList.add('done');$('generationTitle').textContent='اكتمل إنشاء المخطط الأولي';
    $('canvasMessage').textContent='يمكنك الانتقال إلى الإنشاء اليدوي لتعديل العناصر.';
    $('generatePlan').disabled=false;
    document.querySelector('[data-tab="manual"]').click();
  };

  const pricingDefaults={rate:130,proMonthly:13,proYearly:105,uniYearly:400};
  let pricing={...pricingDefaults};
  function money(value){
    const usd=Number(value)||0, syp=usd*pricing.rate;
    return '
})();+usd.toLocaleString('en-US',{maximumFractionDigits:2})+' · '+syp.toLocaleString('en-US',{maximumFractionDigits:2})+' ل.س';
  }
  function renderPlans(){
    const grid=$('plansGrid');if(!grid)return;
    const plans=[
      {name:'Free',price:0,period:'مجاني',desc:'للبدء وتجربة مساحة العمل.',featured:false},
      {name:'Pro',price:pricing.proMonthly,period:'شهرياً',yearly:pricing.proYearly,desc:'للاستخدام الفردي والمشاريع الموسعة.',featured:true},
      {name:'University',price:pricing.uniYearly,period:'سنوياً',desc:'للبيئة الجامعية والاستخدام الأكاديمي.',featured:false}
    ];
    grid.innerHTML=plans.map(p=>'<article class="plan-card '+(p.featured?'featured':'')+'"><h3>'+p.name+'</h3><div class="plan-price">'+money(p.price)+'</div><div class="plan-sub">'+p.period+'</div>'+(p.yearly!==undefined?'<p>السعر السنوي: '+money(p.yearly)+'</p>':'<p>'+p.desc+'</p>')+'</article>').join('');
    $('currencyNote').textContent='يعرض السعر بالدولار وبالليرة السورية الجديدة · سعر الصرف الحالي: '+pricing.rate;
  }
  function loadPricing(){
    try{const saved=JSON.parse(localStorage.getItem('lova-pricing-v1')||'null');if(saved&&typeof saved==='object')pricing={...pricingDefaults,...saved};}catch(e){}
    $('rateInput').value=pricing.rate;$('proMonthly').value=pricing.proMonthly;$('proYearly').value=pricing.proYearly;$('uniYearly').value=pricing.uniYearly;
    renderPlans();
  }
  $('ownerToggle').onclick=()=>{$('ownerPanel').hidden=!$('ownerPanel').hidden;if(!$('ownerPanel').hidden){loadPricing();$('ownerPanel').scrollIntoView({behavior:'smooth',block:'start'});}};
  $('ownerClose').onclick=()=>{$('ownerPanel').hidden=true;};
  $('savePricing').onclick=()=>{
    const next={rate:Number($('rateInput').value),proMonthly:Number($('proMonthly').value),proYearly:Number($('proYearly').value),uniYearly:Number($('uniYearly').value)};
    if(Object.values(next).some(v=>!Number.isFinite(v)||v<0)||next.rate<=0){$('pricingStatus').textContent='تحقق من إدخال أرقام صحيحة.';return;}
    pricing=next;
    try{localStorage.setItem('lova-pricing-v1',JSON.stringify(pricing));$('pricingStatus').textContent='تم حفظ الأسعار على هذا الجهاز.';renderPlans();}
    catch(e){$('pricingStatus').textContent='تعذر الحفظ في المتصفح.';}
  };
  $('resetPricing').onclick=()=>{pricing={...pricingDefaults};localStorage.removeItem('lova-pricing-v1');loadPricing();$('pricingStatus').textContent='تمت استعادة القيم الأصلية.';};

  loadSaved();loadPricing();resize();window.addEventListener('resize',resize);
})();
(() => {
  const canvas = document.getElementById('planCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const catalog = Array.isArray(window.LOVA_CATALOG) ? window.LOVA_CATALOG : [];
  function renderWorkbench(specialtyName, programName) {
    const specialty = catalog.find(item => item.name === specialtyName);
    const title = $('workbenchTitle'), description = $('workbenchDescription'), tools = $('workbenchTools'), status = $('workbenchProgramStatus');
    if (!title || !description || !tools) return;
    tools.replaceChildren();
    if (!specialty) {
      title.textContent = 'اختر تخصصاً لفتح مساحة العمل المناسبة';
      description.textContent = 'تُعرض هنا مسارات العمل والأدوات المرتبطة بالتخصص المختار.';
      if (status) { status.hidden = true; status.replaceChildren(); }
      return;
    }
    title.textContent = specialty.name + (programName ? ' · ' + programName : '');
    const program = (specialty.programInfo || []).find(item => item.name === programName);
    const engineContext = specialty && programName && window.LOVA_PROGRAM_ENGINE_REGISTRY ? window.LOVA_PROGRAM_ENGINE_REGISTRY.resolve(specialty.id, programName) : null;
    window.LOVA_ACTIVE_ENGINE_CONTEXT = engineContext;
    description.textContent = 'أدوات LOVA الأصلية لهذا التخصص. اختيار اسم برنامج خارجي لا يعني أن محركه مدمج.';
    if (status) {
      status.hidden = !program;
      status.replaceChildren();
      if (program) {
        const heading = document.createElement('strong'); heading.textContent = program.name + ' — ' + program.status;
        const detail = document.createElement('p'); detail.textContent = program.detail;
        status.append(heading, detail);
      }
    }
    specialty.tools.forEach(name => {
      const chip = document.createElement('span');
      chip.textContent = name;
      tools.appendChild(chip);
    });
    if (specialty.id === 'architecture' && programName === 'OpenSCAD') {
      const panel=document.createElement('section');panel.className='scad-workspace';
      const heading=document.createElement('strong');heading.textContent='محرّك LOVA SCAD-2D · محرر بارامتري محدود';
      const note=document.createElement('p');note.textContent='يدعم square وcircle وpolygon (3–100 نقطة) وtranslate وrotate حول Z وscale وcolor في 2D. لا يدعم CSG difference/intersection أو المجسمات ثلاثية الأبعاد أو ملفات SCAD الأصلية المتوافقة بالكامل.';
      const editor=document.createElement('textarea');editor.id='lovaScadSource';editor.setAttribute('aria-label','شيفرة LOVA SCAD-2D');editor.spellcheck=false;editor.value=window.LOVA_SCAD2D.defaultSource;
      const run=document.createElement('button');run.type='button';run.className='engine-action';run.textContent='تشغيل الشيفرة ورسم النموذج';
      const exportBtn=document.createElement('button');exportBtn.type='button';exportBtn.className='engine-action';exportBtn.textContent='تنزيل الشيفرة .scad';
      const result=document.createElement('p');result.className='scad-result';result.setAttribute('aria-live','polite');result.textContent='جاهز للتشغيل.';
      run.addEventListener('click',()=>{
        try{const generated=window.LOVA_SCAD2D.compile(editor.value);recordHistory();items.push(...generated);selected=items.length-1;draw();result.textContent='نجح التشغيل: '+generated.length+' شكل/أشكال ثنائية الأبعاد.';$('canvasMessage').textContent='تم تنفيذ LOVA SCAD-2D؛ النتائج عناصر قابلة للتحرير في مساحة LOVA.';document.querySelector('[data-tab="manual"]')?.click();}
        catch(error){result.textContent='خطأ: '+error.message;}
      });
      exportBtn.addEventListener('click',()=>downloadFile(fileBase()+'.scad',editor.value,'text/plain;charset=utf-8'));
      panel.append(heading,note,editor,run,exportBtn,result);tools.appendChild(panel);
    }
    if (specialty.id === 'architecture' && programName && programName !== 'OpenSCAD' && window.LOVA_ARCH_SUITE) {
      window.LOVA_ARCH_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,
        tools, programName,
        addItems: batch => { if (!Array.isArray(batch) || !batch.length) return; recordHistory(); items.push(...batch); selected=items.length-1; draw(); $('canvasMessage').textContent='تمت إضافة '+batch.length+' عنصر/عناصر إلى مشروع العمارة.'; },
        getItems: () => items,
        getSelectedItem: () => items[selected] || null,
        recordHistory: () => recordHistory(),
        refresh: () => draw()
      });
    }
    if (specialty.id === 'landscape' && programName && window.LOVA_LANDSCAPE_SUITE) {
      window.LOVA_LANDSCAPE_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر تنسيق الموقع إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'interior' && programName && window.LOVA_INTERIOR_SUITE) {
      window.LOVA_INTERIOR_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر مسار التصميم الداخلي إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'graphic' && programName && window.LOVA_GRAPHIC_SUITE) {
      window.LOVA_GRAPHIC_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر التصميم الغرافيكي إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'civil' && programName && window.LOVA_CIVIL_SUITE) {
      window.LOVA_CIVIL_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الهندسة المدنية والإنشائية إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'architecture') {
      const actions = [
        ['arch-plan','إنشاء مخطط منزل نموذجي'],
        ['arch-room','إضافة مساحة / غرفة'],
        ['arch-wall','إضافة جدار'],
        ['arch-door','إضافة باب'],
        ['arch-window','إضافة نافذة'],
        ['arch-dimension','إضافة قياس'],
        ['arch-site-grid','إضافة شبكة محاور']
      ];
      const note=document.createElement('p');note.className='engine-note';
      note.textContent='محرك LOVA المعماري ثنائي الأبعاد: ينشئ عناصر مخطط قابلة للتحديد والتحريك وتعديل الأبعاد والاسم واللون، مع تصدير SVG وDXF. لا يشغّل ملفات أو محركات AutoCAD / Revit / Blender.';
      tools.appendChild(note);
      actions.forEach(([action,label])=>{
        const button=document.createElement('button');button.type='button';button.className='engine-action';button.textContent=label;
        button.addEventListener('click',()=>executeNativeEngine(action));tools.appendChild(button);
      });
    }
    if (specialty.id === 'webapp' && programName && window.LOVA_WEBAPP_SUITE) {
      window.LOVA_WEBAPP_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر واجهات وتطوير التطبيقات إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'programming' && programName && window.LOVA_PROGRAMMING_SUITE) {
      window.LOVA_PROGRAMMING_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر البرمجة إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'industrial' && programName && window.LOVA_INDUSTRIAL_SUITE) {
      window.LOVA_INDUSTRIAL_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الهندسة الصناعية إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'fashion' && programName && window.LOVA_FASHION_SUITE) {
      window.LOVA_FASHION_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت تصاميم الأزياء والإطلالات إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'arts') {
      const actions = programName === 'لوحة الرسم والتكوين'
        ? [['arts-composition-board','إنشاء لوحة الرسم والتكوين'],['arts-shape','إضافة شكل فني'],['arts-color-area','إضافة مساحة لونية'],['arts-layer','إضافة طبقة'],['arts-note','إضافة ملاحظة']]
        : [['arts-plan-board','إنشاء تخطيط العمل الفني'],['arts-reference','إضافة مرجع بصري'],['arts-focus','تحديد مركز الاهتمام'],['arts-material','إضافة خامة / تقنية'],['arts-note','إضافة ملاحظة']];
      actions.forEach(([action,label]) => {
        const button=document.createElement('button');button.type='button';button.className='engine-action';button.textContent=label;
        button.addEventListener('click',()=>executeNativeEngine(action));tools.appendChild(button);
      });
    }
    if (specialty.id === 'urban') {
      const actions = programName === 'مخطط استعمالات الأراضي'
        ? [['urban-landuse-board','إنشاء مخطط استعمالات الأراضي'],['urban-zone','إضافة منطقة استعمال'],['urban-road','إضافة طريق / محور'],['urban-facility','إضافة مرفق'],['urban-green','إضافة مساحة عامة'],['urban-note','إضافة ملاحظة']]
        : [['urban-neighborhood-board','إنشاء مخطط الحي'],['urban-block','إضافة كتلة عمرانية'],['urban-service','إضافة مرفق خدمة'],['urban-road','إضافة شارع'],['urban-green','إضافة مساحة عامة'],['urban-access','إضافة ملاحظة وصول وخدمات']];
      actions.forEach(([action,label]) => {
        const button=document.createElement('button');button.type='button';button.className='engine-action';button.textContent=label;
        button.addEventListener('click',()=>executeNativeEngine(action));tools.appendChild(button);
      });
    }
    if (specialty.id === 'urban' && programName && window.LOVA_URBAN_SUITE) {
      window.LOVA_URBAN_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر التخطيط العمراني إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'arts' && programName && window.LOVA_ARTS_SUITE) {
      window.LOVA_ARTS_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الرسم والتكوين إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'survey' && programName && window.LOVA_SURVEY_SUITE) {
      window.LOVA_SURVEY_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر المسح وGIS إلى المشروع.';},
        getItems:()=>items,
        updateItem:(previous,next)=>{const index=items.indexOf(previous);if(index<0)return;recordHistory();items[index]=next;selected=index;draw();$('canvasMessage').textContent='تم تحديث سمات عنصر GIS وتسجيل التعديل.';}
      });
    }
    if (specialty.id === 'agriculture' && programName && window.LOVA_AGRICULTURE_SUITE) {
      window.LOVA_AGRICULTURE_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر تخطيط الحقول والري والمحاصيل إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'business' && programName && window.LOVA_BUSINESS_SUITE) {
      window.LOVA_BUSINESS_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت بيانات الأعمال والتسويق إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'education' && programName && window.LOVA_EDUCATION_SUITE) {
      window.LOVA_EDUCATION_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الخطة التعليمية إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'film' && programName && window.LOVA_FILM_SUITE) {
      window.LOVA_FILM_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت بيانات المشاهد والإنتاج إلى المشروع.';},
        getItems:()=>items
      });
    }
    if (specialty.id === 'photo' && programName && window.LOVA_PHOTO_SUITE) {
      window.LOVA_PHOTO_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت خطة التصوير وإطارات القصة إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'furniture' && programName && window.LOVA_FURNITURE_SUITE) {
      window.LOVA_FURNITURE_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت أجزاء الأثاث وقوائم القص إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'product' && programName && window.LOVA_PRODUCT_SUITE) {
      window.LOVA_PRODUCT_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر تصميم المنتج ومواصفاته إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'environment' && programName && window.LOVA_ENVIRONMENT_SUITE) {
      window.LOVA_ENVIRONMENT_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر البيئة والطاقة إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'electrical' && programName && window.LOVA_ELECTRICAL_SUITE) {
      window.LOVA_ELECTRICAL_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الدوائر والأحمال والتوصيلات إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'mechanical' && programName && window.LOVA_MECHANICAL_SUITE) {
      window.LOVA_MECHANICAL_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الرسم والتجميع والحساب الميكانيكي إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'science' && programName && window.LOVA_SCIENCE_SUITE) {
      window.LOVA_SCIENCE_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر التجربة والقياسات والرسم العلمي إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'health' && programName && window.LOVA_HEALTH_SUITE) {
      window.LOVA_HEALTH_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر تخطيط الرعاية والعيادة والتوعية إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (specialty.id === 'branding' && programName && window.LOVA_BRAND_SUITE) {
      window.LOVA_BRAND_SUITE.mount({engines:window.LOVA_ACTIVE_ENGINE_CONTEXT,tools,programName,
        addItems: batch => {if(!Array.isArray(batch)||!batch.length)return;recordHistory();items.push(...batch);selected=items.length-1;draw();$('canvasMessage').textContent='أضيفت عناصر الهوية البصرية إلى المشروع.';},
        getItems:()=>items,getSelectedItem:()=>items[selected]||null,recordHistory:()=>recordHistory(),refresh:()=>draw()
      });
    }
    if (engineContext && window.LOVA_ENGINE_PANEL) window.LOVA_ENGINE_PANEL.mount({tools,context:engineContext,programName});
  }
  function fillPrograms(selectedProgram) {
    const specialty = catalog.find(item => item.name === $('specialtyName').value);
    const select = $('programName');
    select.replaceChildren();
    const first = document.createElement('option');
    first.value = '';
    first.textContent = specialty ? 'اختر مسار العمل' : 'اختر التخصص أولاً';
    select.appendChild(first);
    if (!specialty) { select.disabled = true; renderWorkbench('', ''); return; }
    specialty.programs.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    });
    select.disabled = false;
    if (selectedProgram && !specialty.programs.includes(selectedProgram)) {
      const option = document.createElement('option');
      option.value = selectedProgram;
      option.textContent = selectedProgram + ' · محفوظ سابقاً';
      select.appendChild(option);
    }
    select.value = selectedProgram && [...select.options].some(o => o.value === selectedProgram) ? selectedProgram : specialty.programs[0];
    renderWorkbench(specialty.name, select.value);
  }
  function setSpecialtyAndProgram(specialtyName, programName) {
    const specialtySelect = $('specialtyName');
    if (specialtyName && ![...specialtySelect.options].some(o => o.value === specialtyName)) {
      const option = document.createElement('option');
      option.value = specialtyName;
      option.textContent = specialtyName + ' · محفوظ سابقاً';
      specialtySelect.appendChild(option);
    }
    specialtySelect.value = specialtyName || '';
    fillPrograms(programName || '');
  }
  function initCatalog() {
    const select = $('specialtyName');
    catalog.forEach(item => {
      const option = document.createElement('option');
      option.value = item.name;
      option.textContent = item.name;
      select.appendChild(option);
    });
    select.addEventListener('change', () => fillPrograms(''));
    $('programName').addEventListener('change', () => renderWorkbench(select.value, $('programName').value));
    fillPrograms('');
  }
  let items = [], selected = -1, tool = 'select', zoom = 1, pointer = null, dragOffset = null;
  let mode = 'مساعد';
  let showAxes=false,showGrid=true;
  let undoStack=[],redoStack=[];
  const historyLimit=60;
  const cloneState=()=>JSON.parse(JSON.stringify({items,zoom}));
  function recordHistory(){undoStack.push(cloneState());if(undoStack.length>historyLimit)undoStack.shift();redoStack=[];updateHistoryButtons();}
  function applyHistory(state){items=state.items;zoom=state.zoom;selected=-1;draw();updateHistoryButtons();}
  function updateHistoryButtons(){if($('undoAction'))$('undoAction').disabled=!undoStack.length;if($('redoAction'))$('redoAction').disabled=!redoStack.length;}
  function undo(){if(!undoStack.length)return;redoStack.push(cloneState());applyHistory(undoStack.pop());}
  function redo(){if(!redoStack.length)return;undoStack.push(cloneState());applyHistory(redoStack.pop());}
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
    if(showAxes){ctx.save();ctx.strokeStyle='#9da38b';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.moveTo(w/2,0);ctx.lineTo(w/2,h);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#687342';ctx.font='10px sans-serif';ctx.fillText('X',w-14,h/2-7);ctx.fillText('Y',w/2+8,12);ctx.restore();}
    syncItemProperties();
    items.forEach((it,i)=>{
      if(it.kind==='interior-room'||it.kind==='interior-wall'||it.kind==='interior-sofa'||it.kind==='interior-bed'||it.kind==='interior-table'||it.kind==='interior-storage'||it.kind==='interior-light'||it.kind==='interior-material-board'||it.kind==='interior-material'||it.kind==='interior-sketch-rect'||it.kind==='interior-sketch-circle'||it.kind==='interior-vector'||it.kind==='interior-image-layer'||it.kind==='interior-krita-raster'||it.kind==='interior-furniture'){
        ctx.save();
        const selectedStroke=i===selected?'#d47b3d':'#59663c';
        if((it.kind==='interior-krita-raster'&&it.raster)||(it.kind==='interior-material'&&it.material?.textureData)){const im=new Image();im.onload=()=>ctx.drawImage(im,it.x,it.y,it.w,it.h);im.src=it.raster||it.material.textureData;ctx.strokeStyle=selectedStroke;ctx.strokeRect(it.x,it.y,it.w,it.h);}
        else if(it.kind==='interior-sketch-circle'){ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h/2,Math.abs(it.w/2),Math.abs(it.h/2),0,0,Math.PI*2);ctx.fillStyle=(it.color||'#87936a')+'33';ctx.fill();ctx.strokeStyle=selectedStroke;ctx.stroke();}
        else if(it.kind==='interior-vector'&&it.interior?.vector?.shape==='circle'){ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.max(1,it.interior.vector.radius||it.w/2),0,Math.PI*2);ctx.fillStyle=it.interior.vector.fill||it.color;ctx.fill();ctx.strokeStyle=selectedStroke;ctx.stroke();}
        else if(it.kind==='interior-vector'&&it.interior?.vector?.shape==='line'){ctx.beginPath();ctx.moveTo(it.x,it.y);ctx.lineTo(it.x+it.w,it.y+it.h);ctx.strokeStyle=it.color||'#687342';ctx.stroke();}
        else if(it.kind==='interior-image-layer'){const layer=it.interior?.layer||{},blendModes={normal:'source-over',multiply:'multiply',screen:'screen',overlay:'overlay',darken:'darken',lighten:'lighten'};ctx.fillStyle=layer.fill||it.color||'#eee7d7';ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1;ctx.globalCompositeOperation=blendModes[layer.blendMode]||'source-over';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.strokeStyle=selectedStroke;ctx.strokeRect(it.x,it.y,it.w,it.h);}
        else if(it.kind==='interior-wall'){
          ctx.fillStyle=it.color||'#687342';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeStyle=selectedStroke;ctx.strokeRect(it.x,it.y,it.w,it.h);
        }else if(it.kind==='interior-light'){
          ctx.fillStyle='#f3c76c';ctx.strokeStyle=selectedStroke;ctx.lineWidth=2;ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.max(7,it.w/2),0,Math.PI*2);ctx.fill();ctx.stroke();
          ctx.strokeStyle='#d47b3d';ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y-7);ctx.lineTo(it.x+it.w/2,it.y+it.h+7);ctx.moveTo(it.x-7,it.y+it.h/2);ctx.lineTo(it.x+it.w+7,it.y+it.h/2);ctx.stroke();
        }else{
          ctx.fillStyle=(it.color||'#d7dfc5')+'88';ctx.strokeStyle=selectedStroke;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          if(it.kind==='interior-sofa'){ctx.strokeRect(it.x+8,it.y+8,it.w-16,it.h-16);ctx.beginPath();ctx.moveTo(it.x+it.w/3,it.y+8);ctx.lineTo(it.x+it.w/3,it.y+it.h-8);ctx.moveTo(it.x+it.w*2/3,it.y+8);ctx.lineTo(it.x+it.w*2/3,it.y+it.h-8);ctx.stroke();}
          if(it.kind==='interior-bed'){ctx.fillStyle='#fffdf8';ctx.fillRect(it.x+8,it.y+8,it.w-16,Math.min(38,it.h*.22));ctx.strokeRect(it.x+8,it.y+8,it.w-16,Math.min(38,it.h*.22));}
          if(it.kind==='interior-table'){ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.stroke();}
          if(it.name){ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);}
        }
        if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}
        ctx.restore();return;
      }
      if(it.kind==='graphic-board'||it.kind==='graphic-background'||it.kind==='graphic-title'||it.kind==='graphic-text'||it.kind==='graphic-shape'||it.kind==='graphic-circle'||it.kind==='graphic-line'||it.kind==='graphic-palette'||it.kind==='graphic-swatch'){
        ctx.save();const edge=i===selected?'#d47b3d':'#59663c';
        if(it.kind==='graphic-circle'){
          ctx.fillStyle=it.color||'#c5b98d';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h/2,it.w/2,it.h/2,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        }else if(it.kind==='graphic-line'){
          ctx.strokeStyle=it.color||'#687342';ctx.lineWidth=Math.max(2,it.h);ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.stroke();
        }else if(it.kind==='graphic-swatch'){
          ctx.fillStyle=it.color||'#687342';ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.fillStyle=(it.color==='#eee7d7'||it.color==='#d7c7a5')?'#303728':'#fffdf8';ctx.font='10px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+12);
        }else{
          ctx.fillStyle=it.color||'#eee7d7';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          if(it.kind==='graphic-title'||it.kind==='graphic-text'||it.kind==='graphic-board'||it.kind==='graphic-palette'||it.kind==='graphic-shape'){
            ctx.fillStyle=(it.color==='#263b2d'||it.color==='#d47b3d')?'#fffdf8':'#303728';ctx.font=it.kind==='graphic-title'?'bold 16px IBM Plex Sans Arabic, sans-serif':'12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2,it.w-10);
          }
        }
        if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}
        ctx.restore();return;
      }
      if(it.kind==='civil-grid'||it.kind==='civil-axis'||it.kind==='civil-column'||it.kind==='civil-beam'||it.kind==='civil-slab'||it.kind==='civil-footing'||it.kind==='civil-dimension'||it.kind==='civil-schedule'||it.kind==='civil-schedule-row'||it.kind==='civil-note'){
        ctx.save();const edge=i===selected?'#d47b3d':'#59663c';
        if(it.kind==='civil-grid'){
          ctx.fillStyle='#fffdf8';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+16);
        }else if(it.kind==='civil-axis'){
          ctx.strokeStyle='#9a9b83';ctx.lineWidth=1.4;ctx.setLineDash([5,4]);ctx.beginPath();
          if(it.w<=3){ctx.moveTo(it.x,it.y);ctx.lineTo(it.x,it.y+it.h);}else{ctx.moveTo(it.x,it.y);ctx.lineTo(it.x+it.w,it.y);}
          ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#303728';ctx.font='10px sans-serif';ctx.fillText(it.name,it.x+8,it.y-5);
        }else if(it.kind==='civil-column'){
          ctx.fillStyle=it.color||'#687342';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.stroke();
        }else if(it.kind==='civil-beam'){
          ctx.fillStyle=it.color||'#9a9b83';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.beginPath();ctx.moveTo(it.x+8,it.y+it.h/2);ctx.lineTo(it.x+it.w-8,it.y+it.h/2);ctx.stroke();
        }else if(it.kind==='civil-footing'){
          ctx.fillStyle=it.color||'#c5b98d';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x+it.w*.22,it.y+it.h*.22,it.w*.56,it.h*.56);
        }else if(it.kind==='civil-dimension'){
          ctx.strokeStyle='#9a9b83';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.moveTo(it.x,it.y+it.h/2-7);ctx.lineTo(it.x,it.y+it.h/2+7);ctx.moveTo(it.x+it.w,it.y+it.h/2-7);ctx.lineTo(it.x+it.w,it.y+it.h/2+7);ctx.stroke();
          ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y-5);
        }else{
          ctx.fillStyle=(it.color||'#d7dfc5')+'88';ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          if(it.kind==='civil-slab'){ctx.strokeStyle='#9a9b83';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.stroke();}
          ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);
        }
        if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}
        ctx.restore();return;
      }
      if(it.kind==='scad-square'||it.kind==='scad-circle'||it.kind==='scad-polygon'){
        ctx.save();ctx.fillStyle=(it.color||'#687342')+'33';ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#687342');ctx.lineWidth=2;
        if(it.kind==='scad-circle'){ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h/2,it.w/2,it.h/2,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
        else if(it.kind==='scad-polygon'&&Array.isArray(it.points)){ctx.beginPath();it.points.forEach((p,n)=>n?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}ctx.restore();return;
      }
      if(String(it.kind||'').startsWith('landscape-')){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#71834d');ctx.fillStyle=(it.color||'#71834d')+'33';ctx.lineWidth=2;
        if(it.kind==='landscape-path'){ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.lineWidth=Math.max(3,it.landscape?.width||4);ctx.stroke();}
        else if(it.kind==='landscape-tree'||it.kind==='landscape-vector'){ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.max(4,Math.min(it.w,it.h)/2),0,Math.PI*2);ctx.fill();ctx.stroke();}
        else if(it.kind==='landscape-raster-stats'&&Array.isArray(it.landscape?.values)){const vals=it.landscape.values,cols=it.landscape.columns||1,rows=it.landscape.rows||1,lo=it.landscape.min||0,span=(it.landscape.max-lo)||1,cw=it.w/cols,ch=it.h/rows;vals.forEach((v,n)=>{const t=(v-lo)/span;ctx.fillStyle='rgba(104,131,77,'+(0.15+t*.7)+')';ctx.fillRect(it.x+(n%cols)*cw,it.y+Math.floor(n/cols)*ch,cw,ch);});ctx.strokeRect(it.x,it.y,it.w,it.h);}else if(it.kind==='landscape-feature'&&it.landscape?.geometry){const g=it.landscape.geometry,b=it.landscape.bbox||[0,0,1,1],sx=b[2]-b[0]||1,sy=b[3]-b[1]||1,pt=v=>({x:it.x+(v[0]-b[0])/sx*it.w,y:it.y+it.h-(v[1]-b[1])/sy*it.h}),isPair=v=>Array.isArray(v)&&v.length>=2&&Number.isFinite(+v[0])&&Number.isFinite(+v[1]),closed=['Polygon','MultiPolygon'].includes(g.type);if(g.type==='Point'||g.type==='MultiPoint'){const points=g.type==='Point'?[g.coordinates]:g.coordinates;points.forEach(v=>{const q=pt(v);ctx.beginPath();ctx.arc(q.x,q.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();});}else{ctx.beginPath();const addPaths=(v)=>{if(!Array.isArray(v))return;if(v.length&&isPair(v[0])){const first=pt(v[0]);ctx.moveTo(first.x,first.y);v.slice(1).forEach(p=>{const q=pt(p);ctx.lineTo(q.x,q.y);});if(closed)ctx.closePath();}else v.forEach(addPaths);};addPaths(g.coordinates);ctx.stroke();if(closed)ctx.fill('evenodd');}}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.fillStyle='#303728';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(it.name||it.kind,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='qgis-feature'&&it.qgis?.geometry){ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#3d8290');ctx.fillStyle=(it.color||'#3d8290')+'33';ctx.lineWidth=2;const g=it.qgis.geometry,b=it.qgis.bbox||[0,0,1,1],sx=b[2]-b[0]||1,sy=b[3]-b[1]||1,pt=v=>({x:it.x+(v[0]-b[0])/sx*it.w,y:it.y+it.h-(v[1]-b[1])/sy*it.h}),isPair=v=>Array.isArray(v)&&v.length>=2&&Number.isFinite(+v[0])&&Number.isFinite(+v[1]),closed=['Polygon','MultiPolygon'].includes(g.type);if(g.type==='Point'||g.type==='MultiPoint'){const points=g.type==='Point'?[g.coordinates]:g.coordinates;points.forEach(v=>{const q=pt(v);ctx.beginPath();ctx.arc(q.x,q.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();});}else{ctx.beginPath();const addPaths=v=>{if(!Array.isArray(v))return;if(v.length&&isPair(v[0])){const first=pt(v[0]);ctx.moveTo(first.x,first.y);v.slice(1).forEach(p=>{const q=pt(p);ctx.lineTo(q.x,q.y);});if(closed)ctx.closePath();}else v.forEach(addPaths);};addPaths(g.coordinates);ctx.stroke();if(closed)ctx.fill('evenodd');}ctx.restore();return;}
      if(it.kind==='qgis-feature'||it.kind==='ifc-entity'||it.kind==='inkscape-vector'||it.kind==='krita-raster'){ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#687342');ctx.fillStyle=(it.color||'#687342')+'22';ctx.lineWidth=2;if(it.kind==='krita-raster'&&it.raster){const rasterImage=new Image();rasterImage.onload=()=>ctx.drawImage(rasterImage,it.x,it.y,it.w,it.h);rasterImage.src=it.raster;}else if(it.kind==='inkscape-vector'&&it.vector?.type==='circle'){ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.max(1,it.w/2),0,Math.PI*2);ctx.fill();ctx.stroke();}else if(it.kind==='inkscape-vector'&&it.vector?.type==='line'){ctx.beginPath();ctx.moveTo(it.x,it.y);ctx.lineTo(it.x+it.w,it.y+it.h);ctx.stroke();}else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}ctx.fillStyle='#303728';ctx.font='10px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;}
      if(it.kind==='blender-3d-primitive'){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#687342');ctx.fillStyle=(it.color||'#687342')+'33';ctx.lineWidth=2;
        if(it.sceneKind==='cylinder'){ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h*.18,it.w/2,it.h*.18,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(it.x,it.y+it.h*.18);ctx.lineTo(it.x,it.y+it.h*.82);ctx.moveTo(it.x+it.w,it.y+it.h*.18);ctx.lineTo(it.x+it.w,it.y+it.h*.82);ctx.stroke();ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h*.82,it.w/2,it.h*.18,0,0,Math.PI);ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.beginPath();ctx.moveTo(it.x,it.y);ctx.lineTo(it.x+it.w*.25,it.y-it.h*.2);ctx.lineTo(it.x+it.w*1.25,it.y-it.h*.2);ctx.lineTo(it.x+it.w,it.y);ctx.moveTo(it.x+it.w,it.y);ctx.lineTo(it.x+it.w*1.25,it.y-it.h*.2);ctx.lineTo(it.x+it.w*1.25,it.y+it.h*.8);ctx.lineTo(it.x+it.w,it.y+it.h);ctx.stroke();}
        ctx.restore();return;
      }
      if(['freecad-rect','freecad-circle','freecad-line','freecad-polygon','dxf-circle','dxf-line','dxf-arc'].includes(it.kind)){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#687342');ctx.fillStyle=(it.color||'#687342')+'22';ctx.lineWidth=2;
        if(it.kind==='freecad-circle'||it.kind==='dxf-circle'){ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h/2,Math.abs(it.w/2),Math.abs(it.h/2),0,0,Math.PI*2);ctx.fill();ctx.stroke();}else if(it.kind==='dxf-arc'&&it.dxf){const d=it.dxf;ctx.beginPath();ctx.arc(d.center[0]*10,d.center[1]*10,d.radius*10,-d.startAngle*Math.PI/180,-d.endAngle*Math.PI/180,true);ctx.stroke();}
        else if(it.kind==='freecad-line'||it.kind==='freecad-polygon'){
          const pts=it.cad?.points||[];if(pts.length>1){ctx.beginPath();ctx.moveTo(pts[0][0]*10,pts[0][1]*10);for(let n=1;n<pts.length;n++)ctx.lineTo(pts[n][0]*10,pts[n][1]*10);if(it.kind==='freecad-polygon')ctx.closePath();if(it.kind==='freecad-polygon')ctx.fill();ctx.stroke();}
        }else if(it.kind==='dxf-line'){const s=it.dxf?.start,e=it.dxf?.end;ctx.beginPath();ctx.moveTo(s?s[0]*10:it.x,s?s[1]*10:it.y);ctx.lineTo(e?e[0]*10:it.x+it.w,e?e[1]*10:it.y+it.h);ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.restore();return;
      }
      if(['freecad-rect','freecad-circle','freecad-line','freecad-polygon','dxf-circle','dxf-line','dxf-arc'].includes(it.kind)){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':(it.color||'#687342');ctx.fillStyle=(it.color||'#687342')+'22';ctx.lineWidth=2;
        if(it.kind==='freecad-circle'||it.kind==='dxf-circle'){ctx.beginPath();ctx.ellipse(it.x+it.w/2,it.y+it.h/2,Math.abs(it.w/2),Math.abs(it.h/2),0,0,Math.PI*2);ctx.fill();ctx.stroke();}else if(it.kind==='dxf-arc'&&it.dxf){const d=it.dxf;ctx.beginPath();ctx.arc(d.center[0]*10,d.center[1]*10,d.radius*10,-d.startAngle*Math.PI/180,-d.endAngle*Math.PI/180,true);ctx.stroke();}
        else if(it.kind==='freecad-line'||it.kind==='freecad-polygon'){
          const pts=it.cad?.points||[];if(pts.length>1){ctx.beginPath();ctx.moveTo(pts[0][0]*10,pts[0][1]*10);for(let n=1;n<pts.length;n++)ctx.lineTo(pts[n][0]*10,pts[n][1]*10);if(it.kind==='freecad-polygon')ctx.closePath();if(it.kind==='freecad-polygon')ctx.fill();ctx.stroke();}
        }else if(it.kind==='dxf-line'){const s=it.dxf?.start,e=it.dxf?.end;ctx.beginPath();ctx.moveTo(s?s[0]*10:it.x,s?s[1]*10:it.y);ctx.lineTo(e?e[0]*10:it.x+it.w,e?e[1]*10:it.y+it.h);ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.restore();return;
      }
      if(it.kind==='arch-room'||it.kind==='arch-wall'||it.kind==='arch-door'||it.kind==='arch-window'||it.kind==='arch-dimension'||it.kind==='arch-grid'||it.kind==='arch-note'){
        ctx.save();
        const stroke=i===selected?'#d47b3d':'#59663c';
        if(it.kind==='arch-wall'){
          ctx.fillStyle=it.color||'#687342';ctx.fillRect(it.x,it.y,it.w,it.h);
          ctx.strokeStyle=stroke;ctx.lineWidth=i===selected?3:1;ctx.strokeRect(it.x,it.y,it.w,it.h);
        }else if(it.kind==='arch-door'){
          ctx.strokeStyle='#d47b3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.stroke();
          ctx.strokeStyle='#9a9b83';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(it.x,it.y+it.h/2,it.w,Math.PI,Math.PI*1.5);ctx.stroke();
        }else if(it.kind==='arch-window'){
          ctx.fillStyle='#b8d4d7';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeStyle='#3d8290';ctx.lineWidth=3;ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.stroke();
        }else if(it.kind==='arch-dimension'){
          ctx.strokeStyle='#9a9b83';ctx.fillStyle='#303728';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.moveTo(it.x,it.y+it.h/2-7);ctx.lineTo(it.x,it.y+it.h/2+7);ctx.moveTo(it.x+it.w,it.y+it.h/2-7);ctx.lineTo(it.x+it.w,it.y+it.h/2+7);ctx.stroke();
          ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y-5);
        }else if(it.kind==='arch-grid'){
          ctx.fillStyle='#fffdf8';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.strokeRect(it.x,it.y,it.w,it.h);
          ctx.strokeStyle='#b9b99f';ctx.lineWidth=1;
          for(let n=1;n<4;n++){const x=it.x+it.w*n/4;ctx.beginPath();ctx.moveTo(x,it.y);ctx.lineTo(x,it.y+it.h);ctx.stroke();const y=it.y+it.h*n/4;ctx.beginPath();ctx.moveTo(it.x,y);ctx.lineTo(it.x+it.w,y);ctx.stroke();}
          ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+16);
        }else{
          ctx.fillStyle=(it.color||'#d7dfc5')+'55';ctx.strokeStyle=stroke;ctx.lineWidth=i===selected?3:1.5;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
          if(it.kind==='arch-room'||it.kind==='arch-note'){ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);}
        }
        if(i===selected){ctx.fillStyle='#d47b3d';ctx.fillRect(it.x+it.w-4,it.y+it.h-4,8,8);}
        ctx.restore();return;
      }
      if(it.kind==='industrial-station'||it.kind==='industrial-buffer'||it.kind==='industrial-node'||it.kind==='industrial-decision'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;
        if(it.kind==='industrial-decision'){ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.lineTo(it.x,it.y+it.h/2);ctx.closePath();ctx.fill();ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='industrial-line'||it.kind==='industrial-flow'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,32);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+21);ctx.restore();return;
      }
      if(it.kind==='industrial-link'){
        ctx.save();ctx.strokeStyle=it.color||'#3d8290';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(it.x,it.y+Math.max(2,it.h/2));ctx.lineTo(it.x+it.w,it.y+Math.max(2,it.h/2));ctx.stroke();ctx.fillStyle=it.color||'#3d8290';ctx.beginPath();ctx.arc(it.x,it.y+Math.max(2,it.h/2),4,0,Math.PI*2);ctx.arc(it.x+it.w,it.y+Math.max(2,it.h/2),4,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      if(it.kind==='photo-shot'||it.kind==='photo-frame'||it.kind==='photo-lighting'||it.kind==='photo-note'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='film-scene'||it.kind==='film-shot'||it.kind==='film-location'||it.kind==='film-schedule-row'||it.kind==='film-production-note'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='edu-goal'||it.kind==='edu-unit'||it.kind==='edu-resource'||it.kind==='edu-activity'||it.kind==='edu-lesson-step'||it.kind==='edu-assessment'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='arts-composition-board'||it.kind==='arts-plan-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        const cols=it.kind==='arts-composition-board'?3:2,rows=it.kind==='arts-composition-board'?2:3;ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+40);ctx.lineTo(x,it.y+it.h-8);ctx.stroke();}for(let row=1;row<rows;row++){const y=it.y+34+(it.h-34)*row/rows;ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='arts-shape'||it.kind==='arts-color-area'||it.kind==='arts-layer'||it.kind==='arts-note'||it.kind==='arts-reference'||it.kind==='arts-focus'||it.kind==='arts-material'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='urban-landuse-board'||it.kind==='urban-neighborhood-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;const cols=it.kind==='urban-landuse-board'?3:4,rows=it.kind==='urban-landuse-board'?3:3;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+40);ctx.lineTo(x,it.y+it.h-8);ctx.stroke();}for(let row=1;row<rows;row++){const y=it.y+34+(it.h-34)*row/rows;ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='urban-zone'||it.kind==='urban-road'||it.kind==='urban-facility'||it.kind==='urban-green'||it.kind==='urban-block'||it.kind==='urban-service'||it.kind==='urban-note'||it.kind==='urban-access'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='survey-site-board'||it.kind==='survey-gis-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;ctx.setLineDash([3,4]);for(let gx=1;gx<8;gx++){const x=it.x+it.w*gx/8;ctx.beginPath();ctx.moveTo(x,it.y+40);ctx.lineTo(x,it.y+it.h-8);ctx.stroke();}for(let gy=1;gy<6;gy++){const y=it.y+34+(it.h-34)*gy/6;ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.setLineDash([]);ctx.restore();return;
      }
      if(it.kind==='survey-point'||it.kind==='survey-boundary'||it.kind==='survey-distance'||it.kind==='survey-layer'||it.kind==='survey-feature'||it.kind==='survey-attribute'||it.kind==='survey-note'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;
        if(it.kind==='survey-point'){ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.min(it.w,it.h)*.28,0,Math.PI*2);ctx.fill();ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='biz-model-board'||it.kind==='biz-campaign-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        const cols=it.kind==='biz-model-board'?3:2;ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+44);ctx.lineTo(x,it.y+it.h-10);ctx.stroke();}for(let row=1;row<=(it.kind==='biz-model-board'?2:3);row++){const y=it.y+34+(it.h-34)*row/(it.kind==='biz-model-board'?3:4);ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='biz-model-card'||it.kind==='biz-customer'||it.kind==='biz-value'||it.kind==='biz-channel'||it.kind==='biz-cost'||it.kind==='biz-revenue'||it.kind==='biz-campaign-item'||it.kind==='biz-audience'||it.kind==='biz-message'||it.kind==='biz-metric'||it.kind==='biz-schedule'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='edu-plan-board'||it.kind==='edu-lesson-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        const cols=it.kind==='edu-plan-board'?2:3;ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+44);ctx.lineTo(x,it.y+it.h-10);ctx.stroke();}for(let row=1;row<=(it.kind==='edu-plan-board'?2:1);row++){const y=it.y+34+(it.h-34)*row/(it.kind==='edu-plan-board'?3:2);ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='film-scene-board'||it.kind==='film-schedule-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        const cols=it.kind==='film-scene-board'?3:2;ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+44);ctx.lineTo(x,it.y+it.h-10);ctx.stroke();}for(let row=1;row<=(it.kind==='film-scene-board'?1:3);row++){const y=it.y+34+(it.h-34)*row/(it.kind==='film-scene-board'?2:4);ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='photo-session-board'||it.kind==='photo-storyboard'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        const cols=it.kind==='photo-storyboard'?3:2;ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<cols;col++){const x=it.x+it.w*col/cols;ctx.beginPath();ctx.moveTo(x,it.y+44);ctx.lineTo(x,it.y+it.h-10);ctx.stroke();}for(let row=1;row<=(it.kind==='photo-storyboard'?1:2);row++){const y=it.y+34+(it.h-34)*row/(it.kind==='photo-storyboard'?2:3);ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='fashion-piece'||it.kind==='fashion-swatch'||it.kind==='fashion-look'||it.kind==='fashion-note'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'bb';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='fashion-garment'){
        ctx.save();ctx.fillStyle=(it.color||'#c5b98d')+'99';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(it.x+it.w*.30,it.y+it.h*.08);ctx.lineTo(it.x+it.w*.12,it.y+it.h*.20);ctx.lineTo(it.x+it.w*.22,it.y+it.h*.42);ctx.lineTo(it.x+it.w*.30,it.y+it.h*.34);ctx.lineTo(it.x+it.w*.28,it.y+it.h*.92);ctx.lineTo(it.x+it.w*.72,it.y+it.h*.92);ctx.lineTo(it.x+it.w*.70,it.y+it.h*.34);ctx.lineTo(it.x+it.w*.78,it.y+it.h*.42);ctx.lineTo(it.x+it.w*.88,it.y+it.h*.20);ctx.lineTo(it.x+it.w*.70,it.y+it.h*.08);ctx.quadraticCurveTo(it.x+it.w*.5,it.y+it.h*.20,it.x+it.w*.30,it.y+it.h*.08);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(it.x+it.w*.30,it.y+it.h*.34);ctx.lineTo(it.x+it.w*.70,it.y+it.h*.34);ctx.stroke();ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+16);ctx.restore();return;
      }
      if(it.kind==='fashion-board'||it.kind==='fashion-collection'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);ctx.strokeStyle='#c5b98d';ctx.lineWidth=1;for(let col=1;col<=3;col++){const x=it.x+it.w*col/4;ctx.beginPath();ctx.moveTo(x,it.y+44);ctx.lineTo(x,it.y+it.h-10);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='furniture-panel'||it.kind==='furniture-dimension'||it.kind==='furniture-cut-part'||it.kind==='furniture-assembly-note'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='furniture-board'||it.kind==='furniture-cutlist'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);
        ctx.strokeStyle='#a6aa91';ctx.lineWidth=1;for(let row=1;row<=3;row++){const y=it.y+34+(it.h-34)*row/4;ctx.beginPath();ctx.moveTo(it.x+8,y);ctx.lineTo(it.x+it.w-8,y);ctx.stroke();}ctx.restore();return;
      }
      if(it.kind==='product-component'||it.kind==='product-dimension'||it.kind==='product-material'||it.kind==='product-property'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='product-board'||it.kind==='product-spec-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,32);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+21);ctx.restore();return;
      }
      if(it.kind==='environment-zone'||it.kind==='environment-impact'||it.kind==='environment-mitigation'||it.kind==='energy-source'||it.kind==='energy-load'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'aa';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;
        if(it.kind==='environment-impact'){ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.lineTo(it.x,it.y+it.h/2);ctx.closePath();ctx.fill();ctx.stroke();}
        else{ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);}
        ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='environment-board'||it.kind==='energy-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,32);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+21);ctx.restore();return;
      }
      if(it.kind==='electrical-symbol'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'99';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='electrical-wire'){
        ctx.save();ctx.strokeStyle=it.color||'#3d8290';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(it.x,it.y+it.h/2);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.stroke();ctx.fillStyle=it.color||'#3d8290';ctx.beginPath();ctx.arc(it.x,it.y+it.h/2,5,0,Math.PI*2);ctx.arc(it.x+it.w,it.y+it.h/2,5,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      if(it.kind==='electrical-load-board'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,34);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+22);ctx.fillStyle='#59663c';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='right';ctx.fillText('الدائرة',it.x+it.w-12,it.y+58);ctx.fillText('الحمل',it.x+it.w-12,it.y+84);ctx.fillText('القيمة / الوحدة',it.x+it.w-12,it.y+110);ctx.restore();return;
      }
      if(it.kind==='electrical-load-row'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'99';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='electrical-wiring'){
        ctx.save();ctx.fillStyle='#eee7d7';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#59663c';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+24);ctx.restore();return;
      }
      if(it.kind==='mechanical-part'){
        ctx.save();ctx.fillStyle=(it.color||'#c5b98d')+'55';ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.strokeStyle='#59663c';ctx.beginPath();ctx.moveTo(it.x+it.w*.18,it.y+it.h*.5);ctx.lineTo(it.x+it.w*.82,it.y+it.h*.5);ctx.stroke();ctx.beginPath();ctx.arc(it.x+it.w*.5,it.y+it.h*.5,Math.min(it.w,it.h)*.22,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+16);ctx.restore();return;
      }
      if(it.kind==='mechanical-assembly'){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':'#59663c';ctx.lineWidth=2;ctx.strokeRect(it.x,it.y,it.w,it.h);const cy=it.y+it.h*.5;ctx.fillStyle=(it.color||'#c5b98d')+'88';ctx.fillRect(it.x+it.w*.08,cy-18,it.w*.22,36);ctx.fillRect(it.x+it.w*.39,cy-27,it.w*.22,54);ctx.fillRect(it.x+it.w*.70,cy-18,it.w*.22,36);ctx.strokeStyle='#d47b3d';ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(it.x+it.w*.30,cy);ctx.lineTo(it.x+it.w*.39,cy);ctx.moveTo(it.x+it.w*.61,cy);ctx.lineTo(it.x+it.w*.70,cy);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText('A',it.x+it.w*.19,cy+4);ctx.fillText('B',it.x+it.w*.50,cy+4);ctx.fillText('C',it.x+it.w*.81,cy+4);ctx.fillText(it.name,it.x+it.w/2,it.y+it.h-8);ctx.restore();return;
      }
      if(it.kind==='mechanical-note'){
        ctx.save();ctx.fillStyle='#eee7d7';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,32);ctx.fillStyle='#fff';ctx.font='bold 12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+21);ctx.fillStyle='#59663c';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='right';ctx.fillText('المدخلات: —',it.x+it.w-12,it.y+58);ctx.fillText('العلاقة: —',it.x+it.w-12,it.y+84);ctx.fillText('النتيجة الموثقة: —',it.x+it.w-12,it.y+110);ctx.restore();return;
      }
      if(it.kind==='science-step'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'88';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='science-table'){
        ctx.save();ctx.fillStyle='#f4efe3';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x,it.y,it.w,30);ctx.strokeStyle='#a6aa91';ctx.lineWidth=1;for(let n=1;n<4;n++){const y=it.y+30+(it.h-30)*n/4;ctx.beginPath();ctx.moveTo(it.x,y);ctx.lineTo(it.x+it.w,y);ctx.stroke();}for(let n=1;n<3;n++){const x=it.x+it.w*n/3;ctx.beginPath();ctx.moveTo(x,it.y);ctx.lineTo(x,it.y+it.h);ctx.stroke();}ctx.fillStyle='#fff';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText('العينة',it.x+it.w/6,it.y+20);ctx.fillText('المتغير',it.x+it.w/2,it.y+20);ctx.fillText('القياس',it.x+it.w*5/6,it.y+20);ctx.restore();return;
      }
      if(it.kind==='science-plot'){
        ctx.save();ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.strokeStyle='#59663c';ctx.beginPath();ctx.moveTo(it.x+32,it.y+it.h-28);ctx.lineTo(it.x+it.w-12,it.y+it.h-28);ctx.moveTo(it.x+32,it.y+it.h-28);ctx.lineTo(it.x+32,it.y+14);ctx.stroke();ctx.strokeStyle='#3d8290';ctx.lineWidth=2;ctx.beginPath();for(let n=0;n<5;n++){const px=it.x+48+n*(it.w-76)/4,py=it.y+it.h-42-(n*n/(16))*(it.h-72);if(n===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.stroke();ctx.fillStyle='#d47b3d';for(let n=0;n<5;n++){const px=it.x+48+n*(it.w-76)/4,py=it.y+it.h-42-(n*n/16)*(it.h-72);ctx.beginPath();ctx.arc(px,py,4,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#303728';ctx.font='11px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h-8);ctx.restore();return;
      }
      if(it.kind==='science-plot-point'){
        ctx.save();ctx.fillStyle=it.color||'#d47b3d';ctx.strokeStyle=i===selected?'#263b2d':'#687342';ctx.lineWidth=2;ctx.beginPath();ctx.arc(it.x+it.w/2,it.y+it.h/2,Math.max(5,Math.min(it.w,it.h)/2),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#303728';ctx.font='10px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+12);ctx.restore();return;
      }
      if(it.kind==='health-room'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'66';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.strokeStyle='#d47b3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(it.x+it.w/2-7,it.y+it.h/2);ctx.lineTo(it.x+it.w/2+7,it.y+it.h/2);ctx.moveTo(it.x+it.w/2,it.y+it.h/2-7);ctx.lineTo(it.x+it.w/2,it.y+it.h/2+7);ctx.stroke();ctx.restore();return;
      }
      if(it.kind==='health-flow'){
        ctx.save();ctx.strokeStyle=it.color||'#687342';ctx.lineWidth=2;ctx.fillStyle=(it.color||'#687342')+'22';ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.beginPath();ctx.moveTo(it.x+it.w/2,it.y+it.h);ctx.lineTo(it.x+it.w/2,it.y+it.h+24);ctx.stroke();ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='health-poster'){
        ctx.save();ctx.fillStyle='#eee7d7';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle=it.color||'#687342';ctx.fillRect(it.x+12,it.y+12,it.w-24,34);ctx.fillStyle='#fff';ctx.font='bold 13px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+29);ctx.fillStyle='#9a9b83';for(let n=0;n<3;n++)ctx.fillRect(it.x+18,it.y+62+n*34,it.w-36,18);ctx.restore();return;
      }
      if(it.kind==='health-care-step'||it.kind==='health-decision'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'44';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.beginPath();if(it.kind==='health-decision'){ctx.moveTo(it.x+it.w/2,it.y);ctx.lineTo(it.x+it.w,it.y+it.h/2);ctx.lineTo(it.x+it.w/2,it.y+it.h);ctx.lineTo(it.x,it.y+it.h/2);ctx.closePath();}else{ctx.roundRect(it.x,it.y,it.w,it.h,12);}ctx.fill();ctx.stroke();ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='health-service-zone'){
        ctx.save();ctx.fillStyle=(it.color||'#d47b3d')+'22';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.setLineDash([7,4]);ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.setLineDash([]);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='health-awareness-board'){
        ctx.save();ctx.fillStyle='#eee7d7';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#687342';ctx.fillRect(it.x+12,it.y+12,it.w-24,42);ctx.fillStyle='#fff';ctx.font='bold 15px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+39);ctx.fillStyle='#d7dfc5';ctx.fillRect(it.x+18,it.y+68,it.w-36,Math.max(24,it.h-88));ctx.restore();return;
      }
      if(it.kind==='health-poster-title'){
        ctx.save();ctx.fillStyle=it.color||'#687342';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#fff';ctx.font='bold 15px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='health-message'){
        ctx.save();ctx.fillStyle=(it.color||'#d7dfc5')+'88';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='ag-field'){
        ctx.save();ctx.fillStyle='#8b9b62'+'22';ctx.strokeStyle=i===selected?'#d47b3d':'#687342';ctx.lineWidth=2;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.setLineDash([6,4]);ctx.strokeStyle='#9a9b83';ctx.strokeRect(it.x+it.w*.08,it.y+it.h*.08,it.w*.84,it.h*.84);ctx.setLineDash([]);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h/2);ctx.restore();return;
      }
      if(it.kind==='ag-irrigation'){
        ctx.save();ctx.strokeStyle=it.color||'#3d8290';ctx.lineWidth=3;ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(it.x+it.w*.08,it.y+it.h*.18);ctx.lineTo(it.x+it.w*.92,it.y+it.h*.18);for(let n=1;n<=4;n++){const x=it.x+it.w*(.18+n*.14);ctx.moveTo(x,it.y+it.h*.18);ctx.lineTo(x,it.y+it.h*.88);}ctx.stroke();ctx.fillStyle='#3d8290';for(let n=1;n<=4;n++){const x=it.x+it.w*(.18+n*.14);ctx.beginPath();ctx.arc(x,it.y+it.h*.52,4,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+14);ctx.restore();return;
      }
      if(it.kind==='ag-crops'){
        ctx.save();ctx.strokeStyle=it.color||'#687342';ctx.lineWidth=2;for(let n=0;n<6;n++){const y=it.y+it.h*(.12+n*.14);ctx.beginPath();ctx.moveTo(it.x+it.w*.08,y);ctx.lineTo(it.x+it.w*.92,y);ctx.stroke();for(let k=0;k<7;k++){const x=it.x+it.w*(.12+k*.12);ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fillStyle='#8b9b62';ctx.fill();}}ctx.strokeStyle=i===selected?'#d47b3d':'#9a9b83';ctx.strokeRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#303728';ctx.font='12px IBM Plex Sans Arabic, sans-serif';ctx.textAlign='center';ctx.fillText(it.name,it.x+it.w/2,it.y+it.h+14);ctx.restore();return;
      }
      if(it.kind==='ui-flow-link'){
        ctx.save();ctx.strokeStyle=it.color||'#d47b3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(it.x,it.y);ctx.lineTo(it.w,it.h);ctx.stroke();ctx.fillStyle=it.color||'#d47b3d';ctx.beginPath();ctx.arc(it.w,it.h,4,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      if(it.kind==='cad-core-entity'&&it.cad&&it.cad.entity){
        const e=it.cad.entity,s=Number(it.cad.scale)||10,box=window.LOVA_CAD_CORE.bounds(e),dx=it.x-box.minX*s,dy=it.y-box.minY*s,stroke=i===selected?'#d47b3d':(it.color||e.color||'#3F4A22'),px=p=>p.x*s+dx,py=p=>p.y*s+dy;
        ctx.save();ctx.strokeStyle=stroke;ctx.fillStyle=(it.color||e.color||'#3F4A22')+'22';ctx.lineWidth=i===selected?3:2;ctx.beginPath();
        if(e.type==='line'){ctx.moveTo(px(e.start),py(e.start));ctx.lineTo(px(e.end),py(e.end));}
        else if(e.type==='circle'){ctx.arc(px(e.center),py(e.center),e.radius*s,0,Math.PI*2);ctx.fill();}
        else if(e.type==='arc'){ctx.arc(px(e.center),py(e.center),e.radius*s,e.startAngle*Math.PI/180,e.endAngle*Math.PI/180,false);}
        else if(e.type==='polyline'){e.points.forEach((p,n)=>{if(n===0)ctx.moveTo(px(p),py(p));else ctx.lineTo(px(p),py(p));});if(e.closed){ctx.closePath();ctx.fill();}}
        ctx.stroke();ctx.restore();return;
      }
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
  function executeNativeEngine(action){
    const palette=['#687342','#d47b3d','#eee7d7','#263b2d','#9a9b83'];
    const add=(x,y,w,h,name,color,kind='brand')=>({x,y,w,h,name,color,kind});
    const startX=30+(items.length%3)*18,startY=30+(items.length%4)*16;
    let batch=[];
    if(action==='interior-plan'){
      batch=[
        add(startX,startY,520,360,'المخطط الداخلي · مساحة 13 × 9 م','#eee7d7','interior-room'),
        add(startX,startY,520,12,'جدار شمالي','#687342','interior-wall'),
        add(startX,startY+348,520,12,'جدار جنوبي','#687342','interior-wall'),
        add(startX,startY,12,360,'جدار غربي','#687342','interior-wall'),
        add(startX+508,startY,12,360,'جدار شرقي','#687342','interior-wall'),
        add(startX+310,startY+12,10,336,'فاصل منطقة النوم','#687342','interior-wall'),
        add(startX+12,startY+215,298,10,'فاصل المعيشة والخدمات','#687342','interior-wall'),
        add(startX+42,startY+55,180,80,'أريكة رئيسية · 3 مقاعد','#d7dfc5','interior-sofa'),
        add(startX+110,startY+150,100,45,'طاولة وسط','#c5b98d','interior-table'),
        add(startX+350,startY+60,125,180,'سرير مزدوج','#e7d6bd','interior-bed'),
        add(startX+30,startY+245,115,70,'وحدة تخزين','#9a9b83','interior-storage'),
        add(startX+190,startY+260,60,60,'طاولة طعام','#d7dfc5','interior-table'),
        add(startX+260,startY+55,18,18,'إضاءة سقفية 01','#d47b3d','interior-light'),
        add(startX+430,startY+275,18,18,'إضاءة سقفية 02','#d47b3d','interior-light')
      ];
    }else if(action==='interior-sofa'){
      batch=[add(startX,startY,190,78,'أريكة · 3 مقاعد','#d7dfc5','interior-sofa')];
    }else if(action==='interior-bed'){
      batch=[add(startX,startY,130,190,'سرير مزدوج','#e7d6bd','interior-bed')];
    }else if(action==='interior-table'){
      batch=[add(startX,startY,110,70,'طاولة / سطح عمل','#c5b98d','interior-table')];
    }else if(action==='interior-storage'){
      batch=[add(startX,startY,150,55,'وحدة تخزين','#9a9b83','interior-storage')];
    }else if(action==='interior-light'){
      batch=[add(startX,startY,22,22,'نقطة إضاءة','#d47b3d','interior-light')];
    }else if(action==='interior-material-board'){
      batch=[
        add(startX,startY,360,190,'لوحة المواد والألوان','#eee7d7','interior-material-board'),
        add(startX+16,startY+48,58,92,'خشب طبيعي','#c5b98d','interior-material'),
        add(startX+88,startY+48,58,92,'حجر فاتح','#d8d2c4','interior-material'),
        add(startX+160,startY+48,58,92,'قماش زيتي','#687342','interior-material'),
        add(startX+232,startY+48,58,92,'معدن دافئ','#d47b3d','interior-material'),
        add(startX+304,startY+48,40,92,'زجاج','#b8d4d7','interior-material')
      ];
    }else if(action==='graphic-poster'){
      batch=[
        add(startX,startY,420,300,'لوحة تصميم تحريرية · LOVA','#eee7d7','graphic-board'),
        add(startX+28,startY+28,364,244,'خلفية اللوحة','#f7f2e7','graphic-background'),
        add(startX+54,startY+52,300,64,'عنوان رئيسي · اكتب عنوانك','#263b2d','graphic-title'),
        add(startX+56,startY+132,185,72,'نص تمهيدي قابل للتحرير','#d7dfc5','graphic-text'),
        add(startX+278,startY+132,80,80,'عنصر بصري','#d47b3d','graphic-shape'),
        add(startX+56,startY+226,300,3,'فاصل سفلي','#687342','graphic-line')
      ];
    }else if(action==='graphic-title'){
      batch=[add(startX,startY,300,64,'عنوان جديد · اكتب النص','#263b2d','graphic-title')];
    }else if(action==='graphic-text'){
      batch=[add(startX,startY,220,90,'كتلة نصية · اكتب المحتوى','#d7dfc5','graphic-text')];
    }else if(action==='graphic-shape'){
      batch=[add(startX,startY,130,100,'شكل هندسي','#d47b3d','graphic-shape')];
    }else if(action==='graphic-circle'){
      batch=[add(startX,startY,110,110,'دائرة','#c5b98d','graphic-circle')];
    }else if(action==='graphic-line'){
      batch=[add(startX,startY,220,4,'خط تصميمي','#687342','graphic-line')];
    }else if(action==='graphic-palette'){
      batch=[
        add(startX,startY,330,150,'لوحة ألوان','#eee7d7','graphic-palette'),
        add(startX+16,startY+48,52,72,'زيتوني','#687342','graphic-swatch'),
        add(startX+78,startY+48,52,72,'بيج','#d7c7a5','graphic-swatch'),
        add(startX+140,startY+48,52,72,'برتقالي','#d47b3d','graphic-swatch'),
        add(startX+202,startY+48,52,72,'عاجي','#eee7d7','graphic-swatch'),
        add(startX+264,startY+48,52,72,'أخضر داكن','#263b2d','graphic-swatch')
      ];
    }else if(action==='civil-plan'){
      batch=[
        add(startX,startY,420,300,'لوحة المحاور الإنشائية · تخطيط أولي','#fffdf8','civil-grid'),
        add(startX+105,startY+12,2,276,'محور A','#9a9b83','civil-axis'),
        add(startX+210,startY+12,2,276,'محور B','#9a9b83','civil-axis'),
        add(startX+315,startY+12,2,276,'محور C','#9a9b83','civil-axis'),
        add(startX+12,startY+75,396,2,'محور 1','#9a9b83','civil-axis'),
        add(startX+12,startY+150,396,2,'محور 2','#9a9b83','civil-axis'),
        add(startX+12,startY+225,396,2,'محور 3','#9a9b83','civil-axis'),
        add(startX+92,startY+62,26,26,'عمود A1','#687342','civil-column'),
        add(startX+197,startY+62,26,26,'عمود B1','#687342','civil-column'),
        add(startX+302,startY+62,26,26,'عمود C1','#687342','civil-column'),
        add(startX+92,startY+137,26,26,'عمود A2','#687342','civil-column'),
        add(startX+197,startY+137,26,26,'عمود B2','#687342','civil-column'),
        add(startX+302,startY+137,26,26,'عمود C2','#687342','civil-column'),
        add(startX+92,startY+212,26,26,'عمود A3','#687342','civil-column'),
        add(startX+197,startY+212,26,26,'عمود B3','#687342','civil-column'),
        add(startX+302,startY+212,26,26,'عمود C3','#687342','civil-column'),
        add(startX+12,startY+286,240,20,'المسافات والمحاور تخطيطية وليست قيماً تنفيذية','#d7dfc5','civil-note')
      ];
    }else if(action==='civil-column'){
      batch=[add(startX,startY,30,30,'عمود خرساني C1 · مقطع توضيحي','#687342','civil-column')];
    }else if(action==='civil-beam'){
      batch=[add(startX,startY,240,16,'كمرة B1 · مقطع تخطيطي','#9a9b83','civil-beam')];
    }else if(action==='civil-slab'){
      batch=[add(startX,startY,220,150,'بلاطة S1 · حدود تخطيطية','#d7dfc5','civil-slab')];
    }else if(action==='civil-footing'){
      batch=[add(startX,startY,100,100,'قاعدة منفردة F1','#c5b98d','civil-footing')];
    }else if(action==='civil-dimension'){
      batch=[add(startX,startY,220,26,'قياس توضيحي · 6.00 م','#9a9b83','civil-dimension')];
    }else if(action==='civil-schedule'){
      const counts={
        columns:items.filter(it=>it.kind==='civil-column').length,
        beams:items.filter(it=>it.kind==='civil-beam').length,
        slabs:items.filter(it=>it.kind==='civil-slab').length,
        footings:items.filter(it=>it.kind==='civil-footing').length
      };
      batch=[
        add(startX,startY,390,220,'جدول العناصر الإنشائية الأولي','#eee7d7','civil-schedule'),
        add(startX+12,startY+42,366,30,'النوع · الرمز · العدد · الملاحظة','#d7dfc5','civil-schedule-row'),
        add(startX+12,startY+78,366,26,'الأعمدة · C · '+counts.columns+' · عناصر مرسومة','#fffdf8','civil-schedule-row'),
        add(startX+12,startY+110,366,26,'الكمرات · B · '+counts.beams+' · عناصر مرسومة','#fffdf8','civil-schedule-row'),
        add(startX+12,startY+142,366,26,'البلاطات · S · '+counts.slabs+' · عناصر مرسومة','#fffdf8','civil-schedule-row'),
        add(startX+12,startY+174,366,26,'القواعد · F · '+counts.footings+' · عناصر مرسومة','#fffdf8','civil-schedule-row')
      ];
    }else if(action==='arch-plan'){
      batch=[
        add(startX,startY,560,390,'حدود المخطط · 14 × 10 م','#eee7d7','arch-room'),
        add(startX,startY,560,12,'جدار خارجي شمالي','#687342','arch-wall'),
        add(startX,startY+378,560,12,'جدار خارجي جنوبي','#687342','arch-wall'),
        add(startX,startY,12,390,'جدار خارجي غربي','#687342','arch-wall'),
        add(startX+548,startY,12,390,'جدار خارجي شرقي','#687342','arch-wall'),
        add(startX+250,startY+12,10,170,'فاصل داخلي 1','#687342','arch-wall'),
        add(startX+12,startY+180,536,10,'فاصل داخلي 2','#687342','arch-wall'),
        add(startX+390,startY+190,10,188,'فاصل داخلي 3','#687342','arch-wall'),
        add(startX+260,startY+190,10,188,'فاصل داخلي 4','#687342','arch-wall'),
        add(startX+30,startY+45,190,110,'معيشة · 4.75 × 2.75 م','#d7dfc5','arch-room'),
        add(startX+280,startY+45,220,110,'غرفة نوم · 5.5 × 2.75 م','#eee7d7','arch-room'),
        add(startX+30,startY+215,190,130,'مطبخ · 4.75 × 3.25 م','#e7d6bd','arch-room'),
        add(startX+280,startY+215,95,130,'حمام · 2.4 × 3.25 م','#d9e4df','arch-room'),
        add(startX+410,startY+215,110,130,'غرفة · 2.75 × 3.25 م','#d7dfc5','arch-room'),
        add(startX+245,startY+180,52,10,'باب مدخل','#d47b3d','arch-door'),
        add(startX+250,startY+95,10,48,'باب داخلي','#d47b3d','arch-door'),
        add(startX+70,startY,100,12,'نافذة شمالية','#3d8290','arch-window'),
        add(startX+548,startY+250,12,80,'نافذة شرقية','#3d8290','arch-window'),
        add(startX+20,startY+402,250,24,'مقياس تخطيطي توضيحي · الأبعاد بالمتر','#9a9b83','arch-note')
      ];
    }else if(action==='arch-room'){
      batch=[add(startX,startY,180,120,'مساحة جديدة · أدخل الاسم والأبعاد','#d7dfc5','arch-room')];
    }else if(action==='arch-wall'){
      batch=[add(startX,startY,220,12,'جدار جديد · سماكة 0.20 م','#687342','arch-wall')];
    }else if(action==='arch-door'){
      batch=[add(startX,startY,54,12,'باب · فتحة 0.90 م','#d47b3d','arch-door')];
    }else if(action==='arch-window'){
      batch=[add(startX,startY,100,12,'نافذة · فتحة 1.50 م','#3d8290','arch-window')];
    }else if(action==='arch-dimension'){
      batch=[add(startX,startY,220,28,'قياس توضيحي · 5.50 م','#9a9b83','arch-dimension')];
    }else if(action==='arch-site-grid'){
      batch=[add(startX,startY,420,300,'شبكة محاور · A–D / 1–4','#eee7d7','arch-grid')];
    }else if(action==='logo-grid'){
      batch=[add(startX,startY,260,180,'شبكة بناء الشعار','#eee7d7'),add(startX+35,startY+30,70,70,'منطقة الرمز','#687342'),add(startX+125,startY+48,105,28,'اسم العلامة','#d47b3d'),add(startX+125,startY+88,90,16,'الوصف المختصر','#263b2d')];
    }else if(action==='logo-symbol'){
      batch=[add(startX,startY,190,190,'حاوية الرمز','#eee7d7'),add(startX+35,startY+35,120,120,'الكتلة الأساسية','#687342'),add(startX+65,startY+65,60,60,'العنصر الداخلي','#d47b3d')];
    }else if(action==='brand-palette'){
      batch=[add(startX,startY,300,105,'لوحة ألوان الهوية','#eee7d7'),...palette.map((c,i)=>add(startX+12+i*56,startY+35,46,46,c,c))];
    }else if(action==='type-specimen'){
      batch=[add(startX,startY,320,150,'نظام الخطوط','#eee7d7'),add(startX+18,startY+30,284,28,'عنوان رئيسي · Aa','#687342'),add(startX+18,startY+68,284,24,'عنوان فرعي · Aa','#d47b3d'),add(startX+18,startY+102,284,18,'نص أساسي · Aa','#263b2d')];
    }else if(action==='logo-safe-area'){
      batch=[add(startX,startY,280,190,'مساحة أمان الشعار','#eee7d7'),add(startX+50,startY+38,180,110,'حدود الشعار','#687342'),add(startX+70,startY+58,140,70,'منطقة الاستخدام','#d47b3d')];
    }else if(action==='brand-applications'){
      batch=[add(startX,startY,320,190,'تطبيقات الهوية','#eee7d7'),add(startX+15,startY+40,85,125,'بطاقة العمل','#687342'),add(startX+115,startY+40,85,125,'الغلاف','#d47b3d'),add(startX+215,startY+40,90,125,'المنشور','#263b2d')];
    }else if(action==='flow-start'){
      batch=[add(startX,startY,190,48,'بداية','#687342','flow-start')];
    }else if(action==='flow-input'){
      batch=[add(startX,startY,220,58,'إدخال البيانات','#d47b3d','flow-input')];
    }else if(action==='flow-process'){
      batch=[add(startX,startY,220,64,'معالجة / تنفيذ خطوة','#eee7d7','flow-process')];
    }else if(action==='flow-decision'){
      batch=[add(startX,startY,150,90,'شرط؟ نعم / لا','#9a9b83','flow-decision')];
    }else if(action==='flow-output'){
      batch=[add(startX,startY,220,58,'إخراج النتيجة','#d7dfc5','flow-output')];
    }else if(action==='flow-end'){
      batch=[add(startX,startY,190,48,'نهاية','#263b2d','flow-end')];
    }else if(action==='flow-template'){
      batch=[add(startX,startY,190,48,'بداية','#687342','flow-start'),add(startX+10,startY+72,220,58,'إدخال البيانات','#d47b3d','flow-input'),add(startX+10,startY+154,220,64,'تنفيذ المعالجة','#eee7d7','flow-process'),add(startX+45,startY+244,150,90,'هل تحقق الشرط؟','#9a9b83','flow-decision'),add(startX+10,startY+360,220,58,'إخراج النتيجة','#d7dfc5','flow-output'),add(startX,startY+444,190,48,'نهاية','#263b2d','flow-end')];
    }else if(action==='data-entity'){
      batch=[add(startX,startY,260,150,'كيان جديد · Entity','#eee7d7','data-entity'),add(startX+12,startY+40,236,28,'id · المفتاح الأساسي','#d7dfc5','data-field'),add(startX+12,startY+76,236,28,'name · نص','#d7dfc5','data-field'),add(startX+12,startY+112,236,24,'created_at · تاريخ','#d7dfc5','data-field')];
    }else if(action==='data-fields'){
      batch=[add(startX,startY,270,150,'حقول الكيان','#eee7d7','data-entity'),add(startX+12,startY+40,246,28,'field_1 · نوع البيانات','#d7dfc5','data-field'),add(startX+12,startY+76,246,28,'field_2 · نوع البيانات','#d7dfc5','data-field'),add(startX+12,startY+112,246,24,'field_3 · نوع البيانات','#d7dfc5','data-field')];
    }else if(action==='data-relation'){
      batch=[add(startX,startY,150,86,'كيان A','#687342','data-entity'),add(startX+210,startY,150,86,'كيان B','#d47b3d','data-entity'),add(startX+160,startY+32,34,24,'1:N','#eee7d7','data-relation')];
    }else if(action==='data-template'){
      batch=[add(startX,startY,230,130,'المستخدمون · Users','#eee7d7','data-entity'),add(startX+12,startY+38,206,24,'id · PK','#d7dfc5','data-field'),add(startX+12,startY+70,206,24,'email · UNIQUE','#d7dfc5','data-field'),add(startX+12,startY+102,206,18,'created_at · TIMESTAMP','#d7dfc5','data-field'),add(startX+280,startY,230,130,'المشاريع · Projects','#eee7d7','data-entity'),add(startX+292,startY+38,206,24,'id · PK','#d7dfc5','data-field'),add(startX+292,startY+70,206,24,'user_id · FK','#d7dfc5','data-field'),add(startX+292,startY+102,206,18,'title · TEXT','#d7dfc5','data-field')];
    }else if(action==='ui-screen'){
      batch=[add(startX,startY,330,500,'شاشة التطبيق · 390 × 844','#eee7d7','ui-screen'),add(startX+14,startY+18,302,36,'شريط الحالة والتنقل','#687342','ui-navbar'),add(startX+24,startY+82,280,48,'عنوان الصفحة الرئيسي','#d7dfc5','ui-heading'),add(startX+24,startY+150,280,90,'بطاقة محتوى رئيسية','#eee7d7','ui-card'),add(startX+24,startY+260,280,48,'زر الإجراء الأساسي','#d47b3d','ui-button'),add(startX+24,startY+330,280,48,'حقل إدخال النص','#d7dfc5','ui-input')];
    }else if(action==='ui-navbar'){
      batch=[add(startX,startY,320,48,'شريط التنقل · شعار / روابط / حساب','#687342','ui-navbar')];
    }else if(action==='ui-heading'){
      batch=[add(startX,startY,280,48,'عنوان الصفحة · اكتب العنوان','#d7dfc5','ui-heading')];
    }else if(action==='ui-button'){
      batch=[add(startX,startY,180,48,'زر إجراء · اضغط هنا','#d47b3d','ui-button')];
    }else if(action==='ui-input'){
      batch=[add(startX,startY,260,48,'حقل إدخال · النص التوضيحي','#d7dfc5','ui-input')];
    }else if(action==='ui-card'){
      batch=[add(startX,startY,280,120,'بطاقة محتوى · عنوان ووصف وصورة','#eee7d7','ui-card')];
    }else if(action==='ui-flow-template'){
      batch=[add(startX,startY,220,300,'الشاشة A · الرئيسية','#eee7d7','ui-screen'),add(startX+20,startY+45,180,38,'زر الانتقال','#d47b3d','ui-button'),add(startX+330,startY,220,300,'الشاشة B · التفاصيل','#eee7d7','ui-screen'),add(startX+350,startY+45,180,38,'محتوى التفاصيل','#d7dfc5','ui-card'),add(startX+220,startY+64,startX+330,startY+64,'انتقال المستخدم','#d47b3d','ui-flow-link')];
    }else if(action==='ui-flow-link'){
      batch=[add(startX,startY,startX+240,startY+100,'انتقال إلى الشاشة التالية','#d47b3d','ui-flow-link')];
    }else if(action==='app-architecture'){
      batch=[add(startX,startY,300,62,'طبقة الواجهة · UI','#687342','app-layer'),add(startX,startY+110,300,62,'طبقة منطق الأعمال · Services','#d47b3d','app-layer'),add(startX,startY+220,300,62,'طبقة البيانات · Database','#9a9b83','app-layer'),add(startX+35,startY+70,230,30,'طلبات ونتائج','#eee7d7','app-connector'),add(startX+35,startY+180,230,30,'قراءة وكتابة البيانات','#eee7d7','app-connector')];
    }else if(action==='app-layer'){
      batch=[add(startX,startY,300,62,'طبقة جديدة · Module','#687342','app-layer')];
    }else if(action==='app-service'){
      batch=[add(startX,startY,280,62,'خدمة التطبيق · API / Service','#d47b3d','app-layer')];
    }else if(action==='app-data'){
      batch=[add(startX,startY,280,62,'مصدر البيانات · Data Store','#9a9b83','app-layer')];
    }else if(action==='brand-cover'){
      batch=[add(startX,startY,320,210,'دليل الهوية البصرية','#eee7d7'),add(startX+22,startY+50,120,120,'رمز العلامة','#687342'),add(startX+160,startY+70,140,24,'اسم العلامة','#d47b3d'),add(startX+160,startY+108,120,16,'إصدار الدليل 01','#263b2d')];
    }else if(action==='ag-field-plan'){
      batch=[add(startX,startY,360,250,'حدود الحقل الزراعي','#8b9b62','ag-field'),add(startX+28,startY+30,145,82,'منطقة زراعة A','#a7b875','ag-field'),add(startX+190,startY+30,140,82,'منطقة زراعة B','#a7b875','ag-field'),add(startX+28,startY+132,302,82,'منطقة خدمات / دوران','#c5b98d','ag-field')];
    }else if(action==='ag-irrigation-plan'){
      batch=[add(startX,startY,360,235,'شبكة الري · رئيسي وفرعي','#3d8290','ag-irrigation'),add(startX+18,startY+18,28,28,'مصدر المياه','#3d8290','ag-water-source')];
    }else if(action==='ag-crop-layout'){
      batch=[add(startX,startY,360,220,'صفوف المحاصيل · توزيع منتظم','#687342','ag-crops')];
    }else if(action==='ag-area-grid'){
      batch=[add(startX,startY,300,180,'منطقة قياس المساحة','#8b9b62','ag-field'),add(startX+24,startY+24,252,132,'منطقة صافية قابلة للقياس','#c5b98d','ag-field')];
    }else if(action==='ag-water-zones'){
      batch=[add(startX,startY,340,220,'قطاعات توزيع المياه','#3d8290','ag-irrigation'),add(startX+18,startY+18,304,184,'خطوط فرعية ونقاط توزيع','#3d8290','ag-irrigation')];
    }else if(action==='ind-line'){
      batch=[add(startX,startY,440,230,'خط إنتاج مبدئي','#eee7d7','industrial-line'),add(startX+22,startY+82,100,78,'استلام المواد','#d7dfc5','industrial-station'),add(startX+166,startY+82,100,78,'التجهيز','#c5b98d','industrial-station'),add(startX+310,startY+82,100,78,'الفحص والتسليم','#d7dfc5','industrial-station'),add(startX+122,startY+116,44,8,'','#3d8290','industrial-link'),add(startX+266,startY+116,44,8,'','#3d8290','industrial-link')];
    }else if(action==='ind-station'){
      batch=[add(startX,startY,150,86,'محطة عمل جديدة','#d7dfc5','industrial-station')];
    }else if(action==='ind-buffer'){
      batch=[add(startX,startY,150,86,'منطقة انتظار / تخزين','#c5b98d','industrial-buffer')];
    }else if(action==='ind-flow'){
      batch=[add(startX,startY,430,250,'مخطط سير العمليات','#eee7d7','industrial-flow'),add(startX+24,startY+82,100,58,'بداية','#d7dfc5','industrial-node'),add(startX+164,startY+82,112,58,'تنفيذ العملية','#c5b98d','industrial-node'),add(startX+314,startY+82,92,58,'نهاية','#d7dfc5','industrial-node'),add(startX+124,startY+106,40,8,'','#3d8290','industrial-link'),add(startX+276,startY+106,38,8,'','#3d8290','industrial-link')];
    }else if(action==='ind-process'){
      batch=[add(startX,startY,150,66,'خطوة عملية جديدة','#c5b98d','industrial-node')];
    }else if(action==='ind-decision'){
      batch=[add(startX,startY,130,82,'نقطة قرار / فحص','#d7dfc5','industrial-decision')];
    }else if(action==='ind-link'){
      batch=[add(startX,startY,120,12,'انتقال بين الخطوات','#3d8290','industrial-link')];
    }else if(action==='fashion-design-board'){
      batch=[add(startX,startY,430,300,'لوحة تصميم قطعة الأزياء','#eee7d7','fashion-board'),add(startX+38,startY+68,140,190,'قميص · تصميم أمامي','#c5b98d','fashion-garment'),add(startX+205,startY+68,180,62,'تفصيل الياقة والأكمام','#d7dfc5','fashion-piece'),add(startX+205,startY+148,180,62,'تفاصيل الخياطة والزخرفة','#eee7d7','fashion-piece'),add(startX+205,startY+228,180,42,'الخامة واللون','#d7dfc5','fashion-swatch')];
    }else if(action==='fashion-garment'){
      batch=[add(startX,startY,150,200,'قطعة ملابس جديدة','#c5b98d','fashion-garment')];
    }else if(action==='fashion-detail'){
      batch=[add(startX,startY,190,70,'تفصيل جديد · ياقة / كم / جيب','#d7dfc5','fashion-piece')];
    }else if(action==='fashion-swatch'){
      batch=[add(startX,startY,150,72,'عينة خامة / لون','#c5b98d','fashion-swatch')];
    }else if(action==='fashion-collection'){
      batch=[add(startX,startY,450,280,'لوحة مجموعة الأزياء · الموسم / الفكرة','#eee7d7','fashion-collection'),add(startX+18,startY+58,92,170,'إطلالة 01','#c5b98d','fashion-look'),add(startX+128,startY+58,92,170,'إطلالة 02','#d7dfc5','fashion-look'),add(startX+238,startY+58,92,170,'إطلالة 03','#eee7d7','fashion-look'),add(startX+348,startY+58,84,170,'لوحة الخامات','#c5b98d','fashion-swatch')];
    }else if(action==='fashion-look'){
      batch=[add(startX,startY,140,180,'إطلالة جديدة · القطع والتنسيق','#d7dfc5','fashion-look')];
    }else if(action==='fashion-note'){
      batch=[add(startX,startY,240,76,'ملاحظة تصميم / فكرة المجموعة','#eee7d7','fashion-note')];
    }else if(action==='furniture-plan'){
      batch=[add(startX,startY,390,270,'مسقط قطعة الأثاث · واجهة وأبعاد','#eee7d7','furniture-board'),add(startX+34,startY+76,150,150,'الواجهة الأمامية','#d7dfc5','furniture-panel'),add(startX+210,startY+76,140,150,'المسقط الجانبي','#c5b98d','furniture-panel'),add(startX+70,startY+242,220,22,'العرض / الارتفاع / العمق','#d7dfc5','furniture-dimension')];
    }else if(action==='furniture-panel'){
      batch=[add(startX,startY,150,92,'لوح / جزء جديد · مادة وسماكة','#d7dfc5','furniture-panel')];
    }else if(action==='furniture-dimension'){
      batch=[add(startX,startY,190,68,'الأبعاد: طول × عرض × سماكة','#c5b98d','furniture-dimension')];
    }else if(action==='furniture-cutlist'){
      batch=[add(startX,startY,430,250,'قائمة القص والتجميع','#eee7d7','furniture-cutlist'),add(startX+14,startY+54,402,42,'الجانب A · 1200 × 450 · عدد 1','#d7dfc5','furniture-cut-part'),add(startX+14,startY+106,402,42,'الجانب B · 1200 × 450 · عدد 1','#c5b98d','furniture-cut-part'),add(startX+14,startY+158,402,42,'الرف · 700 × 420 · عدد 2','#d7dfc5','furniture-cut-part')];
    }else if(action==='furniture-cut-part'){
      batch=[add(startX,startY,300,48,'قطعة قص جديدة · الطول × العرض × العدد','#d7dfc5','furniture-cut-part')];
    }else if(action==='furniture-assembly-note'){
      batch=[add(startX,startY,260,76,'ملاحظة تجميع / نوع الوصلة','#c5b98d','furniture-assembly-note')];
    }else if(action==='product-plan'){
      batch=[add(startX,startY,430,250,'لوحة تخطيط المنتج','#eee7d7','product-board'),add(startX+24,startY+82,112,78,'الهيكل الرئيسي','#d7dfc5','product-component'),add(startX+166,startY+82,112,78,'مكوّن فرعي','#c5b98d','product-component'),add(startX+308,startY+82,96,78,'وحدة إضافية','#d7dfc5','product-component')];
    }else if(action==='product-component'){
      batch=[add(startX,startY,142,84,'مكوّن منتج جديد','#d7dfc5','product-component')];
    }else if(action==='product-dimension'){
      batch=[add(startX,startY,170,70,'الأبعاد: طول × عرض × ارتفاع','#c5b98d','product-dimension')];
    }else if(action==='product-spec-board'){
      batch=[add(startX,startY,430,250,'لوحة مواصفات المنتج','#eee7d7','product-spec-board'),add(startX+22,startY+82,112,78,'المادة الأساسية','#d7dfc5','product-material'),add(startX+158,startY+82,112,78,'الأبعاد والوزن','#c5b98d','product-dimension'),add(startX+294,startY+82,112,78,'الخصائص الفنية','#d7dfc5','product-property')];
    }else if(action==='product-material'){
      batch=[add(startX,startY,150,76,'مادة جديدة','#d7dfc5','product-material')];
    }else if(action==='product-property'){
      batch=[add(startX,startY,170,76,'خاصية / مواصفة جديدة','#c5b98d','product-property')];
    }else if(action==='env-impact-map'){
      batch=[add(startX,startY,430,250,'لوحة تقييم الأثر البيئي','#eee7d7','environment-board'),add(startX+22,startY+78,112,82,'منطقة التأثير','#d7dfc5','environment-zone'),add(startX+158,startY+78,112,82,'عنصر أثر / غبار','#c5b98d','environment-impact'),add(startX+294,startY+78,112,82,'إجراء التخفيف','#d7dfc5','environment-mitigation')];
    }else if(action==='env-impact'){
      batch=[add(startX,startY,132,84,'عنصر أثر جديد','#c5b98d','environment-impact')];
    }else if(action==='env-mitigation'){
      batch=[add(startX,startY,164,76,'إجراء تخفيف جديد','#d7dfc5','environment-mitigation')];
    }else if(action==='env-energy-plan'){
      batch=[add(startX,startY,430,250,'مخطط موارد الطاقة','#eee7d7','energy-board'),add(startX+24,startY+82,112,76,'مصدر طاقة','#d7dfc5','energy-source'),add(startX+166,startY+82,112,76,'توزيع الموارد','#c5b98d','energy-load'),add(startX+308,startY+82,96,76,'الحمل النهائي','#d7dfc5','energy-load')];
    }else if(action==='env-source'){
      batch=[add(startX,startY,132,78,'مصدر طاقة جديد','#d7dfc5','energy-source')];
    }else if(action==='env-load'){
      batch=[add(startX,startY,142,78,'حمل / مورد جديد','#c5b98d','energy-load')];
    }else if(action==='elec-circuit'){
      batch=[add(startX,startY,390,230,'مخطط دائرة أساسية','#eee7d7','electrical-circuit'),add(startX+42,startY+76,62,62,'مصدر','#d7dfc5','electrical-symbol'),add(startX+164,startY+76,62,62,'حمل','#c5b98d','electrical-symbol'),add(startX+286,startY+76,62,62,'مفتاح','#d7dfc5','electrical-symbol'),add(startX+104,startY+174,210,28,'مسار التوصيل','#3d8290','electrical-wire')];
    }else if(action==='elec-component'){
      batch=[add(startX,startY,72,72,'عنصر دائرة','#c5b98d','electrical-symbol')];
    }else if(action==='elec-ground'){
      batch=[add(startX,startY,90,72,'تأريض','#d7dfc5','electrical-symbol')];
    }else if(action==='elec-load-board'){
      batch=[add(startX,startY,390,245,'لوحة توزيع الأحمال · جدول توثيق','#eee7d7','electrical-load-board'),add(startX+18,startY+48,354,46,'دائرة 1 · حمل موثق يدوياً','#d7dfc5','electrical-load-row'),add(startX+18,startY+102,354,46,'دائرة 2 · حمل موثق يدوياً','#c5b98d','electrical-load-row'),add(startX+18,startY+156,354,46,'دائرة 3 · حمل موثق يدوياً','#d7dfc5','electrical-load-row')];
    }else if(action==='elec-load'){
      batch=[add(startX,startY,300,48,'حمل جديد · الاسم والقيمة والوحدة','#d7dfc5','electrical-load-row')];
    }else if(action==='elec-wiring'){
      batch=[add(startX,startY,390,230,'مخطط توصيلات مبدئي','#eee7d7','electrical-wiring'),add(startX+35,startY+70,74,74,'نقطة A','#d7dfc5','electrical-symbol'),add(startX+280,startY+70,74,74,'نقطة B','#c5b98d','electrical-symbol'),add(startX+110,startY+103,170,12,'مسار الربط','#3d8290','electrical-wire')];
    }else if(action==='elec-terminal'){
      batch=[add(startX,startY,76,76,'نقطة توصيل','#d7dfc5','electrical-symbol')];
    }else if(action==='mech-part'){
      batch=[add(startX,startY,260,160,'جزء ميكانيكي · مسقط 2D','#c5b98d','mechanical-part')];
    }else if(action==='mech-hole'){
      batch=[add(startX,startY,170,130,'جزء بفتحة / محور','#d7dfc5','mechanical-part')];
    }else if(action==='mech-assembly'){
      batch=[add(startX,startY,390,190,'تجميع مبدئي · مكونات A / B / C','#c5b98d','mechanical-assembly'),add(startX+20,startY+205,110,48,'قائمة أجزاء أولية','#eee7d7','mechanical-note')];
    }else if(action==='mech-component'){
      batch=[add(startX,startY,130,92,'مكوّن جديد','#d7dfc5','mechanical-part')];
    }else if(action==='mech-calculation'){
      batch=[add(startX,startY,300,155,'بطاقة حساب هندسي أولي','#eee7d7','mechanical-note')];
    }else if(action==='mech-input'){
      batch=[add(startX,startY,260,70,'مدخل حساب · قيمة ووحدة','#d7dfc5','mechanical-note')];
    }else if(action==='science-experiment'){
      batch=[add(startX,startY,250,54,'سؤال التجربة والفرضية','#d7dfc5','science-step'),add(startX,startY+82,250,54,'تحديد المتغيرات','#eee7d7','science-step'),add(startX,startY+164,250,54,'الأدوات والمواد','#d7dfc5','science-step'),add(startX,startY+246,250,54,'تنفيذ وتسجيل الملاحظات','#eee7d7','science-step'),add(startX,startY+328,250,54,'مراجعة النتائج','#d7dfc5','science-step')];
    }else if(action==='science-step'){
      batch=[add(startX,startY,250,58,'خطوة تجربة جديدة · وصف وملاحظة','#d7dfc5','science-step')];
    }else if(action==='science-variable'){
      batch=[add(startX,startY,210,70,'متغير / أداة تجربة','#c5b98d','science-step')];
    }else if(action==='science-data-table'){
      batch=[add(startX,startY,390,220,'جدول بيانات التجربة','#eee7d7','science-table')];
    }else if(action==='science-data-row'){
      batch=[add(startX,startY,300,48,'صف قياس جديد · عينة / متغير / قيمة','#d7dfc5','science-step')];
    }else if(action==='science-relationship-plot'){
      batch=[add(startX,startY,390,270,'العلاقة بين المتغيرات · بيانات توضيحية','#eee7d7','science-plot')];
    }else if(action==='science-plot-point'){
      batch=[add(startX,startY,390,270,'مجموعة بيانات توضيحية جديدة','#eee7d7','science-plot')];
    }else if(action==='health-care-flow'){
      batch=[add(startX,startY,240,54,'استقبال الحالة وتسجيلها','#d7dfc5','health-flow'),add(startX,startY+92,240,54,'تقييم أولي بواسطة المختص','#eee7d7','health-flow'),add(startX,startY+184,240,54,'تنفيذ الإجراء المعتمد','#d7dfc5','health-flow'),add(startX,startY+276,240,54,'توثيق ومتابعة الحالة','#eee7d7','health-flow')];
    }else if(action==='health-care-step'){
      batch=[add(startX,startY,240,60,'خطوة رعاية جديدة · وصف الإجراء','#d7dfc5','health-flow')];
    }else if(action==='health-decision'){
      batch=[add(startX,startY,190,72,'نقطة قرار · وفق البروتوكول','#c5b98d','health-flow')];
    }else if(action==='health-clinic-plan'){
      batch=[add(startX,startY,390,270,'مخطط مساحة العيادة','#eee7d7','health-room'),add(startX+18,startY+38,105,82,'استقبال','#d7dfc5','health-room'),add(startX+140,startY+38,105,82,'غرفة فحص 1','#d7dfc5','health-room'),add(startX+262,startY+38,105,82,'غرفة فحص 2','#d7dfc5','health-room'),add(startX+18,startY+142,165,95,'انتظار','#c5b98d','health-room'),add(startX+200,startY+142,167,95,'خدمات / تخزين','#c5b98d','health-room')];
    }else if(action==='health-room'){
      batch=[add(startX,startY,150,110,'غرفة / قسم جديد','#d7dfc5','health-room')];
    }else if(action==='health-service-zone'){
      batch=[add(startX,startY,220,120,'منطقة خدمات العيادة','#c5b98d','health-room')];
    }else if(action==='health-awareness-board'){
      batch=[add(startX,startY,320,240,'رسالة توعوية صحية · عنوان ومحتوى','#eee7d7','health-poster')];
    }else if(action==='health-poster-title'){
      batch=[add(startX,startY,300,60,'عنوان توعوي قابل للتحرير','#687342','health-poster')];
    }else if(action==='health-message'){
      batch=[add(startX,startY,300,90,'مساحة رسالة ومعلومة موثوقة','#d7dfc5','health-poster')];
    }else if(action==='arts-composition-board'){
      batch=[add(startX,startY,560,330,'لوحة الرسم والتكوين · مساحة العمل الفني','#eee7d7','arts-composition-board'),add(startX+12,startY+52,155,100,'الشكل الرئيسي · نقطة التركيز','#d7dfc5','arts-shape'),add(startX+182,startY+52,155,100,'مساحة لونية ثانوية','#c5b98d','arts-color-area'),add(startX+352,startY+52,195,100,'عنصر تكويني مساعد','#eee7d7','arts-shape'),add(startX+12,startY+174,250,62,'طبقة الخلفية · التكوين','#d7dfc5','arts-layer'),add(startX+280,startY+174,267,62,'ملاحظة التكوين والاتزان','#eee7d7','arts-note')];
    }else if(action==='arts-shape'){
      batch=[add(startX,startY,140,100,'شكل فني جديد · عنصر تكوين','#d7dfc5','arts-shape')];
    }else if(action==='arts-color-area'){
      batch=[add(startX,startY,150,90,'مساحة لونية جديدة','#c5b98d','arts-color-area')];
    }else if(action==='arts-layer'){
      batch=[add(startX,startY,180,62,'طبقة جديدة · اسم ومحتوى','#eee7d7','arts-layer')];
    }else if(action==='arts-plan-board'){
      batch=[add(startX,startY,540,320,'تخطيط العمل الفني · الفكرة والتكوين','#eee7d7','arts-plan-board'),add(startX+12,startY+52,240,70,'الفكرة والموضوع الفني','#d7dfc5','arts-note'),add(startX+276,startY+52,250,70,'المراجع والإلهام البصري','#eee7d7','arts-reference'),add(startX+12,startY+140,240,70,'مركز الاهتمام والتسلسل','#c5b98d','arts-focus'),add(startX+276,startY+140,250,70,'الخامات والتقنيات المقترحة','#d7dfc5','arts-material'),add(startX+12,startY+228,514,64,'ملاحظات التنفيذ ومراحل العمل','#eee7d7','arts-note')];
    }else if(action==='arts-reference'){
      batch=[add(startX,startY,210,70,'مرجع بصري جديد · المصدر والوصف','#eee7d7','arts-reference')];
    }else if(action==='arts-focus'){
      batch=[add(startX,startY,210,70,'منطقة تركيز · العنصر والأولوية','#c5b98d','arts-focus')];
    }else if(action==='arts-material'){
      batch=[add(startX,startY,210,70,'خامة / تقنية فنية · الوصف','#d7dfc5','arts-material')];
    }else if(action==='arts-note'){
      batch=[add(startX,startY,210,70,'ملاحظة فنية جديدة','#eee7d7','arts-note')];
    }else if(action==='urban-landuse-board'){
      batch=[add(startX,startY,560,330,'مخطط استعمالات الأراضي · توزيع المناطق','#eee7d7','urban-landuse-board'),add(startX+12,startY+52,165,72,'سكني · منطقة سكنية','#d7dfc5','urban-zone'),add(startX+194,startY+52,165,72,'تجاري · أنشطة وخدمات','#c5b98d','urban-zone'),add(startX+376,startY+52,170,72,'تعليمي · مرفق عام','#eee7d7','urban-facility'),add(startX+12,startY+140,165,72,'طرق ومحاور حركة','#c5b98d','urban-road'),add(startX+194,startY+140,165,72,'حدائق ومساحات مفتوحة','#d7dfc5','urban-green'),add(startX+376,startY+140,170,72,'ملاحظات التنظيم','#eee7d7','urban-note')];
    }else if(action==='urban-zone'){
      batch=[add(startX,startY,180,72,'منطقة استعمال جديدة · النوع والوصف','#d7dfc5','urban-zone')];
    }else if(action==='urban-road'){
      batch=[add(startX,startY,200,54,'شارع / محور حركة جديد','#c5b98d','urban-road')];
    }else if(action==='urban-facility'){
      batch=[add(startX,startY,180,72,'مرفق جديد · الاسم والخدمة','#eee7d7','urban-facility')];
    }else if(action==='urban-green'){
      batch=[add(startX,startY,180,72,'مساحة خضراء / عامة جديدة','#d7dfc5','urban-green')];
    }else if(action==='urban-neighborhood-board'){
      batch=[add(startX,startY,580,340,'مخطط الحي · الكتل والمرافق والشوارع','#eee7d7','urban-neighborhood-board'),add(startX+12,startY+54,120,74,'كتلة سكنية A','#d7dfc5','urban-block'),add(startX+146,startY+54,120,74,'كتلة سكنية B','#d7dfc5','urban-block'),add(startX+280,startY+54,120,74,'مدرسة الحي','#eee7d7','urban-facility'),add(startX+414,startY+54,150,74,'مركز خدمات','#c5b98d','urban-service'),add(startX+12,startY+150,252,58,'شارع رئيسي / وصول','#c5b98d','urban-road'),add(startX+280,startY+150,284,58,'حديقة ومساحة عامة','#d7dfc5','urban-green'),add(startX+12,startY+230,552,70,'ملاحظات الوصول والخدمات والربط','#eee7d7','urban-access')];
    }else if(action==='urban-block'){
      batch=[add(startX,startY,150,72,'كتلة عمرانية جديدة · رقم ووصف','#d7dfc5','urban-block')];
    }else if(action==='urban-service'){
      batch=[add(startX,startY,180,72,'مرفق خدمة جديد · النوع والنطاق','#c5b98d','urban-service')];
    }else if(action==='urban-access'){
      batch=[add(startX,startY,210,72,'ملاحظة وصول / اتصال / خدمة','#eee7d7','urban-access')];
    }else if(action==='urban-note'){
      batch=[add(startX,startY,210,72,'ملاحظة تخطيطية جديدة','#eee7d7','urban-note')];
    }else if(action==='survey-site-board'){
      batch=[add(startX,startY,560,340,'مخطط المسح الموقعي · شبكة وإحداثيات محلية','#eee7d7','survey-site-board'),add(startX+42,startY+62,76,58,'نقطة P01','#d7dfc5','survey-point'),add(startX+210,startY+82,76,58,'نقطة P02','#c5b98d','survey-point'),add(startX+365,startY+70,76,58,'نقطة P03','#d7dfc5','survey-point'),add(startX+55,startY+190,350,76,'حد منطقة المسح · وصف وحدود تقريبية','#eee7d7','survey-boundary'),add(startX+170,startY+282,210,38,'قياس مسافة · قيمة ووحدة','#c5b98d','survey-distance')];
    }else if(action==='survey-point'){
      batch=[add(startX,startY,130,62,'نقطة مسح جديدة · X / Y محلي','#d7dfc5','survey-point')];
    }else if(action==='survey-boundary'){
      batch=[add(startX,startY,230,86,'حد / منطقة جديدة · وصف ونطاق','#eee7d7','survey-boundary')];
    }else if(action==='survey-distance'){
      batch=[add(startX,startY,220,54,'قياس مسافة · القيمة والوحدة','#c5b98d','survey-distance')];
    }else if(action==='survey-gis-board'){
      batch=[add(startX,startY,560,330,'طبقات GIS المبسطة · لوحة المعالم','#eee7d7','survey-gis-board'),add(startX+14,startY+54,245,70,'طبقة النقاط · نقاط مرجعية','#d7dfc5','survey-layer'),add(startX+278,startY+54,265,70,'طبقة المناطق · حدود استعمال','#c5b98d','survey-layer'),add(startX+14,startY+142,245,70,'معلم مكاني · موقع / خدمة','#eee7d7','survey-feature'),add(startX+278,startY+142,265,70,'سمات المعلم · الاسم والنوع','#d7dfc5','survey-attribute'),add(startX+14,startY+232,529,58,'ملاحظات الطبقات ومصدر البيانات','#eee7d7','survey-note')];
    }else if(action==='survey-layer'){
      batch=[add(startX,startY,220,66,'طبقة جديدة · الاسم والنوع','#d7dfc5','survey-layer')];
    }else if(action==='survey-feature'){
      batch=[add(startX,startY,190,68,'معلم مكاني جديد · نقطة / خط / منطقة','#eee7d7','survey-feature')];
    }else if(action==='survey-attribute'){
      batch=[add(startX,startY,210,58,'سمة جديدة · الحقل والقيمة','#c5b98d','survey-attribute')];
    }else if(action==='survey-note'){
      batch=[add(startX,startY,220,60,'ملاحظة مساحية / مصدر بيانات','#eee7d7','survey-note')];
    }else if(action==='biz-model-board'){
      batch=[add(startX,startY,570,330,'نموذج العمل التجاري · لوحة التسع شرائح','#eee7d7','biz-model-board'),add(startX+12,startY+52,170,66,'شرائح العملاء · من نخدم؟','#d7dfc5','biz-customer'),add(startX+198,startY+52,170,66,'القيمة المقترحة · لماذا نحن؟','#eee7d7','biz-value'),add(startX+384,startY+52,170,66,'القنوات · كيف نصل؟','#d7dfc5','biz-channel'),add(startX+12,startY+136,170,66,'علاقات العملاء','#eee7d7','biz-model-card'),add(startX+198,startY+136,170,66,'الموارد والأنشطة','#d7dfc5','biz-model-card'),add(startX+384,startY+136,170,66,'الشركاء الرئيسيون','#eee7d7','biz-model-card'),add(startX+12,startY+220,263,66,'هيكل التكاليف','#c5b98d','biz-cost'),add(startX+290,startY+220,264,66,'مصادر الإيرادات','#d7dfc5','biz-revenue')];
    }else if(action==='biz-customer'){
      batch=[add(startX,startY,190,68,'شريحة عملاء جديدة · الوصف والاحتياج','#d7dfc5','biz-customer')];
    }else if(action==='biz-value'){
      batch=[add(startX,startY,190,68,'قيمة مقترحة جديدة · المشكلة والحل','#eee7d7','biz-value')];
    }else if(action==='biz-channel'){
      batch=[add(startX,startY,190,68,'قناة وصول جديدة · نقطة التواصل','#d7dfc5','biz-channel')];
    }else if(action==='biz-cost'){
      batch=[add(startX,startY,190,68,'بند تكلفة · الوصف والقيمة التقديرية','#c5b98d','biz-cost')];
    }else if(action==='biz-revenue'){
      batch=[add(startX,startY,190,68,'مصدر إيراد · الوصف والقيمة التقديرية','#d7dfc5','biz-revenue')];
    }else if(action==='biz-campaign-board'){
      batch=[add(startX,startY,520,310,'خطة الحملة التسويقية · التخطيط والتنفيذ','#eee7d7','biz-campaign-board'),add(startX+12,startY+54,230,68,'الجمهور المستهدف · الشريحة والاحتياج','#d7dfc5','biz-audience'),add(startX+266,startY+54,230,68,'الرسالة التسويقية · الوعد والدعوة','#eee7d7','biz-message'),add(startX+12,startY+138,230,68,'القنوات والمحتوى · المخرجات','#eee7d7','biz-campaign-item'),add(startX+266,startY+138,230,68,'مؤشر الأداء · الهدف والقياس','#d7dfc5','biz-metric'),add(startX+12,startY+222,484,64,'الجدول الزمني · المراحل والمواعيد','#c5b98d','biz-schedule')];
    }else if(action==='biz-audience'){
      batch=[add(startX,startY,210,68,'جمهور مستهدف جديد · وصف الشريحة','#d7dfc5','biz-audience')];
    }else if(action==='biz-message'){
      batch=[add(startX,startY,210,68,'رسالة تسويقية · النص والدعوة للإجراء','#eee7d7','biz-message')];
    }else if(action==='biz-campaign-item'){
      batch=[add(startX,startY,210,68,'قناة / محتوى جديد · نوع المخرج','#eee7d7','biz-campaign-item')];
    }else if(action==='biz-metric'){
      batch=[add(startX,startY,210,68,'مؤشر أداء · الهدف والقيمة المستهدفة','#d7dfc5','biz-metric')];
    }else if(action==='biz-schedule'){
      batch=[add(startX,startY,210,68,'مرحلة حملة · التاريخ والمسؤول','#c5b98d','biz-schedule')];
    }else if(action==='edu-plan-board'){
      batch=[add(startX,startY,460,300,'الخطة التعليمية · الأهداف والوحدات','#eee7d7','edu-plan-board'),add(startX+14,startY+52,205,68,'هدف التعلم 01 · المعرفة','#d7dfc5','edu-goal'),add(startX+240,startY+52,205,68,'هدف التعلم 02 · التطبيق','#eee7d7','edu-goal'),add(startX+14,startY+136,205,68,'وحدة المحتوى · المفاهيم','#eee7d7','edu-unit'),add(startX+240,startY+136,205,68,'الموارد · مصادر التعلم','#d7dfc5','edu-resource')];
    }else if(action==='edu-goal'){
      batch=[add(startX,startY,205,68,'هدف تعلم جديد · فعل قابل للقياس','#d7dfc5','edu-goal')];
    }else if(action==='edu-unit'){
      batch=[add(startX,startY,205,68,'وحدة / موضوع تعليمي جديد','#eee7d7','edu-unit')];
    }else if(action==='edu-resource'){
      batch=[add(startX,startY,205,68,'مورد تعليمي · رابط أو مادة أو أداة','#c5b98d','edu-resource')];
    }else if(action==='edu-lesson-board'){
      batch=[add(startX,startY,510,280,'مخطط الدرس والأنشطة · تسلسل الحصة','#eee7d7','edu-lesson-board'),add(startX+12,startY+54,150,78,'التهيئة · 5 دقائق','#d7dfc5','edu-lesson-step'),add(startX+180,startY+54,150,78,'شرح المفهوم · 15 دقيقة','#eee7d7','edu-lesson-step'),add(startX+348,startY+54,150,78,'نشاط تطبيقي · 15 دقيقة','#d7dfc5','edu-activity'),add(startX+12,startY+154,150,78,'تقويم الفهم · 5 دقائق','#eee7d7','edu-assessment')];
    }else if(action==='edu-lesson-step'){
      batch=[add(startX,startY,180,70,'مرحلة درس جديدة · الزمن والهدف','#d7dfc5','edu-lesson-step')];
    }else if(action==='edu-activity'){
      batch=[add(startX,startY,180,70,'نشاط جديد · المهمة وطريقة التنفيذ','#eee7d7','edu-activity')];
    }else if(action==='edu-assessment'){
      batch=[add(startX,startY,180,70,'سؤال تحقق / تقويم تكويني','#c5b98d','edu-assessment')];
    }else if(action==='film-scene-board'){
      batch=[add(startX,startY,510,260,'لوحة المشاهد · Storyboard','#eee7d7','film-scene-board'),add(startX+12,startY+52,150,170,'مشهد 01 · تأسيس المكان','#d7dfc5','film-scene'),add(startX+180,startY+52,150,170,'مشهد 02 · الحدث الرئيسي','#eee7d7','film-scene'),add(startX+348,startY+52,150,170,'مشهد 03 · الخاتمة','#d7dfc5','film-scene')];
    }else if(action==='film-scene'){
      batch=[add(startX,startY,150,110,'مشهد جديد · الوصف والرقم','#d7dfc5','film-scene')];
    }else if(action==='film-shot'){
      batch=[add(startX,startY,150,76,'لقطة · حجم الكادر وحركة الكاميرا','#eee7d7','film-shot')];
    }else if(action==='film-location'){
      batch=[add(startX,startY,210,76,'موقع تصوير · العنوان ومتطلبات الموقع','#c5b98d','film-location')];
    }else if(action==='film-schedule-board'){
      batch=[add(startX,startY,440,310,'جدول التصوير · خطة الإنتاج','#eee7d7','film-schedule-board'),add(startX+12,startY+52,198,54,'اليوم 1 · المشاهد 01–03','#d7dfc5','film-schedule-row'),add(startX+230,startY+52,198,54,'اليوم 2 · المشاهد 04–06','#eee7d7','film-schedule-row'),add(startX+12,startY+124,198,54,'الموقع · داخلي / استوديو','#eee7d7','film-schedule-row'),add(startX+230,startY+124,198,54,'الموقع · خارجي','#d7dfc5','film-schedule-row')];
    }else if(action==='film-schedule-row'){
      batch=[add(startX,startY,210,58,'موعد تصوير جديد · اليوم والمشهد','#d7dfc5','film-schedule-row')];
    }else if(action==='film-production-note'){
      batch=[add(startX,startY,230,78,'ملاحظة إنتاج · الطاقم والتجهيزات','#c5b98d','film-production-note')];
    }else if(action==='photo-session-board'){
      batch=[add(startX,startY,420,300,'خطة جلسة التصوير · Shot List','#eee7d7','photo-session-board'),add(startX+14,startY+48,190,68,'لقطة واسعة · زاوية أمامية','#d7dfc5','photo-shot'),add(startX+216,startY+48,190,68,'لقطة متوسطة · مستوى العين','#eee7d7','photo-shot'),add(startX+14,startY+132,190,68,'لقطة تفصيلية · إضاءة ناعمة','#eee7d7','photo-shot'),add(startX+216,startY+132,190,68,'لقطة ختامية · تكوين حر','#d7dfc5','photo-shot')];
    }else if(action==='photo-shot'){
      batch=[add(startX,startY,190,68,'لقطة جديدة · الحجم / الزاوية / الوصف','#d7dfc5','photo-shot')];
    }else if(action==='photo-lighting'){
      batch=[add(startX,startY,230,76,'ملاحظة إضاءة · المصدر والاتجاه والشدة','#c5b98d','photo-lighting')];
    }else if(action==='photo-storyboard'){
      batch=[add(startX,startY,510,250,'لوحة القصة البصرية · تسلسل المشاهد','#eee7d7','photo-storyboard'),add(startX+12,startY+50,150,150,'المشهد 01 · افتتاحية','#d7dfc5','photo-frame'),add(startX+180,startY+50,150,150,'المشهد 02 · الحدث','#eee7d7','photo-frame'),add(startX+348,startY+50,150,150,'المشهد 03 · ختام','#d7dfc5','photo-frame')];
    }else if(action==='photo-frame'){
      batch=[add(startX,startY,150,150,'إطار جديد · وصف المشهد','#d7dfc5','photo-frame')];
    }else if(action==='photo-note'){
      batch=[add(startX,startY,220,72,'ملاحظة تكوين / حركة / انتقال','#c5b98d','photo-note')];
    }
    if(!batch.length)return;
    recordHistory();items.push(...batch);selected=items.length-1;draw();
    $('canvasMessage').textContent='تم إنشاء عناصر محرك LOVA الأصلي؛ يمكنك تحديد العناصر وتعديل الاسم والأبعاد واللون ثم تصدير اللوحة.';
    document.querySelector('[data-tab="manual"]')?.click();
  }
  function syncItemProperties(){
    const fields=['itemX','itemY','itemW','itemH','itemName','itemColor','applyItemColor','applyItemProperties'];
    const active=selected>=0&&selected<items.length;
    fields.forEach(id=>{const el=$(id);if(el)el.disabled=!active;});
    if(!active)return;
    const it=items[selected];
    $('itemX').value=Math.round(it.x*100)/100;
    $('itemY').value=Math.round(it.y*100)/100;
    $('itemW').value=Math.round(it.w*100)/100;
    $('itemH').value=Math.round(it.h*100)/100;
    $('itemName').value=it.name||'';
    $('itemColor').value=/^#[0-9a-f]{6}$/i.test(it.color||'')?it.color:'#7b8956';
  }
  $('applyItemColor').onclick=()=>{
    if(selected<0||!items[selected])return;
    const color=$('itemColor').value;
    if(!/^#[0-9a-f]{6}$/i.test(color))return;
    recordHistory();items[selected].color=color;
    $('canvasMessage').textContent='تم تطبيق اللون الجديد على العنصر المحدد.';
    draw();
  };
  $('applyItemProperties').onclick=()=>{
    if(selected<0||!items[selected])return;
    const values=['itemX','itemY','itemW','itemH'].map(id=>Number($(id).value));
    const name=$('itemName').value.trim();
    if(values.some(v=>!Number.isFinite(v)||Math.abs(v)>100000)||values[2]<=0||values[3]<=0||!name||name.length>120){
      $('canvasMessage').textContent='أدخل إحداثيات وأبعاداً صحيحة واسماً للعنصر.';
      syncItemProperties();return;
    }
    recordHistory();
    Object.assign(items[selected],{x:values[0],y:values[1],w:values[2],h:values[3],name});
    $('canvasMessage').textContent='تم تحديث خصائص العنصر المحدد.';
    draw();
  };
  function point(e){
    const r=canvas.getBoundingClientRect(), {w,h}=dims();
    return {x:(e.clientX-r.left-w/2)/zoom+w/2,y:(e.clientY-r.top-h/2)/zoom+h/2};
  }
  function hit(p){for(let i=items.length-1;i>=0;i--){const a=items[i];if(p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h)return i;}return -1;}
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=point(e);
    if(['room','wall','door','window','furniture','beam','column','slab'].includes(tool)){recordHistory();pointer={start:p,current:p};draw();return;}
    const idx=hit(p);
    if(tool==='erase'){if(idx>=0){recordHistory();items.splice(idx,1);}selected=-1;draw();return;}
    selected=idx;
    if(idx>=0){recordHistory();dragOffset={x:p.x-items[idx].x,y:p.y-items[idx].y,originalX:items[idx].x,originalY:items[idx].y};}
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
      if(w>12&&h>12){
        const kind=tool;
        let shape={x,y,w,h};
        if(kind==='wall'){
          const thickness=Math.max(7,Math.min(16,Math.min(w,h)||9));
          if(w>=h){shape.y=y+h/2-thickness/2;shape.h=thickness;}else{shape.x=x+w/2-thickness/2;shape.w=thickness;}
        }
        if(kind==='beam'){const thickness=Math.max(10,Math.min(22,Math.min(w,h)||14));if(w>=h){shape.y=y+h/2-thickness/2;shape.h=thickness;}else{shape.x=x+w/2-thickness/2;shape.w=thickness;}}
        if(kind==='column'){const side=Math.max(18,Math.min(36,Math.min(w,h)));shape={x:x+w/2-side/2,y:y+h/2-side/2,w:side,h:side};}
        if(kind==='slab'){shape.kind='slab';}
        if(kind==='door'||kind==='window'){
          if(w>=h){shape.h=Math.max(8,Math.min(16,h));shape.y=y+(h-shape.h)/2;}
          else{shape.w=Math.max(8,Math.min(16,w));shape.x=x+(w-shape.w)/2;}
        }
        const defaults={room:'مساحة',wall:'جدار',door:'باب',window:'نافذة',furniture:'قطعة أثاث',beam:'كمرة',column:'عمود',slab:'بلاطة'};
        items.push({...shape,name:$('roomLabel').value.trim()||defaults[kind],color:$('itemColor').value||colors[items.length%colors.length],kind});
        selected=items.length-1;
      }
    }
    pointer=null;dragOffset=null;draw();
  }
  function cancelPointer(){
    if(dragOffset&&selected>=0&&items[selected]){items[selected].x=dragOffset.originalX;items[selected].y=dragOffset.originalY;}
    pointer=null;dragOffset=null;draw();
  }
  canvas.addEventListener('pointerup',endPointer);
  canvas.addEventListener('pointercancel',cancelPointer);
  document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===btn));
    const assistant=btn.dataset.tab==='assistant';
    $('assistantPanel').hidden=!assistant;$('manualPanel').hidden=assistant;
    mode=assistant?'مساعد':'يدوي';$('modeLabel').textContent=mode;
  }));
  document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>{
    tool=btn.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===btn));
    const messages={room:'اسحب لرسم مساحة معمارية.',wall:'اسحب لتحديد اتجاه وطول الجدار.',door:'اسحب لتحديد موضع وحجم الباب.',window:'اسحب لتحديد موضع وحجم النافذة.',furniture:'اسحب لرسم قطعة أثاث داخل الفراغ.',beam:'اسحب لرسم كمرة أفقية أو رأسية.',column:'اسحب لتحديد موضع العمود الإنشائي.',slab:'اسحب لرسم حدود البلاطة.',erase:'المس العنصر لحذفه.',select:'اختر عنصراً لتحريكه.'};
    $('canvasMessage').textContent=messages[tool]||'اختر أداة الرسم.';
  }));
  $('deleteSelected').onclick=()=>{if(selected>=0){recordHistory();items.splice(selected,1);selected=-1;draw();}};
  $('undoAction').onclick=undo;$('redoAction').onclick=redo;
  $('toggleAxes').onclick=()=>{showAxes=!showAxes;$('toggleAxes').classList.toggle('active',showAxes);draw();};
  $('toggleGrid').onclick=()=>{showGrid=!showGrid;document.querySelector('.canvas-wrap').classList.toggle('grid-off',!showGrid);$('toggleGrid').classList.toggle('active',showGrid);};
  $('resetPlan').onclick=()=>{if(confirm('هل تريد مسح عناصر المخطط الحالية؟')){recordHistory();items=[];selected=-1;draw();}};
  $('zoomIn').onclick=()=>{zoom=Math.min(2.2,zoom+.15);draw();};
  $('zoomOut').onclick=()=>{zoom=Math.max(.55,zoom-.15);draw();};
  $('fitView').onclick=()=>{zoom=1;draw();};
  $('newProject').onclick=$('newProjectTop').onclick=()=>{if(items.length&&!confirm('بدء مشروع جديد؟ احفظ مشروعك الحالي أولاً إذا أردت الاحتفاظ به.'))return;items=[];selected=-1;zoom=1;undoStack=[];redoStack=[];window.lovaCurrentProjectId=null;$('projectName').value='مشروع جديد';setSpecialtyAndProgram('','');$('projectPrompt').value='';$('saveStatus').textContent='مشروع جديد غير محفوظ';draw();updateHistoryButtons();};
  const projectsKey='lova-projects-v1';
  const makeId=()=>('p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8));
  function readProjects(){try{const p=JSON.parse(localStorage.getItem(projectsKey)||'{}');return p&&typeof p==='object'?p:{};}catch(e){return {};}}
  function currentProject(){return {name:$('projectName').value.trim()||'مشروع دون اسم',specialty:$('specialtyName').value.trim(),program:$('programName').value.trim(),items:cloneState().items,zoom,savedAt:new Date().toISOString()};}
  function saveProject(){
    try{const all=readProjects(),id=window.lovaCurrentProjectId||makeId();all[id]=currentProject();localStorage.setItem(projectsKey,JSON.stringify(all));window.lovaCurrentProjectId=id;localStorage.setItem('lova-project-v1',JSON.stringify(all[id]));$('saveStatus').textContent='تم حفظ المشروع على هذا الجهاز';renderProjects();}
    catch(e){$('saveStatus').textContent='تعذر الحفظ؛ قد تكون مساحة المتصفح ممتلئة.';}
  }
  $('saveProject').onclick=saveProject;
  function renderProjects(){
    const list=$('projectsList');if(!list)return;const all=readProjects(),entries=Object.entries(all).sort((a,b)=>(b[1].savedAt||'').localeCompare(a[1].savedAt||''));
    list.innerHTML='';
    if(!entries.length){list.innerHTML='<div class="empty-projects">لا توجد مشاريع محفوظة بعد. احفظ مشروعك ليظهر هنا.</div>';return;}
    entries.forEach(([id,p])=>{const row=document.createElement('div');row.className='project-row';const info=document.createElement('div');const title=document.createElement('strong');title.textContent=p.name||'مشروع دون اسم';const meta=document.createElement('small');meta.textContent=[p.specialty,p.program,(Array.isArray(p.items)?p.items.length:0)+' عنصر',p.savedAt?new Date(p.savedAt).toLocaleString('ar'):''].filter(Boolean).join(' · ');info.append(title,meta);const actions=document.createElement('div');actions.className='project-row-actions';const open=document.createElement('button');open.className='outline';open.textContent='فتح';open.onclick=()=>openProject(id);const del=document.createElement('button');del.className='outline';del.textContent='حذف';del.onclick=()=>{if(!confirm('حذف هذا المشروع المحفوظ نهائياً من هذا المتصفح؟'))return;const p=readProjects();delete p[id];localStorage.setItem(projectsKey,JSON.stringify(p));if(window.lovaCurrentProjectId===id)window.lovaCurrentProjectId=null;renderProjects();};actions.append(open,del);row.append(info,actions);list.appendChild(row);});
  }
  function openProject(id){
    const p=readProjects()[id];if(!p||!Array.isArray(p.items))return;
    items=p.items;zoom=Number(p.zoom)||1;selected=-1;window.lovaCurrentProjectId=id;$('projectName').value=p.name||'مشروع دون اسم';setSpecialtyAndProgram(p.specialty||'',p.program||'');$('saveStatus').textContent='تم فتح المشروع المحفوظ';undoStack=[];redoStack=[];draw();updateHistoryButtons();$('projectsDrawer').hidden=true;
  }
  $('projectsToggle').onclick=()=>{const drawer=$('projectsDrawer');drawer.hidden=!drawer.hidden;if(!drawer.hidden)renderProjects();};
  $('projectsClose').onclick=()=>$('projectsDrawer').hidden=true;
  function loadSaved(){
    try{const all=readProjects(),ids=Object.keys(all);if(ids.length){const latest=ids.sort((a,b)=>(all[b].savedAt||'').localeCompare(all[a].savedAt||''))[0];openProject(latest);return;}
      const raw=localStorage.getItem('lova-project-v1');if(!raw)return;const d=JSON.parse(raw);if(Array.isArray(d.items)){items=d.items;$('projectName').value=d.name||'مشروعي الأول';setSpecialtyAndProgram(d.specialty||'',d.program||'');zoom=d.zoom||1;}
    }catch(e){/* Ignore invalid local browser data. */}
  }
  function downloadFile(name,content,type){
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const xmlEscape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
  const fileBase=()=>($('projectName').value.trim()||'lova-project').replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,60);
  $('exportSVG').onclick=()=>{
    const pad=20,minX=items.length?Math.min(...items.map(x=>x.x)):0,minY=items.length?Math.min(...items.map(x=>x.y)):0;
    const maxX=items.length?Math.max(...items.map(x=>x.x+x.w)):300,maxY=items.length?Math.max(...items.map(x=>x.y+x.h)):200;
    const width=Math.max(1,maxX-minX+pad*2),height=Math.max(1,maxY-minY+pad*2);
    const shapes=items.map(it=>{
      const x=it.x-minX+pad,y=it.y-minY+pad;
      if(it.kind==='graphic-circle')return '<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" rx="'+(it.w/2)+'" ry="'+(it.h/2)+'" fill="'+xmlEscape(it.color||'#c5b98d')+'" stroke="#59663c" stroke-width="2"/>';
      if(it.kind==='graphic-line')return '<path d="M '+x+' '+(y+it.h/2)+' H '+(x+it.w)+'" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="'+Math.max(2,it.h)+'"/>';
      if(it.kind==='graphic-title'||it.kind==='graphic-text'||it.kind==='graphic-board'||it.kind==='graphic-background'||it.kind==='graphic-shape'||it.kind==='graphic-palette'||it.kind==='graphic-swatch')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#eee7d7')+'" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="'+(it.kind==='graphic-title'?16:11)+'">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='civil-axis')return '<path d="M '+x+' '+y+' L '+(x+it.w)+' '+(y+it.h)+'" fill="none" stroke="#9a9b83" stroke-dasharray="5 4"/>';
      if(it.kind==='civil-column')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#687342')+'" stroke="#303728" stroke-width="2"/><path d="M '+(x+it.w/2)+' '+y+' V '+(y+it.h)+' M '+x+' '+(y+it.h/2)+' H '+(x+it.w)+'" stroke="#fffdf8"/>';
      if(it.kind==='civil-beam')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#9a9b83')+'" stroke="#303728" stroke-width="2"/>';
      if(it.kind==='civil-slab'||it.kind==='civil-footing'||it.kind==='civil-grid'||it.kind==='civil-schedule'||it.kind==='civil-schedule-row'||it.kind==='civil-note'||it.kind==='civil-dimension')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#d7dfc5')+'" fill-opacity=".35" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="11">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='scad-circle')return '<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" rx="'+(it.w/2)+'" ry="'+(it.h/2)+'" fill="'+xmlEscape(it.color||'#687342')+'" fill-opacity=".2" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='scad-square')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#687342')+'" fill-opacity=".2" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='freecad-circle'||it.kind==='dxf-circle')return '<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" rx="'+Math.abs(it.w/2)+'" ry="'+Math.abs(it.h/2)+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='krita-raster'&&it.raster)return '<image x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" href="'+it.raster+'"/>';
      if(String(it.kind||'').startsWith('landscape-')){
        const fill=xmlEscape(it.color||'#71834d');
        if(it.kind==='landscape-path')return '<path d="M '+x+' '+(y+it.h/2)+' H '+(x+it.w)+'" stroke="'+fill+'" stroke-width="'+Math.max(3,it.landscape?.width||4)+'" fill="none"/>';
        if(it.kind==='landscape-tree'||it.kind==='landscape-vector')return '<circle cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" r="'+Math.max(4,Math.min(it.w,it.h)/2)+'" fill="'+fill+'" fill-opacity=".4" stroke="'+fill+'"/>';
        if(it.kind==='landscape-raster-stats'&&Array.isArray(it.landscape?.values)){const vals=it.landscape.values,cols=it.landscape.columns||1,rows=it.landscape.rows||1,lo=it.landscape.min||0,span=(it.landscape.max-lo)||1,cw=it.w/cols,ch=it.h/rows;return vals.map((v,n)=>'<rect x="'+(x+(n%cols)*cw)+'" y="'+(y+Math.floor(n/cols)*ch)+'" width="'+cw+'" height="'+ch+'" fill="'+fill+'" fill-opacity="'+(.15+((v-lo)/span)*.7)+'"/>').join('');}if(it.kind==='landscape-feature'&&it.landscape?.geometry){const g=it.landscape.geometry,b=it.landscape.bbox||[0,0,1,1],sx=b[2]-b[0]||1,sy=b[3]-b[1]||1,pairs=[],walk=v=>{if(Array.isArray(v)&&v.length>=2&&Number.isFinite(+v[0])&&Number.isFinite(+v[1]))pairs.push(v);else if(Array.isArray(v))v.forEach(walk);};walk(g.coordinates);const points=pairs.map(v=>[x+(v[0]-b[0])/sx*it.w,y+it.h-(v[1]-b[1])/sy*it.h]);if(g.type==='Point'||g.type==='MultiPoint')return points.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="'+fill+'"/>').join('');return '<path d="'+points.map((p,n)=>(n?'L ':'M ')+p[0]+' '+p[1]).join(' ')+' '+(['Polygon','MultiPolygon'].includes(g.type)?'Z':'')+'" fill="'+fill+'" fill-opacity=".2" stroke="'+fill+'" stroke-width="2"/>';}
        return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+fill+'" fill-opacity=".25" stroke="'+fill+'"/>';
      }
      if(it.kind==='qgis-feature'||it.kind==='ifc-entity')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#9a9b83')+'" fill-opacity=".18" stroke="'+xmlEscape(it.color||'#9a9b83')+'" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="10">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='inkscape-vector'&&it.vector?.type==='circle')return '<circle cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" r="'+(it.w/2)+'" fill="'+xmlEscape(it.color)+'" fill-opacity=".25" stroke="'+xmlEscape(it.color)+'" stroke-width="2"/>';
      if(it.kind==='inkscape-vector'&&it.vector?.type==='line')return '<line x1="'+x+'" y1="'+y+'" x2="'+(x+it.w)+'" y2="'+(y+it.h)+'" stroke="'+xmlEscape(it.color)+'" stroke-width="3"/>';
      if(it.kind==='inkscape-vector')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color)+'" fill-opacity=".25" stroke="'+xmlEscape(it.color)+'" stroke-width="2"/>';
      if(it.kind==='blender-3d-primitive')return it.sceneKind==='cylinder'?'<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h*.18)+'" rx="'+(it.w/2)+'" ry="'+(it.h*.18)+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/><path d="M '+x+' '+(y+it.h*.18)+' V '+(y+it.h*.82)+' M '+(x+it.w)+' '+(y+it.h*.18)+' V '+(y+it.h*.82)+'" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/><ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h*.82)+'" rx="'+(it.w/2)+'" ry="'+(it.h*.18)+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>':'<path d="M '+x+' '+y+' L '+(x+it.w*.25)+' '+(y-it.h*.2)+' L '+(x+it.w*1.25)+' '+(y-it.h*.2)+' L '+(x+it.w)+' '+y+' Z M '+x+' '+y+' V '+(y+it.h)+' H '+(x+it.w)+' V '+y+' M '+(x+it.w)+' '+y+' L '+(x+it.w*1.25)+' '+(y-it.h*.2)+' V '+(y+it.h*.8)+' L '+(x+it.w)+' '+(y+it.h)+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='freecad-rect')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='dxf-line')return '<line x1="'+x+'" y1="'+y+'" x2="'+(x+it.w)+'" y2="'+(y+it.h)+'" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='freecad-circle'||it.kind==='dxf-circle')return '<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" rx="'+Math.abs(it.w/2)+'" ry="'+Math.abs(it.h/2)+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='freecad-rect')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="none" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='dxf-line')return '<line x1="'+x+'" y1="'+y+'" x2="'+(x+it.w)+'" y2="'+(y+it.h)+'" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='arch-door')return '<path d="M '+x+' '+(y+it.h/2)+' L '+(x+it.w)+' '+(y+it.h/2)+' M '+x+' '+(y+it.h/2)+' A '+it.w+' '+it.w+' 0 0 1 '+(x+it.w)+' '+(y-it.w/2)+'" fill="none" stroke="#d47b3d" stroke-width="2"/>';
      if(it.kind==='arch-window')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="#b8d4d7" stroke="#3d8290" stroke-width="3"/><path d="M '+(x+it.w/2)+' '+y+' V '+(y+it.h)+'" stroke="#3d8290" stroke-width="2"/>';
      if(it.kind==='arch-wall')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#687342')+'" stroke="#59663c" stroke-width="1"/>';
      if(it.kind==='arch-room')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#d7dfc5')+'" fill-opacity=".28" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="12">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='arch-grid'){
        const grid=[];for(let n=1;n<4;n++){grid.push('<path d="M '+(x+it.w*n/4)+' '+y+' V '+(y+it.h)+'" stroke="#b9b99f" stroke-width="1"/>');grid.push('<path d="M '+x+' '+(y+it.h*n/4)+' H '+(x+it.w)+'" stroke="#b9b99f" stroke-width="1"/>');}
        return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="#fffdf8" stroke="#59663c" stroke-width="2"/>'+grid.join('')+'<text x="'+(x+it.w/2)+'" y="'+(y+it.h+16)+'" text-anchor="middle" font-family="sans-serif" font-size="11">'+xmlEscape(it.name)+'</text>';
      }
      if(it.kind==='arch-dimension')return '<path d="M '+x+' '+(y+it.h/2)+' H '+(x+it.w)+' M '+x+' '+(y+it.h/2-7)+' V '+(y+it.h/2+7)+' M '+(x+it.w)+' '+(y+it.h/2-7)+' V '+(y+it.h/2+7)+'" fill="none" stroke="#9a9b83" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y-5)+'" text-anchor="middle" font-family="sans-serif" font-size="11">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='arch-note')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#d7dfc5')+'" fill-opacity=".35" stroke="#59663c" stroke-width="1"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="11">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='interior-krita-raster'&&it.raster)return '<image x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" href="'+it.raster+'"/>';
      if(it.kind==='interior-sketch-circle')return '<ellipse cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" rx="'+Math.abs(it.w/2)+'" ry="'+Math.abs(it.h/2)+'" fill="none" stroke="'+xmlEscape(it.color||'#87936a')+'" stroke-width="2"/>';
      if(it.kind==='interior-vector'&&it.interior?.vector?.shape==='circle')return '<circle cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" r="'+(it.interior.vector.radius||it.w/2)+'" fill="'+xmlEscape(it.interior.vector.fill||it.color)+'"/>';
      if(it.kind==='interior-vector'&&it.interior?.vector?.shape==='line')return '<line x1="'+x+'" y1="'+y+'" x2="'+(x+it.w)+'" y2="'+(y+it.h)+'" stroke="'+xmlEscape(it.color||'#687342')+'" stroke-width="2"/>';
      if(it.kind==='interior-image-layer')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.interior?.layer?.fill||it.color||'#eee7d7')+'" fill-opacity="'+(Number.isFinite(it.interior?.layer?.opacity)?it.interior.layer.opacity:1)+'"/>';
      if(it.kind==='interior-sketch-rect')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="none" stroke="'+xmlEscape(it.color||'#87936a')+'" stroke-width="2"/>';
      if(it.kind==='interior-material-board')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#eee7d7')+'" fill-opacity=".3" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="12">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='interior-room')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#eee7d7')+'" fill-opacity=".3" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="12">'+xmlEscape(it.name)+'</text>';
      if(it.kind==='interior-wall')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#687342')+'" stroke="#59663c" stroke-width="1"/>';
      if(it.kind==='interior-sofa')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" rx="8" fill="'+xmlEscape(it.color||'#d7dfc5')+'" stroke="#59663c" stroke-width="2"/><path d="M '+(x+it.w*.34)+' '+(y+4)+' V '+(y+it.h-4)+' M '+(x+it.w*.66)+' '+(y+4)+' V '+(y+it.h-4)+'" stroke="#59663c" stroke-width="1.2"/>';
      if(it.kind==='interior-bed')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" rx="5" fill="'+xmlEscape(it.color||'#e7d6bd')+'" stroke="#59663c" stroke-width="2"/><rect x="'+(x+5)+'" y="'+(y+5)+'" width="'+Math.max(1,it.w*.42-7)+'" height="'+Math.max(1,it.h*.16)+'" rx="3" fill="#fffdf8" stroke="#9a9b83"/><rect x="'+(x+it.w*.58)+'" y="'+(y+5)+'" width="'+Math.max(1,it.w*.42-7)+'" height="'+Math.max(1,it.h*.16)+'" rx="3" fill="#fffdf8" stroke="#9a9b83"/>';
      if(it.kind==='interior-table')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" rx="3" fill="'+xmlEscape(it.color||'#c5b98d')+'" stroke="#59663c" stroke-width="2"/><path d="M '+(x+it.w*.25)+' '+(y+it.h)+' V '+(y+it.h+5)+' M '+(x+it.w*.75)+' '+(y+it.h)+' V '+(y+it.h+5)+'" stroke="#59663c" stroke-width="2"/>';
      if(it.kind==='interior-storage')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#9a9b83')+'" stroke="#59663c" stroke-width="2"/><path d="M '+x+' '+(y+it.h/2)+' H '+(x+it.w)+'" stroke="#59663c" stroke-width="1.5"/>';
      if(it.kind==='interior-light')return '<circle cx="'+(x+it.w/2)+'" cy="'+(y+it.h/2)+'" r="'+Math.max(2,Math.min(it.w,it.h)*.35)+'" fill="'+xmlEscape(it.color||'#d47b3d')+'" stroke="#59663c" stroke-width="1.5"/><path d="M '+(x+it.w/2)+' '+(y-4)+' V '+(y+it.h+4)+' M '+(x-4)+' '+(y+it.h/2)+' H '+(x+it.w+4)+'" stroke="#d47b3d" stroke-width="1"/>';
      if(it.kind==='interior-material')return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#d7dfc5')+'" stroke="#59663c" stroke-width="1.5"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="11">'+xmlEscape(it.name)+'</text>';
      return '<rect x="'+x+'" y="'+y+'" width="'+it.w+'" height="'+it.h+'" fill="'+xmlEscape(it.color||'#7b8956')+'" fill-opacity=".18" stroke="#59663c" stroke-width="2"/><text x="'+(x+it.w/2)+'" y="'+(y+it.h/2)+'" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="12">'+xmlEscape(it.name)+'</text>';
    }).join('');
    downloadFile(fileBase()+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+shapes+'</svg>','image/svg+xml;charset=utf-8');
  };
  $('exportDXF').onclick=()=>{
    const out=['0','SECTION','2','ENTITIES'];
    items.forEach(it=>{const x=it.x,y=-it.y,w=it.w,h=it.h;out.push('0','LWPOLYLINE','8','0','90','4','70','1','10',String(x),'20',String(y),'10',String(x+w),'20',String(y),'10',String(x+w),'20',String(y-h),'10',String(x),'20',String(y-h));});
    out.push('0','ENDSEC','0','EOF');downloadFile(fileBase()+'.dxf',out.join('\n'),'application/dxf');
  };
  $('exportCSV').onclick=()=>{
    const rows=[['name','x','y','width','height','area_px2','color'],...items.map(it=>[it.name,it.x,it.y,it.w,it.h,it.w*it.h,it.color||''])];
    const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    downloadFile(fileBase()+'-report.csv','\ufeff'+csv,'text/csv;charset=utf-8');
  };
  $('exportJSON').onclick=()=>downloadFile(fileBase()+'.json',JSON.stringify(currentProject(),null,2),'application/json;charset=utf-8');
  $('importJSON').onchange=async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{const data=JSON.parse(await file.text());if(!data||!Array.isArray(data.items)||data.items.length>10000||!data.items.every(it=>it&&['x','y','w','h'].every(k=>Number.isFinite(Number(it[k])))&&Math.abs(Number(it.x))<=100000&&Math.abs(Number(it.y))<=100000&&Number(it.w)>0&&Number(it.h)>0&&Number(it.w)<=100000&&Number(it.h)<=100000&&typeof it.name==='string'&&it.name.length<=120))throw new Error('invalid');
      recordHistory();items=data.items.map(it=>({...it,x:Number(it.x),y:Number(it.y),w:Number(it.w),h:Number(it.h),name:it.name,color:typeof it.color==='string'&&/^#[0-9a-f]{6}$/i.test(it.color)?it.color:colors[0],kind:typeof it.kind==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(it.kind)?it.kind:'brand'}));setSpecialtyAndProgram(String(data.specialty||''),String(data.program||''));zoom=Math.min(2.2,Math.max(.55,Number(data.zoom)||1));$('projectName').value=String(data.name||file.name.replace(/\.json$/i,''));window.lovaCurrentProjectId=null;draw();$('saveStatus').textContent='تم استيراد المشروع؛ احفظه لإضافته إلى مشاريعي.';
    }catch(err){$('saveStatus').textContent='ملف المشروع غير صالح أو غير مدعوم.';}finally{e.target.value='';}
  };
  const numberWords={'واحدة':1,'واحد':1,'واحدةً':1,'اثنتين':2,'اثنان':2,'اثنين':2,'ثلاث':3,'ثلاثة':3,'ثلاثه':3,'أربع':4,'اربع':4,'أربعة':4,'أربعه':4,'خمس':5,'خمسة':5,'ست':6,'ستة':6,'سبع':7,'سبعة':7,'ثمان':8,'ثمانية':8};
  function numberValue(raw){
    if(raw==null)return null;const normalized=String(raw).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    return Number(normalized)||numberWords[raw]||null;
  }
  function countFor(text,terms){
    if(terms.some(t=>t.includes('حمام'))&&/حمامين|حمامتين/.test(text))return 2;
    if(terms.some(t=>t.includes('غرف'))&&/غرفتين|غرفتي نوم/.test(text))return 2;
    const token='(\\d{1,2}|[٠-٩]{1,2}|واحدة|واحد|اثنتين|اثنان|اثنين|ثلاث|ثلاثة|ثلاثه|أربع|اربع|أربعة|أربعه|خمس|خمسة|ست|ستة|سبع|سبعة|ثمان|ثمانية)';
    const alternatives=terms.join('|');
    const before=new RegExp(token+'\\s*(?:'+alternatives+')','i').exec(text);
    const after=new RegExp('(?:'+alternatives+')\\s*'+token,'i').exec(text);
    if(before)return numberValue(before[1]);
    if(after)return numberValue(after[1]);
    return new RegExp('(?:'+alternatives+')','i').test(text)?1:0;
  }
  function deriveRooms(text){
    const rooms=[];
    const bedrooms=countFor(text,['غرف نوم','غرفة نوم','غرفه نوم']);
    const living=countFor(text,['صالات','صالة','مجلس','صالون','جلسة','غرفة معيشة']);
    const kitchens=countFor(text,['مطابخ','مطبخ']);
    const baths=countFor(text,['حمامات','حمام']);
    for(let i=0;i<Math.min(bedrooms,8);i++)rooms.push('غرفة نوم '+(i+1));
    for(let i=0;i<Math.min(living,3);i++)rooms.push(i?'صالة '+(i+1):'صالة / مجلس');
    for(let i=0;i<Math.min(kitchens,2);i++)rooms.push(i?'مطبخ '+(i+1):'مطبخ');
    for(let i=0;i<Math.min(baths,4);i++)rooms.push('حمام '+(i+1));
    if(/مكتبة/.test(text))rooms.push('مكتبة');
    if(/مختبر|معمل/.test(text))rooms.push('مختبر');
    if(/إدارة|ادارة/.test(text))rooms.push('إدارة');
    if(/فناء|حديقة/.test(text))rooms.push('فناء / حديقة');
    if(/فصول|صفوف/.test(text)){const n=countFor(text,['فصول','صفوف']);for(let i=0;i<Math.min(n,12);i++)rooms.push('فصل '+(i+1));}
    if(!rooms.length)rooms.push('مساحة رئيسية','غرفة','خدمات');
    return rooms.slice(0,20);
  }
  function parseDimensions(text){
    const m=/([0-9٠-٩]{1,3}(?:[.,][0-9٠-٩]+)?)\s*[×xX*]\s*([0-9٠-٩]{1,3}(?:[.,][0-9٠-٩]+)?)/.exec(text);
    if(!m)return null;
    const a=Number(m[1].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',','.'));
    const b=Number(m[2].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',','.'));
    return a>0&&b>0&&a<=500&&b<=500?{width:a,height:b}:null;
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function findTargetForEdit(text){
    const words=[['فناء',['فناء','حديقة']],['مطبخ',['مطبخ']],['صالة',['صالة','مجلس','صالون']],['حمام',['حمام']],['غرفة نوم',['غرفة نوم','غرف نوم']],['مكتبة',['مكتبة']],['مختبر',['مختبر','معمل']],['فصل',['فصل','صف']]];
    for(const [name,keys] of words){if(keys.some(k=>text.includes(k))){const idx=items.findIndex(it=>(it.name||'').includes(name)||keys.some(k=>(it.name||'').includes(k)));if(idx>=0)return idx;}}
    return -1;
  }
  function applyAssistantEdit(text){
    const lower=text.toLowerCase();
    const add=/أضف|اضف|إضافة|اضافة|أنشئ|انشئ|ضيف/.test(lower);
    const remove=/احذف|حذف|أزل|ازل|إزالة|ازالة/.test(lower);
    const enlarge=/كبر|كبّر|وسّع|وسع|اجعل.*أكبر|اجعل.*اكبر/.test(lower);
    const shrink=/صغر|صغّر|قلل|قلّل/.test(lower);
    const editIntent=add||remove||enlarge||shrink||/عدّل|عدل|غيّر|غير|انقل|حرّك|حرك/.test(lower);
    if(!editIntent)return {handled:false};
    const target=findTargetForEdit(text);
    if((enlarge||shrink)&&target>=0){
      recordHistory();const it=items[target],factor=enlarge?1.2:.8;
      const nw=Math.max(24,it.w*factor),nh=Math.max(24,it.h*factor);
      it.x-=(nw-it.w)/2;it.y-=(nh-it.h)/2;it.w=nw;it.h=nh;
      $('canvasMessage').textContent='تم تعديل أبعاد «'+it.name+'». راجع القياسات قبل اعتماد التصميم.';
      draw();return {handled:true,changed:true};
    }
    if(remove&&target>=0){
      recordHistory();const name=items[target].name;items.splice(target,1);selected=-1;
      $('canvasMessage').textContent='تم حذف «'+name+'» من المخطط.';draw();return {handled:true,changed:true};
    }
    if(add){
      const candidates=[['غرفة نوم',['غرفة نوم','غرف نوم','غرفتين','غرفة']],['مطبخ',['مطبخ']],['حمام',['حمام']],['صالة',['صالة','مجلس']],['فناء',['فناء','حديقة']],['مكتبة',['مكتبة']],['مختبر',['مختبر','معمل']],['فصل',['فصل','صف']]];
      const chosen=candidates.find(([name,keys])=>keys.some(k=>text.includes(k)));
      if(!chosen)return {handled:true,changed:false,message:'لم أتعرف على العنصر المطلوب إضافته. اذكر اسمه بوضوح.'};
      const [name,keys]=chosen;
      const count=Math.max(1,Math.min(8,countFor(text,keys)));
      const boundary=items.find(it=>it.kind==='boundary'),base=items.filter(it=>it.kind!=='boundary').length;
      const w=boundary?Math.max(45,boundary.w/4):110,h=boundary?Math.max(40,boundary.h/4):80;
      recordHistory();
      for(let n=0;n<count;n++){
        const index=base+n;
        const x=boundary?boundary.x+12+(index%3)*(w+8):35+(index%3)*(w+8);
        const y=boundary?boundary.y+12+Math.floor(index/3)*(h+8):35+Math.floor(index/3)*(h+8);
        items.push({x,y,w,h,name:name+' '+(index+1),color:colors[index%colors.length]});
      }
      $('canvasMessage').textContent='تمت إضافة '+count+' عنصر/عناصر من نوع «'+name+'». راجع التوزيع والأبعاد.';
      draw();return {handled:true,changed:true};
    }
    return {handled:true,changed:false,message:target<0?'لم أجد العنصر المطلوب في المخطط. حدده أو اذكر اسمه كما يظهر.':'لم أتمكن من تنفيذ هذا التعديل بهذه الصياغة.'};
  }
  async function generatePlanFromPrompt(text){
    const box=$('generation'),steps=$('generationSteps');
    box.hidden=false;steps.innerHTML='';
    const planSteps=['قراءة الوصف واستخراج العناصر','تحديد أبعاد مساحة المشروع','توزيع العناصر على مساحة العمل','رسم العناصر وإتاحة تعديلها'];
    planSteps.forEach(s=>{const li=document.createElement('li');li.textContent=s;steps.appendChild(li);});
    const lis=[...steps.children];$('generatePlan').disabled=true;
    $('generationTitle').textContent='مساعد LOVA: إنشاء المخطط الأولي';
    $('generationPercent').textContent='0%';$('progressBar').style.width='0%';
    recordHistory();items=[];selected=-1;draw();
    const names=deriveRooms(text),{w,h}=dims(),site=parseDimensions(text);
    lis[0].classList.add('done');$('generationPercent').textContent='15%';$('progressBar').style.width='15%';
    await wait(180);
    const roomCount=names.length,cols=Math.min(4,Math.ceil(Math.sqrt(roomCount))),rows=Math.ceil(roomCount/cols);
    const scale=site?Math.max(.5,Math.min(15,(w-100)/site.width,(h-100)/site.height)):1;
    const planW=site?site.width*scale:Math.min(w-80,cols*145),planH=site?site.height*scale:Math.min(h-80,rows*100);
    const startX=(w-planW)/2,startY=(h-planH)/2,gap=8;
    const cellW=Math.max(48,(planW-gap*(cols+1))/cols),cellH=Math.max(42,(planH-gap*(rows+1))/rows);
    lis[1].classList.add('done');$('generationPercent').textContent='30%';$('progressBar').style.width='30%';
    await wait(180);
    if(site)items.push({x:startX,y:startY,w:planW,h:planH,name:'حدود المشروع · '+site.width+' × '+site.height+' م',color:'#687342',kind:'boundary'});
    for(let i=0;i<roomCount;i++){
      const col=i%cols,row=Math.floor(i/cols);
      items.push({x:startX+gap+col*(cellW+gap),y:startY+gap+row*(cellH+gap),w:cellW,h:cellH,name:names[i],color:colors[i%colors.length]});
      $('generationPercent').textContent=Math.round(30+(i+1)/roomCount*65)+'%';
      $('progressBar').style.width=$('generationPercent').textContent;draw();
      await wait(90);
    }
    lis[2].classList.add('done');lis[3].classList.add('done');
    $('generationPercent').textContent='100%';$('progressBar').style.width='100%';
    $('generationTitle').textContent='اكتمل إنشاء المخطط الأولي';
    $('canvasMessage').textContent='أنشأ المساعد '+roomCount+' عنصراً من الوصف'+(site?' مع حدود '+site.width+' × '+site.height+' م':'')+'. هذه نتيجة تخطيط محلي أولي وليست مخططاً هندسياً معتمداً.';
    $('generatePlan').disabled=false;
    document.querySelector('[data-tab="manual"]').click();
  }
  $('generatePlan').onclick=async()=>{
    const prompt=$('projectPrompt').value.trim();
    if(!prompt){$('canvasMessage').textContent='اكتب وصف المشروع أو طلب التعديل أولاً.';$('projectPrompt').focus();return;}
    if(items.length){
      const edit=applyAssistantEdit(prompt);
      if(edit.handled){
        $('generation').hidden=true;
        if(!edit.changed)$('canvasMessage').textContent=edit.message+' (هذا الإصدار يستخدم قواعد محلية وليس نموذجاً لغوياً).';
        else $('canvasMessage').textContent+=' (منفذ بقواعد محلية؛ لا يوجد نموذج لغوي متصل حالياً).';
        document.querySelector('[data-tab="manual"]').click();return;
      }
    }
    await generatePlanFromPrompt(prompt);
  };

  const pricingDefaults={rate:130,proMonthly:13,proYearly:105,uniYearly:400};
  let pricing={...pricingDefaults};
  function money(value){
    const usd=Number(value)||0, syp=usd*pricing.rate;
    return '$'+usd.toLocaleString('en-US',{maximumFractionDigits:2})+' · '+syp.toLocaleString('en-US',{maximumFractionDigits:2})+' ل.س';
  }
  function renderPlans(){
    const grid=$('plansGrid');if(!grid)return;
    const plans=[
      {name:'Free',price:0,period:'مجاني',desc:'التخصصات الأربعة الأولى متاحة مجاناً.',featured:false},
      {name:'Pro',price:pricing.proMonthly,period:'شهرياً',yearly:pricing.proYearly,desc:'الوصول إلى التخصصات الأربعة والعشرين.',featured:true},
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
  $('ownerClose').onclick=()=>{$('ownerPanel').hidden=true;};
  $('savePricing').onclick=()=>{
    const next={rate:Number($('rateInput').value),proMonthly:Number($('proMonthly').value),proYearly:Number($('proYearly').value),uniYearly:Number($('uniYearly').value)};
    if(Object.values(next).some(v=>!Number.isFinite(v)||v<0)||next.rate<=0){$('pricingStatus').textContent='تحقق من إدخال أرقام صحيحة.';return;}
    pricing=next;
    try{localStorage.setItem('lova-pricing-v1',JSON.stringify(pricing));$('pricingStatus').textContent='تم حفظ الأسعار على هذا الجهاز.';renderPlans();}
    catch(e){$('pricingStatus').textContent='تعذر الحفظ في المتصفح.';}
  };
  $('resetPricing').onclick=()=>{pricing={...pricingDefaults};localStorage.removeItem('lova-pricing-v1');loadPricing();$('pricingStatus').textContent='تمت استعادة القيم الأصلية.';};


  const isNativeLOVAApp=Boolean(window.__TAURI_INTERNALS__);
  let deferredInstallPrompt=null;
  if(isNativeLOVAApp){$('installApp').hidden=true;}
  else window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;$('installApp').hidden=false;});
  $('installApp').onclick=async()=>{
    if(!deferredInstallPrompt){$('saveStatus').textContent='التثبيت غير متاح حالياً في هذا المتصفح.';return;}
    deferredInstallPrompt.prompt();
    const choice=await deferredInstallPrompt.userChoice;
    $('saveStatus').textContent=choice?.outcome==='accepted'?'تم قبول تثبيت LOVA.':'تم إلغاء التثبيت.';
    deferredInstallPrompt=null;$('installApp').hidden=true;
  };
  window.addEventListener('appinstalled',()=>{$('installApp').hidden=true;$('saveStatus').textContent='تم تثبيت LOVA على الجهاز.';});

  function initSpecialtyDirectory(){
    const grid=$('specialtyDirectoryGrid'),search=$('specialtySearch'),count=$('specialtyDirectoryCount');
    if(!grid||!search||!count)return;
    const ordinal=value=>String(value).padStart(2,'0');
    function render(){
      const term=search.value.trim().toLocaleLowerCase();
      const matches=catalog.filter(item=>[item.name,item.id,...(item.programs||[])].some(value=>(value||'').toLocaleLowerCase().includes(term)));
      grid.replaceChildren();
      matches.forEach((specialty,index)=>{
        const card=document.createElement('article');card.className='specialty-directory-card';
        const top=document.createElement('div');top.className='specialty-card-top';
        const number=document.createElement('span');number.className='specialty-card-number';number.textContent=ordinal(catalog.indexOf(specialty)+1);
        const code=document.createElement('span');code.className='specialty-card-code';code.textContent=specialty.id.toUpperCase();
        top.append(number,code);
        const title=document.createElement('h3');title.textContent=specialty.name;
        const summary=document.createElement('p');summary.textContent=(specialty.programs||[]).length+' مسارات مسجلة في دليل هذا التخصص';
        const modes=document.createElement('div');modes.className='specialty-card-modes';
        (specialty.workModes||[]).slice(0,3).forEach(mode=>{const chip=document.createElement('span');chip.textContent=mode;modes.appendChild(chip);});
        const action=document.createElement('button');action.type='button';action.className='specialty-card-action';action.textContent='افتح مساحة التخصص';
        action.addEventListener('click',()=>{
          const firstProgram=(specialty.programs||[])[0]||'';
          setSpecialtyAndProgram(specialty.name,firstProgram);
          if(window.LOVA_SHOW_PAGE)window.LOVA_SHOW_PAGE('workspace');else $('workspace').scrollIntoView({behavior:'smooth',block:'start'});
          $('specialtyName').focus({preventScroll:true});
        });
        card.append(top,title,summary,modes,action);grid.appendChild(card);
      });
      count.textContent=matches.length+' من '+catalog.length+' تخصصاً';
      if(!matches.length){const empty=document.createElement('p');empty.className='specialty-directory-empty';empty.textContent='لم نعثر على تخصص يطابق بحثك.';grid.appendChild(empty);}
    }
    search.addEventListener('input',render);
    render();
  }

  function initProgramDirectory(){
    const specialties=Array.isArray(window.LOVA_CATALOG)?window.LOVA_CATALOG:[];
    const search=$('programSearch'),filter=$('programSpecialtyFilter'),list=$('lovaProgramsList'),count=$('lovaProgramCount');
    if(!search||!filter||!list||!count)return;
    specialties.forEach(specialty=>{
      const option=document.createElement('option');
      option.value=specialty.id;option.textContent=specialty.name;filter.appendChild(option);
    });
    function render(){
      const term=search.value.trim().toLocaleLowerCase(),selected=filter.value;
      list.replaceChildren();let shown=0;
      specialties.filter(s=>!selected||s.id===selected).forEach(specialty=>{
        (specialty.programs||[]).forEach(programName=>{
          const program=(specialty.programInfo||[]).find(item=>item.name===programName);
          const statusText=program?.status||'قيد التصميم داخل LOVA — لم تُوثق وظائف منفذة لهذا المسار بعد';
          const detailText=program?.detail||'هذا المسار ضمن خطة بناء أدوات LOVA الداخلية. لم نعلن محركًا مكتملًا أو وظائف تنفيذية له بعد، ولا يوجد ربط ببرنامج خارجي.';
          const searchable=[programName,statusText,detailText,specialty.name,...(specialty.workModes||[]),...(specialty.tools||[])];
          if(term&&!searchable.some(value=>(value||'').toLocaleLowerCase().includes(term)))return;
          shown++;
          const card=document.createElement('article');card.className='external-tool-group lova-program-card';
          const heading=document.createElement('div');heading.className='external-tool-group-head';
          const title=document.createElement('strong');title.textContent=programName;
          const subtitle=document.createElement('span');subtitle.textContent=specialty.name;
          heading.append(title,subtitle);
          const origin=document.createElement('span');origin.className='lova-program-origin';origin.textContent='تطوير داخلي في LOVA · دون ربط خارجي';
          const statusTitle=document.createElement('h4');statusTitle.className='lova-program-section-title';statusTitle.textContent='حالة التطوير';
          const status=document.createElement('p');status.className='lova-program-status';status.textContent=statusText;
          const detailTitle=document.createElement('h4');detailTitle.className='lova-program-section-title';detailTitle.textContent=program?'الوظائف والقدرات الحالية وحدود المحرك':'وصف مسار التطوير';
          const detail=document.createElement('p');detail.className='lova-program-detail';detail.textContent=detailText;
          const modesTitle=document.createElement('h4');modesTitle.className='lova-program-section-title';modesTitle.textContent='مجالات العمل في التخصص';
          const modes=document.createElement('div');modes.className='specialty-card-modes';
          (specialty.workModes||[]).forEach(mode=>{const chip=document.createElement('span');chip.textContent=mode;modes.appendChild(chip);});
          card.append(heading,origin,statusTitle,status,detailTitle,detail,modesTitle,modes);
          list.appendChild(card);
        });
      });
      count.textContent=shown+' مسارًا وبرنامجًا ضمن كتالوج LOVA';
      if(!shown){const empty=document.createElement('p');empty.className='external-tool-empty';empty.textContent='لا توجد نتائج مطابقة.';list.appendChild(empty);}
    }
    search.addEventListener('input',render);filter.addEventListener('change',render);render();
  }
  initCatalog();initSpecialtyDirectory();initProgramDirectory();loadSaved();renderProjects();loadPricing();resize();window.addEventListener('resize',resize,{passive:true});
  if(typeof ResizeObserver!=='undefined'){
    const canvasResizeObserver=new ResizeObserver(()=>resize());
    const canvasHost=canvas.parentElement||canvas;
    canvasResizeObserver.observe(canvasHost);
  }
  updateHistoryButtons();
})();
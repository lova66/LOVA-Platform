/* LOVA native specialty workbench catalog.
   These are in-platform work modes, not claims of compatibility with commercial software. */
window.LOVA_CATALOG = [
  {id:"architecture",name:"الهندسة المعمارية",programs:["Blender","FreeCAD","BlenderBIM / Bonsai","LibreCAD","OpenSCAD","OpenStudio","That Open Engine","Speckle"],workModes:["مخططات معمارية 2D","تخطيط الكتل والواجهات","دراسة المساحات والوظائف"],programInfo:[
    {name:"Blender",status:"غير مدمج",detail:"برنامج مستقل للنمذجة ثلاثية الأبعاد؛ لا يوجد محرك Blender داخل LOVA حالياً."},
    {name:"FreeCAD",status:"غير مدمج",detail:"برنامج CAD مستقل؛ لا يوجد تشغيل أو تحرير لملفات FreeCAD الأصلية داخل LOVA حالياً."},
    {name:"BlenderBIM / Bonsai",status:"غير مدمج",detail:"إضافة BIM تعمل ضمن Blender؛ لا يوجد تكامل تشغيلي معها داخل LOVA حالياً."},
    {name:"LibreCAD",status:"تبادل DXF فقط",detail:"يدعم LOVA تصدير DXF، لكن LibreCAD نفسه غير مدمج ولا يوجد تبادل ثنائي الاتجاه."},
    {name:"OpenSCAD",status:"غير مدمج",detail:"لا يوجد محرك OpenSCAD أو معاينة/ترجمة SCAD داخل LOVA حالياً."},
    {name:"OpenStudio",status:"غير مدمج",detail:"لا يوجد تشغيل لمحاكاة الطاقة أو قراءة/كتابة نماذج OpenStudio داخل LOVA حالياً."},
    {name:"That Open Engine",status:"غير مدمج",detail:"محرك ويب مرشح لعرض نماذج BIM؛ لم تتم إضافة مكتباته أو عارضه إلى مساحة العمل بعد."},
    {name:"Speckle",status:"غير مدمج",detail:"لا يوجد اتصال بخدمات Speckle أو مصادقة أو مزامنة نماذج حالياً."}
  ],tools:["مخطط معماري 2D","رسم الجدران","إضافة الأبواب والنوافذ","توزيع الفراغات","قياس المساحات","خصائص العناصر","تصدير DXF / SVG / JSON"]},
  {id:"interior",name:"التصميم الداخلي",programs:["3ds Max + V-Ray","AutoCAD","SketchUp","Revit","Blender","Enscape","Twinmotion","Chief Architect"],workModes:["تخطيط الفراغات الداخلية","توزيع الأثاث","لوحة المواد والألوان"],programInfo:[
    {name:"3ds Max + V-Ray",status:"غير مدمج",detail:"لا يوجد محرك 3ds Max أو V-Ray أو تصييرهما داخل LOVA."},
    {name:"AutoCAD",status:"تبادل DXF فقط",detail:"LOVA يصدّر DXF ثنائي الأبعاد؛ لا يوجد تشغيل AutoCAD أو تحرير DWG أصلي."},
    {name:"SketchUp",status:"غير مدمج",detail:"لا يوجد محرك SketchUp أو استيراد/تصدير SKP أصلي داخل LOVA."},
    {name:"Revit",status:"غير مدمج",detail:"لا يوجد محرك Revit أو تحرير RVT أو اتصال Revit API داخل LOVA."},
    {name:"Blender",status:"غير مدمج",detail:"لا يوجد محرك Blender أو تحرير ملفات Blender داخل LOVA."},
    {name:"Enscape",status:"غير مدمج",detail:"لا يوجد محرك Enscape أو عرض لحظي متصل بنماذج Revit/SketchUp."},
    {name:"Twinmotion",status:"غير مدمج",detail:"لا يوجد محرك Twinmotion أو مزامنة مشاهد معه داخل LOVA."},
    {name:"Chief Architect",status:"غير مدمج",detail:"لا يوجد تشغيل Chief Architect أو دعم ملفات المشروع الأصلية حالياً."}
  ],tools:["تخطيط الفراغات الداخلية","رسم الجدران","الأبواب والنوافذ","توزيع الأثاث","لوحة المواد والألوان","مسارات الحركة","قياس المساحات","تصدير DXF / SVG / JSON"]},
  {id:"civil",name:"الهندسة المدنية والإنشائية",programs:["ETABS","SAP2000","AutoCAD Civil 3D","Revit","Tekla Structures","Autodesk InfraWorks","Robot Structural Analysis","SAFE"],workModes:["شبكة المحاور الإنشائية","رسم الكمرات والأعمدة والبلاطات","قياس الأطوال والمساحات وجدول الكميات الأولي"],programInfo:[
    {name:"ETABS",status:"غير مدمج",detail:"لا يوجد محرك تحليل ETABS أو استيراد/تصدير نماذجه الأصلية داخل LOVA."},
    {name:"SAP2000",status:"غير مدمج",detail:"لا يوجد محرك تحليل إنشائي SAP2000 أو اتصال API به."},
    {name:"AutoCAD Civil 3D",status:"تبادل DXF فقط",detail:"يتوفر تصدير DXF ثنائي الأبعاد؛ لا يوجد محرك Civil 3D أو تحرير DWG/سطوح/محاور أصلية."},
    {name:"Revit",status:"غير مدمج",detail:"لا يوجد محرك Revit أو اتصال Revit API أو تحرير ملفات RVT."},
    {name:"Tekla Structures",status:"غير مدمج",detail:"لا يوجد محرك Tekla أو إنشاء/تحرير نماذجها الإنشائية."},
    {name:"Autodesk InfraWorks",status:"غير مدمج",detail:"لا يوجد محرك InfraWorks أو نمذجة بنية تحتية ثلاثية الأبعاد."},
    {name:"Robot Structural Analysis",status:"غير مدمج",detail:"لا يوجد محرك Robot أو تحليل إنشائي متصل به."},
    {name:"SAFE",status:"غير مدمج",detail:"لا يوجد محرك SAFE أو تحليل وتصميم أساسات وبلاطات."}
  ],tools:["شبكة المحاور","رسم الكمرات","رسم الأعمدة","رسم البلاطات","قياس الأطوال","حساب المساحات","جدول كميات أولي","تصدير DXF / CSV / JSON"]},
  {id:"graphic",name:"التصميم الغرافيكي",programs:["Adobe Photoshop","Adobe Illustrator","Adobe InDesign","CorelDRAW","Affinity Designer","Figma","Canva"],workModes:["لوحة تصميم متجهي","تخطيط الملصقات","تكوينات وأشكال"],programInfo:[
    {name:"Adobe Photoshop",status:"غير مدمج",detail:"لا يوجد محرك Photoshop أو تحرير PSD أصلي داخل مساحة LOVA."},
    {name:"Adobe Illustrator",status:"غير مدمج",detail:"لا يوجد محرك Illustrator أو تحرير AI أصلي؛ أدوات LOVA المتجهية ليست بديلاً عن البرنامج."},
    {name:"Adobe InDesign",status:"غير مدمج",detail:"لا يوجد محرك InDesign أو تحرير INDD وتخطيط نشر احترافي أصلي."},
    {name:"CorelDRAW",status:"غير مدمج",detail:"لا يوجد محرك CorelDRAW أو تحرير CDR أصلي."},
    {name:"Affinity Designer",status:"غير مدمج",detail:"لا يوجد محرك Affinity Designer أو تحرير ملفات المشروع الأصلية."},
    {name:"Figma",status:"غير مدمج",detail:"لا يوجد اتصال Figma API أو استيراد/تصدير ملفات Figma الأصلية."},
    {name:"Canva",status:"غير مدمج",detail:"لا يوجد تكامل Canva API أو تحرير تصاميم Canva من داخل LOVA."}
  ],tools:["أشكال متجهية","نصوص وعناوين","ألوان","محاذاة","تخطيط الملصقات"]},
  {id:"branding",name:"الشعارات والهوية البصرية",programs:["استوديو الشعارات","نظام الهوية","دليل العلامة"],workModes:["إنشاء وتكوين الشعار","بناء نظام الهوية","إعداد دليل العلامة"],programInfo:[{name:"استوديو الشعارات",status:"محرك LOVA أصلي",detail:"محرر شعارات متجهي أولي داخل مساحة العمل: شبكات تكوين، أشكال قابلة للتحرير، لوحة ألوان وتصدير SVG. لا يفتح ملفات Illustrator أو CorelDRAW."},{name:"نظام الهوية",status:"محرك LOVA أصلي",detail:"منشئ لوحة هوية يجمع الألوان والتطبيقات ومساحات الشعار في لوحة قابلة للتحرير والتصدير."},{name:"دليل العلامة",status:"محرك LOVA أصلي",detail:"مولّد صفحات إرشادات العلامة: غلاف، ألوان، تكوين الشعار، ومساحات الاستخدام؛ يمكن تعديل العناصر وتصديرها."}],tools:["أشكال الشعار المتجهية","شبكة التكوين والمحاذاة","لوحات الألوان","بطاقات الخطوط","قواعد مساحة الأمان","صفحات دليل العلامة","تصدير SVG / JSON"]},
  {id:"programming",name:"البرمجة",programs:["محرر المنطق والخوارزميات","مخطط تدفق","تصميم بنية البيانات"],tools:["مخطط تدفق","عقد وخطوات","توثيق المنطق","تصدير JSON"]},
  {id:"webapp",name:"تطوير الويب والتطبيقات",programs:["مخطط واجهات المستخدم","خريطة تدفق الشاشات","مخطط بنية التطبيق"],tools:["إطارات الواجهات","تدفق الشاشات","مكونات الواجهة","تصدير SVG"]},
  {id:"agriculture",name:"الهندسة الزراعية",programs:["تخطيط الحقول","توزيع شبكات الري","تقدير المساحات الزراعية"],tools:["حدود الحقل","صفوف الزراعة","شبكة الري","حساب المساحة"]},
  {id:"health",name:"الطب والعلوم الصحية",programs:["مخطط إجراءات الرعاية","تنظيم مساحة العيادة","مخطط التوعية الصحية"],tools:["مخطط الإجراءات","تسلسل الخطوات","توزيع الغرف","تقرير توضيحي"]},
  {id:"science",name:"العلوم الطبيعية",programs:["مخطط التجربة العلمية","تنظيم بيانات التجربة","رسم العلاقات العلمية"],tools:["مخطط التجربة","محاور الرسم","جداول القياس","تصدير CSV"]},
  {id:"mechanical",name:"الهندسة الميكانيكية",programs:["رسم أجزاء ميكانيكية 2D","مخطط التجميع","حسابات هندسية أولية"],tools:["أشكال ميكانيكية","أبعاد","مخطط التجميع","قائمة الأجزاء"]},
  {id:"electrical",name:"الهندسة الكهربائية والإلكترونية",programs:["مخطط الدوائر","توزيع الأحمال","مخطط التوصيلات"],tools:["رموز الدوائر","توصيلات","جدول العناصر","تصدير CSV"]},
  {id:"industrial",name:"الهندسة الصناعية",programs:["تخطيط خطوط الإنتاج","مخطط سير العمليات"],tools:["محطات العمل","تدفق العمليات","قياس المسافات","تقرير العمليات"]},
  {id:"environment",name:"البيئة والطاقة",programs:["تقييم الأثر البيئي","تخطيط موارد الطاقة"] ,tools:["مناطق التأثير","مؤشرات البيئة","توزيع الموارد","تقرير المؤشرات"]},
  {id:"product",name:"تصميم المنتجات",programs:["تخطيط المنتج ومكوناته","لوحة مواصفات المنتج"],tools:["مكونات المنتج","أبعاد","مواد","قائمة المواصفات"]},
  {id:"furniture",name:"تصميم الأثاث",programs:["مخطط قطعة الأثاث","قائمة القص والتجميع"],tools:["مساقط الأثاث","الأبعاد","قائمة القص","تجميع القطع"]},
  {id:"fashion",name:"تصميم الأزياء",programs:["لوحة تصميم الأزياء","تخطيط مجموعة الأزياء"],tools:["لوحة الأزياء","الألوان","تفاصيل القطعة","قائمة الخامات"]},
  {id:"photo",name:"التصوير الفوتوغرافي",programs:["تخطيط جلسة التصوير","لوحة القصة البصرية"],tools:["لوحة اللقطات","تسلسل المشاهد","ملاحظات الإضاءة","قائمة اللقطات"]},
  {id:"film",name:"الإنتاج السينمائي والمرئي",programs:["لوحة المشاهد","جدول التصوير"],tools:["Storyboard","تسلسل المشاهد","مواقع التصوير","جدول الإنتاج"]},
  {id:"education",name:"التعليم",programs:["تصميم خطة تعليمية","مخطط الدرس والأنشطة"],tools:["مراحل الدرس","توزيع الأنشطة","الأهداف","تقرير الخطة"]},
  {id:"business",name:"الأعمال والتسويق",programs:["نموذج العمل التجاري","خطة الحملة التسويقية"],tools:["لوحة نموذج العمل","مسار العميل","مؤشرات الأداء","تقرير الخطة"]},
  {id:"urban",name:"الجغرافيا والتخطيط العمراني",programs:["مخطط استعمالات الأراضي","تخطيط الأحياء"],tools:["مناطق الخريطة","شبكة المواقع","قياس المساحات","مفتاح الخريطة"]},
  {id:"arts",name:"الفنون والرسم",programs:["لوحة الرسم والتكوين","تخطيط العمل الفني"],tools:["أشكال حرة","طبقات التكوين","ألوان","تصدير SVG"]},
  {id:"survey",name:"المساحة ونظم المعلومات الجغرافية",programs:["مخطط المسح الموقعي","طبقات GIS المبسطة"],tools:["نقاط ومناطق","إحداثيات محلية","قياس المسافات","تصدير GeoJSON"]}
];

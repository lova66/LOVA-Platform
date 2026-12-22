/* LOVA parametric 2D script engine.
   Deliberately supports a safe, documented subset; it is not OpenSCAD or its CSG kernel. */
(() => {
  'use strict';
  const MAX_SOURCE=12000, MAX_SHAPES=250, SCALE=10;
  function compile(source) {
    if(typeof source!=='string'||source.length>MAX_SOURCE) throw new Error('حجم الشيفرة يتجاوز 12,000 حرف.');
    const clean=source.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
    let i=0, shapes=0;
    const skip=()=>{while(/\s/.test(clean[i]||'')&&i<clean.length)i++;};
    const balanced=(open,close)=>{
      if(clean[i]!==open)throw new Error('صياغة غير متوقعة عند الموضع '+i);
      const start=++i;let depth=1;
      while(i<clean.length&&depth){if(clean[i]===open)depth++;else if(clean[i]===close)depth--;i++;}
      if(depth)throw new Error('قوس غير مغلق.');
      return clean.slice(start,i-1);
    };
    const argsOf=(text)=>{
      const parts=[];let start=0,depth=0;
      for(let n=0;n<text.length;n++){const ch=text[n];if('([{'.includes(ch))depth++;else if(')]}'.includes(ch))depth--;else if(ch===','&&depth===0){parts.push(text.slice(start,n).trim());start=n+1;}}
      if(text.slice(start).trim())parts.push(text.slice(start).trim());return parts;
    };
    const vector=(text)=>{
      const m=/^\s*\[\s*(-?(?:\d+\.?\d*|\.\d+))\s*,\s*(-?(?:\d+\.?\d*|\.\d+))(?:\s*,\s*(-?(?:\d+\.?\d*|\.\d+)))?\s*\]\s*$/.exec(text);
      if(!m)throw new Error('المتجه يجب أن يكون [x, y] أو [x, y, z].');
      return [Number(m[1]),Number(m[2]),Number(m[3]||0)];
    };
    const number=(v)=>{const n=Number(v);if(!Number.isFinite(n)||Math.abs(n)>10000)throw new Error('قيمة رقمية غير صالحة أو أكبر من الحد.');return n;};
    const parse=(state,stopAtBrace=false)=>{
      const out=[];
      while(i<clean.length){
        skip();if(i>=clean.length)break;
        if(clean[i]==='}'){if(!stopAtBrace)throw new Error('قوس إغلاق زائد.');i++;return out;}
        const m=/^[A-Za-z_][A-Za-z0-9_]*/.exec(clean.slice(i));if(!m)throw new Error('تعليمة غير معروفة عند الموضع '+i);
        const fn=m[0];i+=fn.length;skip();const raw=balanced('(',')');skip();
        const hasBlock=clean[i]==='{';
        if(fn==='translate'||fn==='color'){
          if(!hasBlock)throw new Error(fn+' يجب أن تتبعها كتلة { ... }.');
          i++;let next={...state};
          if(fn==='translate'){const v=vector(argsOf(raw)[0]||'');if(v[2]!==0)throw new Error('محرك LOVA الحالي ثنائي الأبعاد ولا يقبل إزاحة Z.');next.x+=v[0]*SCALE;next.y+=v[1]*SCALE;}
          if(fn==='color'){const v=vector(argsOf(raw)[0]||'');next.color='#'+v.slice(0,3).map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('');}
          const children=parse(next,true);out.push(...children);continue;
        }
        if(fn==='square'){
          const a=argsOf(raw),v=vector(a[0]||'');const center=a.some(x=>/^center\s*=\s*true$/.test(x));
          let x=state.x,y=state.y,w=number(v[0])*SCALE,h=number(v[1])*SCALE;
          if(w<=0||h<=0)throw new Error('أبعاد square يجب أن تكون موجبة.');
          if(center){x-=w/2;y-=h/2;}
          out.push({x,y,w,h,name:'SCAD square',color:state.color,kind:'scad-square'});
        }else if(fn==='circle'){
          const a=argsOf(raw),r=a.find(x=>/^r\\s*=/.test(x)),d=a.find(x=>/^d\\s*=/.test(x));
          const radius=number(r?r.split('=').slice(1).join('=').trim():d?d.split('=').slice(1).join('=').trim()/2:a[0]);
          if(radius<=0)throw new Error('نصف قطر الدائرة يجب أن يكون موجباً.');
          const size=radius*2*SCALE;out.push({x:state.x-size/2,y:state.y-size/2,w:size,h:size,name:'SCAD circle',color:state.color,kind:'scad-circle'});
        }else if(fn==='polygon'){
          const src=raw.replace(/^\\s*points\\s*=\\s*/,'').trim(),matches=[...src.matchAll(/\\[\\s*(-?(?:\\d+\\.?\\d*|\\.\\d+))\\s*,\\s*(-?(?:\\d+\\.?\\d*|\\.\\d+))\\s*\\]/g)];
          if(!/^points\\s*=/.test(raw.trim())||matches.length<3||matches.length>100)throw new Error('polygon يتطلب points=[ [x,y], ... ] من 3 إلى 100 نقطة.');
          const residue=src.replace(/\\[\\s*-?(?:\\d+\\.?\\d*|\\.\\d+)\\s*,\\s*-?(?:\\d+\\.?\\d*|\\.\\d+)\\s*\\]/g,'').replace(/[\\[\\],\\s]/g,'');if(residue)throw new Error('نقاط polygon تحتوي صياغة غير مدعومة.');
          const pts=matches.map(m=>[state.x+number(m[1])*SCALE,state.y+number(m[2])*SCALE]),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
          if(maxX-minX<=0||maxY-minY<=0)throw new Error('مضلع polygon يجب أن يمتد على محورَي X وY.');
          out.push({x:minX,y:minY,w:maxX-minX,h:maxY-minY,points:pts,name:'SCAD polygon',color:state.color,kind:'scad-polygon'});
        }else throw new Error('التعليمة '+fn+' غير مدعومة في محرك LOVA SCAD-2D.');
        shapes++;if(shapes>MAX_SHAPES)throw new Error('الحد الأقصى 250 شكلاً في التشغيل الواحد.');
        skip();if(clean[i]===';')i++;else if(i<clean.length&&clean[i]!=='}')throw new Error('أضف ; بعد التعليمة '+fn+'.');
      }
      if(stopAtBrace)throw new Error('كتلة { ... } غير مغلقة.');
      return out;
    };
    const result=parse({x:0,y:0,color:'#687342'});
    if(!result.length)throw new Error('لم يتم العثور على أشكال قابلة للرسم.');
    if(result.some(s=>![s.x,s.y,s.w,s.h].every(Number.isFinite)||Math.abs(s.x)>100000||Math.abs(s.y)>100000||s.w>100000||s.h>100000))throw new Error('النموذج خارج حدود مساحة العمل.');
    return result;
  }
  window.LOVA_SCAD2D={compile,defaultSource:'// LOVA SCAD-2D · الأبعاد بوحدة mm\ncolor([0.42, 0.51, 0.26]) {\n  square([120, 80]);\n}\ntranslate([60, 40]) {\n  color([0.83, 0.48, 0.24]) {\n    circle(r=18);\n  }\n}\ntranslate([150, 0]) { square([60, 60], center=true); }'};
})();
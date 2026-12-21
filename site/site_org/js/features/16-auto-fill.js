/* ============================================================
   js/features/16-auto-fill.js
   التعبئة التلقائية الذكية (fillAll/remoteFill)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- تعبئة ذكية: تملأ كل الأقسام دفعة واحدة ----
   الوضع الحالي: مكتبة عبارات جاهزة تعمل بلا إنترنت (نفس مكتبة أزرار ✦ اقترح).
   لربط نموذج ذكاء اصطناعي: عرّف window.REPORTS_AI_URL برابط الوسيط الذي يحمل المفتاح (وأضف رابطه إلى connect-src في الصفحة).
   يُرسل له نوع التقرير والعنوان والفئة فقط، بلا أسماء ولا مدرسة، ويرجع {sections:{المفتاح: نص أو قائمة}}. */
var EXTRA={'جلسات مجتمعات التعلم':[['plcg','الأهداف','l'],['plcr','النتائج','l']],'تبادل زيارات صفية':[['vgoal','أهداف الزيارة','l'],['vpos','الإيجابيات','l'],['vrec','التوصيات','l']]};
var aiBusy=false;
function fillTargets(){var t=T[S.type],a=xsecs(t).slice();(EXTRA[S.type]||[]).forEach(function(e){if(!a.some(function(s){return s[0]===e[0]})&&e[0])a.push(e)});return a;}
function resetTypeData(type){
  S.v={};S.l={};S.cnt={};S.rec={};S.at=null;S.vi=null;S.tb={};S.cf={};S.fo={};S.ht={};S.autoDataDone=false;S.x={intro:false,rec:false,chal:false};delete S.libId;
  S.school=S.teacher=S.principal=S.url='';
}
function fillTypeDefaults(){
  var t=T[S.type];if(!t)return;
  var titleMap={
    'خطة علاجية':'خطة علاجية للطلاب',
    'خطة إثرائية':'خطة إثرائية للطلاب المتميزين',
    'خطة علاجية وإثرائية':'خطة علاجية وإثرائية',
    'نافس':'تقرير اختبارات نافس',
    'تحليل نتائج الاختبارات':'تحليل نتائج الاختبار',
    'تنفيذ استراتيجية تعليمية':'تقرير تطبيق استراتيجية تعليمية',
    'تفعيل يوم عالمي / مناسبة':'تقرير تفعيل مناسبة مدرسية',
    'التقرير الختامي للعمل التطوعي':'التقرير الختامي للعمل التطوعي',
    'درس تطبيقي':'تقرير درس تطبيقي',
    'محضر اجتماع':'محضر اجتماع مدرسي',
    'جلسات مجتمعات التعلم':'تقرير جلسة مجتمع تعلم مهني',
    'تبادل زيارات صفية':'استمارة تبادل زيارة صفية'
  };
  (t.f||[]).forEach(function(f){
    var k=f[0];
    if(!get(k)){
      if(/date|pdate|ndate|mday|mnum|cyear|day/.test(k))set(k,window.todayStr?todayStr('h'):'');
      else if(/name|title|topic|rtest|stname|ltitle|mtopic|cname/.test(k))set(k,titleMap[S.type]||(t.title||'تقرير '+S.type));
      else if(/target|rstage|vstage/.test(k))set(k,'جميع الطلاب');
      else if(/grade|lgrade|rgrade|stgrade|cgrade/.test(k))set(k,'جميع صفوف المرحلة');
      else if(/term|rterm|cterm/.test(k))set(k,'الفصل الدراسي الحالي');
      else if(/place|pplace|lplace|cplace/.test(k))set(k,'موقع المدرسة');
      else if(/subj|rsubj|lsub|stsub/.test(k))set(k,'المادة الدراسية');
    }
  });
  var all=xsecs(t).slice();
  (EXTRA[S.type]||[]).forEach(function(e){if(!all.some(function(s){return s[0]===e[0]})&&e[0])all.push(e)});
  all.forEach(function(s){
    var cur=s[2]==='p'?get('s_'+s[0]):L(s[0]).join('\n').trim();
    var hasContent=!!cur;
    if(hasContent)return;
    if(s[2]==='p'){
      var v=pick(s[0],[],cur);
      if(!v)v='تم إعداد هذا القسم ضمن خطة التقرير وفق أهداف المدرسة ونواتج التعلم المستهدفة، مع مراعاة احتياجات الطلاب ومتابعة تنفيذ الأعمال وتقويم أثرها بصورة مستمرة.';
      if(v)set('s_'+s[0],v);
    }else{
      var out=[];for(var i=0;i<4;i++){var v2=pick(s[0],out);if(!v2)break;out.push(v2)}
      if(!out.length){
        out=['تنفيذ الإجراءات المخططة وفق آلية واضحة ومتابعة مستمرة.','تحقيق نواتج التعلم المستهدفة وقياس أثر التنفيذ على الطلاب.','توثيق الأعمال والنتائج والاستفادة منها في التحسين والتطوير.'];
      }
      if(out.length)S.l[s[0]]=out;
    }
  });
  S.autoDataDone=true;
}
function fillOk(s){
  if(s[2]==='p')return !(get('s_'+s[0])||'').trim();
  var values=L(s[0]).map(function(x){return x.trim()}).filter(Boolean);
  return !values.length;
}
function remoteFill(todo){
  var url=window.REPORTS_AI_URL;if(!url||!window.fetch)return Promise.resolve(null);
  var ctl=window.AbortController?new AbortController():null,to=setTimeout(function(){if(ctl)ctl.abort()},20000);
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',signal:ctl&&ctl.signal,
    body:JSON.stringify({type:S.type,gender:S.g,title:get('name')||get('ttl')||get('ptopic')||get('vtopic')||get('cname')||'',target:get('target')||'',
      sections:todo.map(function(s){return {key:s[0],kind:s[2]==='p'?'p':'list',label:s[1]}})})})
   .then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){return j&&typeof j.sections==='object'?j.sections:null})
   .catch(function(){return null}).then(function(v){clearTimeout(to);return v});
}
function fillAll(btn){
  if(aiBusy)return;
  var all=fillTargets();
  if(!all.length){toast('لا توجد أقسام قابلة للتعبئة في هذا النوع');return}
  var todo=all.filter(fillOk),kept=all.length-todo.length;
  if(!todo.length){toast('كل الأقسام فيها نصوص مكتوبة، فلم أغيّر شيئًا');return}
  aiBusy=true;var old=btn&&btn.innerHTML;if(btn){btn.disabled=true;btn.textContent='جارٍ التعبئة…'}
  remoteFill(todo).then(function(res){
    todo.forEach(function(s){
      var k=s[0],v=res&&res[k],out=null;
      if(s[2]==='p'&&typeof v==='string'&&v.trim())out=v.trim().slice(0,900);
      if(s[2]!=='p'&&Array.isArray(v)){v=v.filter(function(x){return typeof x==='string'&&x.trim()}).slice(0,8).map(function(x){return x.trim().slice(0,300)});if(v.length)out=v}
      if(out===null){
        if(s[2]==='p'){var c=(get('s_'+k)||'').trim();out=pick(k,[c],c)||c}
        else{out=[];for(var i=0;i<4;i++){var t=pick(k,out);if(!t)break;out.push(t)}if(!out.length)out=null}
      }
      if(out===null&&s[2]==='p')out='تم إعداد هذا القسم ضمن خطة التقرير وفق أهداف المدرسة ونواتج التعلم المستهدفة، مع مراعاة احتياجات الطلاب ومتابعة التنفيذ وتقويم أثره بصورة مستمرة.';
      if(out===null&&s[2]!=='p')out=['تنفيذ الإجراءات المخططة وفق آلية واضحة ومتابعة مستمرة.','تحقيق نواتج التعلم المستهدفة وقياس أثر التنفيذ على الطلاب.','توثيق الأعمال والنتائج والاستفادة منها في التحسين والتطوير.'];
      if(out===null)return;
      if(s[2]==='p')set('s_'+k,out);else S.l[k]=out;
    });
    save();render();
    toast('تمت تعبئة '+todo.length+(todo.length>2?' أقسام':todo.length===2?' قسمين':' قسم')+(kept?' وتُرك ما فيه نص مكتوب':''));
  }).then(function(){aiBusy=false;if(btn){btn.disabled=false;if(btn.isConnected)btn.innerHTML=old}},function(){aiBusy=false;if(btn)btn.disabled=false});
}

/* ============================================================
   js/features/16-auto-fill.js
   التعبئة التلقائية الذكية (fillAll/remoteFill)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* توليد الأقسام يمر عبر Cloudflare Worker فقط؛ لا يوجد رجوع محلي عند الفشل. */
var EXTRA={'جلسات مجتمعات التعلم':[['plcg','الأهداف','l'],['plcr','النتائج','l']],'تبادل زيارات صفية':[['vgoal','أهداف الزيارة','l'],['vpos','الإيجابيات','l'],['vrec','التوصيات','l']]};
var aiBusy=false;
var aiReportEpoch=0;
// مهلة منفردة للاقتراح، ووقت أطول للتعبئة الكاملة متعددة الأقسام.
var AI_SINGLE_REQUEST_TIMEOUT_MS=90000;
var AI_BULK_REQUEST_TIMEOUT_MS=150000;
function advanceAiReportEpoch(){aiReportEpoch++}
function fillTargets(){var t=T[S.type],a=xsecs(t).slice();(EXTRA[S.type]||[]).forEach(function(e){if(!a.some(function(s){return s[0]===e[0]})&&e[0])a.push(e)});return a;}
function captureAiReportIdentity(){return {epoch:aiReportEpoch,type:S.type,sections:S.l,values:S.v}}
function isCurrentAiReport(identity){return !!identity&&identity.epoch===aiReportEpoch&&identity.type===S.type&&identity.sections===S.l&&identity.values===S.v}
function resetTypeData(type,preserveShared){
  var shared=preserveShared?{school:S.school||'',teacher:S.teacher||'',principal:S.principal||''}:null;
  advanceAiReportEpoch();
  S.v={};S.l={};S.cnt={};S.rec={};S.at=null;S.vi=null;S.tb={};S.cf={};S.fo={};S.ht={};S.autoDataDone=false;S.x={intro:false,rec:false,chal:false};delete S.libId;
  S.school=shared?shared.school:'';S.teacher=shared?shared.teacher:'';S.principal=shared?shared.principal:'';S.url='';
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
  if(S.type==='تفعيل التجارب العملية الأسبوعية'){
    if(!get('lw_country'))set('lw_country','المملكة العربية السعودية');
    if(!get('lw_ministry'))set('lw_ministry','وزارة التعليم');
    if(!get('lw_admin'))set('lw_admin','الإدارة العامة للتعليم بمنطقة _______');
    if(!Array.isArray(S.l.lw_goals)||!S.l.lw_goals.length)S.l.lw_goals=[
      'ربط الجانب النظري بالتطبيق العملي داخل المختبر.',
      'تنمية مهارات الملاحظة والاستنتاج والعمل الجماعي.',
      'تعزيز تنفيذ تجارب المنهج الدراسي.'
    ];
    if(!Array.isArray(S.l.lw_steps)||!S.l.lw_steps.length)S.l.lw_steps=[
      'استلام طلبات التجارب من المعلمين وتجربتها مسبقًا.',
      'تجهيز صواني الأدوات والمحاليل لكل مجموعة طلابية.',
      'توثيق التجارب المنفذة في سجل إشغال المختبر.'
    ];
  }
  if(S.type==='تنظيم جدول إشغال المختبر'){
    if(!get('ls_country'))set('ls_country','المملكة العربية السعودية');
    if(!get('ls_ministry'))set('ls_ministry','وزارة التعليم');
    if(!get('ls_admin'))set('ls_admin','الإدارة العامة للتعليم بمنطقة _______');
    if(!Array.isArray(S.l.ls_goals)||!S.l.ls_goals.length)S.l.ls_goals=[
      'ضمان عدالة استفادة جميع الفصول والشعب من المختبر.',
      'منع تعارض الحصص العملية وتوفير وقت كافٍ للتحضير.',
      'تحسين تنظيم استخدام المختبر ومتابعة الإشغال.'
    ];
    if(!Array.isArray(S.l.ls_steps)||!S.l.ls_steps.length)S.l.ls_steps=[
      'إعداد جدول إشغال أسبوعي بالتنسيق مع معلمي المواد العلمية.',
      'اعتماد نموذج حجز مسبق يحدد التجربة والأدوات والمواد المطلوبة.',
      'متابعة الجدول واستخراج إحصاءات الإشغال دوريًا.'
    ];
  }
  S.autoDataDone=true;
}
function fillOk(s){
  if(s[2]==='p')return !(get('s_'+s[0])||'').trim();
  var values=L(s[0]).map(function(x){return x.trim()}).filter(Boolean);
  return !values.length;
}
function aiNormalizeText(value){return String(value||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase()}
function aiTextsSimilar(a,b){var x=aiNormalizeText(a),y=aiNormalizeText(b);if(!x||!y)return false;if(x===y)return true;var ax=x.split(/\s+/),by=y.split(/\s+/),as=new Set(ax),bs=new Set(by),union=new Set([].concat(ax,by)).size,overlap=Array.from(as).filter(function(w){return bs.has(w)}).length;return Math.min(as.size,bs.size)>=4&&union>0&&overlap/union>=0.84}
function remoteFill(todo,options){
  options=options||{};var url=window.REPORTS_AI_URL;if(!url) return Promise.reject(new Error('خدمة الذكاء الاصطناعي غير مهيأة في هذه الصفحة.'));
  if(!window.fetch)return Promise.reject(new Error('المتصفح لا يدعم الاتصال بخدمة الذكاء الاصطناعي.'));
  if(!Array.isArray(todo)||!todo.length)return Promise.reject(new Error('لم تُحدّد أقسام للتوليد.'));
  var timeoutMs=Number(options.timeoutMs);if(!isFinite(timeoutMs)||timeoutMs<1000)timeoutMs=AI_SINGLE_REQUEST_TIMEOUT_MS;timeoutMs=Math.max(1000,Math.min(timeoutMs,180000));
  var controller=window.AbortController?new window.AbortController():null,timedOut=false,timer=controller?setTimeout(function(){timedOut=true;controller.abort()},timeoutMs):null;
  var titleKeys=['name','ttl','ptopic','vtopic','cname','rtest','stname','ltitle','mtopic'];
  var title='';for(var ti=0;ti<titleKeys.length&&!title;ti++)title=get(titleKeys[ti])||'';
  var payload={type:S.type,gender:S.g,title:title,target:get('target')||'',sections:todo.map(function(s){
    var kind=s[2]==='p'?'p':'list',avoid=(options.avoid&&options.avoid[s[0]])||[];
    return {key:s[0],kind:kind,label:s[1],count:kind==='p'?1:Math.max(1,Math.min(8,Number(options.count)||4)),avoid:Array.isArray(avoid)?avoid.filter(function(x){return typeof x==='string'&&x.trim()}).slice(0,30):[]};
  })};
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',signal:controller&&controller.signal,body:JSON.stringify(payload)})
    .then(function(response){return response.json().catch(function(){return null}).then(function(body){if(!response.ok)throw new Error(body&&body.error||'تعذّر اتصال خدمة الذكاء الاصطناعي (HTTP '+response.status+').');return body})})
    .then(function(body){if(!body||!body.sections||typeof body.sections!=='object'||Array.isArray(body.sections))throw new Error('أعاد الذكاء الاصطناعي استجابة لا تطابق بنية الأقسام. أعد المحاولة.');
      var result={};todo.forEach(function(s){var value=body.sections[s[0]],kind=s[2]==='p'?'p':'list',values=kind==='p'?[value]:value,avoid=(payload.sections.find(function(item){return item.key===s[0]}).avoid||[]);
        if(kind==='p'&&(typeof value!=='string'||!value.trim()))throw new Error('لم يُرجع الذكاء الاصطناعي فقرة صالحة لقسم «'+s[1]+'». أعد المحاولة.');
        if(kind==='list'&&(!Array.isArray(value)||!value.length||value.length>8))throw new Error('لم يُرجع الذكاء الاصطناعي قائمة صالحة لقسم «'+s[1]+'». أعد المحاولة.');
        values.forEach(function(text,index){if(typeof text!=='string'||!text.trim())throw new Error('تحتوي استجابة الذكاء الاصطناعي على نص فارغ. أعد المحاولة.');if(values.slice(0,index).some(function(old){return aiTextsSimilar(text,old)})||avoid.some(function(old){return aiTextsSimilar(text,old)}))throw new Error('أعاد الذكاء الاصطناعي نصاً مكرراً أو قريباً من المحتوى الموجود. أعد المحاولة.');});
        result[s[0]]=kind==='p'?value.trim().slice(0,5000):value.map(function(text){return text.trim().slice(0,1200)});
      });return result;
    }).catch(function(error){if(timedOut||(error&&(error.name==='AbortError'||error.name==='TimeoutError')))throw new Error('انتهت مهلة الاتصال بخدمة الذكاء الاصطناعي بعد '+Math.round(timeoutMs/1000)+' ثانية. لم يتغير التقرير؛ أعد المحاولة.');if(error instanceof TypeError)throw new Error('تعذّر الاتصال بخدمة الذكاء الاصطناعي؛ تحقق من الاتصال وإعداد CORS. لم يتغير التقرير؛ أعد المحاولة.');throw error instanceof Error?error:new Error('تعذّر الاتصال بخدمة الذكاء الاصطناعي. لم يتغير التقرير؛ أعد المحاولة.');})
    .finally(function(){if(timer!==null)clearTimeout(timer)});
}
function generateAISection(section,avoid,count){var identity=captureAiReportIdentity(),opts={count:count||1,timeoutMs:AI_SINGLE_REQUEST_TIMEOUT_MS,avoid:{}};opts.avoid[section[0]]=avoid||[];return remoteFill([section],opts).then(function(result){if(!isCurrentAiReport(identity))throw new Error('تغيّر نوع التقرير أو هوية المسودة أثناء التوليد؛ تم تجاهل الرد دون تعديل المحتوى. أعد المحاولة.');return result[section[0]]})}
function fillAll(btn){
  if(aiBusy)return;
  var all=fillTargets();
  if(!all.length){toast('لا توجد أقسام قابلة للتعبئة في هذا النوع');return}
  var todo=all.filter(fillOk),prefilled=all.length-todo.length;
  if(!todo.length){toast('كل الأقسام فيها نصوص مكتوبة، فلم أغيّر شيئًا');return}
  aiBusy=true;var old=btn&&btn.innerHTML;if(btn){btn.disabled=true;btn.textContent='جارٍ التعبئة…'}
  var identity=captureAiReportIdentity(),changedDuringWait=0,applied=0;
  var snapshots={};todo.forEach(function(s){snapshots[s[0]]=s[2]==='p'?(get('s_'+s[0])||''):L(s[0]).join('\n')});
  remoteFill(todo,{count:4,timeoutMs:AI_BULK_REQUEST_TIMEOUT_MS}).then(function(res){
    if(!isCurrentAiReport(identity))throw new Error('تغيّر نوع التقرير أو هوية المسودة أثناء التوليد؛ تم تجاهل الرد دون تعديل المحتوى. أعد المحاولة.');
    todo.forEach(function(s){var k=s[0],current=s[2]==='p'?(get('s_'+k)||''):L(k).join('\n');if(current!==snapshots[k]||!fillOk(s)){changedDuringWait++;return}if(s[2]==='p')set('s_'+k,res[k]);else S.l[k]=res[k];applied++});
    save();render();
    if(applied)toast('تمت التعبئة بالذكاء الاصطناعي '+applied+(applied>2?' أقسام':applied===2?' قسمين':' قسم')+(prefilled?'، وتُرك '+prefilled+' قسم معبأ مسبقاً':'')+(changedDuringWait?'، وحُفظ '+changedDuringWait+' قسم تغيّر أثناء الانتظار':''));
    else if(changedDuringWait)toast('وصل رد الذكاء الاصطناعي، لكن كل الأقسام تغيّر محتواها أثناء الانتظار؛ لم أستبدل ما كتبته.');
    else toast('لم تُطبّق النتائج؛ لا توجد أقسام فارغة حالياً.');
  }).catch(function(error){toast(error.message||'تعذّر التوليد عبر الذكاء الاصطناعي. لم يتغير التقرير؛ أعد المحاولة.')}).finally(function(){aiBusy=false;if(btn){btn.disabled=false;if(btn.isConnected)btn.innerHTML=old}});
}

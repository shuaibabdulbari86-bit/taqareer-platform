/* ============================================================
   js/features/30-focus-and-checks.js
   مراجعة الحقول الناقصة والانتقال إليها
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var PHX=/[\[\]]|\.{4,}|اذكر/;
function focusEl(e){if(!e)return;$('#dlgRv').close();e.scrollIntoView({block:'center',behavior:'smooth'});e.focus()}
function focusKey(k){focusEl(document.querySelector('[data-k="'+k+'"]')||document.querySelector('[data-k="s_'+k+'"]'))}
function focusSection(label){var lab=document.querySelector('[data-lab="'+label+'"]');if(lab){focusEl(lab.querySelector('[contenteditable]'));return}var h=[].slice.call(document.querySelectorAll('.lb,.ntab')).filter(function(x){return x.textContent===label})[0],b=h&&h.closest('.sec,.nsec');focusEl(b&&b.querySelector('[contenteditable]'))}
function focusUrl(){$('#dlgRv').close();setPanel(true,'r');var u=$('#urlIn');u.scrollIntoView({block:'center'});u.focus()}
function checks(){
  paginate('c');paginate('e');
  var t=T[S.type],out=[];
  function add(l,x,go){out.push({l:l,x:x,go:go})}
  var base=[['school','اسم المدرسة'],['teacher',gl('اسم {tch}')],['principal',gl('اسم {mgr}')]],miss=0;
  base.forEach(function(r){if(!S[r[0]].trim()){miss++;add('warn',r[1]+' فارغ',function(){focusKey(r[0])})}});
  var optM=[];
  if(t.custom==='visit'){var un=VI().filter(function(r){return r.r<0}).length;if(un)add('warn',un+(un===1?' بند':' بنود')+' في عناصر التقويم لم يُقيَّم',function(){focusEl(document.querySelector('.vr[aria-pressed="false"]'))});else add('ok','جميع عناصر التقويم مُقيَّمة')}
  t.f.forEach(function(f){var k=f[0];if(k==='school'||k==='teacher'||k==='principal')return;var v=get(k).trim();
    if(!v){if(['target','name','ttl','ptopic','cname','vtopic','vvis'].indexOf(k)>-1){miss++;add('warn',gl(f[1])+' فارغ',function(){focusKey(k)})}else optM.push([gl(f[1]),k])}});
  if(optM.length)add('info','حقول اختيارية غير مكتوبة: '+optM.slice(0,3).map(function(x){return x[0]}).join('، ')+(optM.length>3?' و'+(optM.length-3)+' أخرى':''),function(){focusKey(optM[0][1])});
  if(!miss)add('ok','البيانات الأساسية مكتملة');
  var secMiss=0;
  xsecs(t).forEach(function(s){var v=s[2]==='p'?get('s_'+s[0]):L(s[0]).join('').trim();if(!v.trim()){secMiss++;add('warn','قسم «'+s[1]+'» فارغ',function(){s[2]==='p'?focusKey(s[0]):focusSection(s[1])})}});
  if(!secMiss)add('ok','جميع الأقسام فيها محتوى');
  var phMiss=0;
  function scan(lbl,txt,go){if(PHX.test(txt)){phMiss++;add('warn','نص قالب لم يُستبدل في «'+lbl+'»',go)}}
  base.forEach(function(r){scan(r[1],S[r[0]],function(){focusKey(r[0])})});
  t.f.forEach(function(f){scan(gl(f[1]),get(f[0]),function(){focusKey(f[0])})});
  xsecs(t).forEach(function(s){scan(s[1],s[2]==='p'?get('s_'+s[0]):L(s[0]).join(' '),function(){s[2]==='p'?focusKey(s[0]):focusSection(s[1])})});
  if(!phMiss)add('ok','لا توجد نصوص قالب متروكة');
  var u=S.url.trim();
  if(u&&!safe(u))add('err','رابط الشواهد غير صالح (يجب أن يبدأ بـ http أو https)',focusUrl);
  else if(t.noEv){}else if(!u&&!P.length)add('warn','لم تضف شواهد (رابطًا أو صورًا)',focusUrl);
  else add('ok','الشواهد: '+(u?'رابط QR':'')+(u&&P.length?' + ':'')+(P.length?P.length+' صورة':''));
  var clip=[];document.querySelectorAll('.pg').forEach(function(pg,i){var c=pg.querySelector('.ct');if(c&&c.scrollHeight>c.clientHeight+1)clip.push(i)});
  if(clip.length)clip.forEach(function(i){add('warn','قد يُقصّ جزء من المحتوى في الصفحة '+(i+1)+' (كتلة أطول من الصفحة)',function(){var pg=document.querySelectorAll('.pg')[i];$('#dlgRv').close();pg&&pg.scrollIntoView({block:'start',behavior:'smooth'})})});
  else add('ok','التخطيط سليم، عدد الصفحات: '+document.querySelectorAll('.pg').length);
  return out;
}

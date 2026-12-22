/* ============================================================
   js/render/12-cover-and-sections.js
   الغلاف القياسي وأقسام المحتوى (xsecs/body/appr)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- pages ---- */
function coverStd(t){
  var b=el('div','cb');var ct1=el('h1','ctitle');ct1.appendChild(hed('title',t.title||('تقرير '+S.type)));b.appendChild(ct1);
  if(FR()==='soft'){var so=el('div','csub');so.appendChild(ed('school','اسم المدرسة'));b.appendChild(so)}
  if(t.f.some(function(f){return f[0]==='name'})){var s=el('div','csub');s.appendChild(ed('name','اكتب العنوان أو الموضوع'));b.appendChild(s)}
  var g=el('div','cgrade');g.appendChild(ed('target','الفئة المستهدفة (الصف)'));b.appendChild(g);
  var a=el('div','cline',gl('{tch}')+' / ');a.appendChild(ed('teacher','الاسم'));b.appendChild(a);
  var m=el('div','cline',gl('{mgr}')+' / ');m.appendChild(ed('principal','الاسم'));b.appendChild(m);
  return b;
}
function xsecs(t){
  var a=t.s.slice();if(t.custom)return a;
  if(S.x.intro&&!a.some(function(s){return s[0]==='intro'}))a.unshift(['intro','المقدمة','p']);
  if(S.x.rec)a.push(['rec','التوصيات','l']);
  if(S.x.chal)a.push(['chal','التحديات والحلول','l']);
  return a;
}
function body(s){
  var c=el('div'),k=s[0];
  if(s[2]==='p'){
    c.appendChild(ed('s_'+k,'اكتب '+s[1],'para'));
    var tl=el('div','tools'),ai=el('button','add ai',get('s_'+k).trim()?'↻ اقتراح نص آخر':'✦ اقترح فقرة');ai.type='button';
    ai.addEventListener('click',function(){var cur=get('s_'+k);okRepAsync(k,cur,function(){var original=get('s_'+k),label=ai.textContent;ai.disabled=true;ai.textContent='جارٍ التوليد…';generateAISection(s,original?[original]:[],1).then(function(text){if(get('s_'+k)!==original){toast('تغيّر القسم أثناء التوليد؛ لم أستبدل محتواك.');return}set('s_'+k,text);c.querySelector('.para').textContent=text;save();prog();schedule();ai.textContent='↻ اقتراح نص آخر'}).catch(function(error){toast(error.message||'تعذّر التوليد عبر Gemini. لم يتغير التقرير؛ أعد المحاولة.')}).finally(function(){ai.disabled=false;if(ai.textContent==='جارٍ التوليد…')ai.textContent=label})})});
    tl.appendChild(ai);c.appendChild(tl)
  }else{
    c.appendChild(list(k));var tl2=el('div','tools'),a=el('button','add','+ إضافة بند');a.type='button';
    a.addEventListener('click',function(){L(k).push('');var ul=c.querySelector('.items');redo(k,ul,L(k).length-1)});tl2.appendChild(a);
    var ai2=el('button','add ai','✦ اقترح بندًا');ai2.type='button';
    ai2.addEventListener('click',function(){var arr=L(k),existing=arr.map(function(x){return x.trim()}).filter(Boolean);ai2.disabled=true;ai2.textContent='جارٍ التوليد…';generateAISection(s,existing,1).then(function(text){var current=L(k).map(function(x){return x.trim()}).filter(Boolean);if(current.some(function(old){return aiTextsSimilar(text,old)})){throw new Error('تغيّر محتوى القائمة أثناء التوليد، لذا لم أضف بنداً مكرراً. أعد المحاولة.')}var now=L(k);if(now.length===1&&!now[0].trim())now[0]=text;else now.push(text);redo(k,c.querySelector('.items'),now.length-1,1);prog();toast('أُضيف بند من Gemini، ويمكنك تعديله.')}).catch(function(error){toast(error.message||'تعذّر التوليد عبر Gemini. لم يتغير التقرير؛ أعد المحاولة.')}).finally(function(){ai2.disabled=false;ai2.textContent='✦ اقترح بندًا'})});
    tl2.appendChild(ai2)
    c.appendChild(tl2);
  }
  return c;
}
function nsec(title,inner,nb){var x=el('div','nsec'+(nb?'':' blk')),tb=el('div','ntab');tb.appendChild(hed('s_'+title,title));x.appendChild(tb);x.appendChild(inner);return x}
function appr(){
  var b=el('div','appr blk');
  [[gl('{tch}'),'teacher'],[gl('{mgr}'),'principal']].forEach(function(x){var c=el('div');c.appendChild(el('b','',x[0]+': '));c.appendChild(ed(x[1],'الاسم'));c.appendChild(el('div','sgl','التوقيع'));b.appendChild(c)});
  return b;
}
function contentNafs(t){
  var b=el('div','ct'),xs=xsecs(t),by={};xs.forEach(function(s){by[s[0]]=s});
  var nti=el('div','nti blk');nti.appendChild(hed('title',t.title));b.appendChild(nti);
  var inf=el('div','ninfo blk');
  function row(){var r=el('div','nr');[].slice.call(arguments).forEach(function(p){var sp=el('span','nf');sp.appendChild(el('b','',p[0]));sp.appendChild(ed(p[1],'……'));r.appendChild(sp)});inf.appendChild(r)}
  row([gl('{tch}')+' / ','teacher']);
  row(['عدد الطلاب : ','count'],['الفصل الدراسي / ','term'],['اليوم / ','day']);
  row(['التاريخ / ','date'],['الفئة المستهدفة / ','target']);
  b.appendChild(inf);
  ['intro','goals'].forEach(function(k){if(by[k])b.appendChild(nsec(by[k][1],body(by[k])))});
  var rw=el('div','nrow blk');
  rw.appendChild(nsec(by.impact[1],body(by.impact),1));
  if(tplOpt('evp',S.evp)!==false){
    var evidenceContent=el('div'),q=appendEvidenceQr(evidenceContent);
    if(evidenceShowsPhotos()&&P.length)evidenceContent.appendChild(el('div','anc'));
    if(q||evidenceContent.querySelector('.anc')){
      var ev=nsec('الشواهد',evidenceContent,1);ev.id='pg-ev';rw.appendChild(ev);
    }
  }
  b.appendChild(rw);
  xs.forEach(function(s){if(['intro','goals','impact'].indexOf(s[0])<0)b.appendChild(nsec(s[1],body(s)))});
  if(tplOpt('appr',S.appr))b.appendChild(appr());
  return b;
}

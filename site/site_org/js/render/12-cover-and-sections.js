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
  var c=el('div'),k=s[0],can=pool(k).length>0;
  if(s[2]==='p'){
    c.appendChild(ed('s_'+k,'اكتب '+s[1],'para'));
    if(can){var tl=el('div','tools'),ai=el('button','add ai',get('s_'+k).trim()?'↻ اقتراح نص آخر':'✦ اقترح فقرة');ai.type='button';
      ai.addEventListener('click',function(){var cur=get('s_'+k);okRepAsync(k,cur,function(){var t=pick(k,[cur.trim()],cur.trim());if(!t){toast('لا توجد اقتراحات أخرى');return}set('s_'+k,t);c.querySelector('.para').textContent=t;save();prog();schedule();ai.textContent='↻ اقتراح نص آخر'})});
      tl.appendChild(ai);c.appendChild(tl)}
  }else{
    c.appendChild(list(k));var tl2=el('div','tools'),a=el('button','add','+ إضافة بند');a.type='button';
    a.addEventListener('click',function(){L(k).push('');var ul=c.querySelector('.items');redo(k,ul,L(k).length-1)});tl2.appendChild(a);
    if(can){var ai2=el('button','add ai','✦ اقترح بندًا');ai2.type='button';
      ai2.addEventListener('click',function(){var arr=L(k),t=pick(k,arr.map(function(x){return x.trim()}));if(!t){toast('لا توجد اقتراحات أخرى');return}
        if(arr.length===1&&!arr[0].trim())arr[0]=t;else arr.push(t);redo(k,c.querySelector('.items'),arr.length-1,1);prog();toast('أُضيف بند مقترح، يمكنك تعديله أو تغييره بزر ↻')});
      tl2.appendChild(ai2)}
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

/* ============================================================
   js/features/37-saved-reports-library.js
   مكتبة «تقاريري المحفوظة»
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ===== مكتبة تقاريري المحفوظة (حفظ وتبديل ونسخ عدة تقارير محليًا) ===== */
var LIB_KEY=KEY+'-lib';
function libAll(){try{var a=JSON.parse(localStorage.getItem(LIB_KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function libWrite(a){try{localStorage.setItem(LIB_KEY,JSON.stringify(a));libBadge();return true}catch(e){toast('مساحة التخزين ممتلئة، احذف بعض التقارير القديمة أو صدّر نسخة JSON');return false}}
function libSnap(){var o=JSON.parse(JSON.stringify(S));delete o.ui;delete o.qrImg;return o}
function libTitle(){var t=T[S.type],keys=['name','ttl','ptopic','vtopic','cname','rtest','stname','ltitle','mtopic'],own=(t&&t.f||[]).map(function(x){return x[0]}).filter(function(k){return keys.indexOf(k)>-1}),k=own[0]||'',sub=k?get(k):'';return (sub&&sub.trim()?sub.trim():((t&&t.title)||('تقرير '+S.type))).slice(0,70)}
function libBadge(){var bt=$('#libBtn');if(!bt)return;var old=bt.querySelector('.lbadge');if(old)old.remove();var n=libAll().length;if(n){var sp=el('span','lbadge',String(n));bt.appendChild(sp)}}
function libDate(ts){try{return new Date(ts).toLocaleDateString('ar-SA',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function libRender(){
  var list=$('#libList'),arr=libAll(),cur=S.libId&&arr.some(function(x){return x.id===S.libId});
  $('#libSave').textContent=cur?'حفظ التعديلات في التقرير الحالي':'+ حفظ التقرير الحالي';
  $('#libSaveAs').hidden=!cur;
  list.innerHTML='';
  if(!arr.length){list.appendChild(el('div','libempty','لا توجد تقارير محفوظة بعد.'));return}
  arr.forEach(function(item,idx){
    var card=el('div','libitem'+(item.id===S.libId?' cur':'')),top=el('div','libtop');
    top.appendChild(el('b','',item.title||item.type));
    if(item.id===S.libId)top.appendChild(el('span','libtag','مفتوح الآن'));
    card.appendChild(top);
    var meta=el('div','libmeta');meta.appendChild(el('span','libtag',item.type));meta.appendChild(el('span','',libDate(item.updatedAt)));card.appendChild(meta);
    var btns=el('div','libbtns');
    var bo=el('button','open','فتح');bo.type='button';
    bo.addEventListener('click',function(){
      clearTimeout(cloudMetaTimer);pendingCloudMetaSync=false;lastCloudMetaSignature='';
      EV_Q.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_Q=[];
      EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=[];
      currentCloudEvidenceBytes=0;updateEvidenceTotal();
      var o=JSON.parse(JSON.stringify(item.state));o.ui=S.ui;o.libId=item.id;
      Object.keys(S).forEach(function(k){if(!(k in o))delete S[k]});Object.assign(S,o);
      syncControls();applyLook();save();render();fRefresh();$('#dlgLib').close();toast('تم فتح «'+item.title+'»');
    });
    var bd=el('button','','نسخ');bd.type='button';
    bd.addEventListener('click',function(){
      var a=libAll(),cp={id:'r'+Date.now().toString(36),title:(item.title||item.type)+' (نسخة)',type:item.type,updatedAt:Date.now(),state:JSON.parse(JSON.stringify(item.state))};
      cp.state.libId=cp.id;a.unshift(cp);if(libWrite(a)){libRender();toast('تم نسخ التقرير')}
    });
    var bx=el('button','del','حذف');bx.type='button';
    bx.addEventListener('click',function(){
      var a=libAll(),rem=a.splice(idx,1)[0];if(S.libId===item.id)delete S.libId;
      if(libWrite(a)){libRender();toastAct('حُذف «'+rem.title+'»','تراجع',function(){var a2=libAll();a2.splice(idx,0,rem);if(libWrite(a2))libRender()},8000)}
    });
    btns.appendChild(bo);btns.appendChild(bd);btns.appendChild(bx);card.appendChild(btns);list.appendChild(card);
  });
}
function libSaveNow(asNew){
  var a=libAll(),id=(!asNew&&S.libId&&a.some(function(x){return x.id===S.libId}))?S.libId:('r'+Date.now().toString(36));
  S.libId=id;var entry={id:id,title:libTitle(),type:S.type,updatedAt:Date.now(),state:libSnap()};
  var i=a.findIndex(function(x){return x.id===id});if(i>-1)a.splice(i,1);a.unshift(entry);
  if(libWrite(a)){save();libRender();toast(asNew?'تم الحفظ كنسخة جديدة':'تم حفظ التقرير في مكتبتك')}
}
$('#libBtn').addEventListener('click',function(){libRender();$('#dlgLib').showModal()});
$('#libClose').addEventListener('click',function(){$('#dlgLib').close()});
$('#libSave').addEventListener('click',function(){libSaveNow(false)});
$('#libSaveAs').addEventListener('click',function(){libSaveNow(true)});
$('#libNew').addEventListener('click',function(){
  resetEvidenceForNewReport();
  delete S.libId;S.school=S.teacher=S.principal='';S.v={edu:'الإدارة العامة للتعليم',endmsg:'نسأل الله لنا ولكم التوفيق والسداد',ptools:'اجتماعات',ctype:'( صفي )',cyear:HY,sv:'نسعى لبناء جيل متفوق علميًّا معتزًّا بهويته وقيمه ووطنه.',sm:'تقديم خدمات تربوية تعليمية تستمد جذورها من رؤية المملكة ٢٠٣٠ في ظل مشاركة مجتمعية.',sval:'الانتماء للوطن – التسامح – الوسطية – المرونة – الإنجاز – المبادرة – الانضباط – الإيجابية – النزاهة – التعاون'};S.l={};S.cnt={};S.at=null;S.vi=null;S.tb={};S.cf={};S.fo={};
  syncControls();applyLook();save();render();fRefresh();$('#dlgLib').close();toast('بدأ تقرير جديد فارغ (تقاريرك المحفوظة آمنة)');
});
libBadge();

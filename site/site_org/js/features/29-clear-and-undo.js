/* ============================================================
   js/features/29-clear-and-undo.js
   مسح بيانات التقرير والتراجع عنه
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var CF=['school','teacher','principal','url','qrStyle','v','l','cnt','at','vi','ht','autoDataDone','fi','fiManual','zh'],lastSnap=null,lastPhotos=null;
function snapState(){var o={};CF.forEach(function(k){if(typeof S[k]!=='undefined')o[k]=JSON.parse(JSON.stringify(S[k]))});return o}
function applySnap(o){advanceAiReportEpoch();CF.forEach(function(k){if(Object.prototype.hasOwnProperty.call(o,k))S[k]=o[k];else delete S[k]});$('#urlIn').value=S.url||'';save()}
$('#clear').addEventListener('click',function(){$('#dcPh').checked=false;$('#dlgClear').showModal()});
$('#dcNo').addEventListener('click',function(){$('#dlgClear').close()});
$('#dcOk').addEventListener('click',function(){
  hPush();advanceAiReportEpoch();
  lastSnap=snapState();S.autoDataDone=false;try{localStorage.setItem(KEY+'-undo',JSON.stringify({t:Date.now(),s:lastSnap}))}catch(e){}
  S.school=S.teacher=S.principal=S.url='';S.v={edu:'الإدارة العامة للتعليم',endmsg:'نسأل الله لنا ولكم التوفيق والسداد'};S.l={};S.cnt={};S.at=null;S.vi=null;lastPhotos=null;
  if($('#dcPh').checked&&PK.length){lastPhotos={k:PK.slice(),b:PB.slice()};/* Keep blobs so history and clear-undo can restore the image data. */P.forEach(function(u){URL.revokeObjectURL(u)});PK=[];PB=[];P=[];S.fi={};S.fiManual=false;S.zh=null}
  $('#urlIn').value='';$('#dlgClear').close();save();render();
  toastAct('تم مسح بيانات التقرير.','تراجع',undoClear,10000);
});
function undoClear(){
  if(!lastSnap)return;applySnap(lastSnap);
  if(lastPhotos){var rw=[];lastPhotos.k.forEach(function(k,i){PK.push(k);PB.push(lastPhotos.b[i]);P.push(URL.createObjectURL(lastPhotos.b[i]));rw.push(dbSet(k,lastPhotos.b[i]))});lastPhotos=null;Promise.all(rw).catch(function(){toast('استُعيدت الصور مؤقتاً لكن تعذّر حفظها في المتصفح')})}
  lastSnap=null;render();toast('تمت استعادة البيانات');
}
$('#undoSaved').addEventListener('click',function(){
  var o=null;try{o=JSON.parse(localStorage.getItem(KEY+'-undo')||'null')}catch(e){}
  if(!o||!o.s){toast('لا توجد نسخة سابقة محفوظة');return}
  askConfirm('سيتم استبدال البيانات الحالية بآخر نسخة قبل المسح. متابعة؟',function(){applySnap(o.s);syncControls();render();toast('تمت استعادة آخر نسخة')});
});

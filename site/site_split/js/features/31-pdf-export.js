/* ============================================================
   js/features/31-pdf-export.js
   معاينة وحفظ ومشاركة PDF والطباعة
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var lastPdfBlob=null,lastPdfUrl=null,lastPdfName='report.pdf';
function loadScriptOnce(url){
  return new Promise(function(res,rej){
    var ex=document.querySelector('script[src="'+url+'"]');
    if(ex){if(ex.dataset.ok)res();else{ex.addEventListener('load',res);ex.addEventListener('error',rej)}return}
    var sc=document.createElement('script');sc.src=url;sc.crossOrigin='anonymous';sc.referrerPolicy='no-referrer';
    sc.onload=function(){sc.dataset.ok='1';res()};sc.onerror=function(){sc.remove();rej(new Error('تعذّر تحميل مكتبة PDF'))};document.head.appendChild(sc);
  });
}
function loadPdfLibs(){
  return Promise.all([
    window.html2canvas?Promise.resolve():loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
    (window.jspdf&&window.jspdf.jsPDF)?Promise.resolve():loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
  ]);
}
setTimeout(function(){loadPdfLibs().catch(function(){})},2200);
function openReview(){
  fHideNow();
  if(S.ui&&S.ui.open)setPanel(false);
  var list=$('#rvList');list.innerHTML='';var cs=checks(),w=0,e=0;
  cs.forEach(function(c){if(c.l==='warn')w++;if(c.l==='err')e++;
    var li=el('li'),ic=el('i','ic '+c.l,{ok:'✓',warn:'!',err:'×',info:'i'}[c.l]);li.appendChild(ic);li.appendChild(el('span','',c.x));
    if(c.go){var b=el('button','','اذهب');b.type='button';b.addEventListener('click',c.go);li.appendChild(b)}list.appendChild(li)});
  var n=w+e,nt=n===1?'ملاحظة واحدة':n===2?'ملاحظتان':n<=10?n+' ملاحظات':n+' ملاحظة';$('#rvSum').textContent=n?('يوجد '+nt+'. يمكنك إصلاحها أو المتابعة كما هي.'):'كل شيء جاهز، تقريرك مكتمل.';
  var rp=$('#rvProg'),rr=$('#rvReady');if(rp)rp.hidden=true;if(rr)rr.hidden=true;
  $('#dlgRv').showModal();
}
$('#pdf').addEventListener('click',function(){savePdfDirect(false)});
$('#undo').addEventListener('click',function(){hGo(-1)});$('#redo').addEventListener('click',function(){hGo(1)});hPush();hBtn();
$('#rvBack').addEventListener('click',function(){$('#dlgRv').close()});
function pdfName(){var q=function(x){return document.querySelector('#stack '+x)};
  var t=((q('.ctitle')||q('.vtt')||q('.pp .pbar')||{}).textContent||('تقرير '+S.type)).trim(),sub='';['name','ttl','vtopic','ptopic','rtest'].some(function(k){var e=q('[data-k="'+k+'"]');sub=e?e.textContent.trim():'';return sub});
  return (t+' '+sub).replace(/[\\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)}
window.pdfName=pdfName;var oldTitle=document.title;window.addEventListener('afterprint',function(){document.title=oldTitle});
function printNowSync(){
  clearTimeout(tm);paginate('c');paginate('e');renumber();
  $('#dlgRv').close();document.title=pdfName();
  try{window.print()}catch(e){toast('تعذّرت الطباعة من هذا المتصفح')}
}
$('#rvPrint').addEventListener('click',printNowSync);
$('#rvShare').addEventListener('click',function(){
  if(!lastPdfBlob){toast('اضغط «متابعة وحفظ PDF» أولًا لتجهيز الملف');return}
  var file=new File([lastPdfBlob],lastPdfName,{type:'application/pdf'});
  if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
    navigator.share({files:[file],title:lastPdfName}).catch(function(err){if(err&&err.name!=='AbortError')$('#rvDlLink').click()});
  }else{
    $('#rvDlLink').click();
    toast('جارٍ تنزيل الملف… إذا لم يبدأ، افتح المنصة في متصفح Chrome أو Safari');
  }
});
var pdfBusy=false;
function shareOrDownloadPdf(){
  if(!lastPdfBlob||!lastPdfUrl)return;
  var file=new File([lastPdfBlob],lastPdfName,{type:'application/pdf'});
  if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
    navigator.share({files:[file],title:lastPdfName}).catch(function(err){
      if(err&&err.name!=='AbortError'){
        var a=document.createElement('a');a.href=lastPdfUrl;a.download=lastPdfName;document.body.appendChild(a);a.click();a.remove();
      }
    });
  }else{
    var a=document.createElement('a');a.href=lastPdfUrl;a.download=lastPdfName;document.body.appendChild(a);a.click();a.remove();
  }
}
function savePdfDirect(fromDialog){
  if(pdfBusy)return;
  fHideNow();
  if(S.ui&&S.ui.open)setPanel(false);
  var prog=$('#rvProg'),ptxt=$('#rvProgTxt'),pbar=$('#rvPbar'),btn=$('#rvGo'),ready=$('#rvReady'),pdfBtn=$('#pdf');
  var pill=$('#pdfPill'),pillTxt=$('#pdfPillTxt');
  pdfBusy=true;if(btn)btn.disabled=true;if(pdfBtn)pdfBtn.disabled=true;if(ready)ready.hidden=true;
  if(fromDialog&&prog){prog.hidden=false;pbar.style.width='12%';ptxt.textContent='جارٍ تجهيز وحفظ PDF…'}
  else if(pill){pill.hidden=false;pillTxt.textContent='جارٍ تجهيز وحفظ PDF…'}
  clearTimeout(tm);paginate('c');paginate('e');renumber();
  loadPdfLibs().then(function(){
    var pgs=[].slice.call(document.querySelectorAll('#stack .pg'));
    if(!pgs.length)throw new Error('لا توجد صفحات');
    var wasPv=document.body.classList.contains('pv');
    var oldSc=document.documentElement.style.getPropertyValue('--sc');
    document.body.classList.add('pv');
    document.documentElement.style.setProperty('--sc','1');
    var jsPDF=window.jspdf.jsPDF;
    var doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
    var idx=0;
    function collectLinks(pg){
      var pr=pg.getBoundingClientRect(),out=[];
      if(!pr.width||!pr.height)return out;
      pg.querySelectorAll('a[href]').forEach(function(a){
        var u=safe(a.getAttribute('href'));if(!u)return;
        var r=a.getBoundingClientRect();if(!r.width||!r.height)return;
        out.push({x:((r.left-pr.left)/pr.width)*210,y:((r.top-pr.top)/pr.height)*297,w:(r.width/pr.width)*210,h:(r.height/pr.height)*297,url:u});
      });
      var qb=pg.querySelector('#qr'),u2=safe(S.url);
      if(qb&&u2&&!out.some(function(l){return l.url===u2})){
        var r2=qb.getBoundingClientRect();
        if(r2.width&&r2.height)out.push({x:((r2.left-pr.left)/pr.width)*210,y:((r2.top-pr.top)/pr.height)*297,w:(r2.width/pr.width)*210,h:(r2.height/pr.height)*297,url:u2});
      }
      return out;
    }
    function nextPg(){
      if(idx>=pgs.length){
        document.documentElement.style.setProperty('--sc',oldSc||'1');
        if(!wasPv)document.body.classList.remove('pv');
        fit();
        var blob=doc.output('blob');
        if(lastPdfUrl)URL.revokeObjectURL(lastPdfUrl);
        lastPdfBlob=blob;
        lastPdfUrl=URL.createObjectURL(blob);
        lastPdfName=(pdfName()||'report')+'.pdf';
        var dl=$('#rvDlLink'),op=$('#rvOpenLink'),sz=$('#rvSize');
        if(dl){dl.href=lastPdfUrl;dl.download=lastPdfName}
        if(op){op.href=lastPdfUrl}
        if(sz){sz.textContent=fsz(blob.size)+' · '+pgs.length+(pgs.length===1?' صفحة':' صفحات')}
        if(prog)prog.hidden=true;
        if(pill)pill.hidden=true;
        pdfBusy=false;if(btn)btn.disabled=false;if(pdfBtn)pdfBtn.disabled=false;
        if(fromDialog&&$('#dlgRv')&&$('#dlgRv').open)$('#dlgRv').close();
        /* تنزيل فوري على الجهاز بضغطة واحدة، مع محاولة فتح قائمة المشاركة على الجوال تلقائيًا */
        var isMob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');
        var file=new File([blob],lastPdfName,{type:'application/pdf'});
        var triggerDl=function(){try{var a=document.createElement('a');a.href=lastPdfUrl;a.download=lastPdfName;document.body.appendChild(a);a.click();a.remove()}catch(e){}};
        if(isMob&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
          navigator.share({files:[file],title:lastPdfName}).then(function(){
            toast('تم حفظ / مشاركة ملف PDF');
          }).catch(function(err){
            if(err&&err.name==='AbortError')return;
            triggerDl();
            toastAct('ملف PDF جاهز ('+fsz(blob.size)+')','حفظ / مشاركة',shareOrDownloadPdf,10000);
          });
        }else{
          triggerDl();
          toastAct('بدأ تنزيل ملف PDF ('+fsz(blob.size)+')','مشاركة / إعادة التنزيل',shareOrDownloadPdf,8000);
        }
        return;
      }
      var msg='جارٍ تجهيز الصفحة '+(idx+1)+' من '+pgs.length+'…';
      if(fromDialog&&pbar){pbar.style.width=Math.round(20+(idx/pgs.length)*72)+'%';ptxt.textContent=msg}
      else if(pillTxt){pillTxt.textContent=msg}
      var pg=pgs[idx],links=collectLinks(pg);
      window.html2canvas(pg,{scale:1.75,useCORS:true,allowTaint:false,backgroundColor:'#ffffff',logging:false,width:pg.offsetWidth,height:pg.offsetHeight}).then(function(cv){
        var img=cv.toDataURL('image/jpeg',0.93);
        if(idx>0)doc.addPage('a4','portrait');
        doc.addImage(img,'JPEG',0,0,210,297,undefined,'FAST');
        links.forEach(function(l){try{doc.link(l.x,l.y,l.w,l.h,{url:l.url})}catch(e){}});
        idx++;nextPg();
      }).catch(function(err){
        document.documentElement.style.setProperty('--sc',oldSc||'1');
        if(!wasPv)document.body.classList.remove('pv');
        fit();throw err;
      });
    }
    return (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(nextPg);
  }).catch(function(){
    if(prog)prog.hidden=true;if(pill)pill.hidden=true;pdfBusy=false;if(btn)btn.disabled=false;if(pdfBtn)pdfBtn.disabled=false;
    toast('تعذّر التحميل المباشر، جارٍ فتح نافذة الطباعة…');
    printNowSync();
  });
}
$('#rvGo').addEventListener('click',function(){savePdfDirect(true)});

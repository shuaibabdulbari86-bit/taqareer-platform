/* ============================================================
   js/features/31-pdf-export.js
   معاينة وحفظ ومشاركة PDF والطباعة
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var lastPdfBlob=null,lastPdfUrl=null,lastPdfName='report.pdf';
var PDF_SCRIPT_PROMISES=Object.create(null);
function loadScriptOnce(url){
  if(PDF_SCRIPT_PROMISES[url])return PDF_SCRIPT_PROMISES[url];
  var promise=new Promise(function(res,rej){
    var sc=document.querySelector('script[src="'+url+'"]'),done=false;
    var timer=setTimeout(function(){finish(new Error('\u0627\u0646\u062a\u0647\u062a \u0645\u0647\u0644\u0629 \u062a\u062d\u0645\u064a\u0644 \u0645\u0643\u062a\u0628\u0629 PDF'))},15000);
    function finish(err){if(done)return;done=true;clearTimeout(timer);sc&&sc.removeEventListener('load',onLoad);sc&&sc.removeEventListener('error',onError);if(err){if(sc&&sc.dataset.pdfManaged)sc.remove();rej(err)}else{sc.dataset.ok='1';res()}}
    function onLoad(){finish()}
    function onError(){finish(new Error('\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0645\u0643\u062a\u0628\u0629 PDF'))}
    if(sc&&sc.dataset.ok){clearTimeout(timer);res();return}
    if(!sc){sc=document.createElement('script');sc.src=url;sc.crossOrigin='anonymous';sc.referrerPolicy='no-referrer';sc.dataset.pdfManaged='1'}
    sc.addEventListener('load',onLoad,{once:true});sc.addEventListener('error',onError,{once:true});
    if(!sc.isConnected)document.head.appendChild(sc);
  });
  PDF_SCRIPT_PROMISES[url]=promise;
  promise.then(function(){},function(){delete PDF_SCRIPT_PROMISES[url]});
  return promise;
}
function loadPdfLibs(){
  return Promise.all([
    window.html2canvas?Promise.resolve():loadScriptOnce('./js/vendor/html2canvas.min.js'),
    (window.jspdf&&window.jspdf.jsPDF)?Promise.resolve():loadScriptOnce('./js/vendor/jspdf.umd.min.js')
  ]).then(function(){
    if(typeof window.html2canvas!=='function')throw new Error('Local html2canvas did not expose its browser API');
    if(!window.jspdf||typeof window.jspdf.jsPDF!=='function')throw new Error('Local jsPDF did not expose its UMD API');
    if(window.jspdf.jsPDF.version!=='4.2.1')throw new Error('Unexpected jsPDF version: '+window.jspdf.jsPDF.version);
  });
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
function printNowSync(ready){
  if(!ready&&typeof labAccentAwait==='function')return labAccentAwait().then(function(){return printNowSync(true)});
  clearTimeout(tm);
  if(paginationPending){
    var wasPv=document.body.classList.contains('pv');
    if(!wasPv)document.body.classList.add('pv');
    try{paginate('c');paginate('e');renumber();paginationPending=false}
    finally{if(!wasPv)document.body.classList.remove('pv')}
  }else renumber();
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
var pdfBusy=false,pdfViewState=null,pdfPageWidthMm=210,pdfPageHeightMm=296.4;
function pdfWithTimeout(promise,ms,message){return new Promise(function(resolve,reject){var timer=setTimeout(function(){reject(new Error(message))},ms);promise.then(function(value){clearTimeout(timer);resolve(value)},function(err){clearTimeout(timer);reject(err)})})}
function restorePdfExportView(){
  if(!pdfViewState)return;
  var state=pdfViewState;pdfViewState=null;
  if(!state.wasPv)document.body.classList.remove('pv');
  window.pdfExportActive=false;
  if(typeof fit==='function')fit();
}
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
  var pill=$('#pdfPill'),pillTxt=$('#pdfPillTxt'),pages=[],pdfPageCount=0;
  pdfBusy=true;if(btn)btn.disabled=true;if(pdfBtn)pdfBtn.disabled=true;if(ready)ready.hidden=true;
  if(fromDialog&&prog){prog.hidden=false;pbar.style.width='12%';ptxt.textContent='\u062c\u0627\u0631\u064d \u062a\u062c\u0647\u064a\u0632 \u0648\u062d\u0641\u0638 PDF\u2026'}
  else if(pill){pill.hidden=false;pillTxt.textContent='\u062c\u0627\u0631\u064d \u062a\u062c\u0647\u064a\u0632 \u0648\u062d\u0641\u0638 PDF\u2026'}
  clearTimeout(tm);paginationPending=false;
  var accentReady=typeof labAccentAwait==='function'?labAccentAwait():Promise.resolve(true);
  accentReady.then(function(){return loadPdfLibs()}).then(function(){
    pdfViewState={wasPv:document.body.classList.contains('pv')};
    window.pdfExportActive=true;
    document.body.classList.add('pv');
    document.documentElement.style.setProperty('--sc','1');
    return document.fonts&&document.fonts.ready?pdfWithTimeout(document.fonts.ready,15000,'PDF font loading timed out'):Promise.resolve();
  }).then(function(){
    paginate('c');paginate('e');renumber();paginationPending=false;
    pages=[].slice.call(document.querySelectorAll('#stack .pg'));
    if(!pages.length)throw new Error('\u0644\u0627 \u062a\u0648\u062c\u062f \u0635\u0641\u062d\u0627\u062a');
    var jsPDF=window.jspdf&&window.jspdf.jsPDF;
    if(!jsPDF||!window.html2canvas)throw new Error('\u0645\u0643\u062a\u0628\u0629 PDF \u063a\u064a\u0631 \u062c\u0627\u0647\u0632\u0629');
    var fixedLabPdf=!!(T[S.type]&&['lab-virtual','lab-weekly','lab-schedule','lab-setup'].indexOf(T[S.type].custom)>-1);
    pdfPageWidthMm=fixedLabPdf?190.5:210;
    pdfPageHeightMm=fixedLabPdf?254:296.4;
    var offsetX=fixedLabPdf?(210-pdfPageWidthMm)/2:0,offsetY=fixedLabPdf?(297-pdfPageHeightMm)/2:0;
    var doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}),idx=0;
    function collectLinks(pg){
      var pr=pg.getBoundingClientRect(),out=[];
      if(!pr.width||!pr.height)return out;
      pg.querySelectorAll('a[href]').forEach(function(a){
        var url=safe(a.getAttribute('href'));if(!url)return;
        var r=a.getBoundingClientRect();if(!r.width||!r.height)return;
        out.push({x:(r.left-pr.left)*pdfPageWidthMm/pr.width,y:(r.top-pr.top)*pdfPageWidthMm/pr.width,w:r.width*pdfPageWidthMm/pr.width,h:r.height*pdfPageWidthMm/pr.width,url:url});
      });
      var qb=pg.querySelector('#qr'),u2=safe(S.url);
      if(evidenceModeValue()!=='photos'&&qb&&u2&&!out.some(function(l){return l.url===u2})){
        var r2=qb.getBoundingClientRect();
        if(r2.width&&r2.height)out.push({x:(r2.left-pr.left)*pdfPageWidthMm/pr.width,y:(r2.top-pr.top)*pdfPageWidthMm/pr.width,w:r2.width*pdfPageWidthMm/pr.width,h:r2.height*pdfPageWidthMm/pr.width,url:u2});
      }
      return out;
    }
    function addCanvasPages(cv,links,overflow){
      var sliceHeight=overflow?Math.max(1,Math.round(cv.width*pdfPageHeightMm/pdfPageWidthMm)):cv.height;
      var count=Math.ceil(cv.height/sliceHeight);
      for(var part=0;part<count;part++){
        var sourceY=part*sliceHeight,sourceH=Math.min(sliceHeight,cv.height-sourceY),source=cv;
        if(sourceY||sourceH<cv.height){
          source=document.createElement('canvas');source.width=cv.width;source.height=sourceH;
          var ctx=source.getContext('2d');if(!ctx)throw new Error('\u062a\u0639\u0630\u0631 \u062a\u062c\u0647\u064a\u0632 \u0635\u0648\u0631\u0629 \u0635\u0641\u062d\u0629 PDF');
          ctx.fillStyle='#fff';ctx.fillRect(0,0,source.width,source.height);ctx.drawImage(cv,0,sourceY,cv.width,sourceH,0,0,cv.width,sourceH);
        }
        if(pdfPageCount)doc.addPage('a4','portrait');
        var heightMm=overflow?sourceH*pdfPageWidthMm/cv.width:pdfPageHeightMm;
        doc.addImage(source.toDataURL('image/jpeg',0.93),'JPEG',offsetX,offsetY,pdfPageWidthMm,heightMm,undefined,'FAST');
        var bandTop=sourceY*pdfPageWidthMm/cv.width,bandBottom=bandTop+heightMm;
        links.forEach(function(link){
          var top=Math.max(link.y,bandTop),bottom=Math.min(link.y+link.h,bandBottom);
          if(bottom>top)try{doc.link(offsetX+link.x,offsetY+top-bandTop,link.w,bottom-top,{url:link.url})}catch(e){}
        });
        pdfPageCount++;
      }
    }
    function prepareObjectFitImages(pg){
      var restore=[];
      [].slice.call(pg.querySelectorAll('img')).forEach(function(img){
        var fit=getComputedStyle(img).objectFit;
        if((fit!=='cover'&&fit!=='contain')||!img.complete||!img.naturalWidth||!img.naturalHeight)return;
        var rect=img.getBoundingClientRect(),width=Math.round(rect.width*2),height=Math.round(rect.height*2);
        if(width<1||height<1)return;
        var canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        var ctx=canvas.getContext('2d');if(!ctx)return;
        var scale=fit==='cover'?Math.max(width/img.naturalWidth,height/img.naturalHeight):Math.min(width/img.naturalWidth,height/img.naturalHeight);
        var drawWidth=img.naturalWidth*scale,drawHeight=img.naturalHeight*scale;
        ctx.drawImage(img,(width-drawWidth)/2,(height-drawHeight)/2,drawWidth,drawHeight);
        var oldSrc=img.getAttribute('src'),oldSrcset=img.getAttribute('srcset'),oldFit=img.style.objectFit;
        try{img.removeAttribute('srcset');img.src=canvas.toDataURL('image/png');img.style.objectFit='fill';restore.push(function(){if(oldSrc===null)img.removeAttribute('src');else img.setAttribute('src',oldSrc);if(oldSrcset===null)img.removeAttribute('srcset');else img.setAttribute('srcset',oldSrcset);img.style.objectFit=oldFit})}catch(e){}
      });
      return Promise.resolve(function(){restore.forEach(function(fn){fn()})});
    }
    function pdfColorFallback(doc,value){
      if(!/^color\(/i.test(value))return value;
      var canvas=doc.createElement('canvas');canvas.width=canvas.height=1;
      var ctx=canvas.getContext('2d');if(!ctx)return value;
      ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
      var rgba=ctx.getImageData(0,0,1,1).data;
      return 'rgba('+rgba[0]+','+rgba[1]+','+rgba[2]+','+(rgba[3]/255)+')';
    }
    function pdfGradientFallback(doc,value){
      value=value.replace(/color\([^)]*\)/gi,function(color){return pdfColorFallback(doc,color)});
      if(value.indexOf('linear-gradient(')!==0)return value;
      var parts=[],start='linear-gradient('.length,depth=0;
      for(var i=0;i<value.length;i++){
        if(value.charAt(i)==='(')depth++;
        else if(value.charAt(i)===')')depth--;
        else if(value.charAt(i)===','&&depth===1){parts.push(value.slice(start,i).trim());start=i+1}
      }
      parts.push(value.slice(start,-1).trim());
      /* only rewrite a single layer; several layers keep their (already converted) value */
      if(depth!==0||/gradient\(/i.test(parts.join(' ')))return value;
      if(parts.length===3){
        if(!/(?:^|\s)[-+]?(?:\d*\.)?\d+(?:%|px|em|rem)(?:\s|$)/i.test(parts[1]))parts[1]+=' 0%';
        if(!/(?:^|\s)[-+]?(?:\d*\.)?\d+(?:%|px|em|rem)(?:\s|$)/i.test(parts[2]))parts[2]+=' 100%';
        return 'linear-gradient('+parts.join(', ')+')';
      }
      return value;
    }
    /* html2canvas has already turned each ::before into an element here, but it
       cannot count in arabic-indic, so write the real number into it. */
    function drawListNumbers(doc){
      [].slice.call(doc.querySelectorAll('#stack .pg[class*="f-lab-"] .items li')).forEach(function(li){
        var marker=li.firstElementChild;
        if(!marker||marker.tagName.toLowerCase()!=='html2canvaspseudoelement')return;
        marker.textContent=String([].indexOf.call(li.parentNode.children,li)+1).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})+'.';
      });
    }
    function preparePdfClone(doc){
      drawListNumbers(doc);
      var colorProperties=['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','textDecorationColor','columnRuleColor','caretColor'];
      [].slice.call(doc.querySelectorAll('#stack .pg *')).forEach(function(el){
        var computed=doc.defaultView.getComputedStyle(el);
        colorProperties.forEach(function(property){
          var value=computed[property];
          if(/color\(/i.test(value))el.style[property]=pdfColorFallback(doc,value);
        });
      });
      [].slice.call(doc.querySelectorAll('#stack .pg .pbar.lite')).forEach(function(bar){
        var color=doc.defaultView.getComputedStyle(bar).backgroundColor;
        if(/^color\(/i.test(color))bar.style.backgroundColor=pdfColorFallback(doc,color);
      });
      var rules=[];
      [].slice.call(doc.querySelectorAll('#stack .pg *')).forEach(function(el,index){
        [null,'::before','::after'].forEach(function(pseudo){
          var background=doc.defaultView.getComputedStyle(el,pseudo).backgroundImage;
          if(background.indexOf('gradient(')<0)return;
          var compatible=pdfGradientFallback(doc,background);
          if(compatible===background)return;
          if(!pseudo)el.style.setProperty('background-image',compatible,'important');
          else{el.setAttribute('data-pdf-gradient',String(index));rules.push('[data-pdf-gradient="'+index+'"]'+pseudo+'{background-image:'+compatible+'!important}')}
        });
      });
      if(rules.length){var styleEl=doc.createElement('style');styleEl.textContent=rules.join('\n');doc.head.appendChild(styleEl)}
    }
    function nextPage(){
      if(idx>=pages.length)return Promise.resolve(doc.output('blob'));
      var msg='\u062c\u0627\u0631\u064d \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0635\u0641\u062d\u0629 '+(idx+1)+' \u0645\u0646 '+pages.length+'\u2026';
      if(fromDialog&&pbar){pbar.style.width=Math.round(20+(idx/pages.length)*72)+'%';ptxt.textContent=msg}
      else if(pillTxt)pillTxt.textContent=msg;
      var pg=pages[idx],links=collectLinks(pg),overflow=pg.classList.contains('pagination-overflow');
      return prepareObjectFitImages(pg).then(function(restoreImages){
        var capture;
        try{capture=window.html2canvas(pg,{scale:1.75,useCORS:true,allowTaint:false,backgroundColor:'#ffffff',logging:false,width:pg.offsetWidth,height:pg.offsetHeight,onclone:preparePdfClone})}
        catch(err){restoreImages();throw err}
        return pdfWithTimeout(capture,30000,'PDF page rendering timed out').then(function(cv){
          restoreImages();addCanvasPages(cv,links,overflow);idx++;return nextPage();
        },function(err){restoreImages();throw err});
      });
    }
    return nextPage();
  }).then(function(blob){
    if(!blob||blob.size<5)throw new Error('\u0645\u0644\u0641 PDF \u0627\u0644\u0646\u0627\u062a\u062c \u0641\u0627\u0631\u063a');
    restorePdfExportView();
    if(lastPdfUrl)URL.revokeObjectURL(lastPdfUrl);
    lastPdfBlob=blob;lastPdfUrl=URL.createObjectURL(blob);lastPdfName=(pdfName()||'report')+'.pdf';
    var dl=$('#rvDlLink'),op=$('#rvOpenLink'),sz=$('#rvSize');
    if(dl){dl.href=lastPdfUrl;dl.download=lastPdfName}
    if(op)op.href=lastPdfUrl;
    if(sz)sz.textContent=fsz(blob.size)+' \u00b7 '+pdfPageCount+(pdfPageCount===1?' \u0635\u0641\u062d\u0629':' \u0635\u0641\u062d\u0627\u062a');
    if(prog)prog.hidden=true;if(pill)pill.hidden=true;
    pdfBusy=false;if(btn)btn.disabled=false;if(pdfBtn)pdfBtn.disabled=false;
    if(fromDialog&&$('#dlgRv')&&$('#dlgRv').open)$('#dlgRv').close();
    var isMob=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');
    var triggerDl=function(){try{var a=document.createElement('a');a.href=lastPdfUrl;a.download=lastPdfName;document.body.appendChild(a);a.click();a.remove()}catch(e){}};
    if(isMob&&navigator.share){
      var file=new File([blob],lastPdfName,{type:'application/pdf'});
      if(!navigator.canShare||navigator.canShare({files:[file]}))navigator.share({files:[file],title:lastPdfName}).then(function(){toast('\u062a\u0645 \u062d\u0641\u0638 / \u0645\u0634\u0627\u0631\u0643\u0629 \u0645\u0644\u0641 PDF')}).catch(function(err){
        if(err&&err.name==='AbortError')return;
        triggerDl();toastAct('\u0645\u0644\u0641 PDF \u062c\u0627\u0647\u0632 ('+fsz(blob.size)+')','\u062d\u0641\u0638 / \u0645\u0634\u0627\u0631\u0643\u0629',shareOrDownloadPdf,10000);
      });else{triggerDl();toastAct('\u0628\u062f\u0623 \u062a\u0646\u0632\u064a\u0644 \u0645\u0644\u0641 PDF ('+fsz(blob.size)+')','\u0645\u0634\u0627\u0631\u0643\u0629 / \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0646\u0632\u064a\u0644',shareOrDownloadPdf,8000)}
    }else{
      triggerDl();toastAct('\u0628\u062f\u0623 \u062a\u0646\u0632\u064a\u0644 \u0645\u0644\u0641 PDF ('+fsz(blob.size)+')','\u0645\u0634\u0627\u0631\u0643\u0629 / \u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0646\u0632\u064a\u0644',shareOrDownloadPdf,8000);
    }
  }).catch(function(err){
    restorePdfExportView();
    if(prog)prog.hidden=true;if(pill)pill.hidden=true;
    pdfBusy=false;if(btn)btn.disabled=false;if(pdfBtn)pdfBtn.disabled=false;
    console.error('[pdf-export]',err);
    toastAct('\u062a\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 PDF \u062f\u0627\u062e\u0644 \u0627\u0644\u062a\u0637\u0628\u064a\u0642. \u064a\u0645\u0643\u0646\u0643 \u0641\u062a\u062d \u0645\u0639\u0627\u064a\u0646\u0629 \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0648\u0627\u062e\u062a\u064a\u0627\u0631 \u062d\u0641\u0638 PDF.', '\u0641\u062a\u062d \u0627\u0644\u0637\u0628\u0627\u0639\u0629', printNowSync, 12000);
  });
}
$('#rvGo').addEventListener('click',function(){savePdfDirect(true)});

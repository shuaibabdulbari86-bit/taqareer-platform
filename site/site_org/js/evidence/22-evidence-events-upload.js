/* ============================================================
   js/evidence/22-evidence-events-upload.js
   أحداث نافذة الشواهد ورفع/حذف الملفات سحابيًا
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

$('#dqX').addEventListener('click',function(){$('#dlgQr').close()});
$('#evAppendChoice').addEventListener('click',function(){finishEvidenceChoice('append')});
$('#evReplaceChoice').addEventListener('click',function(){finishEvidenceChoice('replace')});
$('#evChoiceCancel').addEventListener('click',function(){finishEvidenceChoice('cancel')});
$('#dqDeleteCurrent').addEventListener('click',function(){
  if(evUploadBusy)return;
  var ep=getCloudUrl(),token=getCloudShareToken(S.url,ep),owner=token?getCloudOwnerToken(token):'';
  if(!token){if(!PK.length)return;if(!confirm('سيتم حذف جميع الشواهد المحفوظة على هذا الجهاز من التقرير. هل تريد المتابعة؟'))return;clearLocalEvidence();render();loadCurrentCloudEvidence();toast('تم حذف مجموعة الشواهد المحلية');return;}
  if(!owner)return;
  if(!confirm('سيتم حذف جميع شواهد التقرير من Appwrite. لن تختفي من القائمة إلا بعد تأكيد حذف الملفات. هل تريد المتابعة؟'))return;
  evUploadBusy=true;var btn=$('#dqDeleteCurrent');btn.disabled=true;$('#dqErr').hidden=true;
  fetch(ep+'/api/report/'+encodeURIComponent(token),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ownerToken:owner,action:'delete_all'})})
    .then(function(r){return r.text().then(function(raw){var data={};try{data=JSON.parse(raw)}catch(e){}if(!r.ok)throw Error(data.error||'تعذّر الحذف من Appwrite.');return data})})
    .then(function(d){if(!d||d.storageDeleted!==true||Number(d.cleanupPending)!==0||Number(d.files)!==0)throw Error('لم يؤكد الخادم حذف جميع الملفات من Appwrite؛ بقيت الشواهد ظاهرة.');clearLocalEvidence();EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=[];renderEvQueue();render();loadCurrentCloudEvidence();toast('تم حذف مجموعة الشواهد بعد تأكيد Appwrite')})
    .catch(function(ex){evidenceMutationError(ex.message||'تعذّر حذف المجموعة؛ بقيت الشواهد ظاهرة.')})
    .finally(function(){evUploadBusy=false;btn.disabled=false});
});
$('#egClose').addEventListener('click',function(){$('#dlgEvGal').close()});
$('#dqExpandBtn').addEventListener('click',function(){
  var dlg=$('#dlgQr');setSavePanelExpanded(!dlg.classList.contains('expanded'));
});
document.querySelectorAll('.sp-nav[data-sp]').forEach(function(b){
  b.addEventListener('click',function(){setSavePanelTab(b.getAttribute('data-sp'))});
});

document.querySelectorAll('#dqMode button').forEach(function(b){b.addEventListener('click',function(){setEvMode(b.getAttribute('data-evm'))})});
(function(){
  var dz=$('#dqDrop'),inp=$('#dqDropInput');if(!dz||!inp)return;
  dz.addEventListener('click',function(e){if(e.target!==inp)inp.click()});
  dz.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();inp.click()}});
  inp.addEventListener('change',function(){addEvFiles(this.files);this.value=''});
  ['dragenter','dragover'].forEach(function(ev){dz.addEventListener(ev,function(e){e.preventDefault();e.stopPropagation();dz.classList.add('over')})});
  ['dragleave','drop'].forEach(function(ev){dz.addEventListener(ev,function(e){e.preventDefault();e.stopPropagation();dz.classList.remove('over')})});
  dz.addEventListener('drop',function(e){if(e.dataTransfer&&e.dataTransfer.files)addEvFiles(e.dataTransfer.files)});
})();
$('#dqClearQ').addEventListener('click',function(){EV_Q.forEach(function(x){if(x.thumb)URL.revokeObjectURL(x.thumb)});EV_Q=[];renderEvQueue()});
$('#dqPreviewBtn').addEventListener('click',function(){openEvGallery()});
$('#dqFile').addEventListener('change',function(){var f=this.files[0];if(!f)return;
  createImageBitmap(f).then(function(bm){var k=Math.min(1,360/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);c.toBlob(function(b){dqBlob=b||f;qrPrev()},'image/png')})
  .catch(function(){var e=$('#dqErr');e.textContent='تعذّرت قراءة الصورة. جرّب JPG أو PNG.';e.hidden=false})});
function clearLocalEvidence(){hPush();var count=PK.length;/* Keep local blobs for undo history and saved reports that may reference their keys. */P.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});PK=[];PB=[];P=[];S.fi={};S.fiManual=false;S.zh=null;return count}
function insertInlineFiles(items,replaceExisting){
  var fl=items.map(function(x){return x.file});
  return Promise.all(fl.map(shrink)).then(function(bs){
    var additions=bs.map(function(blob,i){return {key:'p'+Date.now()+'-'+i,blob:blob,url:URL.createObjectURL(blob),layout:fiDef(i,bs.length)}});
    return Promise.all(additions.map(function(item){return dbSet(item.key,item.blob)})).then(function(){
      if(replaceExisting)clearLocalEvidence();
      additions.forEach(function(item){PK.push(item.key);PB.push(item.blob);P.push(item.url);S.fi[item.key]=item.layout});
      if(!S.fiManual)autoLay();save();render();toast((replaceExisting?'تم استبدال الشواهد بـ ':'أُضيف ')+bs.length+' من الشواهد داخل التقرير');return true;
    });
  });
}
function evidenceUploadError(kind,message,status){var err=new Error(message);err.uploadFailure=kind;if(status)err.status=status;return err}
function evidenceUploadMessage(err){
  var message=err&&err.message||'خطأ غير معروف';
  if(err&&err.uploadFailure==='network')return 'تعذّر الوصول إلى الخادم أثناء الرفع. قد يكون الاتصال منقطعاً أو أن إعداد CORS يمنع المتصفح من قراءة الرد.';
  if(err&&err.uploadFailure==='timeout')return 'انتهت مهلة رفع الملفات قبل استلام الرد. تحقق من الاتصال أو ارفع دفعة أصغر.';
  if(err&&err.uploadFailure==='server')return 'رفض الخادم طلب الرفع'+(err.status?' (HTTP '+err.status+')':'')+': '+message;
  if(err&&err.uploadFailure==='response')return 'وصل رد غير صالح من الخادم: '+message;
  if(err&&err.uploadFailure==='abort')return 'أُلغي اتصال رفع الملفات قبل اكتماله.';
  return 'تعذّر إكمال رفع الشواهد: '+message;
}
function postEvidenceForm(ep,form,progressText,progressBar,totalFiles){
  return new Promise(function(resolve,reject){
    var xhr=new XMLHttpRequest();xhr.open('POST',ep+'/api/upload',true);xhr.timeout=180000;
    xhr.upload.onprogress=function(ev){if(!ev.lengthComputable)return;var pct=Math.min(100,Math.round(ev.loaded/ev.total*100));progressBar.style.width=(48+pct*.40)+'%';progressText.textContent='جارٍ إرسال الملفات إلى التخزين السحابي… '+pct+'%';};
    xhr.upload.onload=function(){progressBar.style.width='90%';progressText.textContent='اكتمل إرسال الملفات، جارٍ حفظها والتحقق من الشواهد…';};
    xhr.onerror=function(){reject(evidenceUploadError('network','تعذّر الوصول إلى الخادم أثناء الرفع.'));};
    xhr.ontimeout=function(){reject(evidenceUploadError('timeout','انتهت مهلة الاتصال بالخادم.'));};
    xhr.onabort=function(){reject(evidenceUploadError('abort','أُلغي اتصال رفع الملفات.'));};
    xhr.onload=function(){var data=null;try{data=JSON.parse(xhr.responseText||'')}catch(e){}
      if(xhr.status<200||xhr.status>=300)reject(evidenceUploadError('server',data&&data.error||('رد الخادم بحالة HTTP '+xhr.status),xhr.status));
      else if(!data||typeof data!=='object')reject(evidenceUploadError('response','تعذّر قراءة JSON من استجابة الخادم.'));
      else resolve(data);
    };
    try{xhr.send(form)}catch(e){reject(evidenceUploadError('network',e&&e.message||'تعذّر إرسال الطلب.'));}
  });
}
function uploadCloudFiles(items,uploadMode,replaceFileId,expectedRemoved,keepOpen,expectedExistingCount){
  var ep=getCloudUrl(),prog=$('#dqProg'),ptxt=$('#dqProgTxt'),pbar=$('#dqPbar'),err=$('#dqErr');
  clearTimeout(cloudMetaTimer);
  err.hidden=true;prog.hidden=false;pbar.style.width='18%';ptxt.textContent='جارٍ ضغط الصور وتجهيز الملفات…';
  return Promise.all(items.map(function(it){return it.kind==='img'?shrink(it.file).then(function(b){return {blob:b,name:b.name||it.file.name,kind:it.kind,file:it.file,thumb:it.thumb}}):Promise.resolve({blob:it.file,name:it.file.name,kind:it.kind,file:it.file,thumb:it.thumb})}))
  .then(function(prepped){
    pbar.style.width='48%';
    if(!ep)throw new Error('رابط Appwrite غير مضبوط. افتح إعدادات الشواهد وأدخل رابط الدالة.');
    ptxt.textContent='جارٍ رفع '+prepped.length+' ملفات إلى السحابة…';
    var fd=new FormData();
    fd.append('title',libTitle());fd.append('school',S.school||'');fd.append('type',S.type||'');fd.append('date',get('date')||'');
    var shareToken=getCloudShareToken(S.url,ep),ownerToken=shareToken?getCloudOwnerToken(shareToken):'';
    if(shareToken&&!ownerToken)throw new Error('تعذّر العثور على صلاحية تعديل هذا التقرير في هذا المتصفح. لا يمكن إضافة الشواهد القديمة من هذا الجهاز.');
    if(shareToken){fd.append('shareToken',shareToken);fd.append('ownerToken',ownerToken);fd.append('uploadMode',uploadMode||'append');if(replaceFileId)fd.append('replaceFileId',replaceFileId)}
    prepped.forEach(function(x){fd.append('files',x.blob,x.name||'file')});
    return postEvidenceForm(ep,fd,ptxt,pbar,prepped.length).then(function(data){
      if(!data||data.ok!==true||!data.url||!data.shareToken||Number(data.added)!==prepped.length)throw evidenceUploadError('response','لم يؤكد الخادم حفظ جميع الملفات المرسلة.');
      // Never switch an existing report to a newly-created link after an update.
      // This keeps every appended batch attached to the original QR/report.
      if(shareToken&&data.shareToken!==shareToken)throw new Error('لم يؤكد الخادم حفظ الشواهد داخل التقرير نفسه؛ احتفظنا بالرابط السابق ولم نغيّره.');
      if(shareToken&&uploadMode==='append'&&data.appended!==true)throw evidenceUploadError('response','لم يؤكد الخادم أن الشواهد أُضيفت إلى التقرير السابق.');
      if(uploadMode==='replace'&&shareToken&&data.replaced!==true)throw evidenceUploadError('response','لم يؤكد الخادم استبدال الشواهد السابقة.');
      if(uploadMode==='append'&&expectedExistingCount!=null&&Number(data.files)!==Number(expectedExistingCount)+prepped.length)throw evidenceUploadError('response','لم يؤكد الخادم بقاء الشواهد السابقة وإضافة الشواهد الجديدة كاملة.');
      if(uploadMode==='replace'&&Number(data.files)!==prepped.length)throw evidenceUploadError('response','لم يؤكد الخادم أن التقرير يحتوي على الشواهد البديلة كاملة.');
      if(shareToken&&uploadMode==='replace_one'&&(!data.replacedOne||Number(data.deletedOld)!==1))throw evidenceUploadError('response','لم يؤكد الخادم حذف الشاهد القديم من Appwrite بعد استبداله.');
      if(shareToken&&uploadMode==='replace'&&Number(data.deletedOld)!==Number(expectedRemoved))throw evidenceUploadError('response','لم يؤكد الخادم حذف جميع الشواهد السابقة من Appwrite.');
      if(data.shareToken&&data.ownerToken)saveCloudOwnerToken(data.shareToken,data.ownerToken);
      var uploadedBytes=prepped.reduce(function(sum,item){return sum+(Number(item.blob&&item.blob.size)||0)},0);
      currentCloudEvidenceBytes=(shareToken&&uploadMode==='append')?currentCloudEvidenceBytes+uploadedBytes:uploadedBytes;updateEvidenceTotal();
      pbar.style.width='100%';ptxt.textContent='تم الرفع بنجاح وتوليد باركود QR!';
      var newItems=prepped.map(function(x){return {file:x.file,kind:x.kind,thumb:x.thumb||URL.createObjectURL(x.file)}});
      if(shareToken&&uploadMode==='append'){EV_LAST=EV_LAST.concat(newItems);}
      else{EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=newItems;}
      var cleanShareUrl=normalizeCloudReportUrl(data.url,ep);
      S.url=cleanShareUrl;$('#urlIn').value=cleanShareUrl;delete S.qrImg;dbDel('qrimg');if(QR_IMG){URL.revokeObjectURL(QR_IMG);QR_IMG=null}
      save();render();
      setTimeout(function(){prog.hidden=true;if(!keepOpen)$('#dlgQr').close();toast('تم رفع '+prepped.length+' شواهد وتوليد باركود QR السحابي التفاعلي')},250);
      return data;
    });
  }).catch(function(ex){
    prog.hidden=true;
    throw ex;
  });
}
$('#dqOk').addEventListener('click',function(){
  if(evUploadBusy)return;
  var okBtn=$('#dqOk'),e=$('#dqErr');e.hidden=true;
  if(EV_Q.length){
    evUploadBusy=true;if(okBtn)okBtn.disabled=true;clearTimeout(cloudMetaTimer);
    var finishUpload=function(){evUploadBusy=false;if(okBtn)okBtn.disabled=false;if(pendingCloudMetaSync){pendingCloudMetaSync=false;scheduleCloudMetadataSync()}};
    var batch=EV_Q.slice();
    if(dqModeVal==='inline'){
      var localChoice=PK.length?chooseEvidenceMode(PK.length):Promise.resolve('append');
      localChoice.then(function(mode){if(!mode||mode==='cancel')return false;return insertInlineFiles(batch,mode==='replace')}).then(function(done){if(done){EV_Q=[];renderEvQueue();$('#dlgQr').close()}}).catch(function(ex){e.textContent=ex.message||'تعذّر إدراج الشواهد';e.hidden=false}).finally(finishUpload);
    }else{
      var shareToken=getCloudShareToken(S.url,getCloudUrl()),remoteCount=0;
      var choose=shareToken?fetch(getCloudUrl()+'/api/report/'+encodeURIComponent(shareToken),{cache:'no-store'}).then(function(r){if(!r.ok)throw Error('تعذّر قراءة الشواهد السابقة');return r.json()}).then(function(data){remoteCount=(data.files||[]).length;currentCloudEvidenceBytes=(data.files||[]).reduce(function(sum,file){return sum+(Number(file.size)||0)},0);updateEvidenceTotal();var priorCount=remoteCount+PK.length;return priorCount?chooseEvidenceMode(priorCount):'append'}):Promise.resolve(PK.length?chooseEvidenceMode(PK.length):'append');
       choose.then(function(mode){
         if(!mode||mode==='cancel')return;
         var operation=shareToken&&mode==='replace'?'replace':'append';
         // Append must upload both already-local evidence and the new queue.
         // Replace intentionally keeps its old semantics: only the new queue
         // is sent, then all previous local evidence is discarded.
         var uploadBatch=mode==='append'?mergeEvidenceItems(batch,localEvidenceItems()):batch;
         var expectedExisting=operation==='append'&&shareToken?remoteCount:null;
         return uploadCloudFiles(uploadBatch,operation,null,remoteCount,false,expectedExisting).then(function(data){
           if(!data)return;
           if(mode==='append'&&PK.length)clearLocalEvidence();
           if(mode==='replace'&&PK.length)clearLocalEvidence();
           EV_Q=[];renderEvQueue();save();loadCurrentCloudEvidence();
         });
       }).catch(function(ex){e.textContent=ex.message||'تعذّر قراءة الشواهد السابقة';e.hidden=false}).finally(finishUpload);
    }
    return;
  }
  var v=$('#dqUrl').value.trim();if(v&&!safe(v)){e.textContent='الرابط غير صالح. ابدأ بـ https://';e.hidden=false;return}
  S.url=v;$('#urlIn').value=v;delete S.qrImg;
  if(dqBlob){var savedQr=dqBlob;dqBlob=null;if(QR_IMG)URL.revokeObjectURL(QR_IMG);QR_IMG=URL.createObjectURL(savedQr);dbSet('qrimg',savedQr).catch(function(){toast('عُرضت صورة QR لكن تعذّر حفظها في تخزين المتصفح')})}
  save();$('#dlgQr').close();render()});
$('#dqNo').addEventListener('click',function(){$('#dlgQr').close()});
$('#dqRm').addEventListener('click',function(){
  if(evUploadBusy)return;
  var ep=getCloudUrl(),token=getCloudShareToken(S.url,ep),owner=token?getCloudOwnerToken(token):'',err=$('#dqErr'),rmBtn=$('#dqRm');
  err.hidden=true;
  var finishLocalClear=function(){
    clearTimeout(cloudMetaTimer);pendingCloudMetaSync=false;lastCloudMetaSignature='';
    if(token)try{localStorage.removeItem(CLOUD_OWNER_PREFIX+token)}catch(e){}
    S.url='';$('#urlIn').value='';$('#dqUrl').value='';delete S.qrImg;dbDel('qrimg');
    if(QR_IMG){try{URL.revokeObjectURL(QR_IMG)}catch(e){}QR_IMG=null}
    EV_Q.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_Q=[];
    EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=[];
    dqBlob=null;dqHas=false;currentCloudEvidenceBytes=0;renderEvQueue();
    var box=$('#dqCurrent');if(box)box.hidden=true;
    save();$('#dlgQr').close();render();
  };
  if(token&&owner){
    if(!confirm('سيتم إزالة الشواهد من التقرير وحذفها نهائياً من التخزين السحابي. هل أنت متأكد؟'))return;
    evUploadBusy=true;if(rmBtn)rmBtn.disabled=true;
    fetch(ep+'/api/report/'+encodeURIComponent(token),{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ownerToken:owner,action:'delete_report'})
    }).then(function(r){
      return r.text().then(function(raw){
        var d={};try{d=JSON.parse(raw)}catch(e){d={error:raw||'تعذّر الحذف من التخزين السحابي'}};
        if(!r.ok)throw Error(d.error||('تعذّر الحذف ('+r.status+')'));
        if(d.deletedReport!==true)throw Error('لم يؤكد الخادم حذف سجل التقرير من Appwrite؛ بقيت الشواهد ظاهرة.');
        return d;
      });
    }).then(function(d){
      finishLocalClear();
      toast(Number(d.cleanupPending)===0?'تمت إزالة الشواهد وحذفها من التخزين السحابي بالكامل':'حُذف سجل التقرير؛ بقيت '+Number(d.cleanupPending)+' ملفات يتعذّر تنظيفها الآن');
    }).catch(function(ex){
      err.textContent=(ex&&ex.message)||'تعذّر حذف الشواهد من التخزين السحابي.';
      err.hidden=false;
    }).finally(function(){
      evUploadBusy=false;if(rmBtn)rmBtn.disabled=false;
    });
    return;
  }
  finishLocalClear();
  toast('تمت إزالة رابط وباركود الشواهد');
});
/* Laboratory slides are fixed layouts, so photos get their own pages after them. */
function labPhotoPages(){
  var stack=$('#stack');
  for(var i=0;i<P.length;i+=6){
    var ct=el('div','ct'),page=frame('pg-lab-photos-'+(i/6+1),ct,1,'p'),w=el('div','photos blk');
    page.dataset.labPhotos='true';page.appendChild(el('div','lab-annex-title','الشواهد المصورة'));
    P.slice(i,i+6).forEach(function(u,j){var idx=i+j,d=el('div','ph');d.appendChild(mediaNode(idx));var x=el('button','rm','×');x.type='button';x.setAttribute('aria-label','حذف الصورة');x.addEventListener('click',function(){rmPhoto(idx)});d.appendChild(x);w.appendChild(d)});
    ct.appendChild(w);stack.appendChild(page);
  }
}
function photos(){
  document.querySelectorAll('.pg[data-lab-photos]').forEach(function(x){x.remove()});
  document.querySelectorAll('.photos').forEach(function(x){x.remove()});
  if(!evidenceShowsPhotos())return;
  if(T[S.type]&&/^lab-/.test(T[S.type].custom||'')){labPhotoPages();return}
  var prev=$('.anc');if(!prev)return;
  for(var i=0;i<P.length;i+=6){var w=el('div','photos blk');P.slice(i,i+6).forEach(function(u,j){var idx=i+j,d=el('div','ph');d.appendChild(mediaNode(idx));var x=el('button','rm','×');x.type='button';x.setAttribute('aria-label','حذف الصورة');x.addEventListener('click',function(){rmPhoto(idx)});d.appendChild(x);w.appendChild(d)});prev.after(w);prev=w}
  schedule();
}

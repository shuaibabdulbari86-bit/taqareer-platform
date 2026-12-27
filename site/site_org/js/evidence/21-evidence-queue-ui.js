/* ============================================================
   js/evidence/21-evidence-queue-ui.js
   قائمة رفع الشواهد ومعرضها ونافذة QR
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function resetEvidenceForNewReport(){
  clearTimeout(cloudMetaTimer);
  // A type switch starts a new report identity. Old cloud files remain stored and are not deleted.
  S.url='';S.evidenceMode='both';delete S.qrImg;S.fi={};S.fiManual=false;S.zh=null;
  $('#urlIn')&&($('#urlIn').value='');
  clearLoadedPhotos();
  EV_Q.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_Q=[];
  EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=[];
  if(QR_IMG){try{URL.revokeObjectURL(QR_IMG)}catch(e){}QR_IMG=null;}
  dqBlob=null;dqHas=false;currentCloudEvidenceBytes=0;updateEvidenceTotal();lastCloudMetaSignature='';
}
function chooseEvidenceMode(count){
  return new Promise(function(resolve){evChoiceResolve=resolve;$('#evChoiceDesc').textContent='توجد حالياً '+count+' شواهد في هذا التقرير. اختر هل تضيف الملفات الجديدة بجانبها أم تستبدلها.';$('#dlgEvChoice').showModal()});
}
function finishEvidenceChoice(value){if(evChoiceResolve){var fn=evChoiceResolve;evChoiceResolve=null;$('#dlgEvChoice').close();fn(value)}}
function formatEvidenceBytes(n){n=Math.max(0,Number(n)||0);if(n>=1073741824)return (n/1073741824).toFixed(2)+' GB';if(n>=1048576)return (n/1048576).toFixed(1)+' MB';return Math.max(0,Math.round(n/1024))+' KB';}
function updateEvidenceTotal(){
  var el=$('#dqTotalSize');if(!el)return;
  var queued=EV_Q.reduce(function(sum,item){return sum+(Number(item.file&&item.file.size)||0)},0);
  el.textContent='إجمالي الحجم: '+formatEvidenceBytes(currentCloudEvidenceBytes+queued);
}
function setSavePanelExpanded(on){
  var dlg=$('#dlgQr'),btn=$('#dqExpandBtn');if(!dlg)return;
  dlg.classList.toggle('expanded',!!on);
  if(btn)btn.setAttribute('aria-expanded',!!on);
}
function setSavePanelTab(tab){
  var panes={queue:$('#spQueue'),cloud:$('#spCloud'),options:$('#spOptions')};
  Object.keys(panes).forEach(function(k){if(panes[k])panes[k].hidden=(k!==tab)});
  document.querySelectorAll('.sp-nav[data-sp]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-sp')===tab)});
}
function cloudEvidenceFileUrl(token,fileId){return getCloudUrl()+'/api/file/'+encodeURIComponent(token)+'/'+encodeURIComponent(fileId)}
function showCloudEvidence(file,token){openEvGallery([{kind:file.kind||'doc',url:cloudEvidenceFileUrl(token,file.id),file:{name:file.name||'شاهد',size:Number(file.size)||0,type:file.mimeType||''}}])}
function evidenceMutationError(message){var e=$('#dqErr');e.textContent=message;e.hidden=false;}
function deleteCloudEvidence(file,token){
  var owner=getCloudOwnerToken(token);if(!owner||evUploadBusy)return;
  if(!confirm('سيُحذف هذا الشاهد نهائياً من Appwrite. هل تريد المتابعة؟'))return;
  evUploadBusy=true;var err=$('#dqErr');err.hidden=true;
  fetch(getCloudUrl()+'/api/report/'+encodeURIComponent(token),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ownerToken:owner,action:'delete_file',fileId:file.id})})
    .then(function(r){return r.text().then(function(raw){var data={};try{data=JSON.parse(raw)}catch(e){}if(!r.ok)throw Error(data.error||('فشل حذف الشاهد ('+r.status+')'));if(data.ok!==true||data.storageDeleted!==true||data.deletedFileId!==file.id||Number(data.cleanupPending)!==0)throw Error('لم يؤكد الخادم حذف الملف من Appwrite؛ بقي الشاهد في القائمة.');return data})})
    .then(function(){loadCurrentCloudEvidence();toast('تم حذف الشاهد من Appwrite');})
    .catch(function(ex){evidenceMutationError(ex.message||'تعذّر حذف الشاهد؛ بقي ظاهراً في القائمة.')})
    .finally(function(){evUploadBusy=false});
}
function replaceCloudEvidence(file,token,newFile){
  var owner=getCloudOwnerToken(token);if(!owner||evUploadBusy)return;
  var kind=evKind(newFile),thumb=kind==='img'?URL.createObjectURL(newFile):'';
  evUploadBusy=true;$('#dqErr').hidden=true;
  uploadCloudFiles([{file:newFile,kind:kind,thumb:thumb}],'replace_one',file.id,1,true)
    .then(function(data){if(!data||!data.replacedOne||Number(data.deletedOld)!==1)throw Error('لم يؤكد الخادم استبدال الشاهد القديم وحذفه من Appwrite.') ;loadCurrentCloudEvidence();})
    .catch(function(ex){if(thumb)URL.revokeObjectURL(thumb);evidenceMutationError(ex.message||'تعذّر استبدال الشاهد؛ بقيت النسخة السابقة.')})
    .finally(function(){evUploadBusy=false});
}
function localEvidenceRow(clist,index){
  var key=PK[index],blob=PB[index],kind=evKind(blob),name=blob.name||'شاهد محلي',row=el('div','ev-item ev-cloud-item ev-local-item'),preview;
  if(kind==='img'){preview=new Image();preview.src=P[index];preview.alt='معاينة '+name;preview.className='ev-cloud-thumb';preview.addEventListener('click',function(){openEvGallery([{kind:kind,thumb:P[index],file:blob}])})}
  else{preview=el('button','ev-cloud-thumb ev-cloud-open',kind==='vid'?'فيديو':kind==='pdf'?'PDF':kind==='aud'?'صوت':'ملف');preview.type='button';preview.addEventListener('click',function(){openEvGallery([{kind:kind,thumb:P[index],file:blob}])})}
  row.appendChild(preview);var mt=el('div','ev-meta');mt.appendChild(el('span','',name));mt.appendChild(el('small','','محفوظ على هذا الجهاز · '+formatEvidenceBytes(blob.size||0)));row.appendChild(mt);
  var actions=el('div','ev-cloud-actions'),replace=el('button','ev-cloud-act','استبدال'),remove=el('button','ev-cloud-act danger','حذف'),input=document.createElement('input');replace.type=remove.type='button';input.type='file';input.accept='image/*,video/*,audio/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx';input.hidden=true;replace.addEventListener('click',function(){input.click()});input.addEventListener('change',function(){var file=input.files&&input.files[0];input.value='';if(!file)return;replaceLocalEvidence(index,file)});remove.addEventListener('click',function(){rmPhoto(index);loadCurrentCloudEvidence()});actions.appendChild(replace);actions.appendChild(remove);actions.appendChild(input);row.appendChild(actions);clist.appendChild(row);
}
function replaceLocalEvidence(index,file){
  var oldKey=PK[index];if(!oldKey)return;hPush();var err=$('#dqErr');err.hidden=true;
  shrink(file).then(function(blob){var newKey='p'+Date.now()+'-replace',layout=S.fi[oldKey]||fiDef(index,PK.length);return dbSet(newKey,blob).then(function(){URL.revokeObjectURL(P[index]);delete S.fi[oldKey];PK[index]=newKey;PB[index]=blob;P[index]=URL.createObjectURL(blob);S.fi[newKey]=layout;/* Keep the old blob while history or a saved report can reference it. */if(!S.fiManual)autoLay();save();render();loadCurrentCloudEvidence();toast('تم استبدال الشاهد المحلي دون تغيير بقية الشواهد')})}).catch(function(ex){err.textContent=ex.message||'تعذّر حفظ الشاهد البديل؛ بقيت النسخة السابقة.';err.hidden=false});
}
function loadCurrentCloudEvidence(){
  var ep=getCloudUrl();
  if(S.url){var norm=normalizeCloudReportUrl(S.url,ep);if(norm!==S.url){S.url=norm;if($('#urlIn'))$('#urlIn').value=norm;if($('#dqUrl'))$('#dqUrl').value=norm;save();qr();}}
  var box=$('#dqCurrent'),clist=$('#dqCloudList'),cempty=$('#dqCloudEmpty'),ccnt=$('#dqCcnt'),token=getCloudShareToken(S.url,ep),owner=token?getCloudOwnerToken(token):'';
  currentCloudEvidenceBytes=0;currentCloudEvidenceCount=0;updateEvidenceTotal();
  if(clist)clist.innerHTML='';if(ccnt)ccnt.textContent=String(PK.length);if(cempty)cempty.hidden=!PK.length;if(token){box.hidden=true;$('#dqDeleteCurrent').hidden=true;}
  PK.forEach(function(_,index){if(clist)localEvidenceRow(clist,index)});
  if(!token){box.hidden=!PK.length;$('#dqCurrentTitle').textContent=PK.length+' شواهد محفوظة على هذا الجهاز';$('#dqCurrentMeta').textContent='لا توجد شواهد سحابية مرتبطة';$('#dqDeleteCurrent').hidden=!PK.length;return;}
  fetch(ep+'/api/report/'+encodeURIComponent(token),{cache:'no-store'}).then(function(r){if(!r.ok)throw Error('not-found');return r.json()}).then(function(data){
    var files=data.files||[];currentCloudEvidenceCount=files.length;
    currentCloudEvidenceBytes=files.reduce(function(sum,file){return sum+(Number(file.size)||0)},0);updateEvidenceTotal();
    if(ccnt)ccnt.textContent=String(files.length+PK.length);
    if(!files.length&&!PK.length){box.hidden=true;if(cempty)cempty.hidden=false;return;}
    $('#dqCurrentTitle').textContent='هذا التقرير يحتوي على '+(files.length+PK.length)+' شواهد محفوظة';
    $('#dqCurrentMeta').textContent=(data.title||'شواهد التقرير')+' · '+formatEvidenceBytes(currentCloudEvidenceBytes);
    $('#dqDeleteCurrent').hidden=!owner;box.hidden=false;
    if(cempty)cempty.hidden=true;
    if(clist){
      files.forEach(function(f){
        var row=el('div','ev-item ev-cloud-item'),url=cloudEvidenceFileUrl(token,f.id),preview;
        if(f.kind==='img'){preview=new Image();preview.src=url;preview.alt='معاينة '+(f.name||'الشاهد');preview.loading='lazy';preview.className='ev-cloud-thumb';preview.addEventListener('click',function(){showCloudEvidence(f,token)});}
        else{preview=el('button','ev-cloud-thumb ev-cloud-open',f.kind==='vid'?'فيديو':f.kind==='pdf'?'PDF':f.kind==='aud'?'صوت':'ملف');preview.type='button';preview.setAttribute('aria-label','معاينة '+(f.name||'الشاهد'));preview.addEventListener('click',function(){showCloudEvidence(f,token)});}
        row.appendChild(preview);
        var mt=el('div','ev-meta');mt.appendChild(el('span','',f.name||'شاهد'));mt.appendChild(el('small','',formatEvidenceBytes(f.size||0)));row.appendChild(mt);
        if(owner){var actions=el('div','ev-cloud-actions'),replace=el('button','ev-cloud-act','استبدال'),remove=el('button','ev-cloud-act danger','حذف'),input=document.createElement('input');replace.type=remove.type='button';replace.setAttribute('aria-label','استبدال '+(f.name||'الشاهد'));remove.setAttribute('aria-label','حذف '+(f.name||'الشاهد'));input.type='file';input.accept='image/*,video/*,audio/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx';input.hidden=true;replace.addEventListener('click',function(){input.click()});input.addEventListener('change',function(){var file=input.files&&input.files[0];input.value='';if(file)replaceCloudEvidence(f,token,file)});remove.addEventListener('click',function(){deleteCloudEvidence(f,token)});actions.appendChild(replace);actions.appendChild(remove);actions.appendChild(input);row.appendChild(actions);}
        clist.appendChild(row);
      });
    }
  }).catch(function(){currentCloudEvidenceBytes=0;currentCloudEvidenceCount=0;updateEvidenceTotal();box.hidden=!PK.length;$('#dqDeleteCurrent').hidden=true;if(cempty)cempty.hidden=!!PK.length});
}
function paintCloudBadge(){
  var u=getCloudUrl(),b=$('#dqCloudStatus');if(!b)return;
  if(u){b.textContent='Appwrite مُعدّ';b.classList.remove('demo')}
  else{b.textContent='رابط التخزين غير مضبوط';b.classList.add('demo')}
}
function setEvMode(m){
  dqModeVal=(m==='inline')?'inline':'qr';
  document.querySelectorAll('#dqMode button').forEach(function(b){
    var on=b.getAttribute('data-evm')===dqModeVal;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);
  });
  syncEvLocalNotice();
  syncDqOk();
}
function syncEvLocalNotice(){
  var err=$('#dqErr');if(!err)return;
  var existing=document.getElementById('dqLocalNotice');
  if(existing)existing.remove();
  if(dqModeVal!=='inline'||!EV_Q.length)return;
  var nonImg=EV_Q.filter(function(item){return item.kind!=='img'}).length;
  if(!nonImg)return;
  var reasons=[];
  if(nonImg)reasons.push('توجد ملفات غير صورية (مثل PDF أو فيديو أو صوت أو مستندات) ستُعرض محلياً كبطاقة ملف بدلاً من صورة مدمجة');
  var box=el('div','ev-local-notice');box.id='dqLocalNotice';box.setAttribute('role','status');
  box.style.cssText='margin-top:8px;padding:9px 11px;border:1px solid #d9b85f;border-radius:10px;background:#fff8e6;color:#5c4300;font-size:12px;line-height:1.6';
  box.appendChild(el('div','','تبقّى الوضع محلياً ولم يُرفع أي ملف. '+reasons.join('، ')+'.'));
  var act=el('button','sm','التحويل إلى باركود QR السحابي (دون رفع تلقائي)');act.type='button';
  act.style.cssText='margin-top:6px';
  act.addEventListener('click',function(){setEvMode('qr');toast('تم التبديل إلى الوضع السحابي. اضغط زر الرفع فقط عند موافقتك.')});
  box.appendChild(act);
  var qbar=$('#dqQbar');
  if(qbar&&qbar.parentNode)qbar.parentNode.insertBefore(box,qbar.nextSibling);
}
function syncDqOk(){
  var btn=$('#dqOk');if(!btn)return;
  if(EV_Q.length){
    btn.textContent=dqModeVal==='qr'?'رفع وتوليد باركود QR ('+EV_Q.length+')':'إدراج الشواهد في التقرير ('+EV_Q.length+')';
  }else{btn.textContent='حفظ'}
}
function evidenceFileIdentity(file){
  if(!file)return '';
  return [file.name||'',Number(file.size)||0,file.type||'',Number(file.lastModified)||0].join('|');
}
function localEvidenceItems(){
  var seenKeys={},items=[];
  PK.forEach(function(key,index){
    var file=PB[index];if(!file)return;
    if(seenKeys[key])return;
    seenKeys[key]=true;
    // Do not reuse the local object URL: a successful upload clears local
    // evidence and revokes those URLs. uploadCloudFiles creates fresh gallery
    // URLs for the cloud-backed items instead.
    items.push({file:file,kind:evKind(file),thumb:'',localKey:key});
  });
  return items;
}
function mergeEvidenceItems(queue,locals){
  var seenLocalKeys={},seenFiles={},merged=[];
  (locals||[]).forEach(function(item){
    if(!item||!item.file)return;
    if(item.localKey&&seenLocalKeys[item.localKey])return;
    if(item.localKey)seenLocalKeys[item.localKey]=true;
    var identity=evidenceFileIdentity(item.file);
    if(identity)seenFiles[identity]=true;
    merged.push(item);
  });
  (queue||[]).forEach(function(item){
    if(!item||!item.file)return;
    var identity=evidenceFileIdentity(item.file);
    if(identity&&seenFiles[identity])return;
    if(identity)seenFiles[identity]=true;
    merged.push(item);
  });
  return merged;
}
function evKind(f){
  var t=(f.type||'').toLowerCase(),n=(f.name||'').toLowerCase();
  if((/^image\//.test(t)&&t!=='image/svg+xml')||/\.(png|jpe?g|webp|gif|bmp)$/.test(n))return 'img';
  if(/^video\//.test(t)||/\.(mp4|webm|mov|m4v|avi)$/.test(n))return 'vid';
  if(t==='application/pdf'||/\.pdf$/.test(n))return 'pdf';
  if(/^audio\//.test(t)||/\.(mp3|wav|m4a|ogg)$/.test(n))return 'aud';
  return 'doc';
}
function renderEvQueue(){
  var list=$('#dqList'),bar=$('#dqQbar'),sum=$('#dqQsum'),qempty=$('#dqQueueEmpty'),qcnt=$('#dqQcnt');if(!list||!bar)return;updateEvidenceTotal();
  list.innerHTML='';
  if(qcnt)qcnt.textContent=String(EV_Q.length);
  if(!EV_Q.length){list.hidden=true;if(qempty)qempty.hidden=!!EV_LAST.length;bar.hidden=!EV_LAST.length;if(EV_LAST.length)sum.innerHTML='<b>'+EV_LAST.length+'</b> شواهد جاهزة للمعاينة في المعرض التفاعلي';syncEvLocalNotice();syncDqOk();return}
  if(qempty)qempty.hidden=true;list.hidden=false;bar.hidden=false;setSavePanelExpanded(true);setSavePanelTab('queue');
  var tot=0,nonImg=0;
  EV_Q.forEach(function(item,idx){
    tot+=item.file.size||0;if(item.kind!=='img')nonImg++;
    var row=el('div','ev-item');
    if(item.kind==='img'&&item.thumb){
      var im=new Image();im.src=item.thumb;im.className='ev-th';im.alt=item.file.name;row.appendChild(im);
    }else{
      var lbl=item.kind==='vid'?'فيديو':item.kind==='pdf'?'PDF':item.kind==='aud'?'صوت':'ملف';
      row.appendChild(el('div','ev-th '+item.kind,lbl));
    }
    var mt=el('div','ev-meta');mt.appendChild(el('span','',item.file.name||'ملف'));mt.appendChild(el('small','',fsz(item.file.size||0)));row.appendChild(mt);
    var rm=el('button','ev-rm','×');rm.type='button';rm.setAttribute('aria-label','إزالة الملف');
    rm.addEventListener('click',function(){if(item.thumb)URL.revokeObjectURL(item.thumb);EV_Q.splice(idx,1);renderEvQueue()});
    row.appendChild(rm);list.appendChild(row);
  });
  sum.innerHTML='تم اختيار <b>'+EV_Q.length+'</b> '+(EV_Q.length===1?'ملف':'ملفات')+' ('+fsz(tot)+')'+(nonImg?' · '+(dqModeVal==='inline'?'سيبقى الحفظ محلياً كبطاقة ملف':'مناسب لوضع باركود QR السحابي'):'');
  syncEvLocalNotice();
  syncDqOk();
}
function addEvFiles(fileList){
  var arr=[].slice.call(fileList||[]);if(!arr.length)return;
  arr.forEach(function(f){
    var identity=evidenceFileIdentity(f);
    if(identity&&((EV_Q.some(function(item){return evidenceFileIdentity(item.file)===identity}))||
      (PB.some(function(file){return evidenceFileIdentity(file)===identity}))))return;
    var k=evKind(f);
    var thumb=(k==='img')?URL.createObjectURL(f):'';
    EV_Q.push({file:f,kind:k,thumb:thumb});
  });
  $('#dqErr').hidden=true;
  renderEvQueue();
}
function openEvGallery(items){
  var arr=items&&items.length?items:(EV_Q.length?EV_Q:EV_LAST);
  if(!arr.length){toast('أضف شواهد أولًا لمعاينة المعرض');return}
  var title=libTitle(),meta=$('#egMeta'),grid=$('#egGrid');
  meta.innerHTML='';grid.innerHTML='';
  meta.appendChild(el('span','ev-badge',title));
  if(S.school&&S.school.trim())meta.appendChild(el('span','',S.school.trim()));
  meta.appendChild(el('span','',arr.length+' شواهد'));
  arr.forEach(function(it){
    var u=it.url||it.thumb||URL.createObjectURL(it.file);
    if(!it.url&&!it.thumb)it.thumb=u;
    var card=el('div','gal-card');
    if(it.kind==='img'){
      var im=new Image();im.src=u;im.alt=it.file.name||'شاهد';
      im.addEventListener('click',function(){window.open(u,'_blank','noopener')});
      card.appendChild(im);
    }else if(it.kind==='vid'){
      var v=document.createElement('video');v.src=u;v.controls=true;v.playsInline=true;card.appendChild(v);
    }else if(it.kind==='aud'){
      var au=document.createElement('audio');au.src=u;au.controls=true;card.appendChild(au);
    }else if(it.kind==='pdf'){
      var pdf=document.createElement('iframe');pdf.src=u;pdf.title=it.file.name||'معاينة PDF';pdf.style.cssText='width:100%;aspect-ratio:4/3;border:0;background:#fff';card.appendChild(pdf);
    }else{
      var fb=el('div','gal-fbox');
      fb.appendChild(el('div','ev-th '+it.kind,it.kind==='pdf'?'PDF':'ملف'));
      fb.appendChild(el('small','',fsz(it.file.size||0)));
      card.appendChild(fb);
    }
    var cap=el('div','gal-fcap');
    cap.appendChild(el('span','',it.kind==='img'?fsz(it.file.size||0):(it.file.name||'ملف')));
    var dl=el('a','','فتح');dl.href=u;dl.target='_blank';dl.rel='noopener';dl.download=it.file.name||'evidence';
    cap.appendChild(dl);card.appendChild(cap);grid.appendChild(card);
  });
  $('#dlgEvGal').showModal();
}
function qrOpen(prefMode){
  $('#dqUrl').value=S.url||'';dqBlob=null;dqHas=!!QR_IMG;$('#dqFile').value='';
  $('#dqErr').hidden=true;$('#dqProg').hidden=true;
  var existingCloud=!!getCloudShareToken(S.url,getCloudUrl());setSavePanelExpanded(EV_Q.length>0||existingCloud||PK.length>0);setSavePanelTab(existingCloud||PK.length?'cloud':'queue');
  qrPrev();if(prefMode)setEvMode(prefMode);renderEvQueue();loadCurrentCloudEvidence();$('#dlgQr').showModal();
}
function qrPrev(){var p=$('#dqPrev');p.hidden=!(dqBlob||dqHas);p.textContent=dqBlob?'✓ صورة QR جاهزة للحفظ':(dqHas?'✓ توجد صورة QR محفوظة':'')}

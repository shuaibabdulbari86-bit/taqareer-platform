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
  S.url='';delete S.qrImg;S.fi={};
  $('#urlIn')&&($('#urlIn').value='');
  PK.forEach(function(k){dbDel(k)});P.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});
  PK=[];PB=[];P=[];
  EV_Q.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_Q=[];
  EV_LAST.forEach(function(x){if(x.thumb)try{URL.revokeObjectURL(x.thumb)}catch(e){}});EV_LAST=[];
  dbDel('qrimg');if(QR_IMG){try{URL.revokeObjectURL(QR_IMG)}catch(e){}QR_IMG=null;}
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
function loadCurrentCloudEvidence(){
  var ep=getCloudUrl();
  if(S.url){var norm=normalizeCloudReportUrl(S.url,ep);if(norm!==S.url){S.url=norm;if($('#urlIn'))$('#urlIn').value=norm;if($('#dqUrl'))$('#dqUrl').value=norm;save();qr();}}
  var box=$('#dqCurrent'),clist=$('#dqCloudList'),cempty=$('#dqCloudEmpty'),ccnt=$('#dqCcnt'),token=getCloudShareToken(S.url,ep),owner=token?getCloudOwnerToken(token):'';
  currentCloudEvidenceBytes=0;updateEvidenceTotal();
  if(clist)clist.innerHTML='';if(ccnt)ccnt.textContent='0';if(cempty)cempty.hidden=false;
  if(!token){box.hidden=true;return;}
  fetch(ep+'/api/report/'+encodeURIComponent(token),{cache:'no-store'}).then(function(r){if(!r.ok)throw Error('not-found');return r.json()}).then(function(data){
    var files=data.files||[];
    currentCloudEvidenceBytes=files.reduce(function(sum,file){return sum+(Number(file.size)||0)},0);updateEvidenceTotal();
    if(ccnt)ccnt.textContent=String(files.length);
    if(!files.length){box.hidden=true;if(cempty)cempty.hidden=false;return;}
    $('#dqCurrentTitle').textContent='هذا التقرير يحتوي على '+files.length+' شواهد محفوظة';
    $('#dqCurrentMeta').textContent=(data.title||'شواهد التقرير')+' · '+formatEvidenceBytes(currentCloudEvidenceBytes);
    $('#dqDeleteCurrent').hidden=!owner;box.hidden=false;
    if(cempty)cempty.hidden=true;
    if(clist){
      files.forEach(function(f){
        var row=el('div','ev-item'),lbl=f.kind==='img'?'صورة':f.kind==='vid'?'فيديو':f.kind==='pdf'?'PDF':f.kind==='aud'?'صوت':'ملف';
        row.appendChild(el('div','ev-th '+(f.kind||'doc'),lbl));
        var mt=el('div','ev-meta');mt.appendChild(el('span','',f.kind==='img'?'صورة شاهد':(f.name||'ملف')));mt.appendChild(el('small','',formatEvidenceBytes(f.size||0)));row.appendChild(mt);
        clist.appendChild(row);
      });
    }
  }).catch(function(){currentCloudEvidenceBytes=0;updateEvidenceTotal();box.hidden=true;if(cempty)cempty.hidden=false});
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
  syncDqOk();
}
function syncDqOk(){
  var btn=$('#dqOk');if(!btn)return;
  if(EV_Q.length){
    btn.textContent=dqModeVal==='qr'?'رفع وتوليد باركود QR ('+EV_Q.length+')':'إدراج الشواهد في التقرير ('+EV_Q.length+')';
  }else{btn.textContent='حفظ'}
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
  if(!EV_Q.length){list.hidden=true;if(qempty)qempty.hidden=!!EV_LAST.length;bar.hidden=!EV_LAST.length;if(EV_LAST.length)sum.innerHTML='<b>'+EV_LAST.length+'</b> شواهد جاهزة للمعاينة في المعرض التفاعلي';syncDqOk();return}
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
  sum.innerHTML='تم اختيار <b>'+EV_Q.length+'</b> '+(EV_Q.length===1?'ملف':'ملفات')+' ('+fsz(tot)+')'+(nonImg?' · يُنصح بوضع باركود QR':'');
  syncDqOk();
}
function addEvFiles(fileList){
  var arr=[].slice.call(fileList||[]);if(!arr.length)return;
  var hasNonImg=false;
  arr.forEach(function(f){
    var k=evKind(f);if(k!=='img')hasNonImg=true;
    var thumb=(k==='img')?URL.createObjectURL(f):'';
    EV_Q.push({file:f,kind:k,thumb:thumb});
  });
  if(hasNonImg||EV_Q.length>4)setEvMode('qr');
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
  setSavePanelExpanded(EV_Q.length>0);setSavePanelTab('queue');
  qrPrev();if(prefMode)setEvMode(prefMode);renderEvQueue();loadCurrentCloudEvidence();$('#dlgQr').showModal();
}
function qrPrev(){var p=$('#dqPrev');p.hidden=!(dqBlob||dqHas);p.textContent=dqBlob?'✓ صورة QR جاهزة للحفظ':(dqHas?'✓ توجد صورة QR محفوظة':'')}

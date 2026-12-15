/* ============================================================
   js/render/19-render-engine.js
   محرك الرسم render/renderNow ورمز QR
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function render(){keepView(renderNow)}
function renderNow(){
  syncTypeControls();var hintType=$('#customHintType');if(hintType)hintType.textContent=S.type;applyLook();document.body.dataset.t=T[S.type].custom||'';var one=!!T[S.type].custom;var st=$('#stack'),t=T[S.type];st.innerHTML='';
  if(!one&&tplOpt('cvp',S.cvp)===true)st.appendChild(frame('pg-cover',cover(t),1));
  if(tplOpt('bsm',S.bsm)&&!one)st.appendChild(frame('pg-bsm',bsm()));
  var ctNode=content(t);
  if(!one&&tplOpt('evp',S.evp)!==false){
    if(S.type!=='نافس')appendEvidenceBlocks(ctNode,false);
    else if(P.length||tplOpt('sign',S.sign))appendEvidenceBlocks(ctNode,true);
  }
  st.appendChild(frame('pg-content',ctNode,1,'c'));
  if(tplOpt('endp',S.endp)===true&&!one)st.appendChild(frame('pg-end',end()));
  applyFO();nav();
  qr();photos();prog();schedule();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
}
function safe(v){
  v=(v||'').trim();if(!v)return '';
  if(!/^[a-z][a-z0-9+.-]*:/i.test(v))v='https://'+v;
  try{var x=new URL(v);return /^https?:$/.test(x.protocol)?x.href:''}catch(e){return ''}
}
function qr(){
  var q=$('#qr');if(!q)return;q.innerHTML='';q.classList.remove('on');
  q.onclick=function(e){if(document.body.classList.contains('pv')){var u0=safe(S.url);if(u0&&u0.indexOf('https://taqareer-cloud.example/')===0&&EV_LAST.length){e.preventDefault();openEvGallery(EV_LAST);return}if(u0){return}}e.preventDefault();qrOpen()};q.setAttribute('role','button');q.setAttribute('tabindex','0');q.setAttribute('aria-label','رمز QR: اضغط لإضافة رابط أو صورة');
  q.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();qrOpen()}};
  var u=safe(S.url);
  if(QR_IMG){var im=new Image();im.alt='رمز QR';im.src=QR_IMG;
    im.onerror=function(){fetch(QR_IMG).then(function(r){return r.blob()}).then(function(b){return createImageBitmap(b)}).then(function(bm){var c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);c.style.cssText='width:100%;height:100%;object-fit:contain';if(im.parentNode)im.parentNode.replaceChild(c,im)}).catch(function(){})};
    var wr=u?el('a'):el('span');if(u){wr.href=u;wr.target='_blank';wr.rel='noopener noreferrer'}wr.appendChild(im);q.appendChild(wr);q.classList.add('on');return}
  if(u){
    var a=el('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.title='افتح رابط الشواهد';a.setAttribute('aria-label','افتح رابط الشواهد');
    q.appendChild(a);q.classList.add('on');
    var mk=function(){try{if(!window.QRCode)throw 0;a.textContent='';new QRCode(a,{text:u,width:168,height:168})}catch(e){a.textContent='افتح رابط الشواهد'}};
    if(window.QRCode)mk();else loadQR(mk,function(){a.textContent='افتح رابط الشواهد'});
  }else{q.innerHTML='رمز QR للشواهد<br>اضغط لرفع شواهد أو رابط'}
}

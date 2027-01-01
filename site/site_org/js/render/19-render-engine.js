/* ============================================================
   js/render/19-render-engine.js
   محرك الرسم render/renderNow ورمز QR
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function render(){keepView(renderNow)}
function renderNow(){
  syncTypeControls();var hintType=$('#customHintType');if(hintType)hintType.textContent=S.type;applyLook();document.body.dataset.t=T[S.type].custom||'';document.body.dataset.evidenceMode=evidenceModeValue();var one=!!T[S.type].custom;var st=$('#stack'),t=T[S.type];st.innerHTML='';
  if(!one&&tplOpt('cvp',S.cvp)===true)st.appendChild(frame('pg-cover',cover(t),1));
  if(tplOpt('bsm',S.bsm)&&!one)st.appendChild(frame('pg-bsm',bsm()));
  var ctNode=content(t);
  if(one&&tplOpt('evp',S.evp)!==false&&!ctNode.querySelector('#pg-ev'))appendEvidenceBlocks(ctNode,false);
  if(!one&&tplOpt('evp',S.evp)!==false){
    if(S.type!=='نافس')appendEvidenceBlocks(ctNode,false);
    else if(tplOpt('sign',S.sign))appendEvidenceBlocks(ctNode,true);
  }
  st.appendChild(frame('pg-content',ctNode,1,'c'));labAccentRefresh(st);
  if(tplOpt('endp',S.endp)===true&&!one)st.appendChild(frame('pg-end',end()));
  applyFO();nav();
  qr();photos();prog();schedule();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
}
function safe(v){
  v=(v||'').trim();if(!v)return '';
  if(!/^[a-z][a-z0-9+.-]*:/i.test(v))v='https://'+v;
  try{var x=new URL(v);return /^https?:$/.test(x.protocol)?x.href:''}catch(e){return ''}
}
function evidenceModeValue(){return ['photos','qr','both'].indexOf(S.evidenceMode)>-1?S.evidenceMode:'both'}
function evidenceShowsPhotos(){var mode=evidenceModeValue();return mode==='photos'||mode==='both'}
function evidenceShowsQr(){var mode=evidenceModeValue();return mode==='qr'||mode==='both'}
function hasQrEvidence(){return !!QR_IMG||!!safe(S.url)}
var qrRenderGeneration=0;
function invalidateQrImageForUrlChange(){
  if(QR_IMG){try{URL.revokeObjectURL(QR_IMG)}catch(e){}QR_IMG=null}
  if(S.qrImg){delete S.qrImg;if(typeof dbDel==='function')dbDel('qrimg')}
}
var QR_STYLE_COUNT=5;
function qrStyleValue(){
  var style=Number(S.qrStyle);
  return style>=1&&style<=QR_STYLE_COUNT&&Math.floor(style)===style?style:1;
}
function qrDecoration(style){
  return style===1?'':'<img class="qr-art" src="./assets/qr-design-'+(style-1)+'.png" alt="">';
}
function qrCanvas(model,style){
  var n=model.getModuleCount(),pad=4,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),size=512,cell=size/(n+pad*2),colors=['#111111','#103d32','#5c9fa0','#91a0bd','#57a997'],eyeColors=['#111111','#103d32','#5c9fa0','#91a0bd','#0b9474'];
  canvas.width=size;canvas.height=size;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','رمز QR لرابط الشواهد');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.fillStyle=colors[style-1];
  function draw(x,y,w,h,r){
    if(!r){ctx.fillRect(x,y,w,h);return}
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fill();
  }
  var finder=function(r,c){return(r<7&&c<7)||(r<7&&c>=n-7)||(r>=n-7&&c<7)};
  var inset=style===3?.09:style===5?.04:style===1?0:style===2?.025:0,radius=style===3?.44:style===5?.34:style===1?0:.2;
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(model.isDark(r,c)&&!finder(r,c)){
    var gap=cell*inset;draw((c+pad)*cell+gap,(r+pad)*cell+gap,cell-gap*2,cell-gap*2,cell*radius);
  }
  [[0,0],[n-7,0],[0,n-7]].forEach(function(p){
    var x=(p[0]+pad)*cell,y=(p[1]+pad)*cell,eyeRadius=(style===1||style===4)?0:cell*.8;
    draw(x,y,7*cell,7*cell,eyeRadius);ctx.fillStyle='#fff';draw(x+cell,y+cell,5*cell,5*cell,(style===1||style===4)?0:cell*.6);
    ctx.fillStyle=eyeColors[style-1];draw(x+2*cell,y+2*cell,3*cell,3*cell,(style===1||style===4)?0:cell*.45);
  });
  return canvas;
}
function qr(){
  var q=$('#qr'),generation=++qrRenderGeneration;if(!q)return;if(!evidenceShowsQr()){q.remove();return}q.innerHTML='';q.classList.remove('on');q.hidden=false;q.style.display='';
  var u=safe(S.url),style=qrStyleValue(),wrap=el('div','qr-wrap'),design=el('div','qr-design qr-style-'+style),core=el('div','qr-core'),switcher=el('button','qr-switch');
  if(!hasQrEvidence()){q.hidden=true;q.style.display='none';return}
  S.qrStyle=style;
  var qs=$('#qrStyle'),dqs=$('#dqQrStyle');if(qs)qs.value=String(style);if(dqs)dqs.value=String(style);
  q.setAttribute('role','group');q.setAttribute('aria-label','رمز QR للشواهد');
  q.onclick=function(e){if(e.target.closest&&e.target.closest('.qr-switch'))return;if(document.body.classList.contains('pv')){var u0=safe(S.url);if(u0&&u0.indexOf('https://taqareer-cloud.example/')===0&&EV_LAST.length){e.preventDefault();openEvGallery(EV_LAST);return}if(u0)return}e.preventDefault();qrOpen()};
  function makeQrCoreActionable(){core.setAttribute('role','button');core.setAttribute('tabindex','0');core.setAttribute('aria-label','اضغط لإضافة رابط أو صورة QR');core.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();qrOpen()}}}
  switcher.type='button';switcher.title='تغيير تصميم الباركود';switcher.setAttribute('aria-label','تغيير تصميم الباركود');
  switcher.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6.5L20 12M4 12l2 5.5A7 7 0 0 0 18.4 15"/></svg>';
  switcher.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();S.qrStyle=style%QR_STYLE_COUNT+1;save();qr()});
  design.insertAdjacentHTML('beforeend',qrDecoration(style));design.appendChild(core);
  wrap.appendChild(design);wrap.appendChild(switcher);q.appendChild(wrap);q.classList.add('on');
  function renderUrlQr(){
    var a=el('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.title='افتح رابط الشواهد';a.setAttribute('aria-label','افتح رابط الشواهد');
    core.appendChild(a);
    var failQr=function(error){if(generation!==qrRenderGeneration||!q.isConnected)return;console.error('[qr]',error);q.innerHTML='';q.classList.remove('on');q.hidden=true;q.style.display='none';toast('\u062a\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0631\u0645\u0632 QR. \u062a\u062d\u0642\u0642 \u0645\u0646 \u0631\u0627\u0628\u0637 \u0627\u0644\u0634\u0648\u0627\u0647\u062f \u062b\u0645 \u0623\u0639\u062f \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.')};
    var mk=function(){if(generation!==qrRenderGeneration||!q.isConnected)return;try{if(!window.QRCode)throw new Error('QR library unavailable');var instance=new QRCode(a,{text:u,width:168,height:168,correctLevel:QRCode.CorrectLevel.H}),matrix=instance._oQRCode;if(matrix&&typeof matrix.isDark==='function'&&typeof matrix.getModuleCount==='function'){var styled=qrCanvas(matrix,style);if(styled){a.innerHTML='';a.appendChild(styled)}}if(!a.querySelector('canvas,img,table'))throw new Error('QRCode.js produced no visible symbol')}catch(error){failQr(error)}};
    if(window.QRCode)mk();else loadQR(mk,failQr);
  }
  if(QR_IMG){var im=new Image();im.alt='رمز QR';
    im.onerror=function(){if(!u){q.remove();return}fetch(QR_IMG).then(function(r){if(!r.ok)throw new Error('QR image unavailable');return r.blob()}).then(function(b){return createImageBitmap(b)}).then(function(bm){var c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);c.style.cssText='width:100%;height:100%;object-fit:contain';if(im.parentNode)im.parentNode.replaceChild(c,im)}).catch(function(){core.innerHTML='';renderUrlQr()})};
    im.src=QR_IMG;
    var wr=u?el('a'):el('span');if(u){wr.href=u;wr.target='_blank';wr.rel='noopener noreferrer'}else makeQrCoreActionable();wr.appendChild(im);core.appendChild(wr);return}
  if(u)renderUrlQr();
}

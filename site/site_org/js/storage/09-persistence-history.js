/* ============================================================
   js/storage/09-persistence-history.js
   الحفظ (localStorage وIndexedDB) والتراجع/الإعادة والتنبيهات toast
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var P=[],PK=[],PB=[],SL=null,QR_IMG=null,noSave=false,svT;
function chip(t,c){var e=$('#saved');if(!e)return;e.textContent=t;e.className='saved'+(c?' '+c:'')}
function doSave(){if(noSave)return;try{localStorage.setItem(KEY,JSON.stringify(S));hPush();chip('تم الحفظ '+new Date().toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'}),'')}catch(e){chip('تعذّر الحفظ، صدّر نسخة احتياطية','err')}scheduleCloudMetadataSync()}
function save(){chip('جارٍ الحفظ…','busy');clearTimeout(svT);svT=setTimeout(doSave,450)}
window.addEventListener('pagehide',function(){clearTimeout(svT);doSave()});
document.addEventListener('visibilitychange',function(){if(document.hidden){clearTimeout(svT);doSave()}});
var _idbP=null;function idb(){if(_idbP)return _idbP;_idbP=new Promise(function(res,rej){if(!window.indexedDB){_idbP=null;return rej(new Error('IndexedDB unavailable'))}var r=indexedDB.open('reports-files',1);r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains('f'))r.result.createObjectStore('f')};r.onsuccess=function(){var d=r.result;d.onversionchange=function(){d.close();_idbP=null};res(d)};r.onerror=function(){_idbP=null;rej(r.error||new Error('IndexedDB open failed'))}});return _idbP}
/* تراجع/إعادة فوري في الذاكرة دون إعادة تحميل الصفحة */
var HK=KEY+'-hist',H={i:-1,l:[]},historyBusy=false;
try{var hh=JSON.parse(localStorage.getItem(HK)||'null');if(hh&&hh.l)H=hh}catch(e){}
function hj(){var o=JSON.parse(JSON.stringify(S));delete o.ui;delete o.qrImg;return JSON.stringify(o)}
function hBtn(){var u=document.getElementById('undo'),r=document.getElementById('redo');if(u)u.disabled=historyBusy||H.i<=0;if(r)r.disabled=historyBusy||H.i>=H.l.length-1}
function hPush(){var j=hj();if(H.l[H.i]===j)return;H.l=H.l.slice(0,H.i+1);H.l.push(j);if(H.l.length>40)H.l.shift();H.i=H.l.length-1;try{localStorage.setItem(HK,JSON.stringify(H))}catch(e){}hBtn()}
function resetHistoryForFreshDraft(){H={i:-1,l:[]};hPush()}
function syncControls(){
  var setV=function(id,val){var el0=$(id);if(el0)el0.value=val},setC=function(id,val){var el0=$(id);if(el0)el0.checked=!!val};
  setV('#type',S.type);setV('#gender',S.g);setV('#urlIn',S.url||'');setV('#qrStyle',S.qrStyle||1);setV('#dqQrStyle',S.qrStyle||1);setV('#evidenceMode',S.evidenceMode||'both');setV('#frm',S.frame);setV('#rad',S.rad);setV('#fs',S.fs);setV('#ts',S.ts);setV('#endsty',tplOpt('endStyle',S.endStyle||'classic'));
  setC('#cvp',tplOpt('cvp',S.cvp));setC('#bsm',tplOpt('bsm',S.bsm));setC('#evp',tplOpt('evp',S.evp));setC('#endp',tplOpt('endp',S.endp));setC('#pn',S.pn);setC('#sign',tplOpt('sign',S.sign));setC('#apprv',tplOpt('appr',S.appr));setC('#grad',S.grad);setC('#vmv',S.vmv!==false);setC('#slogo',S.slogo);
  if(S.x){setC('#xi',S.x.intro);setC('#xr',S.x.rec);setC('#xc',S.x.chal)}
  if(typeof swPaint==='function')swPaint();if(typeof syncTypeLabels==='function')syncTypeLabels();
  if(S.acc&&S.acc!=='auto'&&$('#accc'))$('#accc').value=S.acc;
  document.querySelectorAll('#fonts button').forEach(function(b,idx){if(FONTS[idx])b.setAttribute('aria-pressed',FONTS[idx][0]===S.font)});
}
function hGo(d){if(historyBusy)return;clearTimeout(svT);if(!noSave){try{localStorage.setItem(KEY,JSON.stringify(S));hPush()}catch(e){}}var n=H.i+d;if(n<0||n>=H.l.length)return;var o=JSON.parse(H.l[n]);o.ui=S.ui;advanceAiReportEpoch();Object.keys(S).forEach(function(k){if(!(k in o))delete S[k]});Object.assign(S,o);H.i=n;historyBusy=true;hBtn();
  try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(HK,JSON.stringify(H))}catch(e){}
  loadReportPhotos(o).then(function(){syncControls();applyLook();render();fRefresh();historyBusy=false;hBtn();toast(d<0?'تم التراجع':'تمت الإعادة')}).catch(function(){historyBusy=false;hBtn();toast('تعذّر استعادة صور التقرير من التخزين المحلي')})}
document.addEventListener('keydown',function(e){if(!(e.ctrlKey||e.metaKey)||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName))return;
  if(e.code==='KeyZ'&&!e.shiftKey){e.preventDefault();hGo(-1)}else if(e.code==='KeyY'||(e.code==='KeyZ'&&e.shiftKey)){e.preventDefault();hGo(1)}});
window.addEventListener('load',function(){try{var y=sessionStorage.getItem(KEY+'-y');if(y!=null){sessionStorage.removeItem(KEY+'-y');setTimeout(function(){window.scrollTo(0,+y)},500)}}catch(e){}});
function dbSet(k,v){return idb().then(function(d){return new Promise(function(res,rej){var t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=function(){res(true)};t.onerror=function(){rej(t.error||new Error('IndexedDB write failed'))};t.onabort=function(){rej(t.error||new Error('IndexedDB write aborted'))}})})}
function dbDel(k){return idb().then(function(d){return new Promise(function(res){var t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=res;t.onerror=res})}).catch(function(){})}
function dbAll(){return idb().then(function(d){return new Promise(function(res){var t=d.transaction('f'),st=t.objectStore('f'),ks=st.getAllKeys(),vs=st.getAll();t.oncomplete=function(){res(ks.result.map(function(k,i){return [k,vs.result[i]]}))};t.onerror=function(){res([])}})}).catch(function(){return []})}
function dbGet(k){return idb().then(function(d){return new Promise(function(res){var t=d.transaction('f','readonly'),r=t.objectStore('f').get(k);r.onsuccess=function(){res(r.result||null)};r.onerror=function(){res(null)}})}).catch(function(){return null})}
function clearLoadedPhotos(){P.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});PK=[];PB=[];P=[]}
function loadReportPhotos(state){
  var keys=Object.keys(state&&state.fi||{}).filter(function(k){return /^p/.test(k)});
  return Promise.all(keys.map(function(k){return dbGet(k).then(function(blob){return {key:k,blob:blob}})})).then(function(items){
    clearLoadedPhotos();
    items.forEach(function(item){if(item.blob){PK.push(item.key);PB.push(item.blob);P.push(URL.createObjectURL(item.blob))}});
    return PK.length;
  });
}
function shrink(f){return new Promise(function(res){if(!/^image\//.test(f.type)||f.type==='image/gif'||f.size<900000){res(f);return}var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var r=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);var ctx=c.getContext('2d');if(!ctx){URL.revokeObjectURL(u);res(f);return}ctx.drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);if(!b){res(f);return}var base=(f.name||'image').replace(/\.[a-z0-9]{1,12}$/i,'');try{res(new File([b],base+'.jpg',{type:'image/jpeg'}))}catch(e){b.name=base+'.jpg';res(b)}},'image/jpeg',.86)};im.onerror=function(){URL.revokeObjectURL(u);res(f)};im.src=u})}
function rmPhoto(i){if(i<0||i>=PK.length)return;hPush();delete S.fi[PK[i]];/* Keep the blob: an undo state or saved report may still reference this key. */URL.revokeObjectURL(P[i]);PK.splice(i,1);PB.splice(i,1);P.splice(i,1);if(!S.fiManual)autoLay();save();render()}
function toastAct(m,l,fn,ms){var t=$('#toast');t.textContent=m+' ';var b=el('button','tact',l);b.type='button';b.addEventListener('click',function(){t.classList.remove('show','act');fn()});t.appendChild(b);t.classList.add('show','act');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('show','act')},ms||8000)}
function toast(m){var t=$('#toast');t.textContent=m;t.classList.remove('act');t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('show')},2200)}

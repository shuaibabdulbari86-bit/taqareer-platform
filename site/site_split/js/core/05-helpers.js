/* ============================================================
   js/core/05-helpers.js
   دوال مساعدة عامة: pick/pool وخيارات القالب tplOpt/tplSet وFR (إطار الصفحة)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function pool(k){return (S.type==='نافس'&&PN[k])||PO[k]||[]}
function fg(t){return S.g==='f'?t.replace(/الطلاب/g,'الطالبات').replace(/الطالب/g,'الطالبة').replace(/المعيدين/g,'المعيدات').replace(/المتأخرين/g,'المتأخرات').replace(/المتفوقين/g,'المتفوقات').replace(/المتميزين/g,'المتميزات').replace(/المتعثرين/g,'المتعثرات'):t}
function pick(k,avoid,cur){
  var P=pool(k).map(fg),n=P.length,j,t;if(!n)return '';
  if(!S.rec)S.rec={};var rc=S.rec[k]=S.rec[k]||[];
  if(S.cnt[k]===undefined)S.cnt[k]=Math.floor(Math.random()*n);
  var st=S.cnt[k];
  function take(ok){for(j=0;j<n;j++){t=P[(st+j)%n];if(ok(t)){S.cnt[k]=(st+j+1)%n;rc.push(t);if(rc.length>Math.max(1,Math.min(10,n-1)))rc.shift();return t}}return ''}
  var r=take(function(x){return avoid.indexOf(x)<0&&rc.indexOf(x)<0});
  if(!r&&cur===undefined)r=take(function(x){return avoid.indexOf(x)<0});
  if(!r&&cur!==undefined)r=take(function(x){return x!==cur&&rc.indexOf(x)<0})||take(function(x){return x!==cur});
  return r;
}
function askConfirm(msg,onOk){var d=$('#dlgConfirm');if(!d){onOk();return}$('#dcfMsg').textContent=msg;d.showModal();$('#dcfNo').onclick=function(){d.close()};$('#dcfOk').onclick=function(){d.close();onOk()}}
function okRepAsync(k,cur,onOk){cur=(cur||'').trim();if(!cur||pool(k).map(fg).indexOf(cur)>-1){onOk();return}askConfirm('سيتم استبدال النص الذي كتبتَه. هل تريد المتابعة؟',onOk)}
var TYPE_PAGE_OPTIONS={cvp:1,bsm:1,evp:1,endp:1,sign:1,appr:1};
function tplOptMap(){if(!S.tplopts||typeof S.tplopts!=='object'||Array.isArray(S.tplopts))S.tplopts={};if(!S.tplopts[S.type]||typeof S.tplopts[S.type]!=='object'||Array.isArray(S.tplopts[S.type]))S.tplopts[S.type]={};return S.tplopts[S.type]}
function tplOpt(k,fallback){var o=S.tplopts&&S.tplopts[S.type];if(!o||!Object.prototype.hasOwnProperty.call(o,k))return fallback;var v=o[k];if(TYPE_PAGE_OPTIONS[k])return typeof v==='boolean'?v:fallback;return v}
function tplSet(k,v){tplOptMap()[k]=v}
function tplColor(v){return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)}
function syncTypeControls(){
  ['cvp','bsm','evp','endp','sign','appr'].forEach(function(k){var c=$('#'+(k==='appr'?'apprv':k));if(c)c.checked=tplOpt(k,S[k])});
  var fr=$('#tplFrame'),o=tplOptMap();if(fr)fr.value=(o.frame==='auto'||(o.frame&&PAL[o.frame]))?o.frame:'auto';
  var ac=$('#tplAccent');if(ac){var fallback=S.acc!=='auto'&&tplColor(S.acc)?S.acc:(PAL[FR()]||PAL.slate)[0];ac.value=tplColor(o.accent)?o.accent:fallback}
  var fs=$('#tplFontScale'),ts=$('#tplTitleScale'),es=$('#endsty');if(fs)fs.value=['0.9','1','1.1'].indexOf(String(o.fontScale))>-1?String(o.fontScale):'1';if(ts)ts.value=['0.9','1','1.1'].indexOf(String(o.titleScale))>-1?String(o.titleScale):'1';if(es)es.value=['classic','modern','minimal'].indexOf(String(o.endStyle))>-1?o.endStyle:(S.endStyle||'classic');
}
function FR(){if(designPreviewFrame&&PAL[designPreviewFrame])return designPreviewFrame;var f=tplOpt('frame',null);if(f&&f!=='auto'&&PAL[f])return f;return S.frame==='auto'?(DEF_FRAME[S.type]||'slate'):S.frame}

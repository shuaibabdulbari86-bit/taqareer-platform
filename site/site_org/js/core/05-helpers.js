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
  var candidates=pool(k).map(fg),seen=(avoid||[]).map(function(x){return String(x||'').trim()});
  if(cur)seen.push(String(cur).trim());
  for(var i=0;i<candidates.length;i++)if(candidates[i]&&seen.indexOf(candidates[i])<0)return candidates[i];
  return '';
}
function askConfirm(msg,onOk){var d=$('#dlgConfirm');if(!d){onOk();return}$('#dcfMsg').textContent=msg;d.showModal();$('#dcfNo').onclick=function(){d.close()};$('#dcfOk').onclick=function(){d.close();onOk()}}
function okRepAsync(k,cur,onOk){cur=(cur||'').trim();if(!cur){onOk();return}askConfirm('سيتم استبدال النص الحالي. هل تريد المتابعة؟',onOk)}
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
function FR(){if(T[S.type]&&T[S.type].custom==='lab-virtual')return 'lab-virtual';if(T[S.type]&&T[S.type].custom==='lab-weekly')return 'lab-weekly';if(T[S.type]&&T[S.type].custom==='lab-schedule')return 'lab-schedule';if(T[S.type]&&T[S.type].custom==='lab-setup'){var v=S.v&&S.v.lab_setup_variant;return ({general:'lab-setup-general',biology:'lab-setup-biology',physics:'lab-setup-physics',chemistry:'lab-setup-chemistry'}[v]||'lab-setup-choice')}if(designPreviewFrame&&PAL[designPreviewFrame])return designPreviewFrame;var f=tplOpt('frame',null);if(f&&f!=='auto'&&PAL[f])return f;return S.frame==='auto'?(DEF_FRAME[S.type]||'slate'):S.frame}

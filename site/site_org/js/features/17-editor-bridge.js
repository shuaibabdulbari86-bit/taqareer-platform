/* ============================================================
   js/features/17-editor-bridge.js
   الجسر بين المحرر ولوحة «تعبئة البيانات» (fill-panel.js)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ===== تعبئة البيانات: الواجهة في fill-panel.js — الجسر (bridge) بين اللوحة والمحرر ===== */
window.todayStr=function(c){var o={};try{new Intl.DateTimeFormat('ar-SA-u-ca-'+(c==='g'?'gregory':'islamic-umalqura')+'-nu-latn',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(new Date()).forEach(function(p){o[p.type]=p.value})}catch(e){}return o.day?o.day+'/'+o.month+'/'+o.year+(c==='g'?' م':' هـ'):''};
function fRefresh(){var F=window.REPORTS_FILL;if(F&&F.getOpen())F.fBuild()}
function fHideNow(){var F=window.REPORTS_FILL;if(F&&F.getOpen()&&F.fHide)F.fHide()}
function autoAsk(btn){var F=window.REPORTS_FILL;if(F)F.autoAsk(btn)}

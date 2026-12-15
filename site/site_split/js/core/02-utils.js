/* ============================================================
   js/core/02-utils.js
   أدوات أساسية: مفتاح الحفظ KEY والدالتان $ و el
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var KEY='reports-v3',TOP=['school','teacher','principal','url'];
var $=function(q){return document.querySelector(q)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}

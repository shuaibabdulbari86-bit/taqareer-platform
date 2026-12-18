/* ============================================================
   js/ui/39-customization-hint.js
   تلميح «خيارات التخصيص متاحة»
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var customHintTimer=null,customHintDismissTimer=null;
function dismissCustomizationHint(){
  var hint=$('#customHint');if(!hint)return;clearTimeout(customHintTimer);hint.classList.remove('show');hint.classList.add('hide');hint.setAttribute('aria-hidden','true');
  clearTimeout(customHintDismissTimer);customHintDismissTimer=setTimeout(function(){hint.classList.remove('hide')},220);
}
function showCustomizationHint(){
  var hint=$('#customHint');if(!hint)return;var label=$('#customHintType');if(label)label.textContent=S.type;
  clearTimeout(customHintTimer);clearTimeout(customHintDismissTimer);hint.classList.remove('hide');hint.classList.add('show');hint.setAttribute('aria-hidden','false');
  customHintTimer=setTimeout(dismissCustomizationHint,5000);
}
(function(){var hint=$('#customHint'),start=null;if(!hint)return;
  $('#customHintDismiss').addEventListener('click',dismissCustomizationHint);
  hint.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'&&e.button!==0)return;start={x:e.clientX,y:e.clientY}});
  hint.addEventListener('pointerup',function(e){if(!start)return;var dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25)dismissCustomizationHint()});
  hint.addEventListener('pointercancel',function(){start=null});
})();

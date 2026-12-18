/* ============================================================
   js/ui/36-settings-panel.js
   لوحة التخصيص (فتح/إغلاق/سحب) وأزرار الشريط السفلي
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var closing=false;
function setPanel(open,tab){var pn=$('#panel');
  if(open===false&&S.ui.open&&pn&&!closing&&!matchMedia('(prefers-reduced-motion: reduce)').matches){closing=true;pn.classList.add('closing');setTimeout(function(){closing=false;pn.classList.remove('closing');pn.style.transform='';setPanel0(false)},190);return}
  if(!closing)setPanel0(open,tab)}
function setPanel0(open,tab){
  if(open!=null)S.ui.open=open;if(tab)S.ui.tab=tab;
  document.querySelector('.wrap').classList.toggle('nop',!S.ui.open);
  $('#ptoggle').setAttribute('aria-expanded',S.ui.open);
  var r=S.ui.tab!=='a';$('#tabR').setAttribute('aria-selected',r);$('#tabA').setAttribute('aria-selected',!r);syncNav(r);document.body.classList.toggle('sheet-open',!!S.ui.open);
}
$('#ptoggle').addEventListener('click',function(){setPanel(!S.ui.open)});
$('#pclose').addEventListener('click',function(){setPanel(false)});
$('#pback').addEventListener('click',function(){setPanel(false);$('#nTabR').focus({preventScroll:true})});
$('#pdone').addEventListener('click',function(){setPanel(false);$('#nTabR').focus({preventScroll:true})});
$('#tabR').addEventListener('click',function(){setPanel(true,'r')});
$('#tabA').addEventListener('click',function(){setPanel(true,'a')});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.ui.open)setPanel(false)});

/* سحب النافذة للأسفل لإغلاقها + أزرار الأقسام */
(function(){var pn=$('#panel'),sc=$('#psc'),dr=null;if(!pn)return;
  var onDown=function(e){if(e.target.closest('.pclose,.pback,.pdone')||innerWidth>=900)return;dr={y:e.clientY,t:Date.now(),id:e.pointerId};pn.setPointerCapture&&pn.setPointerCapture(e.pointerId);pn.style.transition='none'};
  [pn.querySelector('.grab'),pn.querySelector('.phead')].forEach(function(h){h&&h.addEventListener('pointerdown',onDown)});
  pn.addEventListener('pointermove',function(e){if(!dr||e.pointerId!==dr.id)return;var dy=Math.max(0,e.clientY-dr.y);pn.style.transform='translateY('+dy+'px)'});
  var end=function(e){if(!dr||e.pointerId!==dr.id)return;var dy=Math.max(0,e.clientY-dr.y),v=dy/(Date.now()-dr.t+1);dr=null;pn.style.transition='transform .2s ease';
    if(dy>110||v>.6){pn.style.transform='translateY(100%)';setTimeout(function(){pn.style.transition='';pn.style.transform='';closing=false;setPanel0(false)},190)}else{pn.style.transform='';setTimeout(function(){pn.style.transition=''},210)}};
  pn.addEventListener('pointerup',end);pn.addEventListener('pointercancel',end);
  function setInspPane(pid){
    var r=(pid!=='pA');
    $('#pR').hidden=!r;$('#pA').hidden=r;
    [].forEach.call(pn.querySelectorAll('#inspTabs button'),function(b){var on=b.getAttribute('data-pane')===(r?'pR':'pA');b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
    if(!r)FONTS.forEach(function(f){loadFont(f[0])});
    sc.scrollTop=0;
  }
  [].forEach.call(pn.querySelectorAll('#inspTabs button'),function(b){b.addEventListener('click',function(){setInspPane(b.getAttribute('data-pane'))})});
})();
$('#nTabR').addEventListener('click',function(){fHideNow();S.ui.open?setPanel(false):setPanel(true,'r')});
$('#customHintOpen').addEventListener('click',function(){dismissCustomizationHint();setPanel(true,'a');setTimeout(function(){var tab=document.querySelector('#inspTabs [data-pane="pA"]');if(tab)tab.click()},0)});
$('#homeBtn').addEventListener('click',function(){window.dispatchEvent(new CustomEvent('report-home:navigate'))});

document.addEventListener('pointerdown',function(e){if(S.ui.open&&!(e.target.closest&&e.target.closest('#panel,.bbar,.datesug,#toast,dialog')))setPanel(false)});

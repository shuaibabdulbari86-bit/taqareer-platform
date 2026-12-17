/* ============================================================
   js/render/26-pagination.js
   التقسيم التلقائي للصفحات ومراقبة تغيّر الحجم
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- automatic pagination (content + evidence) ---- */
function over(c){return c.scrollHeight>c.clientHeight+1}
function blks(c){return [].slice.call(c.querySelectorAll(':scope>.blk'))}
function paginate(g){
  var pages=[].slice.call(document.querySelectorAll('.pg[data-g="'+g+'"]'));if(!pages.length)return;
  var first=pages[0],ct=first.querySelector('.ct'),all=[];
  pages.forEach(function(p){blks(p.querySelector('.ct')).forEach(function(b){all.push(b)})});
  pages.slice(1).forEach(function(p){p.remove()});
  all.forEach(function(b){ct.appendChild(b)});
  var base=parseFloat(getComputedStyle(first).getPropertyValue('--fs'))||parseFloat(getComputedStyle(first).fontSize)||15;
  first.style.removeProperty('--fs');
  var start=parseFloat(getComputedStyle(first).fontSize)||base;
  for(var fs=start;fs>=7&&over(ct);fs-=.5){
    first.style.setProperty('--fs',fs+'px');
  }
  if(over(ct)&&ct){
    ct.style.padding='8px 24px';
    ct.style.gap='6px';
  }
}
function keepFocus(fn){
  var a=document.activeElement,sel=window.getSelection(),r=sel&&sel.rangeCount?sel.getRangeAt(0):null,an=r&&r.startContainer,ao=r&&r.startOffset;
  fn();
  if(a&&a.isContentEditable&&document.activeElement!==a&&document.body.contains(a)){
    a.focus();try{if(an&&a.contains(an)){var nr=document.createRange();nr.setStart(an,ao);nr.collapse(true);sel.removeAllRanges();sel.addRange(nr)}}catch(e){}
  }
}
var tm,touched=null;
document.addEventListener('pointerdown',function(e){touched=(e.target.closest&&e.target.closest('.pg'))?e.target:null},true);
document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.pg'))touched=e.target});
function keepView(fn){
  var ae=document.activeElement,a=(ae&&ae.closest&&ae.closest('.pg'))?ae:touched,t0=(a&&document.body.contains(a))?a.getBoundingClientRect().top:null,y0=window.scrollY,x0=window.scrollX;
  fn();
  if(t0!==null&&document.body.contains(a)){var t1=a.getBoundingClientRect().top;if(Math.abs(t1-t0)>1)window.scrollBy(0,t1-t0)}else window.scrollTo(x0,y0);
}
function schedule(){clearTimeout(tm);tm=setTimeout(function(){keepView(function(){keepFocus(function(){paginate('c');paginate('e');renumber();})})},300)}
window.addEventListener('resize',schedule);

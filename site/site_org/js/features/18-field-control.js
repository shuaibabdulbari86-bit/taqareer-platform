/* ============================================================
   js/features/18-field-control.js
   التحكم في الحقول: إعادة التسمية/الحذف/الاستعادة وإضافة حقل
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ===== التحكم في الحقول: تغيير الاسم / الحذف / الاستعادة (حفظ في S.fo) ===== */
function foGet(k){S.fo=S.fo||{};return S.fo[k]||(S.fo[k]={})}
function foItems(){var out=[];
  [].slice.call(document.querySelectorAll('#stack .tbl > .lb')).forEach(function(lb){var v=lb.nextElementSibling,e=v&&v.querySelector('[data-k]');if(e)out.push({lab:lb,k:e.getAttribute('data-k'),rm:[lb,v],req:v.classList.contains('full')&&!v.hasAttribute('data-cf')})});
  [].slice.call(document.querySelectorAll('#stack .pgrid > .pl')).forEach(function(lb){var v=lb.nextElementSibling,e=v&&v.querySelector('[data-k]');if(e)out.push({lab:lb,k:e.getAttribute('data-k'),rm:[lb,v],req:!!lb.dataset.req||(v.classList.contains('full')&&!v.hasAttribute('data-cf'))})});
  [].slice.call(document.querySelectorAll('#stack .nf')).forEach(function(nf){var e=nf.querySelector('[data-k]'),b=nf.querySelector('b');if(e&&b)out.push({lab:b,k:e.getAttribute('data-k'),rm:[nf],req:false})});
  return out}
function applyFO(){var fo=S.fo||{};
  var ctb=document.querySelector('#pg-content .tbl.blk'),cg=!ctb&&document.querySelector('#pg-content .pgrid'),cx=ctb||cg;
  if(cx&&S.cf&&S.cf[S.type])S.cf[S.type].forEach(function(c){var lb=el('div',cg?'pl':'lb',c.l),v=el('div',cg?'full':'cv full');v.setAttribute('data-cf','1');v.appendChild(ed(c.k,'—','para'));cx.appendChild(lb);cx.appendChild(v)});
  foItems().forEach(function(it){var o=fo[it.k];it.lab.setAttribute('data-fk',it.k);if(it.req)it.lab.setAttribute('data-req','1');if(!o)return;
    if(o.del&&!it.req){it.rm.forEach(function(x){var r=x.parentNode;x.remove();if(r&&r.classList.contains('nr')&&!r.querySelector('.nf'))r.remove()});return}
    if(o.lab)it.lab.textContent=o.lab});
  [].slice.call(document.querySelectorAll('#stack .tbl,#stack .pgrid')).forEach(function(t){var col=0,kids=[].slice.call(t.children);
    for(var i=0;i<kids.length;i+=2){var v=kids[i+1];if(!v)break;if(v.classList.contains('full')){col=0;continue}
      if(col===0){var nv=kids[i+3];if(!nv||nv.classList.contains('full'))v.classList.add('full');else col=1}else col=0}});
  var L=$('#foList'),B=$('#foBox');if(!L)return;L.innerHTML='';var n=0;
  Object.keys(fo).forEach(function(k){var o=fo[k];if(o.del&&o.t===S.type){n++;var bt=el('button','fochip',o.n||k);bt.type='button';bt.addEventListener('click',function(){delete o.del;save();render()});L.appendChild(bt)}});
  B.hidden=!n}
var fop=null;
$('#addField').addEventListener('click',function(){var tb=document.querySelector('#pg-content .tbl.blk,#pg-content .pgrid');if(!tb){toast('هذا النوع لا يدعم إضافة حقول');return}
  var k='cf'+Date.now().toString(36);S.cf=S.cf||{};(S.cf[S.type]=S.cf[S.type]||[]).push({k:k,l:'حقل جديد'});save();setPanel(false);render();
  setTimeout(function(){var b=document.querySelector('#stack [data-fk="'+k+'"]');if(!b)return;b.scrollIntoView({block:'center'});setTimeout(function(){b.click();if(fop&&fop.firstChild)fop.firstChild.click()},300)},350)});
function foHide(){if(fop){fop.remove();fop=null}}
function foMenu(b){foHide();var k=b.getAttribute('data-fk');if(!k)return;
  fop=el('div','fopop');fop.setAttribute('role','menu');
  var ren=el('button','','تغيير الاسم'),del=el('button','dl','حذف الحقل');ren.type=del.type='button';
  ren.addEventListener('click',function(){foHide();b.contentEditable='plaintext-only';b.focus();var g=document.createRange();g.selectNodeContents(b);var sl=getSelection();sl.removeAllRanges();sl.addRange(g);
    var done=false,fin=function(ok){if(done)return;done=true;b.contentEditable='false';var v=b.textContent.trim();if(ok&&v){var o=foGet(k);o.lab=v;o.t=S.type;save()}render()};
    b.addEventListener('blur',function(){fin(true)},{once:true});b.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();b.blur()}else if(ev.key==='Escape'){fin(false)}})});
  del.addEventListener('click',function(){foHide();var n=b.textContent.trim(),o=foGet(k);o.del=true;o.n=n;o.t=S.type;save();render();toastAct('حُذف «'+n+'»','تراجع',function(){delete o.del;save();render()},6000)});
  fop.appendChild(ren);if(!b.getAttribute('data-req'))fop.appendChild(del);document.body.appendChild(fop);
  var r=b.getBoundingClientRect(),w=fop.offsetWidth;fop.style.top=Math.min(innerHeight-120,r.bottom+8)+'px';fop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px'}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#stack .nf b,#stack .tbl > .lb,#stack .pgrid > .pl');if(b&&b.contentEditable!=='plaintext-only'){e.preventDefault();foMenu(b)}else if(!(e.target.closest&&e.target.closest('.fopop')))foHide()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')foHide()});window.addEventListener('scroll',foHide,{passive:true});

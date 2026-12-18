/* ============================================================
   js/render/25-special-covers.js
   أغلفة خاصة (نافس، المناسبات)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- special covers ---- */
function badge(){
  return '<svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true"><rect x="14" y="16" width="30" height="30" rx="7" fill="#F29A3C" transform="rotate(-12 29 31)"/><text x="29" y="40" font-size="22" font-weight="700" fill="#fff" text-anchor="middle" transform="rotate(-12 29 31)">؟</text><circle cx="60" cy="34" r="17" fill="#3DAE6B"/><path d="M52 34l6 6 11-12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="76" y="16" width="30" height="30" rx="7" fill="#3FB5C9" transform="rotate(10 91 31)"/><text x="91" y="40" font-size="22" font-weight="700" fill="#fff" text-anchor="middle" transform="rotate(10 91 31)">!</text><text x="60" y="84" text-anchor="middle" font-size="25" font-weight="700" fill="#4B3A8C">نافس</text><text x="60" y="104" text-anchor="middle" font-size="12" letter-spacing="2" fill="#4B3A8C">NAFS</text></svg>';
}
function lines(b,t){
  var a=el('div','cline',gl('{tch}')+' / ');a.appendChild(ed('teacher','الاسم'));b.appendChild(a);
  var m=el('div','cline',gl('{mgr}')+' / ');m.appendChild(ed('principal','الاسم'));b.appendChild(m);
}
function coverNafs(t){
  var b=el('div','cb nafs'),bx=el('div','nbox');var ct2=el('h1','ctitle');ct2.appendChild(hed('title',t.title));bx.appendChild(ct2);
  var bd=el('div','nbadge');bd.innerHTML=badge();bx.appendChild(bd);b.appendChild(bx);
  var g=el('div','cgrade csub');g.appendChild(ed('target','الفئة المستهدفة (الصف)'));b.appendChild(g);
  lines(b,t);return b;
}
var EM=null;
function coverFest(t){
  var b=el('div','cb fest');
  b.insertAdjacentHTML('beforeend','<svg class="deco" viewBox="0 0 400 560" preserveAspectRatio="none" aria-hidden="true"><path d="M0 470C80 430 170 460 250 560H0Z" fill="#7CB89A" opacity=".85"/><path d="M0 440C90 410 200 440 300 540" stroke="#D9D158" stroke-width="14" fill="none" opacity=".9"/><path d="M400 400C345 440 335 510 362 560H400Z" fill="#D45F9E" opacity=".85"/><path d="M400 380C370 420 372 470 392 520" stroke="#2EA6A0" stroke-width="10" fill="none"/><path d="M0 40C30 30 55 60 50 100C30 90 10 80 0 70Z" fill="#E7A5C9" opacity=".8"/><path d="M400 0C365 25 380 80 400 110Z" fill="#5BB5D9" opacity=".8"/></svg>');
  var em=el('button','emb'+(EM?' has':''));em.type='button';
  if(EM){var im=new Image();im.src=EM;im.alt='شعار المناسبة';em.appendChild(im)}else em.innerHTML='اضغط لإضافة<br>شعار المناسبة';
  em.addEventListener('click',function(){$('#emfile').click()});b.appendChild(em);
  var ct3=el('h1','ctitle');ct3.appendChild(hed('title','تقرير '+S.type));b.appendChild(ct3);
  var s=el('div','csub');s.appendChild(ed('name','اسم الاحتفال'));b.appendChild(s);
  var g=el('div','cgrade');g.appendChild(ed('target','الفئة المستهدفة'));b.appendChild(g);
  lines(b,t);return b;
}
function cover(t){return S.type==='نافس'?coverNafs(t):S.type==='احتفال'?coverFest(t):coverStd(t)}

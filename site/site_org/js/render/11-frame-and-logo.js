/* ============================================================
   js/render/11-frame-and-logo.js
   الشعار وإطار الصفحة frame() وزخارفه
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- logo & frame ---- */
function img(k,c){var i=new Image();i.src=LG[k==='dark'?'white':k];i.alt='شعار وزارة التعليم';i.className=(c||'lgi')+(k==='dark'?' lg-dark':'');return i}
function gov(third){var g=el('div','gov');['المملكة العربية السعودية','وزارة التعليم'].forEach(function(t){g.appendChild(document.createTextNode(t));g.appendChild(el('br'))});g.appendChild(third);return g}
var DECO={
 festive:'<svg class="dec" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true"><rect x="60" y="0" width="140" height="7" fill="#B9ECDD" opacity=".85"/><rect x="0" y="50" width="4" height="240" fill="#B7D8A6"/><path d="M0 0C22 0 32 20 24 38C14 34 6 26 0 16Z" fill="#E7A6D0" opacity=".75"/><path d="M0 14C14 16 25 28 19 42" stroke="#6C5BB5" stroke-width="2" fill="none" opacity=".6"/><path d="M210 40C195 48 190 70 200 92L210 88Z" fill="#E6D858" opacity=".85"/><path d="M210 62C198 72 200 96 210 112Z" fill="#5BB5D9" opacity=".85"/><path d="M210 100C196 120 198 150 210 170Z" fill="#D45F9E" opacity=".85"/><path d="M210 246C180 260 160 282 150 297H210Z" fill="#E7A6D0" opacity=".7"/><path d="M210 262C190 270 176 285 172 297" stroke="#E6D858" stroke-width="5" fill="none" opacity=".9"/><path d="M210 282C200 286 192 291 188 297H210Z" fill="#5BB5D9" opacity=".85"/></svg>',
 geo:'<svg class="dec" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true"><polygon points="30,14 96,14 70,54 12,54" fill="#B8D8CE" opacity=".5"/><polygon points="12,12 58,12 46,32 12,32" style="fill:var(--hdr)"/><polygon points="12,38 36,38 28,54 12,54" style="fill:var(--hdr)"/><polygon points="198,246 150,285 198,285" fill="#B8D8CE" opacity=".55"/><polygon points="198,236 198,285 168,285" style="fill:var(--hdr)"/><polygon points="198,198 198,232 182,232" style="fill:var(--hdr)"/></svg>'};
function scaleImg(f,mx){return new Promise(function(res){var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var r=Math.min(1,mx/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);res(b||f)},f.type==='image/png'?'image/png':'image/jpeg',.9)};im.onerror=function(){URL.revokeObjectURL(u);res(f)};im.src=u})}
function slg(){if(!S.slogo||!SL)return null;var d=el('div','slg'),i=new Image();i.src=SL;i.alt='شعار المدرسة';d.appendChild(i);return d}
function schoolHeaderReference(){var ref=el('span','school-long-reference','اسم المدرسة في بيانات التقرير');ref.setAttribute('aria-label','اسم المدرسة مدرج كاملاً في بيانات التقرير');return ref}
function compactLongSchoolHeader(){
  if(String(S.school||'').length<=80||!document.querySelector('#stack .ct [data-k="school"]'))return;
  [].slice.call(document.querySelectorAll('#stack .pg .gov [data-k="school"]')).forEach(function(field){field.replaceWith(schoolHeaderReference())});
}
function frame(id,inner,pill,g){
  var f=FR(),p=el('section','pg f-'+f),ft=el('div','ft'),h,L1=slg();p.id=id;if(g)p.dataset.g=g;
  var reportType=T[S.type],schoolIsInReport=!!(reportType&&reportType.f&&reportType.f.some(function(field){return field[0]==='school'}));
  var se=function(){
    if(schoolIsInReport&&String(S.school||'').length>80)return schoolHeaderReference();
    return ed('school','اسم المدرسة')
  },ee=function(){return ed('edu','الإدارة العامة للتعليم')};
  if(f==='slate'||f==='teal'||f==='card'){
    p.appendChild(el('div','tl'));
    h=el('div',f==='slate'?'hd':'th');h.appendChild(img('white'));h.appendChild(el('i','dv'));h.appendChild(gov(ee()));if(L1)h.appendChild(L1);p.appendChild(h);
    if(pill){var b=el('div','pill');b.appendChild(se());p.appendChild(b)}
    if(f==='teal'){var fp=el('div','fp');fp.appendChild(document.createTextNode(gl('{mgr}')+' : '));fp.appendChild(ed('principal','الاسم'));ft.appendChild(fp)}
  }else if(f==='tasks'){
    h=el('div','kh');var gv=el('div','gov');gv.appendChild(document.createTextNode('المملكة العربية السعودية'));gv.appendChild(el('br'));gv.appendChild(ee());
    h.appendChild(gv);h.appendChild(el('i','dv'));h.appendChild(img('white'));if(L1)h.appendChild(L1);p.appendChild(h);
    if(pill){var kp=el('div','kpill');kp.appendChild(el('div','kl','اسم المدرسة'));var kw=el('div','kin');kw.appendChild(se());kp.appendChild(kw);p.appendChild(kp)}
  }else if(f==='plc'){
    p.appendChild(el('div','tl'));h=el('div','plh');var pgv=gov(ee());pgv.appendChild(el('br'));pgv.appendChild(document.createTextNode('المدرسة : '));pgv.appendChild(se());h.appendChild(pgv);h.appendChild(el('i','dv'));h.appendChild(img('color'));p.appendChild(h);
  }else if(f==='form'){
    h=el('div','frh');var rr=el('div','frr');rr.appendChild(document.createTextNode('المملكة العربية السعودية'));rr.appendChild(el('br'));rr.appendChild(document.createTextNode('وزارة التعليم'));
    var ll=el('div','frl');ll.appendChild(ee());ll.appendChild(el('br'));ll.appendChild(document.createTextNode('مدرسة '));ll.appendChild(se());
    h.appendChild(rr);h.appendChild(img('color'));h.appendChild(ll);p.appendChild(h);
  }else if(f==='nafs'){
    p.appendChild(el('div','tl'));h=el('div','nh');h.appendChild(gov(se()));h.appendChild(el('i','dv'));var nl=el('div','nl');nl.appendChild(img('color'));h.appendChild(nl);p.appendChild(h);
  }else if(f==='festive'){
    p.insertAdjacentHTML('afterbegin',DECO.festive);h=el('div','fh');h.appendChild(gov(se()));h.appendChild(img('teal'));h.appendChild(L1||el('span'));p.appendChild(h);
  }else if(f==='geo'){
    p.insertAdjacentHTML('afterbegin',DECO.geo);h=el('div','gh');var t=gov(ee());t.appendChild(el('br'));t.appendChild(document.createTextNode('المدرسة : '));t.appendChild(se());h.appendChild(t);h.appendChild(img('dark'));h.appendChild(L1||el('span'));p.appendChild(h);
  }else if(f==='program'){
    p.appendChild(el('div','program-top'));h=el('div','program-head');var pg=gov(ee());pg.appendChild(el('br'));pg.appendChild(document.createTextNode('المدرسة : '));pg.appendChild(se());h.appendChild(pg);h.appendChild(el('i','dv'));h.appendChild(img('color'));if(L1)h.appendChild(L1);p.appendChild(h);
    p.appendChild(el('div','program-title',T[S.type]&&T[S.type].title||S.type));if(pill){var ps=el('div','program-school');ps.appendChild(se());p.appendChild(ps)}ft.classList.add('program-ft');
  }else{p.appendChild(el('div','tl'))}
  p.appendChild(inner);ft.appendChild(el('span','pn'));p.appendChild(ft);return p;
}

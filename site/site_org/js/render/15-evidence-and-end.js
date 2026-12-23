/* ============================================================
   js/render/15-evidence-and-end.js
   كتل الشواهد وصفحة الختام
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function appendEvidenceBlocks(ct,nf){
  if(!nf){
    var w=el('div','ev-inline blk');w.id='pg-ev';
    var hpE=el('div','hp');hpE.appendChild(hed('ev','الشواهد'));w.appendChild(hpE);
    appendEvidenceQr(w);
    ct.appendChild(w);
  }
  if(evidenceShowsPhotos()&&P.length&&!ct.querySelector('.anc'))ct.appendChild(el('div','blk anc'));
  if(tplOpt('sign',S.sign)){var sg=el('div','sg blk');[gl('اسم {doer}'),'التوقيع','الجهة المساندة','التوقيع'].forEach(function(h){sg.appendChild(el('div','h',h))});for(var i=0;i<4;i++)sg.appendChild(el('div'));ct.appendChild(sg)}
}
function appendEvidenceQr(parent){
  if(!evidenceShowsQr())return null;
  var q=el('div','qrbox');q.id='qr';q.hidden=!hasQrEvidence();if(q.hidden)q.style.display='none';parent.appendChild(q);return q;
}
function evid(nf){
  var b=el('div','ct');appendEvidenceBlocks(b,nf);return b;
}
function end(){
  var st=tplOpt('endStyle',S.endStyle||'classic'),b=el('div','endp e-'+st);
  var ORN='<svg class="orn" viewBox="0 0 240 20" aria-hidden="true"><path d="M0 10H92M148 10H240" stroke="currentColor" stroke-width="1.2" fill="none"/><g fill="currentColor"><path d="M120 1l7 9-7 9-7-9z"/><circle cx="101" cy="10" r="2.3"/><circle cx="139" cy="10" r="2.3"/></g></svg>';
  var CHK='<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M16 33l11 11 22-24" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var msg=el('div','emsg');msg.appendChild(ed('endmsg','اكتب عبارة ختامية'));
  if(st==='classic'){
    var f=el('div','eframe');f.insertAdjacentHTML('beforeend',ORN);f.appendChild(el('div','ebsm','تم بحمد الله'));f.insertAdjacentHTML('beforeend',ORN);f.appendChild(msg);
    var sg=el('div','esig');[[gl('{tch}'),'teacher'],[gl('{mgr}'),'principal']].forEach(function(x){var c=el('div');c.appendChild(ed(x[1],'الاسم'));c.appendChild(el('small','',x[0]));sg.appendChild(c)});f.appendChild(sg);b.appendChild(f);
  }else if(st==='modern'){
    var bd=el('div','ebadge');bd.innerHTML=CHK;b.appendChild(bd);b.appendChild(el('div','eh','تم بحمد الله'));b.appendChild(msg);
    var r=el('div','erow');r.appendChild(ed('school','اسم المدرسة'));b.appendChild(r);
  }else{b.appendChild(el('div','eh','تم بحمد الله'));b.appendChild(el('i','eline'));b.appendChild(msg)}
  return b;
}
function bsm(){return el('div','bsm','بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')}

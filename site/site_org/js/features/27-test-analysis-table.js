/* ============================================================
   js/features/27-test-analysis-table.js
   جداول «تحليل نتائج الاختبارات»
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- controls ---- */
$('#emfile').addEventListener('change',function(e){var f=e.target.files[0];if(f){if(EM)try{URL.revokeObjectURL(EM)}catch(ex){}EM=URL.createObjectURL(f);render();dbSet('emblem',f).then(function(){toast('أُضيف شعار المناسبة')}).catch(function(){toast('أُضيف الشعار للعرض لكن تعذّر حفظه محلياً')})}});
/* ===== نوع جديد: تحليل نتائج الاختبارات (قالب الجدول الرسمي + جداول قابلة للتوسعة) ===== */
function TB(sp){S.tb=S.tb||{};return S.tb[sp.id]||(S.tb[sp.id]=Array.apply(null,Array(sp.rows)).map(function(){return sp.cols.map(function(){return ''})}))}
function tblBox(sp){var w=el('div','pp blk'),bar=el('div','pbar'),g=el('div','agrid'),rows=TB(sp);g.dataset.paginationKind='grid';bar.appendChild(hed('t_'+sp.id,sp.title));
  g.style.gridTemplateColumns='40px 1fr repeat('+(sp.cols.length-1)+',minmax(0,.55fr))';
  var ad=el('button','add','+ إضافة صف');ad.type='button';ad.addEventListener('click',function(){rows.push(sp.cols.map(function(){return ''}));save();render()});var tl=el('div','tools');tl.appendChild(ad);bar.appendChild(tl);w.appendChild(bar);
  g.appendChild(el('div','pl','م'));sp.cols.forEach(function(h){g.appendChild(el('div','pl',h))});
  rows.forEach(function(r,i){var rowStart=g.children.length;g.appendChild(el('div','ac c',String(i+1)));
    sp.cols.forEach(function(_,c){var cell=el('div','ac'),e=el('span');e.setAttribute('contenteditable','plaintext-only');e.spellcheck=false;e.dataset.ph='—';e.textContent=r[c]||'';e.setAttribute('aria-label',sp.cols[c]+' - صف '+(i+1));
      e.addEventListener('input',function(){r[c]=e.textContent;save();schedule()});cell.appendChild(e);
      if(c===sp.cols.length-1&&rows.length>1){var d=el('button','rm','×');d.type='button';d.setAttribute('aria-label','حذف الصف');d.addEventListener('click',function(){rows.splice(i,1);save();render()});cell.appendChild(d)}
      g.appendChild(cell)});[].slice.call(g.children,rowStart).forEach(function(cell){cell.dataset.paginationRow=String(i)})});
  w.appendChild(g);return w}

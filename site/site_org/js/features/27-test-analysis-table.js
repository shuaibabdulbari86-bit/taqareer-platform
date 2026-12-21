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
function appendKeepRowsControl(parent,rows,onChange){
  var wrap=el('span','row-keep-control'),label=el('label',null,'\u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u0649 '),input=document.createElement('input'),unit=el('span',null,' \u0635\u0641\u0648\u0641'),apply=el('button',null,'\u062a\u0637\u0628\u064a\u0642'),warning=el('small','row-keep-warning','\u0633\u064a\u062a\u0645 \u062d\u0630\u0641 \u0627\u0644\u0635\u0641\u0648\u0641 \u0628\u0639\u062f \u0627\u0644\u0639\u062f\u062f \u0627\u0644\u0645\u062d\u062f\u062f');
  input.type='number';input.min='1';input.max=String(rows.length);input.step='1';input.value=String(rows.length);input.setAttribute('aria-label','\u0639\u062f\u062f \u0627\u0644\u0635\u0641\u0648\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u064a\u0647\u0627');
  apply.type='button';apply.setAttribute('aria-label','\u062a\u0637\u0628\u064a\u0642 \u0639\u062f\u062f \u0627\u0644\u0635\u0641\u0648\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u064a\u0647\u0627');
  apply.addEventListener('click',function(){var keep=Number(input.value);if(!Number.isInteger(keep)||keep<1||keep>rows.length){toast('\u0623\u062f\u062e\u0644 \u0639\u062f\u062f\u0627\u064b \u0635\u062d\u064a\u062d\u0627\u064b \u0628\u064a\u0646 1 \u0648'+rows.length);input.focus();return}if(keep===rows.length)return;rows.splice(keep);onChange()});
  label.appendChild(input);wrap.appendChild(label);wrap.appendChild(unit);wrap.appendChild(apply);wrap.appendChild(warning);parent.appendChild(wrap);return wrap;
}
function tblBox(sp){var w=el('div','pp blk'),bar=el('div','pbar'),g=el('div','agrid'),rows=TB(sp);g.dataset.paginationKind='grid';bar.appendChild(hed('t_'+sp.id,sp.title));
  g.style.gridTemplateColumns='40px 1fr repeat('+(sp.cols.length-1)+',minmax(0,.55fr))';
  var ad=el('button','add','+ إضافة صف');ad.type='button';ad.addEventListener('click',function(){rows.push(sp.cols.map(function(){return ''}));save();render()});var tl=el('div','tools');tl.appendChild(ad);appendKeepRowsControl(tl,rows,function(){save();render()});bar.appendChild(tl);w.appendChild(bar);
  g.appendChild(el('div','pl','م'));sp.cols.forEach(function(h){g.appendChild(el('div','pl',h))});
  rows.forEach(function(r,i){var rowStart=g.children.length;g.appendChild(el('div','ac c',String(i+1)));
    sp.cols.forEach(function(_,c){var cell=el('div','ac'),e=el('span');e.setAttribute('contenteditable','plaintext-only');e.spellcheck=false;e.dataset.ph='—';e.textContent=r[c]||'';e.setAttribute('aria-label',sp.cols[c]+' - صف '+(i+1));
      e.addEventListener('input',function(){r[c]=e.textContent;save();schedule()});cell.appendChild(e);
      if(c===sp.cols.length-1&&rows.length>1){var d=el('button','rm','×');d.type='button';d.setAttribute('aria-label','حذف الصف');d.addEventListener('click',function(){rows.splice(i,1);save();render()});cell.appendChild(d)}
      g.appendChild(cell)});[].slice.call(g.children,rowStart).forEach(function(cell){cell.dataset.paginationRow=String(i)})});
  w.appendChild(g);return w}

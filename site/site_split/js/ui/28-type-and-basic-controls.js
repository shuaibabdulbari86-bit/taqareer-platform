/* ============================================================
   js/ui/28-type-and-basic-controls.js
   عناصر التحكم الأساسية: نوع التقرير، المدرسة، الصور
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var ts=$('#type');Object.keys(T).forEach(function(k){var o=el('option',null,k);o.value=k;ts.appendChild(o)});
ts.value=S.type;ts.addEventListener('change',function(){var nextType=ts.value;if(S.type!==nextType){resetEvidenceForNewReport();S.type=nextType;resetTypeData(nextType);fillTypeDefaults();save();render();syncTypeLabels();toast('تم فتح «'+S.type+'» ببيانات افتراضية مناسبة؛ أكمل بياناته الخاصة')}});
$('#gender').value=S.g;$('#gender').addEventListener('change',function(e){S.g=e.target.value;save();render()});
$('#bsm').checked=tplOpt('bsm',S.bsm);$('#bsm').addEventListener('change',function(e){tplSet('bsm',e.target.checked);save();render()});
$('#sign').checked=tplOpt('sign',S.sign);$('#sign').addEventListener('change',function(e){tplSet('sign',e.target.checked);save();render()});

$('#photo').addEventListener('click',function(){qrOpen()});
$('#file').addEventListener('change',function(e){var fl=[].slice.call(e.target.files);e.target.value='';
  Promise.all(fl.map(shrink)).then(function(bs){var writes=[];bs.forEach(function(b,i){var k='p'+Date.now()+'-'+i;PK.push(k);PB.push(b);P.push(URL.createObjectURL(b));S.fi[k]=fiDef(PK.length-1);writes.push(dbSet(k,b))});if(!S.fiManual)autoLay();save();render();Promise.all(writes).then(function(){toast('أُضيف '+bs.length+' من الشواهد وحُفظت في المتصفح')}).catch(function(){toast('أُضيفت الشواهد للعرض، لكن تعذّر حفظها في تخزين المتصفح المحلي')})})});

/* ============================================================
   js/features/34-titles-and-logo.js
   عناوين التوثيق الجاهزة وشعار المدرسة
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var TT=['توثيق المهام اليومية','توثيق المهام الأسبوعية','توثيق المهام الشهرية','توثيق الأعمال الإضافية والمبادرات','سجل الغياب اليومي','سجل الطالبات المتأخرات صباحًا','سجل مخالفات الطالبات','سجل التواصل مع أولياء الأمور','سجل إجراءات الغياب','سجل الأعذار الطبية'];
function ttg(v){return S.g==='m'?v.replace('الطالبات المتأخرات','الطلاب المتأخرين').replace('مخالفات الطالبات','مخالفات الطلاب'):v}
var tp=$('#ttlPick');[['','اختر عنوانًا جاهزًا…']].concat(TT.map(function(x){return [x,x]})).forEach(function(o){var op=el('option',null,o[1]);op.value=o[0];tp.appendChild(op)});
tp.addEventListener('change',function(){if(!tp.value)return;var v=ttg(tp.value);S.v.ttl=v;var e=document.querySelector('[data-k="ttl"]');if(e)e.textContent=v;save();prog();tp.value=''});
bindChk('vmv','vmv');bindChk('slogo','slogo');
$('#logoBtn').addEventListener('click',function(){$('#logoUp').click()});
$('#logoUp').addEventListener('change',function(e){var f=e.target.files[0];e.target.value='';if(!f)return;scaleImg(f,320).then(function(b){if(SL)URL.revokeObjectURL(SL);SL=URL.createObjectURL(b);S.slogo=true;$('#slogo').checked=true;S.logoSeeded=true;save();render();dbSet('schoollogo',b).then(function(){toast('تم تحديث شعار المدرسة')}).catch(function(){toast('عُرض شعار المدرسة لكن تعذّر حفظه محلياً')})})});
$('#logoRm').addEventListener('click',function(){dbDel('schoollogo');SL=null;S.logoSeeded=true;save();render();toast('أُزيل شعار المدرسة')});

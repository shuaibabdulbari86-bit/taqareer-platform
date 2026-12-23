/* ============================================================
   js/render/10-editable-fields.js
   قراءة/كتابة الحقول القابلة للتحرير وبناء عناصر الإدخال (get/set/ed/hed/list)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* صور مكسورة: إن مُنع blob: في بيئة العرض نعيد المحاولة بـ data:، وإن تعذّر فك الصورة نحذفها ونُبلغ */
document.addEventListener('error',function(e){
  var im=e.target;if(!im||im.tagName!=='IMG'||im.alt!=='شاهد'||im.dataset.fb)return;
  var i=P.indexOf(im.src);if(i<0||!PB[i])return;im.dataset.fb='1';
  /* إن مُنع عرض الصورة عبر blob:/data: نرسمها على canvas من الملف مباشرة (لا يمر عبر سياسة الصور) */
  (window.createImageBitmap?createImageBitmap(PB[i]):Promise.reject()).then(function(bm){
    var cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;cv.className='cvph';cv.setAttribute('role','img');cv.setAttribute('aria-label','شاهد');
    cv.getContext('2d').drawImage(bm,0,0);if(im.parentNode)im.parentNode.replaceChild(cv,im)
  }).catch(function(){rmPhoto(i);toast('تعذّر قراءة الصورة، أعد رفعها (JPG أو PNG)')});
},true);
function gl(s){return s.replace(/\{(\w+)\}/g,function(_,k){return G[S.g][k]})}
function get(k){return TOP.indexOf(k)>-1?S[k]:(S.v[k]||'')}
function set(k,v){if(TOP.indexOf(k)>-1)S[k]=v;else S.v[k]=v}
document.addEventListener('input',function(event){
  var field=event.target;if(!field||!field.matches||!field.matches('[data-pagination-text-key][data-k]'))return;
  var key=field.dataset.paginationTextKey,parts=[].slice.call(document.querySelectorAll('[data-pagination-text-key="'+key+'"][data-k="'+field.dataset.k+'"]'));
  set(field.dataset.k,parts.map(function(part){return part.textContent||''}).join(''));
  save();prog();schedule();if(field.dataset.k==='url')qr();
});
function L(n){if(!S.l[n]||!S.l[n].length)S.l[n]=[''];return S.l[n]}

function ed(k,ph,cls){
  var e=el('span',cls||'');e.setAttribute('contenteditable','plaintext-only');e.spellcheck=false;e.dataset.k=k;e.dataset.ph=ph;e.textContent=get(k);
  e.addEventListener('input',function(){
    if(e.dataset.paginationTextKey){
      var parts=[].slice.call(document.querySelectorAll('[data-pagination-text-key="'+e.dataset.paginationTextKey+'"][data-k="'+k+'"]'));
      set(k,parts.map(function(part){return part.textContent||''}).join(''));
      save();prog();schedule();if(k==='url')qr();return;
    }
    var previousValue=get(k);set(k,e.textContent);
    if(k==='url'&&previousValue!==get(k))invalidateQrImageForUrlChange();
    document.querySelectorAll('[data-k="'+k+'"]').forEach(function(o){
      if(o===e)return;
      if(k==='school'&&e.closest('.ct')&&e.textContent.length>80&&o.closest('.pg .gov')){o.replaceWith(schoolHeaderReference());return}
      o.textContent=e.textContent;
    });
    save();prog();schedule();if(k==='url')qr();
  });
  if(k==='school')e.addEventListener('blur',function(){if(e.textContent.length>80&&typeof compactLongSchoolHeader==='function')compactLongSchoolHeader()});
  return e;
}

function hed(id,defText){
  var k=S.type+':'+id,cur=(S.ht&&S.ht[k]!=null&&S.ht[k]!=='')?S.ht[k]:defText;
  var sp=el('span','hed-in',cur);sp.setAttribute('contenteditable','plaintext-only');sp.spellcheck=false;sp.dataset.ph=defText;
  sp.setAttribute('role','textbox');sp.setAttribute('aria-label','تحرير العنوان: '+defText);
  sp.addEventListener('input',function(){
    S.ht=S.ht||{};var v=sp.textContent.trim();
    if(!v||v===defText)delete S.ht[k];else S.ht[k]=sp.textContent;
    save();schedule();
  });
  sp.addEventListener('blur',function(){if(!sp.textContent.trim()){sp.textContent=defText;if(S.ht)delete S.ht[k];save()}});
  return sp;
}

function list(n){
  var ul=el('ul','items');ul.dataset.paginationKind='list';ul.style.counterReset='n 0';
  L(n).forEach(function(v,i){
    var li=el('li'),t=el('span');li.dataset.paginationIndex=String(i);t.setAttribute('contenteditable','plaintext-only');t.spellcheck=false;t.dataset.ph='اكتب بندًا';t.textContent=v;
    t.addEventListener('input',function(){L(n)[i]=t.textContent;save();prog();schedule()});
    t.addEventListener('keydown',function(e){
      if(e.key==='Enter'){e.preventDefault();L(n).splice(i+1,0,'');redo(n,ul,i+1)}
      if(e.key==='Backspace'&&!t.textContent&&L(n).length>1){e.preventDefault();L(n).splice(i,1);redo(n,ul,Math.max(0,i-1));prog()}
    });
    var b=el('button','rm','×');b.type='button';b.setAttribute('aria-label','حذف');
    b.addEventListener('click',function(){L(n).splice(i,1);redo(n,ul,0,1);prog()});
    li.appendChild(b);
    li.appendChild(t);
    var w=el('button','rm sw','↻');w.type='button';w.title='اقتراح آخر لهذا البند عبر Gemini';w.setAttribute('aria-label','اقتراح آخر لهذا البند');
    w.addEventListener('click',function(){var cur=L(n)[i];okRepAsync(n,cur,function(){var original=L(n)[i],spec=fillTargets().filter(function(x){return x[0]===n})[0]||[n,n,'l'];w.disabled=true;generateAISection(spec,L(n).map(function(x){return x.trim()}).filter(Boolean),1).then(function(text){if(!L(n)||L(n)[i]!==original){toast('تغيّر البند أثناء التوليد؛ لم أستبدل محتواك.');return}L(n)[i]=text;redo(n,ul,i,1);prog()}).catch(function(error){toast(error.message||'تعذّر التوليد عبر Gemini. لم يتغير التقرير؛ أعد المحاولة.')}).finally(function(){w.disabled=false})})});li.appendChild(w)
    ul.appendChild(li);
  });
  return ul;
}
function redo(n,ul,focus,nofocus){var key=ul.dataset.paginationKey;if(key)discardPaginationContinuations(key);var nu=list(n);if(key)nu.dataset.paginationKey=key;ul.replaceWith(nu);save();schedule();if(!nofocus){var s=nu.children[focus];s&&s.firstChild.focus({preventScroll:true})}}

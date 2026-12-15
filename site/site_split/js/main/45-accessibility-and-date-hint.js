/* ============================================================
   js/main/45-accessibility-and-date-hint.js
   إتاحة الحقول لقارئ الشاشة + اقتراح تاريخ اليوم
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */
(function(){var $=function(q){return document.querySelector(q)};
  /* إتاحة: كل حقل كتابة على الورقة يحصل على role واسم مفهوم لقارئ الشاشة */
  function labelEditables() {
    document.querySelectorAll('#stack [contenteditable]:not([role])').forEach(function (n) {
      var ph = n.getAttribute('data-ph') || '';
      var lab = n.closest('[data-lab]');
      var cv = n.closest('.cv'), lb = cv && cv.previousElementSibling, name = (ph.length > 1 && ph !== '—') ? ph : (lab ? lab.getAttribute('data-lab') : '') || (lb && lb.classList.contains('lb') ? lb.textContent.trim() : '') || 'حقل نص';
      n.setAttribute('role', 'textbox'); n.setAttribute('aria-label', name);
    });
  }
  var lbT; function labelSoon() { cancelAnimationFrame(lbT); lbT = requestAnimationFrame(labelEditables); }
  var stackEl = $('#stack');
  if (stackEl && 'MutationObserver' in window) new MutationObserver(function () { labelSoon(); needFonts(); }).observe(stackEl, { childList: true, subtree: true });
  labelEditables();
  function needFonts() { if (window.loadFont && document.querySelector('#stack .bsm,#stack .ebsm')) window.loadFont('Amiri'); }
  needFonts();

  /* اقتراح تاريخ اليوم (هجري أو ميلادي) عند التركيز على أي حقل تاريخ */
  (function () {
    var sug = document.createElement('div'); sug.className = 'datesug'; sug.hidden = true; sug.setAttribute('role', 'group'); sug.setAttribute('aria-label', 'اقتراح تاريخ اليوم');
    var cur = null, vals = {};
    function hide() { sug.hidden = true; cur = null; }
    ['h', 'g'].forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; sug.appendChild(b);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { if (!cur) return; cur.textContent = vals[c]; cur.dispatchEvent(new Event('input', { bubbles: true })); hide(); }); });
    document.body.appendChild(sug);
    function place() { if (!cur) return; var r = cur.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { sug.style.visibility = 'hidden'; return; } sug.style.visibility = ''; sug.style.top = Math.min(innerHeight - 140, r.bottom + 6) + 'px'; sug.style.left = Math.max(8, Math.min(innerWidth - sug.offsetWidth - 8, r.left)) + 'px'; }
    document.addEventListener('focusin', function (e) {
      var t = e.target; if (!t.matches || !t.matches('#stack [contenteditable]')) return;
      if (!/date$|^dt$/i.test(t.getAttribute('data-k') || '')) { hide(); return; }
      vals = { h: window.todayStr('h'), g: window.todayStr('g') }; if (!vals.h) return; cur = t;
      sug.children[0].textContent = 'هجري ' + vals.h; sug.children[1].textContent = 'ميلادي ' + vals.g; sug.hidden = false; place();
    });
    document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!a || !a.matches || !a.matches('#stack [contenteditable]')) hide(); }, 120); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
  })();
})();

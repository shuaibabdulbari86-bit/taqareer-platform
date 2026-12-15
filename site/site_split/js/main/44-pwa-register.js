/* ============================================================
   js/main/44-pwa-register.js
   تسجيل Service Worker (PWA)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ===== PWA: تسجيل Service Worker ===== */
(function(){
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    navigator.serviceWorker.register('./sw.js').catch(function(){});
  }
})();

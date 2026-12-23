/* ============================================================
   js/ui/24-fonts-and-qr-loader.js
   تحميل الخطوط ومكتبة QR عند الطلب
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* تحميل عند الحاجة: الخطوط الإضافية وQR */
var FONT_Q={'Tajawal':'Tajawal:wght@400;500;700','Cairo':'Cairo:wght@400;600;700','Almarai':'Almarai:wght@400;700','Noto Naskh Arabic':'Noto+Naskh+Arabic:wght@400;500;600;700','Amiri':'Amiri:wght@400;700','Markazi Text':'Markazi+Text:wght@400;500;600;700','El Messiri':'El+Messiri:wght@400;500;600;700','Aref Ruqaa':'Aref+Ruqaa:wght@400;700'},FONT_DONE={'IBM Plex Sans Arabic':1,'Noto Kufi Arabic':1};
function loadFont(n){var q=FONT_Q[n];if(!q||FONT_DONE[n])return;FONT_DONE[n]=1;var l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+q+'&display=swap';document.head.appendChild(l)}
window.loadFont=loadFont;
var qrQ=[],qrBusy=0;
function loadQR(ok,fail){
  if(window.QRCode)return ok();
  qrQ.push([ok,fail]);if(qrBusy)return;qrBusy=1;
  var sc=document.createElement('script');sc.src='./js/vendor/qrcode.min.js';sc.dataset.qrManaged='1';
  sc.onload=function(){var queue=qrQ.splice(0);qrBusy=0;if(window.QRCode)queue.forEach(function(x){x[0]()});else queue.forEach(function(x){x[1](new Error('QRCode global is unavailable'))});if(!window.QRCode)sc.remove()};
  sc.onerror=function(){var queue=qrQ.splice(0);qrBusy=0;sc.remove();queue.forEach(function(x){x[1](new Error('Unable to load local QRCode.js'))})};
  document.head.appendChild(sc);
}
var FONTS=[['Helvetica Neue W23 for SKY Reg','Helvetica Neue W23','خط عربي حديث','sans'],['IBM Plex Sans Arabic','IBM Plex','رسمي مهني','sans'],['Tajawal','تجوال','خفيف عصري','sans'],['Cairo','القاهرة','قوي وواضح','sans'],['Almarai','المراعي','مدرسي','sans'],['Noto Kufi Arabic','نوتو كوفي','كوفي هندسي','sans'],['Noto Naskh Arabic','نوتو نسخ','نسخ للنصوص','serif'],['Amiri','أميري','كلاسيكي','serif'],['Markazi Text','مركزي','رسمي مكثّف','serif'],['El Messiri','المسيري','أنيق للعناوين','serif'],['Aref Ruqaa','عارف رقعة','خط رقعة','serif']];

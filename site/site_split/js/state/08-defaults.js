/* ============================================================
   js/state/08-defaults.js
   القيم الافتراضية وترحيل البيانات القديمة، والسنة الهجرية
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

if(!T[S.type])S.type='نافس';
if(S.acc==='#323F52')S.acc='auto';
if(S.v.edu===undefined)S.v.edu='الإدارة العامة للتعليم';
if(!S.fi)S.fi={};
if(S.v.sv===undefined)S.v.sv='نسعى لبناء جيل متفوق علميًّا معتزًّا بهويته وقيمه ووطنه.';
if(S.v.sm===undefined)S.v.sm='تقديم خدمات تربوية تعليمية تستمد جذورها من رؤية المملكة ٢٠٣٠ في ظل مشاركة مجتمعية.';
function curHijriYear(){var fallback=Math.round((new Date().getFullYear()-622)*33/32)+'هـ';try{var y=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{year:'numeric'}).format(new Date()).replace(/[^0-9]/g,'');return y?(y+'هـ'):fallback}catch(e){return fallback}}
var HY=curHijriYear();
if(S.v.ptools===undefined)S.v.ptools='اجتماعات';if(S.v.ctype===undefined)S.v.ctype='( صفي )';if(S.v.cyear===undefined)S.v.cyear=HY;
if(S.v.sval===undefined)S.v.sval='الانتماء للوطن – التسامح – الوسطية – المرونة – الإنجاز – المبادرة – الانضباط – الإيجابية – النزاهة – التعاون';
if(S.v.endmsg===undefined)S.v.endmsg='نسأل الله لنا ولكم التوفيق والسداد';

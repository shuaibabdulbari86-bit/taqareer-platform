/* ============================================================
   js/state/06-state.js
   حالة المحرر S وتحميلها من localStorage
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* الإطار المؤقت لمعاينة معرض التصاميم — تقرؤه FR() مبكرًا، لذا يُعرَّف هنا */
var designPreviewFrame=null;
/* ---- state ---- */
var DEFAULT_FONT='Helvetica Neue W23 for SKY Reg';
var S={type:'خطة علاجية',autoDataDone:false,cvp:false,evp:true,g:'f',school:'',teacher:'',principal:'',url:'',bsm:false,sign:false,frame:'auto',acc:'auto',rad:'52',grad:true,font:DEFAULT_FONT,fs:'15',ts:'1',ui:{open:null,tab:'r'},at:null,vi:null,fi:{},fiManual:false,zh:null,slogo:false,vmv:true,logoSeeded:false,pn:false,endp:false,endStyle:'classic',tplopts:{},cnt:{},appr:false,x:{intro:false,rec:false,chal:false},v:{},l:{}};
try{var sv=JSON.parse(localStorage.getItem(KEY)||'null');if(sv)S=Object.assign(S,sv);}catch(e){}
try{var fontMigration=localStorage.getItem(KEY+'-font-default-v23');if(!fontMigration){S.font=DEFAULT_FONT;localStorage.setItem(KEY+'-font-default-v23','1')}}catch(e){}
try{var fsMigration=localStorage.getItem(KEY+'-font-size-default-v15');if(!fsMigration){S.fs='15';localStorage.setItem(KEY+'-font-size-default-v15','1')}}catch(e){}

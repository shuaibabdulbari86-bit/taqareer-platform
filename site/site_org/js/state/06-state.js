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
var S={type:'خطة علاجية',autoDataDone:false,cvp:false,evp:true,evidenceMode:'both',g:'f',school:'',teacher:'',principal:'',url:'',bsm:false,sign:false,frame:'auto',acc:'auto',rad:'52',grad:true,font:DEFAULT_FONT,fs:'17',ts:'1',ui:{open:null,tab:'r'},at:null,vi:null,fi:{},fiManual:false,zh:null,slogo:false,vmv:true,logoSeeded:false,pn:false,endp:false,endStyle:'classic',tplopts:{},cnt:{},appr:false,x:{intro:false,rec:false,chal:false},v:{},l:{}};
try{
  var savedEditorState=JSON.parse(localStorage.getItem(KEY)||'null');
  if(savedEditorState&&typeof savedEditorState==='object'&&!Array.isArray(savedEditorState)){
    ['school','teacher','principal','font','fs','ts','frame','acc','rad','grad'].forEach(function(k){if(Object.prototype.hasOwnProperty.call(savedEditorState,k))S[k]=savedEditorState[k]});
    if(savedEditorState.ui&&['r','a'].indexOf(savedEditorState.ui.tab)>-1)S.ui.tab=savedEditorState.ui.tab;
  }
}catch(e){}
if(['photos','qr','both'].indexOf(S.evidenceMode)<0)S.evidenceMode='both';
try{var fontMigration=localStorage.getItem(KEY+'-font-default-v23');if(!fontMigration){if(!S.font)S.font=DEFAULT_FONT;localStorage.setItem(KEY+'-font-default-v23','1')}}catch(e){}

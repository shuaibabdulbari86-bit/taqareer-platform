/* ============================================================
   js/ui/32-theme-and-look.js
   تطبيق المظهر والوضع الفاتح/الداكن
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function applyLook(){
  loadFont(S.font);
  var r=document.documentElement.style,p=PAL[FR()]||PAL.slate,o=tplOptMap(),acc=tplColor(o.accent)?o.accent:S.acc,a=acc!=='auto';
  var h=a?acc:p[0],c=a?'color-mix(in srgb,'+acc+' 32%,#fff)':p[1],i=a?'#111':p[2];
  r.setProperty('--hdr',h);r.setProperty('--cell',c);r.setProperty('--cink',i);
  r.setProperty('--bar',S.grad?(a?'linear-gradient(to right,'+acc+',color-mix(in srgb,'+acc+' 45%,#3DBB78))':'linear-gradient(to right,#2A7FC1,#3DBB78)'):h);
  var fs=['0.9','1','1.1'].indexOf(String(o.fontScale))>-1?Number(o.fontScale):1,ts=['0.9','1','1.1'].indexOf(String(o.titleScale))>-1?Number(o.titleScale):1;
  r.setProperty('--rad',S.rad+'px');r.setProperty('--fs',(Number(S.fs)*fs)+'px');r.setProperty('--ts',Number(S.ts)*ts);
  r.setProperty('--pf','"'+S.font+'","Dubai","Segoe UI",Tahoma,'+((FONTS.filter(function(f){return f[0]===S.font})[0]||[])[3]==='serif'?'serif':'sans-serif'));
}
function theme(t){document.documentElement.dataset.theme=t;var mt=$('#metaTheme');if(mt)mt.setAttribute('content',t==='dark'?'#0E141B':'#FBF8F0');try{localStorage.setItem(KEY+'-theme',t)}catch(e){}}
window.addEventListener('report-home:theme',function(e){if(e.detail&&['light','dark'].indexOf(e.detail.theme)>-1)theme(e.detail.theme)});
var th=null;try{th=localStorage.getItem(KEY+'-theme')}catch(e){}
theme(th||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));

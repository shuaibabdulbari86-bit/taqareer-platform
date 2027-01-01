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
  var labReport=!!(T[S.type]&&['lab-virtual','lab-weekly','lab-schedule','lab-setup'].indexOf(T[S.type].custom)>-1);
  /* Laboratory templates read their accent from --lab-acc. Keep this value
     scoped to the current template option/global accent and remove it when
     neither source is explicit, so a previous report cannot leak its color. */
  var labAcc=tplColor(o.accent)?o.accent:(S.acc!=='auto'&&tplColor(S.acc)?S.acc:null);
  if(labAcc)r.setProperty('--lab-acc',labAcc);else r.removeProperty('--lab-acc');
  /* Lab accent controls the artwork only; keep the shared text/table palette
     at its report default while a lab template is active. */
  var useGeneralAccent=a&&!labReport,h=useGeneralAccent?acc:p[0],c=useGeneralAccent?'color-mix(in srgb,'+acc+' 32%,#fff)':p[1],i=useGeneralAccent?'#111':p[2];
  r.setProperty('--hdr',h);r.setProperty('--cell',c);r.setProperty('--cink',i);
  r.setProperty('--bar',S.grad?(useGeneralAccent?'linear-gradient(to right,'+acc+',color-mix(in srgb,'+acc+' 45%,#3DBB78))':'linear-gradient(to right,#2A7FC1,#3DBB78)'):h);
  var fs=['0.9','1','1.1'].indexOf(String(o.fontScale))>-1?Number(o.fontScale):1,ts=['0.9','1','1.1'].indexOf(String(o.titleScale))>-1?Number(o.titleScale):1;
  r.setProperty('--rad',S.rad+'px');r.setProperty('--fs',(Number(S.fs)*fs)+'px');r.setProperty('--ts',Number(S.ts)*ts);
  /* Laboratory slides size their text from these two; 17px / 1 is the original design. */
  r.setProperty('--lab-fk',(Number(S.fs)||17)*fs/17);r.setProperty('--lab-tk',(Number(S.ts)||1)*ts);
  r.setProperty('--pf','"'+S.font+'","Dubai","Segoe UI",Tahoma,'+((FONTS.filter(function(f){return f[0]===S.font})[0]||[])[3]==='serif'?'serif':'sans-serif'));
}
function theme(t){document.documentElement.dataset.theme=t;var mt=$('#metaTheme');if(mt)mt.setAttribute('content',t==='dark'?'#0E141B':'#FBF8F0');try{localStorage.setItem(KEY+'-theme',t)}catch(e){}}
window.addEventListener('report-home:theme',function(e){if(e.detail&&['light','dark'].indexOf(e.detail.theme)>-1)theme(e.detail.theme)});
var th=null;try{th=localStorage.getItem(KEY+'-theme')}catch(e){}
theme(th||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));

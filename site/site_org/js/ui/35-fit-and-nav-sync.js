/* ============================================================
   js/ui/35-fit-and-nav-sync.js
   ملاءمة الورقة للشاشة ومزامنة أزرار التنقل
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function scl(){return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sc'))||1}
function fit(){if(window.pdfExportActive)return;var fixedLab=!!(T[S.type]&&['lab-virtual','lab-weekly','lab-schedule','lab-setup'].indexOf(T[S.type].custom)>-1),baseWidth=fixedLab?720:793.7,w=$('#vpw').clientWidth,sc=Math.max(.3,Math.min(1.2,(w-4)/baseWidth)),vp=$('#vp'),st=$('#stack');document.documentElement.style.setProperty('--sc',sc);vp.style.width=Math.round(baseWidth*sc)+'px';vp.style.height=Math.round(st.offsetHeight*sc)+'px'}
var fitRaf=0;function fitSoon(){cancelAnimationFrame(fitRaf);fitRaf=requestAnimationFrame(fit)}
if(window.ResizeObserver){var ro=new ResizeObserver(fitSoon);ro.observe($('#vpw'));ro.observe($('#stack'))}else window.addEventListener('resize',fit);
if(!S.ui||typeof S.ui!=='object')S.ui={open:null,tab:'r'};
S.ui.open=false;
function syncNav(r){var a=$('#nTabR'),b=$('#nTabA');if(!a)return;var o=!!S.ui.open,tt=$('#ptitle');if(tt)tt.textContent='تخصيص التقرير';if(o)FONTS.forEach(function(f){loadFont(f[0])});a.classList.toggle('on',o);a.setAttribute('aria-expanded',o)}

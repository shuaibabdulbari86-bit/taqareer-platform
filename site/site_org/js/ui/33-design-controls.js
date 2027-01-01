/* ============================================================
   js/ui/33-design-controls.js
   عناصر التصميم: الإطار واللون والخط والحجم، التصدير/الاستيراد
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var ui=$('#urlIn');ui.value=S.url;ui.addEventListener('input',function(){var next=ui.value;if(next!==S.url)invalidateQrImageForUrlChange();S.url=next;save();qr();prog()});
var qs=$('#qrStyle');if(qs){qs.value=String(S.qrStyle||1);qs.addEventListener('change',function(){S.qrStyle=qs.value;if(dqs)dqs.value=qs.value;save();qr();})}
var dqs=$('#dqQrStyle');if(dqs){dqs.value=String(S.qrStyle||1);dqs.addEventListener('change',function(){var n=Number(this.value);S.qrStyle=(n>=1&&n<=5&&Math.floor(n)===n)?String(n):'1';if(qs)qs.value=S.qrStyle;save();qr()})}
function bindChk(id,key,sub){var c=$('#'+id);c.checked=sub?S.x[key]:(TYPE_PAGE_OPTIONS[key]?tplOpt(key,S[key]):S[key]);c.addEventListener('change',function(){if(sub)S.x[key]=c.checked;else if(TYPE_PAGE_OPTIONS[key])tplSet(key,c.checked);else S[key]=c.checked;save();render()})}
bindChk('cvp','cvp');bindChk('evp','evp');bindChk('pn','pn');bindChk('endp','endp');bindChk('apprv','appr');bindChk('xi','intro',1);bindChk('xr','rec',1);bindChk('xc','chal',1);
var evidenceModeControl=$('#evidenceMode');evidenceModeControl.value=S.evidenceMode;evidenceModeControl.addEventListener('change',function(){S.evidenceMode=['photos','qr','both'].indexOf(this.value)>-1?this.value:'both';save();render()});
function fill(id,opts,val){var sl=$('#'+id);opts.forEach(function(o){var e=el('option',null,o[1]);e.value=o[0];sl.appendChild(e)});sl.value=val;return sl}
fill('frm',[['auto','القالب الافتراضي (جدول رسمي)'],['slate','رسمي داكن'],['teal','أخضر مزرق'],['festive','احتفالي ملوّن'],['geo','هندسي'],['soft','ناعم'],['nafs','أبيض (نافس)'],['tasks','قالب التوثيق'],['plc','قالب مجتمعات التعلم'],['form','استمارة رسمية'],['card','بطاقة النشاط']],S.frame).addEventListener('change',function(e){S.frame=e.target.value;save();render();toast('تغيّر شكل الإطار')});
$('#tplFrame').addEventListener('change',function(e){tplSet('frame',e.target.value);save();render()});
$('#tplAccent').addEventListener('change',function(e){tplSet('accent',e.target.value);save();render()});
$('#tplFontScale').addEventListener('change',function(e){tplSet('fontScale',e.target.value);save();render()});
$('#tplTitleScale').addEventListener('change',function(e){tplSet('titleScale',e.target.value);save();render()});
$('#tplReset').addEventListener('click',function(){var o=tplOptMap();['frame','accent','fontScale','titleScale'].forEach(function(k){delete o[k]});save();render();toast('أُعيد مظهر هذا النوع إلى الإعدادات الافتراضية')});
var ACCS=[['auto','تلقائي (ألوان الإطار الأصلية)'],['#323F52','رمادي أزرق'],['#0F6B54','أخضر'],['#1F4E79','أزرق'],['#6B2737','عنابي'],['#5B3A8E','بنفسجي'],['#B45309','كهرماني'],['#0E7490','فيروزي']];
var swb=$('#sw'),ac=$('#accc');
function swPaint(){swb.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.c===S.acc)})}
ACCS.forEach(function(o){var b=el('button');b.type='button';b.dataset.c=o[0];b.title=o[1];b.setAttribute('aria-label','لون الإطار: '+o[1]);if(o[0]==='auto')b.className='auto';else b.style.background=o[0];b.addEventListener('click',function(){S.acc=o[0];save();render();swPaint()});swb.appendChild(b)});
if(S.acc!=='auto'&&ACCS.every(function(o){return o[0]!==S.acc}))ac.value=S.acc;
ac.addEventListener('input',function(){S.acc=ac.value;save();applyLook();if(typeof labAccentSchedule==='function')labAccentSchedule($('#stack'));swPaint();syncTypeControls()});
swPaint();
fill('rad',[['0','حاد'],['20','خفيف'],['36','متوسط'],['52','كبير'],['76','كبير جدًا']],S.rad).addEventListener('change',function(e){S.rad=e.target.value;save();applyLook()});
var fgd=$('#fonts');
{var fdet=fgd.closest('details');if(fdet)fdet.addEventListener('toggle',function(){if(fdet.open)FONTS.forEach(function(f){loadFont(f[0])})})}
if(!FONTS.some(function(f){return f[0]===S.font}))S.font=DEFAULT_FONT;
FONTS.forEach(function(f){var b=el('button');b.type='button';b.setAttribute('aria-pressed',f[0]===S.font);
  var n=el('b',null,'أبجد هوز ١٢٣');n.style.fontFamily='"'+f[0]+'",Tahoma,'+(f[3]==='serif'?'serif':'sans-serif');n.style.fontSize='18px';n.style.fontWeight='500';
  b.appendChild(n);b.appendChild(el('span','fn',f[1]));b.appendChild(el('small',null,f[2]));
  b.addEventListener('click',function(){S.font=f[0];save();applyLook();schedule();fgd.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)})});fgd.appendChild(b)});
fill('fs',[['13','13 صغير جدًا'],['14','14'],['15','15 صغير'],['16','16'],['17','17 متوسط'],['18','18'],['19','19 كبير'],['20','20'],['22','22 كبير جدًا'],['24','24 ضخم']],S.fs).addEventListener('change',function(e){S.fs=e.target.value;save();applyLook();schedule()});
fill('ts',[['0.8','صغيرة جدًا'],['0.9','صغيرة'],['1','متوسطة'],['1.15','كبيرة'],['1.3','كبيرة جدًا']],S.ts).addEventListener('change',function(e){S.ts=e.target.value;save();applyLook();schedule()});
fill('endsty',[['classic','كلاسيكي زخرفي'],['modern','حديث'],['minimal','بسيط']],tplOpt('endStyle',S.endStyle)).addEventListener('change',function(e){tplSet('endStyle',e.target.value);save();render()});
bindChk('grad','grad');
$('#pv').addEventListener('click',function(){var on=document.body.classList.toggle('pv');schedule();toast(on?'وضع المعاينة: كما سيُطبع':'عودة إلى وضع التحرير')});
window.addEventListener('beforeprint',function(){
  clearTimeout(tm);
  if(!paginationPending){renumber();return}
  var wasPv=document.body.classList.contains('pv');
  if(!wasPv)document.body.classList.add('pv');
  try{paginate('c');paginate('e');renumber();paginationPending=false}
  finally{if(!wasPv)document.body.classList.remove('pv')}
});
$('#exp').addEventListener('click',function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='report-'+Date.now()+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},1000)});
$('#imp').addEventListener('click',function(){$('#impf').click()});
$('#impf').addEventListener('change',function(e){var f=e.target.files[0];e.target.value='';if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);if(!d||typeof d!=='object'||Array.isArray(d)||!T[d.type])throw 0;var allowedF=FONTS.map(function(x){return x[0]}),safeCol=/^(auto|#[0-9a-f]{3,8})$/i;advanceAiReportEpoch();S.type=d.type;S.g=d.g==='m'?'m':'f';S.school=String(d.school||'').slice(0,200);S.teacher=String(d.teacher||'').slice(0,200);S.principal=String(d.principal||'').slice(0,200);S.url=safe(d.url||'');S.qrStyle=String(d.qrStyle||1);S.cvp=!!d.cvp;S.evp=d.evp!==false;S.evidenceMode=['photos','qr','both'].indexOf(d.evidenceMode)>-1?d.evidenceMode:'both';S.bsm=!!d.bsm;S.sign=!!d.sign;S.pn=!!d.pn;S.endp=!!d.endp;S.grad=d.grad!==false;S.slogo=!!d.slogo;S.vmv=d.vmv!==false;S.appr=!!d.appr;S.frame=(typeof d.frame==='string'&&(d.frame==='auto'||PAL[d.frame]))?d.frame:'auto';S.acc=safeCol.test(String(d.acc||''))?d.acc:'auto';S.font=allowedF.indexOf(d.font)>-1?d.font:DEFAULT_FONT;S.rad=String(Math.max(0,Math.min(80,Number(d.rad)||52)));S.fs=String(Math.max(12,Math.min(28,Number(d.fs)||17)));S.ts=String(Math.max(0.7,Math.min(1.5,Number(d.ts)||1)));S.endStyle=['classic','modern','minimal'].indexOf(d.endStyle)>-1?d.endStyle:'classic';S.v=(d.v&&typeof d.v==='object'&&!Array.isArray(d.v))?d.v:{};S.l=(d.l&&typeof d.l==='object'&&!Array.isArray(d.l))?d.l:{};S.x=Object.assign({intro:false,rec:false,chal:false},(d.x&&typeof d.x==='object'&&!Array.isArray(d.x))?d.x:{});S.at=Array.isArray(d.at)?d.at:null;S.vi=Array.isArray(d.vi)?d.vi:null;S.tb=(d.tb&&typeof d.tb==='object'&&!Array.isArray(d.tb))?d.tb:{};S.cf=(d.cf&&typeof d.cf==='object'&&!Array.isArray(d.cf))?d.cf:{};S.fo=(d.fo&&typeof d.fo==='object'&&!Array.isArray(d.fo))?d.fo:{};S.tplopts=(d.tplopts&&typeof d.tplopts==='object'&&!Array.isArray(d.tplopts))?d.tplopts:{};S.ht=(d.ht&&typeof d.ht==='object'&&!Array.isArray(d.ht))?d.ht:{};syncControls();applyLook();save();render();toast('تم استيراد النسخة بنجاح')}catch(err){toast('الملف غير صالح')}};r.readAsText(f)});
applyLook();

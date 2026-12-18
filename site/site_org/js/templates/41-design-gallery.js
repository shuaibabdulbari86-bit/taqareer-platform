/* ============================================================
   js/templates/41-design-gallery.js
   معرض التصاميم الجاهزة ومعاينتها
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var DESIGN_NAMES={auto:'تلقائي حسب نوع التقرير',slate:'رسمي أزرق',teal:'تركوازي',festive:'احتفالي',geo:'هندسي',soft:'هادئ',nafs:'نافس',tasks:'مهام وإنجاز',plc:'تنفيذ وتوثيق',form:'نموذج رسمي',card:'بطاقة تقرير',program:'تنفيذ برنامج'};
function resolvedDesignFrame(){return pendingDesign==='auto'?(DEF_FRAME[pendingTemplate]||'slate'):pendingDesign}
function renderDesignGallery(){
  var grid=$('#dgFrameGrid');if(!grid)return;grid.innerHTML='';
  Object.keys(PAL).forEach(function(key){
    var b=el('button','dg-frame-option'+(resolvedDesignFrame()===key?' on':''));b.type='button';b.dataset.frame=key;b.setAttribute('aria-pressed',resolvedDesignFrame()===key?'true':'false');
    var thumb=el('span','dg-frame-thumb');thumb.style.setProperty('--dg-accent',pendingAccent||(PAL[key]||PAL.slate)[0]);
    var label=el('small','',DESIGN_NAMES[key]||key);b.appendChild(thumb);b.appendChild(label);
    b.addEventListener('click',function(){pendingDesign=key;pendingAccent=(PAL[key]||PAL.slate)[0];updateTplPreview();renderDesignGallery()});grid.appendChild(b);
  });
  var a=$('#dgAccent');if(a)a.value=pendingAccent||((PAL[resolvedDesignFrame()]||PAL.slate)[0]);
  var srcTab=$('#dgTabSource');if(srcTab)srcTab.disabled=!pendingDesignPreview;
  if(!pendingDesignPreview&&$('#dgTabSource').classList.contains('on'))setDesignPreviewTab('live');
  renderDesignPreview();
}
function renderDesignPreview(){
  var src=$('#dgSourceImage'),empty=$('#dgNoSource'),stage=$('#dgSourceStage'),live=$('#dgLiveStage'),caption=$('#dgPreviewCaption');
  var has=!!(pendingDesignPreview&&src);
  if(src){src.hidden=!has;if(has&&src.src!==pendingDesignPreview)src.src=pendingDesignPreview;}
  if(empty)empty.hidden=has;
  if(caption)caption.textContent=$('#dgTabLive').classList.contains('on')?'معاينة الإطار واللون كما سيطبّقان في صفحة العمل':(has?'صورة القالب الأصلي من الصفحة الرئيسية':'معاينة الصفحة كما ستظهر في المحرر');
  var liveFrame=resolvedDesignFrame(),accent=pendingAccent||(PAL[liveFrame]||PAL.slate)[0];
  var sample=el('div','dg-sample-content');sample.innerHTML='<div class="dg-sample-title">'+(T[pendingTemplate]&&T[pendingTemplate].title||pendingTemplate)+'</div><div class="dg-sample-row"><b>الهدف</b><i></i></div><div class="dg-sample-row"><b>التنفيذ</b><i></i></div><div class="dg-sample-box"><b>ملخص التقرير</b><span></span><span></span><span></span></div><div class="dg-sample-box"><b>الشواهد والتوصيات</b><span></span><span></span></div>';
  var paper;
  designPreviewFrame=liveFrame;try{paper=frame('design-gallery-paper',sample,1,'preview')}finally{designPreviewFrame=null}
  if(paper){paper.removeAttribute('id');paper.style.setProperty('--hdr',accent);paper.style.setProperty('--bar','linear-gradient(100deg,'+accent+',color-mix(in srgb,'+accent+' 52%,#D9B95C))');paper.style.setProperty('--cell','color-mix(in srgb,'+accent+' 18%,#fff)');paper.style.setProperty('--cink','#18362F');paper.style.setProperty('--rad','18px');}
  if(live){live.replaceChildren(paper);var scale=Math.min((live.clientWidth-22)/793.7,(live.clientHeight-18)/1121.3);if(!Number.isFinite(scale)||scale<=0)scale=.38;paper.style.transform='scale('+scale+')';live.style.setProperty('--hdr',accent);live.style.setProperty('--bar','linear-gradient(100deg,'+accent+',color-mix(in srgb,'+accent+' 52%,#D9B95C))');}
}
function openDesignGallery(){
  var dlg=$('#dlgDesignGallery');if(!dlg)return;
  designOpenSnapshot={frame:pendingDesign,accent:pendingAccent,preview:pendingDesignPreview};
  renderDesignGallery();setDesignPreviewTab(pendingDesignPreview?'source':'live');dlg.showModal();requestAnimationFrame(renderDesignPreview);
}
function closeDesignGallery(keep){
  var dlg=$('#dlgDesignGallery');if(!keep&&designOpenSnapshot){pendingDesign=designOpenSnapshot.frame;pendingAccent=designOpenSnapshot.accent;pendingDesignPreview=designOpenSnapshot.preview;updateTplPreview();}
  designOpenSnapshot=null;if(dlg&&dlg.open)dlg.close();renderDesignGallery();
}
$('#tplOpenDesign').addEventListener('click',openDesignGallery);
$('#dgClose').addEventListener('click',function(){closeDesignGallery(false)});$('#dgBack').addEventListener('click',function(){closeDesignGallery(false)});$('#dgDone').addEventListener('click',function(){closeDesignGallery(true);updateTplPreview()});
$('#dgAccent').addEventListener('input',function(){pendingAccent=this.value;var v=$('#dgColorValue');if(v)v.textContent=this.value.toUpperCase();updateTplPreview();renderDesignGallery()});
$('#dgSwatches').innerHTML=['#0E8A7F','#1F4D3A','#0E7490','#6B2737','#B8923A','#323F52'].map(function(c){return '<button type="button" class="dg-swatch" data-color="'+c+'" style="background:'+c+'" aria-label="لون '+c+'"></button>'}).join('');
$('#dgSwatches').addEventListener('click',function(e){var b=e.target.closest('.dg-swatch');if(!b)return;pendingAccent=b.dataset.color;$('#dgAccent').value=pendingAccent;$('#dgColorValue').textContent=pendingAccent.toUpperCase();updateTplPreview();renderDesignGallery()});
function setDesignPreviewTab(which){if(which==='source'&&!pendingDesignPreview)which='live';var src=which==='source'&&!!pendingDesignPreview;$('#dgSourceStage').hidden=which==='live';$('#dgLiveStage').hidden=which!=='live';$('#dgTabSource').classList.toggle('on',which==='source');$('#dgTabSource').setAttribute('aria-selected',which==='source'?'true':'false');$('#dgTabLive').classList.toggle('on',which==='live');$('#dgTabLive').setAttribute('aria-selected',which==='live'?'true':'false');$('#dgPreviewCaption').textContent=which==='source'&&src?'القالب الأصلي المختار من الصفحة الرئيسية':'معاينة الإطار واللون كما سيطبّقان في صفحة العمل';if(which==='live')requestAnimationFrame(renderDesignPreview)}
$('#dgTabSource').addEventListener('click',function(){setDesignPreviewTab('source')});$('#dgTabLive').addEventListener('click',function(){setDesignPreviewTab('live')});
$('#dlgDesignGallery').addEventListener('close',function(){if(designOpenSnapshot)closeDesignGallery(false)});
window.addEventListener('resize',function(){if($('#dlgDesignGallery').open&& !$('#dgLiveStage').hidden)renderDesignPreview()});

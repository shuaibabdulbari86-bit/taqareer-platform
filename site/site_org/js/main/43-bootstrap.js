/* ============================================================
   js/main/43-bootstrap.js
   التشغيل الأولي: تعريف window.REPORTS_EDITOR ثم أول رسم للتقرير وتحميل الصور المحفوظة
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

window.REPORTS_EDITOR={get S(){return S},T:T,EXTRA:EXTRA,xsecs:xsecs,foItems:foItems,get:get,set:set,L:L,pick:pick,pool:pool,remoteFill:remoteFill,aiBusy:function(){return aiBusy},fillAll:fillAll,resetTypeData:resetTypeData,fillTypeDefaults:fillTypeDefaults,save:save,render:render,toast:toast,todayStr:function(c){return window.todayStr(c)},applyPreset:applyPreset,openTplDlg:openTplDlg,syncTypeLabels:syncTypeLabels,setPanel0:setPanel0,AT:AT,VI:VI,TB:TB,RT:RT,prog:prog,STRAT_PRESETS:STRAT_PRESETS,DAY_PRESETS:DAY_PRESETS};


document.addEventListener('report-template-preselect',function(e){
  console.info('[PRO BAG DEBUG] report-template-preselect received: success',{typeId:(e.detail&&e.detail.typeId)||'',hasName:!!(e.detail&&String(e.detail.name||'').trim())});
  var d=e.detail||{},name=String(d.name||'').trim(),base=name.replace(/\s*[·•].*$/,'').trim();
  var aliases={'التقرير الفصلي للتوجيه الطلابي':'الإرشاد الطلابي','التقرير الفصلي للإرشاد الطلابي':'الإرشاد الطلابي'};
  var key=aliases[base]||base;
  if(d.readyDesign){
    pendingReadyDesign=true;pendingDesignPreview=typeof d.previewSrc==='string'&&d.previewSrc.indexOf('data:image/')===0?d.previewSrc:null;
    pendingAccent=null;pendingDesign='auto';
    var designs={'نافس':{type:'نافس',frame:'nafs'},'تحليل نتائج الاختبارات':{type:'تحليل نتائج الاختبارات',frame:'plc'},'تقرير تدريب':{type:'تدريب',frame:'plc'},'خطة علاجية وإثرائية':{type:'خطة علاجية وإثرائية',frame:'plc'},'احتفال':{type:'احتفال',frame:'festive'},'التقرير الفصلي للتوجيه الطلابي':{type:'الإرشاد الطلابي',frame:'plc'},'تنفيذ برنامج':{type:'برنامج',frame:'program'}};
    var preset=designs[base]||designs[name];
    if(preset){key=preset.type;pendingDesign=preset.frame;pendingAccent=(PAL[preset.frame]||PAL.slate)[0];}
    if(/عنابي/.test(name))pendingAccent='#6B2737';else if(/تيل/.test(name))pendingAccent='#0E7490';
  }else{
    pendingReadyDesign=false;pendingDesignPreview=null;pendingDesign=null;pendingAccent=null;
  }
  var idMatch=Object.keys(T).filter(function(k){return T[k]&&T[k].id===d.typeId})[0]||'';
  var exact=T[key]?key:Object.keys(T).filter(function(k){return k.toLowerCase()===key.toLowerCase()})[0];
  console.info('[PRO BAG DEBUG] T lookup: '+(exact?'success':'failure'),{typeId:d.typeId||'',nameKeyMatched:!!exact,idMatchFound:!!idMatch,idMatchesNameKey:!!(exact&&idMatch===exact)});
  if(exact){pendingTemplate=exact;if(!pendingDesign||!d.readyDesign)pendingDesign=frameForTemplate(exact);if(!d.readyDesign)pendingAccent=accentForTemplate(exact);openGrp=(TPL_META[exact]||[])[0]||null;tplCat='all';console.info('[PRO BAG DEBUG] home preselect applyTemplateImmediately: not called; existing path calls confirmTemplateSelection',{templateFound:true});try{confirmTemplateSelection();console.info('[PRO BAG DEBUG] home preselect confirmTemplateSelection: success')}catch(error){console.error('[PRO BAG DEBUG] home preselect confirmTemplateSelection: exception',error);throw error}return;}
  if(name){try{openTplDlg(false);var search=$('#tplSearch');search.value=base||name;renderTplDlg(search.value);console.info('[PRO BAG DEBUG] unmatched preselect fallback dialog: opened')}catch(error){console.error('[PRO BAG DEBUG] unmatched preselect fallback dialog: exception',error);throw error}}
});

var homeIntentParams=new URLSearchParams(window.location.search);
var homeIntentName=homeIntentParams.get('reportName');
if(homeIntentName){
  var homeIntentId=homeIntentParams.get('reportTypeId')||'';
  var isPlanChoice=homeIntentId==='remedial-enrichment-plan'||homeIntentName.trim()==='خطة علاجية/اثرائية';
  window.REPORT_HOME_INTENT={name:homeIntentName,typeId:homeIntentId,plan:isPlanChoice};
  if(!isPlanChoice)document.dispatchEvent(new CustomEvent('report-template-preselect',{detail:{name:homeIntentName,typeId:homeIntentId}}));
}

/* Segmented Control لنوع المدرسة (بنات / بنين) */
$('#genderSeg').addEventListener('click',function(e){
  var b=e.target.closest('button[data-g]');if(!b)return;
  S.g=b.dataset.g;$('#gender').value=S.g;syncTypeLabels();save();render();
});


/* ضبط role="switch" لكل مفاتيح التبديل في لوحة التخصيص */
document.querySelectorAll('#panel input[type="checkbox"]').forEach(function(c){c.setAttribute('role','switch')});
syncTypeLabels();

fillTypeDefaults();
resetHistoryForFreshDraft();
save();
setPanel();
render();fit();
Promise.all([dbGet('emblem'),dbGet('schoollogo')]).then(function(files){
  var em=files[0],sl0=files[1];
  if(em)EM=URL.createObjectURL(em);
  if(sl0)SL=URL.createObjectURL(sl0);
  if(em||sl0)render();
});

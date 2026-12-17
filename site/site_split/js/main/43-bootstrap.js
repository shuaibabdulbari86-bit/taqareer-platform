/* ============================================================
   js/main/43-bootstrap.js
   التشغيل الأولي: تعريف window.REPORTS_EDITOR ثم أول رسم للتقرير وتحميل الصور المحفوظة
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

window.REPORTS_EDITOR={get S(){return S},T:T,EXTRA:EXTRA,xsecs:xsecs,foItems:foItems,get:get,set:set,L:L,pick:pick,pool:pool,remoteFill:remoteFill,aiBusy:function(){return aiBusy},fillAll:fillAll,resetTypeData:resetTypeData,fillTypeDefaults:fillTypeDefaults,save:save,render:render,toast:toast,todayStr:function(c){return window.todayStr(c)},applyPreset:applyPreset,openTplDlg:openTplDlg,syncTypeLabels:syncTypeLabels,setPanel0:setPanel0,AT:AT,VI:VI,TB:TB,RT:RT,prog:prog,STRAT_PRESETS:STRAT_PRESETS,DAY_PRESETS:DAY_PRESETS};


document.addEventListener('report-template-preselect',function(e){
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
  var exact=T[key]?key:Object.keys(T).filter(function(k){return k.toLowerCase()===key.toLowerCase()})[0];
  if(exact){pendingTemplate=exact;if(!pendingDesign||!d.readyDesign)pendingDesign=frameForTemplate(exact);if(!d.readyDesign)pendingAccent=accentForTemplate(exact);openGrp=(TPL_META[exact]||[])[0]||null;tplCat='all';confirmTemplateSelection();return;}
  if(name){openTplDlg(false);var search=$('#tplSearch');search.value=base||name;renderTplDlg(search.value);}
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

if(!S.autoDataDone){
  fillTypeDefaults();
  save();
}
setPanel();
render();fit();
dbAll().then(function(list){
  var ph=list.filter(function(x){return /^p/.test(x[0])}).sort(function(a,b){return a[0]<b[0]?-1:1}),em=list.filter(function(x){return x[0]==='emblem'})[0];
  ph.forEach(function(x){PK.push(x[0]);PB.push(x[1]);P.push(URL.createObjectURL(x[1]))});
  var sl0=list.filter(function(x){return x[0]==='schoollogo'})[0];
  if(em)EM=URL.createObjectURL(em[1]);
  if(sl0)SL=URL.createObjectURL(sl0[1]);
  if(ph.length||em||sl0)render();
  var qr0=list.filter(function(x){return x[0]==='qrimg'})[0];
  if(qr0){QR_IMG=URL.createObjectURL(qr0[1]);qr()}
  else if(S.qrImg){fetch(S.qrImg).then(function(r){return r.blob()}).then(function(b){return dbSet('qrimg',b).then(function(){QR_IMG=URL.createObjectURL(b);delete S.qrImg;save();qr()})}).catch(function(){})}
});

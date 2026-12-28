/* ============================================================
   js/templates/40-template-picker.js
   نافذة اختيار نوع التقرير وبحثها وأوامر ⌘K
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function syncTypeLabels(){
  var tl=$('#typeLbl'),fl=$('#ftypeLbl');
  if(tl)tl.textContent=S.type;
  if(fl)fl.textContent=S.type;
  var hintType=$('#customHintType');if(hintType)hintType.textContent=S.type;
  var gs=$('#genderSeg');
  if(gs)gs.querySelectorAll('button').forEach(function(b){var on=b.dataset.g===S.g;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
}
function tplCommands(){
  return [
    {label:'حفظ التقرير PDF',icon:'i-dl',run:function(){$('#dlgTpl').close();savePdfDirect(false)}},
    {label:'تعبئة تلقائية ذكية',icon:'i-spark',run:function(){$('#dlgTpl').close();autoAsk($('#fill'))}},
    {label:'تقاريري المحفوظة',icon:'i-lib',run:function(){$('#dlgTpl').close();libRender();$('#dlgLib').showModal()}},
    {label:'إضافة شواهد',icon:'i-img',run:function(){$('#dlgTpl').close();qrOpen()}},
    {label:'معاينة الطباعة',icon:'i-eye',run:function(){$('#dlgTpl').close();$('#pv').click()}},
  ];
}
function renderTplBar(){
  var bar=$('#tplBar');if(!bar)return;bar.innerHTML='';
  var allN=Object.keys(T).length;
  var bagN=0,bagAdditionalN=0;
  (window.PROFESSIONAL_BAGS||[]).forEach(function(bag){
    (bag.groups||[]).forEach(function(group){
      (group.reports||[]).forEach(function(report){bagN++;if(!T[report])bagAdditionalN++});
    });
  });
  var items=[['all','الكل',allN+bagAdditionalN],['professional-bags','الحقائب المهنية',bagN]].concat(TPL_CATS.map(function(c){
    var gids=TPL_GROUPS.filter(function(g){return g.cat===c}).map(function(g){return g.id});
    var n=Object.keys(T).filter(function(k){return gids.indexOf((TPL_META[k]||[''])[0])>-1}).length;
    return [c,c,n];
  }));
  items.forEach(function(it){
    var on=tplCat===it[0],b=el('button','tplcat'+(on?' on':''));b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',on);
    b.appendChild(document.createTextNode(it[1]+' '));b.appendChild(el('span','',String(it[2])));
    b.addEventListener('click',function(){tplCat=it[0];renderTplBar();renderTplDlg($('#tplSearch').value)});
    bar.appendChild(b);
  });
}
function frameForTemplate(k){var o=S.tplopts&&S.tplopts[k];return o&&o.frame?o.frame:(S.frame||'auto')}
function accentForTemplate(k){var o=S.tplopts&&S.tplopts[k];return o&&tplColor(o.accent)?o.accent:null}
function updateTplPreview(){
  var k=pendingTemplate||S.type,meta=TPL_META[k]||[],sel=$('#tplDesignSelect');
  var title=$('#tplPreviewTitle'),desc=$('#tplPreviewMeta'),accent=$('#tplPreviewAccent');
  if(title)title.textContent=k;
  if(desc)desc.textContent=meta[1]||'قالب تقرير مدرسي';
  if(sel&&pendingDesign&&[...sel.options].some(function(o){return o.value===pendingDesign}))sel.value=pendingDesign;
  var p=pendingDesign==='auto'?(DEF_FRAME[k]||'slate'):pendingDesign;
  var col=pendingAccent||(PAL[p]||PAL.slate)[0];
  if(accent)accent.style.backgroundColor=col;
  var paper=$('#tplPreviewPaper');if(paper)paper.dataset.frame=p;
  var open=$('#tplOpenDesign'),swatch=$('#tplDesignSwatch');if(open)open.setAttribute('aria-label','معاينة وتغيير التصميم الحالي: '+(DESIGN_NAMES[p]||'تلقائي'));
  if(swatch)swatch.style.backgroundColor=pendingAccent||(PAL[p]||PAL.slate)[0];
  var metaLabel=$('#tplPreviewMeta');if(metaLabel)metaLabel.textContent=(DESIGN_NAMES[p]||'إطار تلقائي')+' · '+(pendingReadyDesign?'تصميم جاهز من الصفحة الرئيسية':'يمكن تعديل اللون والإطار');
}
function selectTemplate(k){
  if(!T[k])return;
  pendingTemplate=k;
  if(!pendingReadyDesign){pendingDesign=frameForTemplate(k);pendingAccent=accentForTemplate(k)}
  var meta=TPL_META[k]||[];if(tplCat==='all')openGrp=meta[0]||null;
  renderTplBar();renderTplDlg($('#tplSearch').value);updateTplPreview();renderDesignGallery();
}
function applyTemplateImmediately(k){
  if(!T[k]){console.error('[PRO BAG DEBUG] applyTemplateImmediately: failure (T key missing)',{key:k});return false;}
  console.info('[PRO BAG DEBUG] applyTemplateImmediately: success (T key found)',{key:k});
  pendingTemplate=k;pendingReadyDesign=false;pendingDesignPreview=null;
  pendingDesign=frameForTemplate(k);pendingAccent=accentForTemplate(k);
  try{confirmTemplateSelection();console.info('[PRO BAG DEBUG] applyTemplateImmediately editor transition: success',{selected: S.type===k});return true}
  catch(error){console.error('[PRO BAG DEBUG] applyTemplateImmediately editor transition: exception',error);throw error}
}
function confirmTemplateSelection(){
  var k=pendingTemplate||S.type,changed=S.type!==k,oldFrame=frameForTemplate(k),ready=pendingReadyDesign;
  if(changed){resetEvidenceForNewReport();S.type=k;resetTypeData(k,true);fillTypeDefaults();$('#type').value=k;if($('#ftype'))$('#ftype').value=k;addRecent(k)}
  if(pendingDesign&&(ready||pendingDesign!==(oldFrame||'auto')))tplSet('frame',pendingDesign);
  if(pendingAccent&&tplColor(pendingAccent))tplSet('accent',pendingAccent);
  save();render();syncTypeLabels();fRefresh();
  $('#tplSearch').value='';$('#dlgTpl').close();
  if(ready)toast('تم تطبيق إطار ولون التصميم المختار على التقرير');else if(changed)toast('تم اختيار قالب «'+k+'»');else if(pendingDesign!==oldFrame||pendingAccent)toast('تم تحديث تصميم القالب');
  pendingReadyDesign=false;pendingDesignPreview=null;showCustomizationHint();
}
function openPlanTypeDialog(keys){
  var dlg=$('#dlgPlanType');
  if(!dlg){dlg=document.createElement('dialog');dlg.id='dlgPlanType';dlg.className='tpldlg';dlg.setAttribute('aria-labelledby','planTypeTitle');dlg.innerHTML='<div class="tplhead"><div class="phead-t"><span class="phead-ic"><svg class="i"><use href="#i-check"/></svg></span><h2 id="planTypeTitle" class="tpltitle">خطة علاجية/اثرائية</h2></div><button type="button" class="pclose" aria-label="إغلاق">×</button></div><p style="padding:0 16px;color:var(--soft)">اختر نوع التقرير الذي تريد إنشاءه</p><div class="tplbody" style="flex:none"></div>';dlg.querySelector('.pclose').addEventListener('click',function(){dlg.close()});dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});document.body.appendChild(dlg)}
  var body=dlg.querySelector('.tplbody');body.innerHTML='';var grid=el('div','tplcards');keys.forEach(function(k){var m=TPL_META[k]||[],b=el('button','tplcard');b.type='button';var ic=el('span','tico');ic.innerHTML='<svg class="i"><use href="#'+(m[2]||'i-doc')+'"/></svg>';var info=el('span','tinfo');info.appendChild(el('b','',k));if(m[1])info.appendChild(el('small','',m[1]));b.appendChild(ic);b.appendChild(info);b.addEventListener('click',function(){dlg.close();applyTemplateImmediately(k)});grid.appendChild(b)});body.appendChild(grid);dlg.showModal();
}
window.openPlanTypeDialog=openPlanTypeDialog;
function renderTplDlg(q){
  q=(q||'').trim().toLowerCase();
  var body=$('#tplBody');body.innerHTML='';
  var total=0;

  /* 1. شريط الأخيرة (يظهر فقط بدون بحث وتصنيف الكل) */
  if(!q&&tplCat==='all'){
    var rec=getRecent();
    if(rec.length){
      var rg=el('div','tplgrp'),rh=el('h3','','الأخيرة'),rw=el('div','tplrec');
      rg.appendChild(rh);
      rec.forEach(function(rk){var rb=el('button','',rk);rb.type='button';rb.addEventListener('click',function(){selectTemplate(rk)});rw.appendChild(rb)});
      rg.appendChild(rw);body.appendChild(rg);
    }
  }

  /* 2. البحث الذكي داخل الاستراتيجيات والمناسبات الجاهزة + الإجراءات السريعة (عند البحث فقط لعدم تزاحم القائمة) */
  if(q){
    var pm=[];
    Object.keys(STRAT_PRESETS).forEach(function(sk){if(sk.toLowerCase().indexOf(q)>-1)pm.push({kind:'strat',key:sk,sub:'تعبئة فورية لقالب تنفيذ استراتيجية'})});
    Object.keys(DAY_PRESETS).forEach(function(dk){if(dk.toLowerCase().indexOf(q)>-1)pm.push({kind:'day',key:dk,sub:'تعبئة فورية لقالب يوم عالمي / مناسبة'})});
    if(pm.length){
      total+=pm.length;
      var pg=el('div','tplgrp'),ph=el('h3','','نماذج جاهزة للتعبئة الفورية');ph.appendChild(el('span','',String(pm.length)));pg.appendChild(ph);
      var pgrid=el('div','tplcards');
      pm.forEach(function(p){
        var pc=el('button','tplcard');pc.type='button';
        var ic=el('span','tico');ic.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-spark"/></svg>';
        var info=el('span','tinfo');info.appendChild(el('b','',p.key));info.appendChild(el('small','',p.sub));
        pc.appendChild(ic);pc.appendChild(info);
        pc.addEventListener('click',function(){$('#dlgTpl').close();applyPreset(p.kind,p.key)});
        pgrid.appendChild(pc);
      });
      pg.appendChild(pgrid);body.appendChild(pg);
    }
    var cmds=tplCommands().filter(function(c){return c.label.toLowerCase().indexOf(q)>-1});
    if(cmds.length){
      total+=cmds.length;
      var cg=el('div','tplgrp'),ch=el('h3','','إجراءات سريعة'),cw=el('div','tplcmds');
      cg.appendChild(ch);
      cmds.forEach(function(c){
        var b=el('button','tplcmd');b.type='button';
        b.innerHTML='<svg class="i" aria-hidden="true"><use href="#'+c.icon+'"/></svg><span></span>';
        b.querySelector('span').textContent=c.label;
        b.addEventListener('click',c.run);cw.appendChild(b);
      });
      cg.appendChild(cw);body.appendChild(cg);
    }
  }

  /* 3. المجموعات المنسدلة (Disclosure Accordion) */
  var list=el('div','tacc-list');
  TPL_GROUPS.forEach(function(grp){
    if(!q&&tplCat!=='all'&&tplCat!=='professional-bags'&&grp.cat!==tplCat)return;
    var keys=Object.keys(T).filter(function(k){
      var m=TPL_META[k]||['أخرى','','i-doc'];
      if(m[0]!==grp.id)return false;
      if(!q)return true;
      return k.toLowerCase().indexOf(q)>-1||m[1].toLowerCase().indexOf(q)>-1||grp.id.toLowerCase().indexOf(q)>-1;
    });
    if(!keys.length)return;
    total+=keys.length;
    var hasCur=keys.indexOf(pendingTemplate)>-1;
    var isOpen=grp.id==='الخطط الدراسية'?false:(!!q||(tplCat!=='all')||(openGrp===grp.id));
    var acc=el('div','tacc'+(isOpen?' open':'')+(hasCur?' has-cur':''));
    var hd=el('button','tacc-hd');hd.type='button';hd.setAttribute('aria-expanded',isOpen);
    var ic=el('span','tacc-ic');ic.innerHTML='<svg class="i" aria-hidden="true"><use href="#'+grp.icon+'"/></svg>';
    var txt=el('span','tacc-txt'),b=el('b','',grp.title||grp.id);
    b.appendChild(el('span','tacc-cnt',String(keys.length)));
    txt.appendChild(b);txt.appendChild(el('small','',grp.sub));
    var chv=el('span');chv.innerHTML='<svg class="i tacc-chv" aria-hidden="true"><use href="#i-chv"/></svg>';
    hd.appendChild(ic);hd.appendChild(txt);hd.appendChild(chv.firstChild);
    hd.addEventListener('click',function(){
      if(grp.id==='الخطط الدراسية'){openPlanTypeDialog(['خطة علاجية','خطة إثرائية','خطة علاجية وإثرائية'].filter(function(k){return !!T[k]}));return}
      var nowOpen=!acc.classList.contains('open');
      if(!q&&tplCat==='all'){
        list.querySelectorAll('.tacc.open').forEach(function(o){o.classList.remove('open');var hb=o.querySelector('.tacc-hd');if(hb)hb.setAttribute('aria-expanded','false')});
        openGrp=nowOpen?grp.id:null;
      }
      acc.classList.toggle('open',nowOpen);hd.setAttribute('aria-expanded',nowOpen);
    });
    acc.appendChild(hd);
    var bd=el('div','tacc-bd');
    keys.forEach(function(k){
      var m=TPL_META[k]||['أخرى','','i-doc'],on=k===pendingTemplate;
      var it=el('button','tacc-it'+(on?' on':''));it.type='button';it.setAttribute('aria-pressed',on);
      var t=el('span','tacc-it-t'),tb=el('b','',k);
      if(m[3])tb.appendChild(el('span','tbadge',m[3]));
      t.appendChild(tb);if(m[1])t.appendChild(el('small','',m[1]));
      it.appendChild(t);if(on)it.appendChild(el('span','tchk','✓'));
      it.addEventListener('click',function(){selectTemplate(k)});
      bd.appendChild(it);
    });
    acc.appendChild(bd);list.appendChild(acc);
  });
  if(list.children.length)body.appendChild(list);
  var showProfessionalBags=!!q||tplCat==='all'||tplCat==='professional-bags';
  if(showProfessionalBags&&typeof window.createProfessionalBagCatalog==='function'){
    var bagCatalog=window.createProfessionalBagCatalog('modal',q,tplCat==='professional-bags');
    var bagResults=Number(bagCatalog&&bagCatalog.dataset?bagCatalog.dataset.resultCount:0)||0;
    if(bagResults){total+=bagResults;body.appendChild(bagCatalog)}
  }else if(showProfessionalBags){
    console.warn('[PRO BAG DEBUG] modal catalog unavailable; the catalog script did not load');
  }
  if(!total)body.appendChild(el('div','tplempty','لم يُعثر على قالب أو نموذج جاهز مطابق لبحثك.'));
}

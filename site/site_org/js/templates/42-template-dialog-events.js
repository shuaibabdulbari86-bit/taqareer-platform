/* ============================================================
   js/templates/42-template-dialog-events.js
   أحداث نافذة القوالب (فتح/إغلاق/بحث/اختصارات)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function openTplDlg(focusSearch){
  var dlg=$('#dlgTpl'),inp=$('#tplSearch'),sel=$('#tplDesignSelect'),frm=$('#frm');inp.value='';tplCat='all';
  pendingReadyDesign=false;pendingDesignPreview=null;pendingTemplate=S.type;pendingDesign=frameForTemplate(S.type);pendingAccent=accentForTemplate(S.type);
  if(sel&&frm){sel.innerHTML='';Array.prototype.forEach.call(frm.options,function(o){sel.appendChild(o.cloneNode(true))});}
  openGrp=(TPL_META[S.type]||[])[0]||null;
  renderTplBar();renderTplDlg('');updateTplPreview();dlg.showModal();
  if(focusSearch){setTimeout(function(){inp.focus()},40)}else{dlg.focus({preventScroll:true})}
}
$('#typeBtn').addEventListener('click',function(){openTplDlg(false)});

$('#tplClose').addEventListener('click',function(){$('#tplSearch').value='';$('#dlgTpl').close()});
$('#tplBack').addEventListener('click',function(){$('#tplSearch').value='';$('#dlgTpl').close()});
$('#tplDone').addEventListener('click',confirmTemplateSelection);
$('#tplDesignSelect').addEventListener('change',function(){pendingDesign=this.value;updateTplPreview()});
$('#tplSearch').addEventListener('input',function(){renderTplDlg(this.value)});
$('#dlgTpl').addEventListener('close',function(){$('#tplSearch').value='';});
$('#dlgTpl').addEventListener('click',function(e){if(e.target===this){$('#tplSearch').value='';this.close()}});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();openTplDlg(true)}});

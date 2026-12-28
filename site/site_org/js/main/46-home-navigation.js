/* ============================================================
   js/main/46-home-navigation.js
   التنقل بين الصفحة الرئيسية (iframe) والمحرر ومزامنة الوضع الداكن
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */
(function(){
  var frame=document.getElementById('homeFrame');
  var body=document.body;
  var editorActive=false;
  try{history.replaceState(Object.assign({},history.state||{},{reportBuilderScreen:'home'}),'',location.href)}catch(e){}
  function enterEditor(){
    if(!editorActive){
      try{history.pushState(Object.assign({},history.state||{},{reportBuilderScreen:'editor'}),'',location.href)}catch(e){}
    }
    editorActive=true;
    body.classList.remove('home-view');
    window.scrollTo({top:0,behavior:'smooth'});
    window.dispatchEvent(new Event('resize'));
  }
  function showHome(){
    document.querySelectorAll('dialog[open]').forEach(function(dialog){try{dialog.close()}catch(e){}});
    editorActive=false;
    body.classList.add('home-view');
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function sendThemeToHome(){
    if(!frame||!frame.contentWindow)return;
    frame.contentWindow.postMessage({channel:'report-home',action:'theme-set',theme:document.documentElement.dataset.theme==='dark'?'dark':'light'},'*');
  }
  if(frame){frame.addEventListener('load',sendThemeToHome);setTimeout(sendThemeToHome,150);}
  window.addEventListener('message',function(event){
    if(!frame||event.source!==frame.contentWindow)return;
    var data=event.data;
    if(!data||data.channel!=='report-home')return;
    if(data.action==='theme'){
      window.dispatchEvent(new CustomEvent('report-home:theme',{detail:{theme:data.theme}}));
      return;
    }
    if(data.action!=='select-template'&&data.action!=='select-ready-design')return;
    console.info('[PRO BAG DEBUG] parent postMessage receive: success',{action:data.action,typeId:data.typeId||''});
    try{enterEditor();console.info('[PRO BAG DEBUG] parent enter editor: success',{editorActive:editorActive})}catch(error){console.error('[PRO BAG DEBUG] parent enter editor: exception',error);throw error}
    if((data.name||'').trim()==='خطة علاجية/اثرائية'||data.typeId==='remedial-enrichment-plan'){
      window.openPlanTypeDialog(['خطة علاجية','خطة إثرائية','خطة علاجية وإثرائية'].filter(function(k){return !!window.REPORTS_EDITOR.T[k]}));
      return;
    }
    var detail={name:data.name||data.designName||'',typeId:data.typeId||'',readyDesign:data.action==='select-ready-design',previewSrc:data.previewSrc||''};
    try{
      var preselectEvent=new CustomEvent('report-template-preselect',{detail:detail});
      var preselectAccepted=document.dispatchEvent(preselectEvent);
      console.info('[PRO BAG DEBUG] parent report-template-preselect dispatch: '+(preselectAccepted?'success':'canceled'),{typeId:detail.typeId});
    }catch(error){console.error('[PRO BAG DEBUG] parent report-template-preselect dispatch: exception',error);throw error}
  });
  window.addEventListener('report-home:navigate',function(){
    if(!editorActive)return;
    try{history.back()}catch(e){showHome();return}
    setTimeout(function(){if(editorActive)showHome()},400);
  });
  window.addEventListener('popstate',function(){if(editorActive)showHome()});
  var intent=window.REPORT_HOME_INTENT;
  if(intent){
    try{history.replaceState(Object.assign({},history.state||{},{reportBuilderScreen:'home'}),'',location.pathname+location.search+location.hash)}catch(e){}
    enterEditor();
    if(intent.plan)setTimeout(function(){window.openPlanTypeDialog(['خطة علاجية','خطة إثرائية','خطة علاجية وإثرائية'].filter(function(k){return !!window.REPORTS_EDITOR.T[k]}))},0);
  }
})();

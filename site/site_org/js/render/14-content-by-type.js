/* ============================================================
   js/render/14-content-by-type.js
   محتوى كل نوع تقرير (مهام، PLC، بطاقة، زيارة، قياسي)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

function contentTasks(t){
  var b=el('div','ct');
  if(S.vmv!==false)b.appendChild(vmv());
  var tr=el('div','ttr blk');tr.appendChild(el('i','ln'));var tt=el('div','tt','تقرير ');tt.appendChild(ed('ttl','اكتب عنوان التوثيق'));tr.appendChild(tt);tr.appendChild(el('i','ln'));b.appendChild(tr);
  var dt=el('div','tdt blk','تاريخ التنفيذ : ');dt.appendChild(ed('date','__ / __ / ____ هـ'));b.appendChild(dt);
  t.s.forEach(function(s){var w=el('div','tsec blk'),bar=el('div','tbar'),bx=el('div','tbox');bar.appendChild(hed('s_'+s[0],s[1]));bx.appendChild(body(s));var tl=bx.querySelector('.tools');if(tl)bar.appendChild(tl);w.appendChild(bar);w.appendChild(bx);b.appendChild(w)});
  if(tplOpt('evp',S.evp)!==false){var ev=el('div','tsec blk'),eb=el('div','tbar');ev.id='pg-ev';eb.appendChild(hed('ev',evidenceModeValue()==='qr'?'رمز QR للشواهد':'الشواهد المصورة'));var cv=evCanvas();eb.appendChild(cv.querySelector('.evt'));ev.appendChild(eb);appendEvidenceQr(ev);ev.appendChild(cv);b.appendChild(ev)}
  var sg=el('div','tsig blk');[[gl('{doer}'),'teacher'],[gl('{mgr}'),'principal']].forEach(function(x){var c=el('div');c.appendChild(el('b','',x[0]));var n=el('div','sgn');n.appendChild(ed(x[1],'الاسم'));c.appendChild(n);sg.appendChild(c)});b.appendChild(sg);
  return b;
}
function AT(){if(!S.at||!S.at.length)S.at=[0,1,2,3,4].map(function(){return {n:'',s:'',w:''}});return S.at}
function pgrid(rows){var g=el('div','pgrid');rows.forEach(function(r){g.appendChild(el('div','pl',r[0]));var a=el('div');a.appendChild(ed(r[1],'—'));g.appendChild(a);g.appendChild(el('div','pl',r[2]));var c=el('div');c.appendChild(ed(r[3],'—'));g.appendChild(c)});return g}
function plcAtt(){
  var w=el('div','pp blk'),bar=el('div','pbar'),g=el('div','agrid'),rows=AT();g.dataset.paginationKind='grid';bar.appendChild(hed('att','توقيع الحاضرين'));
  var ad=el('button','add','+ إضافة صف');ad.type='button';ad.addEventListener('click',function(){AT().push({n:'',s:'',w:''});save();render()});
  var tl=el('div','tools');tl.appendChild(ad);appendKeepRowsControl(tl,rows,function(){save();render()});bar.appendChild(tl);w.appendChild(bar);
  ['م','الاسم رباعي','التخصص','مقر العمل','التوقيع'].forEach(function(h){g.appendChild(el('div','pl',h))});
  rows.forEach(function(r,i){
    var rowStart=g.children.length;
    g.appendChild(el('div','ac c',String(i+1)));
    [['n'],['s'],['w']].forEach(function(f){var c=el('div','ac'),e=el('span');e.setAttribute('contenteditable','plaintext-only');e.spellcheck=false;e.dataset.ph='—';e.textContent=r[f[0]];e.addEventListener('input',function(){r[f[0]]=e.textContent;save();schedule()});c.appendChild(e);g.appendChild(c)});
    var sg=el('div','ac');
    if(rows.length>1){var d=el('button','rm','×');d.type='button';d.setAttribute('aria-label','حذف الصف');d.addEventListener('click',function(){AT().splice(i,1);save();render()});sg.appendChild(d)}
    g.appendChild(sg);
    [].slice.call(g.children,rowStart).forEach(function(cell){cell.dataset.paginationRow=String(i)});
  });
  w.appendChild(g);return w;
}
function contentPlc(t){
  var b=el('div','ct'),tb=el('div','pp blk'),pb0=el('div','pbar');pb0.appendChild(hed('title',t.title));tb.appendChild(pb0);
  var nb=el('div','pbar lite');nb.appendChild(document.createTextNode('رقم الجلسة ( '));nb.appendChild(ed('pnum','الرقم'));nb.appendChild(document.createTextNode(' )'));tb.appendChild(nb);
  tb.appendChild(pgrid([['موضوع الجلسة','ptopic','أوعية وأدوات التطوير المهني','ptools'],['الفئة المنفذة','pexec','نوع الفئة المستهدفة','ptarget'],['اليوم','pday','التاريخ','pdate'],['مقر التنفيذ','pplace','عدد الحاضرين','pcount']]));
  b.appendChild(tb);
  t.s.forEach(function(s){var w=el('div','pp blk'),bar=el('div','pbar'),bx=el('div','pbox');bar.appendChild(hed('s_'+s[0],s[1]));w.dataset.lab=s[1];bx.appendChild(body(s));var tl=bx.querySelector('.tools');if(tl)bar.appendChild(tl);w.appendChild(bar);w.appendChild(bx);b.appendChild(w)});
  b.appendChild(plcAtt());
  var nx=el('div','pp blk'),nxp=el('div','pbar');nxp.appendChild(hed('next','موعد الجلسة القادمة'));nx.appendChild(nxp);nx.appendChild(pgrid([['اليوم','nday','التاريخ','ndate'],['مقر التنفيذ','nplace','الموضوع','ntopic']]));b.appendChild(nx);
  var sg=el('div','pp blk'),sgp=el('div','pbar');sgp.appendChild(hed('sig','توقيع الجهة المنفذة'));sg.appendChild(sgp);
  var g=el('div','pgrid');g.appendChild(el('div','pl',gl('{doer}')));var a1=el('div');a1.appendChild(ed('teacher','الاسم'));g.appendChild(a1);g.appendChild(el('div','pl',gl('{mgr}')));var a2=el('div');a2.appendChild(ed('principal','الاسم'));g.appendChild(a2);
  g.appendChild(el('div','pl','التوقيع'));g.appendChild(el('div'));g.appendChild(el('div','pl','التوقيع'));g.appendChild(el('div'));
  sg.appendChild(g);b.appendChild(sg);return b;
}
function contentCard(t){
  var b=el('div','ct'),tt=el('div','ctt blk','بطاقة تنفيذ برنامج نشاط طلابي ');tt.appendChild(ed('ctype','( صفي )'));tt.appendChild(document.createTextNode(' لعام '));tt.appendChild(ed('cyear',HY));b.appendChild(tt);
  var g=el('div','cgrid blk');
  function cell(cls,k){var c=el('div',cls);c.appendChild(ed(k,'—'));return c}
  function pair(l1,k1,l2,k2){g.appendChild(el('div','cl',l1));g.appendChild(cell('s2',k1));g.appendChild(el('div','cl s2',l2));g.appendChild(cell('s2',k2))}
  pair('اسم البرنامج','cname','المجال','cdomain');
  pair('عدد حصص البرنامج','chours','الفصل الدراسي','cterm');
  [['بداية التنفيذ','s'],['نهاية التنفيذ','e']].forEach(function(x){g.appendChild(el('div','cl',x[0]));[['اليوم: ','day'],['الأسبوع: ','wk'],['التاريخ: ','dt']].forEach(function(y){var c=el('div','s2');c.appendChild(document.createTextNode(y[0]));c.appendChild(ed('c'+x[1]+y[1],y[1]==='dt'?'/ / '+HY:'—'));g.appendChild(c)})});
  pair('الصف','cgrade','مكان التنفيذ','cplace');
  pair(gl('{tch} {doer}'),'teacher','الجهة المساندة','cby');
  pair('عدد الطلبة المشاركين','cn1','عدد الطلبة المشاركين من ذوي الإعاقة','cn2');
  g.appendChild(el('div','cl','عدد أولياء الأمور المشاركين في البرنامج'));g.appendChild(cell('s2','cn3'));
  g.appendChild(el('div','cl s2 r2','عند تنفيذ المشاركة عبر منصة مدرستي ما هي أيقونة التنفيذ:'));
  var op=el('div','s2 r2 opts');['بنك الإثراءات','التطوير الذاتي','قيمنا الغالية','نادي القراءة'].forEach(function(o){var l=el('label'),c=document.createElement('input');c.type='checkbox';c.checked=(S.v.icn||[]).indexOf(o)>-1;c.addEventListener('change',function(){var a=S.v.icn||[];S.v.icn=c.checked?a.concat(o):a.filter(function(x){return x!==o});save()});l.appendChild(c);l.appendChild(document.createTextNode(' '+o));op.appendChild(l)});g.appendChild(op);
  g.appendChild(el('div','cl','نوع مشاركة أولياء الأمور'));g.appendChild(cell('s2','cptype'));
  pair('عدد الشراكات المجتمعية','cpn','أسماء الشراكات المجتمعية','cpnames');
  b.appendChild(g);
  if(tplOpt('evp',S.evp)!==false){var ev=el('div','tsec blk'),eb=el('div','tbar');ev.id='pg-ev';eb.appendChild(el('span','',evidenceModeValue()==='qr'?'رمز QR للشواهد':'صور الشواهد'));var cv=evCanvas();eb.appendChild(cv.querySelector('.evt'));ev.appendChild(eb);appendEvidenceQr(ev);ev.appendChild(cv);b.appendChild(ev)}
  var sg=el('div','csig blk');
  [[gl('{tch} {doer}'),'teacher','dt1'],[S.g==='f'?'رائدة النشاط':'رائد النشاط','ract','dt2'],[gl('{mgr}'),'principal','dt3']].forEach(function(x){
    var c=el('div');c.appendChild(el('b','',x[0]));
    var n=el('div','ln2');n.appendChild(document.createTextNode('الاسم: '));n.appendChild(ed(x[1],'—'));c.appendChild(n);
    var d=el('div','ln2');d.appendChild(document.createTextNode('التاريخ: '));d.appendChild(ed(x[2],'/ / '+HY));c.appendChild(d);
    c.appendChild(el('div','ln2','التوقيع:'));sg.appendChild(c)});
  b.appendChild(sg);
  b.appendChild(el('div','cnote blk','• يتم تعبئة هذه البطاقة عند استكمال الحصص المخصصة للبرنامج وفق ما ورد للبرنامج من حصص في دليل الخطط الدراسية / الإصدار السادس.'));
  return b;
}
var VI_DEF=['وضوح أهداف الدرس','تسلسل خطوات الدرس','وضوح وفصاحة الصوت','مناسبة طريقة التدريس','جودة الأسئلة التي تلقى على الطلاب','مهارة توزيع الأسئلة على الطلاب','تقبل المعلم لمشاركات وآراء الطلاب','جلب انتباه الطلاب','استخدام عبارات التشجيع والتعزيز للطلاب','تمكن المعلم من المادة العلمية','استثمار وقت الحصة','شخصية المعلم','مظهر المعلم','ضبط الطلاب','استخدام السبورة وتنظيمها','استخدام الوسائل المناسبة للدرس','تقييم الدرس في نهاية الحصة','رصد وتسجيل مشاركات وإجابات الطلاب'];
var RT=['جيد','متوسط','إلى حد ما','لم ينفذ'];
function VI(){if(!S.vi||!S.vi.length)S.vi=VI_DEF.map(function(x){return {t:x,r:-1,n:''}});return S.vi}
function lm(x){return 'لل'+x.replace(/^ال/,'')}
function contentVisit(t){
  var b=el('div','ct'),vi=VI(),sc=t.s;
  var vtt=el('div','vtt blk');vtt.appendChild(hed('title',t.title));b.appendChild(vtt);
  var ig=el('div','vgrid blk');['المادة','تاريخ الزيارة','الصف','موضوع الدرس'].forEach(function(x){ig.appendChild(el('div','vl',x))});
  ['vsub','vdate','vgrade','vtopic'].forEach(function(k){var c=el('div');c.appendChild(ed(k,'—'));ig.appendChild(c)});b.appendChild(ig);
  var ng=el('div','vnames blk');[[gl('اسم {tch} {vt}'),'teacher'],[gl('اسم {tch} {vs}'),'vvis']].forEach(function(x){ng.appendChild(el('div','vl',x[0]));var c=el('div');c.appendChild(ed(x[1],'—'));ng.appendChild(c)});b.appendChild(ng);
  var gs=el('div','vsec blk');gs.dataset.lab=sc[0][1];var gx=body(sc[0]);gs.appendChild(el('div','vh2','الهدف من الزيارة :'));gs.appendChild(gx);b.appendChild(gs);
  var tb=el('div','blk'),bar=el('div','vbar'),tl=el('div','tools');bar.appendChild(hed('eval','عناصر التقويم'));
  [['+ إضافة بند',function(){vi.push({t:'',r:-1,n:''});save();render()}],['الكل جيد',function(){vi.forEach(function(r){r.r=0});save();render()}],['مسح التقييم',function(){vi.forEach(function(r){r.r=-1});save();render()}]].forEach(function(a){var x=el('button','add',a[0]);x.type='button';x.addEventListener('click',a[1]);tl.appendChild(x)});
  appendKeepRowsControl(tl,vi,function(){save();render()});bar.appendChild(tl);tb.appendChild(bar);
  var g=el('div','vg');g.dataset.paginationKind='grid';['م','المجال'].concat(RT,['ملحوظات']).forEach(function(h){g.appendChild(el('div','vl',h))});
  vi.forEach(function(r,i){
    var rowStart=g.children.length;
    g.appendChild(el('div','c',String(i+1)));
    var c=el('div','vt'),e=el('span');e.setAttribute('contenteditable','plaintext-only');e.spellcheck=false;e.dataset.ph='بند التقييم';e.textContent=r.t;e.addEventListener('input',function(){r.t=e.textContent;save();schedule()});c.appendChild(e);
    if(vi.length>1){var d=el('button','rm','×');d.type='button';d.setAttribute('aria-label','حذف البند');d.addEventListener('click',function(){VI().splice(i,1);save();render()});c.appendChild(d)}
    g.appendChild(c);
    var bts=[];
    RT.forEach(function(nm,j){var cell=el('div','c'),bt=el('button','vr',r.r===j?'√':'');bt.type='button';bt.setAttribute('aria-pressed',r.r===j);bt.setAttribute('aria-label',nm+': '+r.t);bts.push(bt);
      bt.addEventListener('click',function(){r.r=(r.r===j?-1:j);bts.forEach(function(x,k){x.textContent=r.r===k?'√':'';x.setAttribute('aria-pressed',r.r===k)});save();prog()});cell.appendChild(bt);g.appendChild(cell)});
    var nc=el('div'),ne=el('span');ne.setAttribute('contenteditable','plaintext-only');ne.spellcheck=false;ne.dataset.ph='—';ne.textContent=r.n;ne.addEventListener('input',function(){r.n=ne.textContent;save();schedule()});nc.appendChild(ne);g.appendChild(nc);
    [].slice.call(g.children,rowStart).forEach(function(cell){cell.dataset.paginationRow=String(i)});
  });
  tb.appendChild(g);b.appendChild(tb);
  [[sc[1],'الملاحظات الإيجابية '+lm(gl('{tch}'))+' '+gl('{vs}')+':'],[sc[2],'التوصيات التي يوصي بها '+gl('{tch}')+' '+gl('{vs}')+' :']].forEach(function(x){var w=el('div','vsec blk');w.dataset.lab=x[0][1];w.appendChild(el('div','vh2',x[1]));var bx=el('div','pbox');bx.appendChild(body(x[0]));w.appendChild(bx);b.appendChild(w)});
  var sg=el('div','vsig blk'),pen=S.g==='f'?'توقيعها':'توقيعه';
  [[gl('{tch} {vs}'),'vvis'],[gl('{tch} {vt}'),'teacher'],[gl('{ldr}'),'principal']].forEach(function(x){var c=el('div');c.appendChild(el('b','',x[0]+' :'));var n=el('div','ln2');n.appendChild(ed(x[1],'الاسم'));c.appendChild(n);c.appendChild(el('div','ln2',pen+' :'));sg.appendChild(c)});
  b.appendChild(sg);return b;
}
function appendOrderedContent(root,t,secs,makeSection){
  var seenSections=Object.create(null),seenTables=Object.create(null);
  function append(key){
    if(typeof key!=='string')return;
    if(key.slice(0,2)==='T:'){
      var id=key.slice(2),sp=(t.tbls||[]).filter(function(x){return x.id===id})[0];
      if(sp&&!seenTables[id]){root.appendChild(tblBox(sp));seenTables[id]=true}
      return;
    }
    var section=secs.filter(function(x){return x[0]===key})[0];
    if(section&&!seenSections[key]){root.appendChild(makeSection(section));seenSections[key]=true}
  }
  var order=Array.isArray(t.order)?t.order:secs.map(function(x){return x[0]});
  order.forEach(append);
  secs.forEach(function(section){append(section[0])});
  (t.tbls||[]).forEach(function(table){append('T:'+table.id)});
}
function contentStd(t){
  var b=el('div','ct'),tb=el('div','pp blk'),g=el('div','pgrid'),pb1=el('div','pbar');pb1.appendChild(hed('title',t.title||('تقرير '+S.type)));tb.appendChild(pb1);
  (t.f||[]).forEach(function(x){var l=el('div','pl',gl(x[1])),v=el('div');if(x[2]){l.dataset.req='1';v.className='full'}v.appendChild(ed(x[0],'—'));g.appendChild(l);g.appendChild(v)});
  tb.appendChild(g);b.appendChild(tb);
  var secs=xsecs(t);
  appendOrderedContent(b,t,secs,function(s){var w=el('div','pp blk'),bar=el('div','pbar'),bx=el('div','pbox');bar.appendChild(hed('s_'+s[0],s[1]));w.dataset.lab=s[1];bx.appendChild(body(s));var tl=bx.querySelector('.tools');if(tl)bar.appendChild(tl);w.appendChild(bar);w.appendChild(bx);return w});
  var sg=el('div','pp blk'),sg2=el('div','pgrid'),sgp2=el('div','pbar');sgp2.appendChild(hed('sig','توقيع الجهة المنفذة'));sg.appendChild(sgp2);
  sg2.appendChild(el('div','pl',gl('{doer}')));var a1=el('div');a1.appendChild(ed('teacher','الاسم'));sg2.appendChild(a1);sg2.appendChild(el('div','pl',gl('{mgr}')));var a2=el('div');a2.appendChild(ed('principal','الاسم'));sg2.appendChild(a2);
  sg2.appendChild(el('div','pl','التوقيع'));sg2.appendChild(el('div'));sg2.appendChild(el('div','pl','التوقيع'));sg2.appendChild(el('div'));sg.appendChild(sg2);b.appendChild(sg);return b}
function labVirtualField(k,ph,cls){var w=el('span','lab-virtual-field'+(cls?' '+cls:''));w.appendChild(ed(k,ph));return w}
function labVirtualInfoRow(label,key,ph,cls){
  var row=el('div','lab-virtual-info-row');
  row.appendChild(el('b','lab-virtual-info-key',label));
  row.appendChild(labVirtualField(key,ph,cls));
  return row;
}
function labVirtualListSection(key,title,cls){
  var section=el('section','lab-virtual-column '+cls),head=el('div','lab-virtual-column-head');
  head.appendChild(hed('s_'+key,title));section.appendChild(head);
  var bodyBox=el('div','lab-virtual-column-body');bodyBox.appendChild(body([key,title,'l']));section.appendChild(bodyBox);
  return section;
}
function contentLabVirtual(t){
  var b=el('div','ct lab-virtual-content');
  var gov=el('div','lab-virtual-gov');gov.appendChild(document.createTextNode('المملكة العربية السعودية'));gov.appendChild(el('br'));gov.appendChild(document.createTextNode('وزارة التعليم'));gov.appendChild(el('br'));gov.appendChild(document.createTextNode('الإدارة العامة للتعليم بمنطقة _______'));b.appendChild(gov);

  var title=el('div','lab-virtual-title');title.appendChild(hed('title',t.title));b.appendChild(title);

  var period=el('section','lab-virtual-info lab-virtual-period');
  period.appendChild(el('div','lab-virtual-info-label','الفترة والفئة'));
  var periodValue=el('div','lab-virtual-info-value lab-virtual-period-grid');
  periodValue.appendChild(labVirtualInfoRow('المدرسة:','vl_school','اسم المدرسة'));
  periodValue.appendChild(labVirtualInfoRow('العام والفصل:','vl_year_period','العام الدراسي والفصل'));
  periodValue.appendChild(labVirtualInfoRow('الفئة:','vl_class_group','الصف والشعبة'));
  period.appendChild(periodValue);b.appendChild(period);

  var tools=el('section','lab-virtual-info lab-virtual-tools');
  tools.appendChild(el('div','lab-virtual-info-label','الأدوات الرقمية'));
  var toolsValue=el('div','lab-virtual-info-value lab-virtual-tools-grid');
  toolsValue.appendChild(labVirtualInfoRow('المنصة:','vl_platform','اسم المنصة أو البرنامج'));
  toolsValue.appendChild(labVirtualInfoRow('الرابط:','vl_simulation_link','رابط المحاكاة','lab-virtual-url-field'));
  toolsValue.appendChild(labVirtualInfoRow('التجربة:','vl_experiment','اسم التجربة أو المحاكاة'));
  tools.appendChild(toolsValue);b.appendChild(tools);

  b.appendChild(labVirtualListSection('vl_goals','أهداف التفعيل','lab-virtual-goals'));
  var steps=labVirtualListSection('vl_steps','إجراءات التنفيذ','lab-virtual-steps');
  var stepsMeta=el('div','lab-virtual-extra');stepsMeta.appendChild(el('b','', 'الأجهزة ووسائل العرض: '));stepsMeta.appendChild(labVirtualField('vl_equipment','اكتب الأجهزة ووسائل العرض المستخدمة'));stepsMeta.appendChild(el('br'));stepsMeta.appendChild(el('b','', 'الربط بالتجربة الواقعية: '));stepsMeta.appendChild(labVirtualField('vl_real_world_link','اكتب كيفية الربط بالتجربة العملية الواقعية'));steps.querySelector('.lab-virtual-column-body').appendChild(stepsMeta);b.appendChild(steps);
  var results=labVirtualListSection('vl_results','الأثر والنتائج','lab-virtual-results');
  var resultsMeta=el('div','lab-virtual-extra');resultsMeta.appendChild(el('b','', 'عدد المشاركين: '));resultsMeta.appendChild(labVirtualField('vl_participants','—'));resultsMeta.appendChild(el('br'));resultsMeta.appendChild(el('b','', 'ملاحظات التطبيق: '));resultsMeta.appendChild(labVirtualField('vl_application_notes','اكتب ملاحظات التطبيق'));results.querySelector('.lab-virtual-column-body').appendChild(resultsMeta);b.appendChild(results);

  var recommendations=el('section','lab-virtual-recommendations');recommendations.appendChild(hed('s_vl_recommendations','التوصيات والمقترحات التطويرية'));
  var recBody=el('div','lab-virtual-recommendations-body');recBody.appendChild(body(['vl_recommendations','التوصيات والمقترحات التطويرية','l']));recommendations.appendChild(recBody);b.appendChild(recommendations);

  var qrArea=el('section','lab-virtual-qr-area');qrArea.appendChild(el('div','lab-virtual-qr-label','باركود الشواهد'));var ev=el('div','lab-virtual-evidence');ev.id='pg-ev';if(tplOpt('evp',S.evp)!==false)appendEvidenceQr(ev);qrArea.appendChild(ev);b.appendChild(qrArea);

  var signoff=el('section','lab-virtual-signoff');
  var record=el('div','lab-virtual-signoff-row');record.appendChild(el('b','', 'محضر المختبر / '));record.appendChild(labVirtualField('vl_lab_record','اسم محضر المختبر'));signoff.appendChild(record);
  var principal=el('div','lab-virtual-signoff-row');principal.appendChild(el('b','', 'مدير المدرسة / '));principal.appendChild(labVirtualField('principal','اسم مدير المدرسة'));signoff.appendChild(principal);
  var sigs=el('div','lab-virtual-signatures');[['توقيع مسؤول المختبر','vl_lab_signature'],['توقيع مدير المدرسة','vl_principal_signature']].forEach(function(x){var c=el('div','lab-virtual-signature');c.appendChild(el('span','',x[0]));c.appendChild(labVirtualField(x[1],'التوقيع'));sigs.appendChild(c)});signoff.appendChild(sigs);b.appendChild(signoff);
  return b;
}
function labWeeklyField(k,ph,cls){var w=el('span','lab-weekly-field'+(cls?' '+cls:''));w.appendChild(ed(k,ph));return w}
function labWeeklyInfoRow(label,key,ph,cls){var row=el('div','lab-weekly-info-row');row.appendChild(el('b','lab-weekly-info-key',label));row.appendChild(labWeeklyField(key,ph,cls));return row}
function labWeeklyListSection(key,title,cls){var section=el('section','lab-weekly-column '+cls),head=el('div','lab-weekly-column-head');head.appendChild(hed('s_'+key,title));section.appendChild(head);var bodyBox=el('div','lab-weekly-column-body');bodyBox.appendChild(body([key,title,'l']));section.appendChild(bodyBox);return section}
function labWeeklyMetaRow(label,key,ph){var row=el('div','lab-weekly-meta-row');row.appendChild(el('b','',label));row.appendChild(labWeeklyField(key,ph));return row}
function contentLabWeekly(t){
  var b=el('div','ct lab-weekly-content');
  var gov=el('div','lab-weekly-gov');[labWeeklyField('lw_country','المملكة العربية السعودية'),labWeeklyField('lw_ministry','وزارة التعليم'),labWeeklyField('lw_admin','الإدارة العامة للتعليم بمنطقة _______')].forEach(function(x,i){if(i)gov.appendChild(el('br'));gov.appendChild(x)});b.appendChild(gov);
  var title=el('div','lab-weekly-title');title.appendChild(hed('title',t.title));b.appendChild(title);

  var period=el('section','lab-weekly-info lab-weekly-period');period.appendChild(el('div','lab-weekly-info-label','الفترة والفئة'));var pv=el('div','lab-weekly-info-value');
  [['المدرسة:','lw_school','اسم المدرسة'],['العام والفصل:','lw_year_term','العام الدراسي والفصل'],['الفترة:','lw_period','الفترة الزمنية'],['الفئة:','lw_target','الفئة المستهدفة'],['الصف والشعبة:','lw_class_group','الصف والشعبة']].forEach(function(x){pv.appendChild(labWeeklyInfoRow(x[0],x[1],x[2]))});period.appendChild(pv);b.appendChild(period);
  var scope=el('section','lab-weekly-info lab-weekly-scope');scope.appendChild(el('div','lab-weekly-info-label','نطاق التفعيل'));var sv=el('div','lab-weekly-info-value');
  [['المادة:','lw_subject','المادة العلمية'],['المعلم:','lw_teacher','اسم المعلم'],['التجربة:','lw_experiment','اسم التجربة'],['التاريخ:','lw_when','تاريخ التنفيذ'],['الأدوات والمواد:','lw_materials','الأدوات والمواد المطلوبة']].forEach(function(x){sv.appendChild(labWeeklyInfoRow(x[0],x[1],x[2]))});scope.appendChild(sv);b.appendChild(scope);

  b.appendChild(labWeeklyListSection('lw_goals','أهداف التفعيل','lab-weekly-goals'));
  var steps=labWeeklyListSection('lw_steps','إجراءات التحضير','lab-weekly-steps');var stepMeta=el('div','lab-weekly-extra');stepMeta.appendChild(labWeeklyMetaRow('حالة التحضير:','lw_preparation_status','اكتب الحالة'));stepMeta.appendChild(labWeeklyMetaRow('حالة تنفيذ التجربة:','lw_execution_status','اكتب الحالة'));stepMeta.appendChild(labWeeklyMetaRow('عدد المجموعات:','lw_group_count','اكتب العدد'));steps.querySelector('.lab-weekly-column-body').appendChild(stepMeta);b.appendChild(steps);
  var results=labWeeklyListSection('lw_results','الأثر والنتائج','lab-weekly-results');var resultMeta=el('div','lab-weekly-extra');resultMeta.appendChild(labWeeklyMetaRow('الأدوات والمستهلكات:','lw_consumables','اكتب الأدوات والمستهلكات'));resultMeta.appendChild(labWeeklyMetaRow('ملاحظات التنفيذ والتحديات:','lw_execution_notes','اكتب الملاحظات'));results.querySelector('.lab-weekly-column-body').appendChild(resultMeta);b.appendChild(results);

  var recommendations=el('section','lab-weekly-recommendations');recommendations.appendChild(hed('s_lw_recommendations','التوصيات والمقترحات التطويرية'));var recBody=el('div','lab-weekly-recommendations-body');recBody.appendChild(body(['lw_recommendations','التوصيات والمقترحات التطويرية','l']));recommendations.appendChild(recBody);b.appendChild(recommendations);
  var qrArea=el('section','lab-weekly-qr-area');qrArea.appendChild(el('div','lab-weekly-qr-label','باركود الشواهد'));var ev=el('div','lab-weekly-evidence');ev.id='pg-ev';if(tplOpt('evp',S.evp)!==false)appendEvidenceQr(ev);qrArea.appendChild(ev);b.appendChild(qrArea);
  var signoff=el('section','lab-weekly-signoff');var record=el('div','lab-weekly-signoff-row');record.appendChild(el('b','', 'محضر المختبر / '));record.appendChild(labWeeklyField('lw_lab_record','اسم محضر المختبر'));signoff.appendChild(record);var principal=el('div','lab-weekly-signoff-row');principal.appendChild(el('b','', 'مدير المدرسة / '));principal.appendChild(labWeeklyField('lw_principal','اسم مدير المدرسة'));signoff.appendChild(principal);var sigs=el('div','lab-weekly-signatures');[['توقيع مسؤول المختبر','lw_lab_signature'],['توقيع مدير المدرسة','lw_principal_signature']].forEach(function(x){var c=el('div','lab-weekly-signature');c.appendChild(el('span','',x[0]));c.appendChild(labWeeklyField(x[1],'التوقيع'));sigs.appendChild(c)});signoff.appendChild(sigs);b.appendChild(signoff);
  return b;
}
function labScheduleField(k,ph,cls){var w=el('span','lab-schedule-field'+(cls?' '+cls:''));w.appendChild(ed(k,ph));return w}
function labScheduleInfoRow(label,key,ph){var row=el('div','lab-schedule-info-row');row.appendChild(el('b','lab-schedule-info-key',label));row.appendChild(labScheduleField(key,ph));return row}
function labScheduleSideCard(title,rows,cls){var card=el('section','lab-schedule-side-card '+cls);card.appendChild(el('div','lab-schedule-side-title',title));var bodyBox=el('div','lab-schedule-side-body');rows.forEach(function(row){bodyBox.appendChild(labScheduleInfoRow(row[0],row[1],row[2]))});card.appendChild(bodyBox);return card}
function labScheduleListPanel(key,title,cls){var panel=el('section','lab-schedule-panel '+cls),head=el('div','lab-schedule-panel-head');head.appendChild(hed('s_'+key,title));panel.appendChild(head);var bodyBox=el('div','lab-schedule-panel-body');bodyBox.appendChild(body([key,title,'l']));panel.appendChild(bodyBox);return panel}
function labScheduleStatusExecuted(row){var value=String(row[8]||'').trim();return !!value&&!/(لم|غير|ملغ|إلغ)/.test(value)&&/منفذ|تنفيذ|منجز|تمت/.test(value)}
function labScheduleIndicatorValue(rows,index,kind){var populated=rows.filter(function(row){return row.some(function(value){return String(value||'').trim()})});if(!populated.length)return '';
  if(kind==='total')return String(populated.length);
  var statuses=populated.filter(function(row){return String(row[8]||'').trim()});
  if(kind==='executed')return statuses.length?String(statuses.filter(labScheduleStatusExecuted).length):'';
  if(kind==='cancelled')return statuses.length?String(statuses.filter(function(row){return /لغ|إلغاء|ملغ/.test(String(row[8]))}).length):'';
  if(kind==='conflicts'){var notes=populated.filter(function(row){return String(row[9]||'').trim()});return notes.length?String(notes.filter(function(row){return /تعارض|متعارض|تداخل/.test(String(row[9]))}).length):''}
  if(kind==='occupancy'){if(!statuses.length)return '';var executed=statuses.filter(labScheduleStatusExecuted).length;return Math.round(executed/populated.length*100)+'%'}
  return '';
}
function contentLabSchedule(t){
  var b=el('div','ct lab-schedule-content');
  var gov=el('div','lab-schedule-gov');[labScheduleField('ls_country','المملكة العربية السعودية'),labScheduleField('ls_ministry','وزارة التعليم'),labScheduleField('ls_admin','الإدارة العامة للتعليم بمنطقة _______')].forEach(function(x,i){if(i)gov.appendChild(el('br'));gov.appendChild(x)});b.appendChild(gov);
  var title=el('div','lab-schedule-title');title.appendChild(hed('title',t.title));b.appendChild(title);
  var goals=labScheduleListPanel('ls_goals','أهداف تنظيم جدول الإشغال','lab-schedule-goals');b.appendChild(goals);
  var steps=labScheduleListPanel('ls_steps','إجراءات الجدولة والمتابعة','lab-schedule-steps');b.appendChild(steps);
  var impact=el('section','lab-schedule-panel lab-schedule-impact'),impactHead=el('div','lab-schedule-panel-head');impactHead.appendChild(hed('s_ls_impact','الأثر والتوصيات'));impact.appendChild(impactHead);var impactBody=el('div','lab-schedule-impact-body');[['النتائج والأثر:','ls_impact','اكتب النتائج والأثر'],['التوصيات:','ls_recommendations','اكتب التوصيات']].forEach(function(row){var r=el('div','lab-schedule-impact-row');r.appendChild(el('b','',row[0]));r.appendChild(labScheduleField(row[1],row[2]));impactBody.appendChild(r)});impact.appendChild(impactBody);b.appendChild(impact);
  b.appendChild(labScheduleSideCard('نطاق التنظيم',[['المدرسة:','ls_school','اسم المدرسة'],['المسؤول:','ls_organizer','المسؤول عن التنظيم'],['النطاق:','ls_scope','نطاق الجدولة']],'lab-schedule-scope'));
  b.appendChild(labScheduleSideCard('الفترة الزمنية',[['العام والفصل:','ls_year_term','العام الدراسي والفصل'],['الفترة:','ls_period','الفترة الزمنية']],'lab-schedule-period'));
  b.appendChild(labScheduleSideCard('المستفيدون',[['المستفيدون:','ls_beneficiaries','المستفيدون']],'lab-schedule-beneficiaries'));

  var sp=(t.tbls||[])[0],table=typeof tblBox==='function'&&sp?tblBox(sp):el('div','lab-schedule-table-box');if(table.classList)table.classList.add('lab-schedule-table-box');b.appendChild(table);
  var indicators=el('section','lab-schedule-indicators');var ih=el('div','lab-schedule-indicators-head','مؤشرات المتابعة');indicators.appendChild(ih);var iv=el('div','lab-schedule-indicators-grid');[['إجمالي الحجوزات','total','ls_total_bookings'],['الحجوزات المنفذة','executed','ls_executed_bookings'],['الحجوزات الملغاة','cancelled','ls_cancelled_bookings'],['حالات التعارض','conflicts','ls_conflicts'],['نسبة إشغال المختبر','occupancy','ls_occupancy_rate']].forEach(function(item){var cell=el('div','lab-schedule-indicator');cell.appendChild(el('b','',item[0]));cell.appendChild(el('span','',labScheduleIndicatorValue(sp?TB(sp):[],sp?sp.cols.indexOf(item[1]):-1,item[1])));cell.lastChild.dataset.indicator=item[2];iv.appendChild(cell)});indicators.appendChild(iv);b.appendChild(indicators);
  function refreshIndicators(){var rows=sp&&typeof TB==='function'?TB(sp):[];iv.querySelectorAll('[data-indicator]').forEach(function(node){var kind={'ls_total_bookings':'total','ls_executed_bookings':'executed','ls_cancelled_bookings':'cancelled','ls_conflicts':'conflicts','ls_occupancy_rate':'occupancy'}[node.dataset.indicator];node.textContent=labScheduleIndicatorValue(rows,0,kind)})}
  table.querySelectorAll('[contenteditable]').forEach(function(cell){cell.addEventListener('input',refreshIndicators)});
  var qrArea=el('section','lab-schedule-qr-area');qrArea.appendChild(el('div','lab-schedule-qr-label','باركود الشواهد'));var ev=el('div','lab-schedule-evidence');ev.id='pg-ev';if(tplOpt('evp',S.evp)!==false)appendEvidenceQr(ev);qrArea.appendChild(ev);b.appendChild(qrArea);
  var signoff=el('section','lab-schedule-signoff');var record=el('div','lab-schedule-signoff-row');record.appendChild(el('b','', 'محضر المختبر / '));record.appendChild(labScheduleField('ls_lab_record','اسم محضر المختبر'));signoff.appendChild(record);var principal=el('div','lab-schedule-signoff-row');principal.appendChild(el('b','', 'مدير المدرسة / '));principal.appendChild(labScheduleField('ls_principal','اسم مدير المدرسة'));signoff.appendChild(principal);var sigs=el('div','lab-schedule-signatures');[['توقيع مسؤول المختبر','ls_lab_signature'],['توقيع مدير المدرسة','ls_principal_signature']].forEach(function(x){var c=el('div','lab-schedule-signature');c.appendChild(el('span','',x[0]));c.appendChild(labScheduleField(x[1],'التوقيع'));sigs.appendChild(c)});signoff.appendChild(sigs);b.appendChild(signoff);
  return b;
}
var LAB_SETUP_META={
  general:{label:'التجهيز العام',slide:1,cls:'general',prefix:'lsg_',goals:'lsg_goals',steps:'lsg_steps',results:'lsg_results',recommendations:'lsg_recommendations',school:'lsg_school',year:'lsg_year_term',term:'lsg_term',responsible:'lsg_responsible',scope:'lsg_scope',secondary:'lsg_seats_devices',tertiary:'lsg_connections_facilities',record:'lsg_lab_record',principal:'lsg_principal',signature:'lsg_lab_signature',principalSignature:'lsg_principal_signature',goalTitle:'أهداف تجهيز المختبر المدرسي',stepsTitle:'إجراءات التجهيز والتهيئة',resultTitle:'النتائج والتوصيات التطويرية',defaults:{goals:['تهيئة بيئة مخبرية آمنة ومنظمة لتنفيذ جميع التجارب المنهجية.','التحقق من كفاءة توصيلات الماء والكهرباء والغاز والتهوية.','ترتيب الأدوات والأجهزة في خزائن مفهرسة تسهل الوصول الفوري.'],steps:['تنظيف طاولات العمل وفحص أحواض الغسيل ووسائل السلامة الأساسية.','ترتيب المجاهر والأدوات الزجاجية وتصنيفها حسب المجالات العلمية.','تحديث سجل العهدة وخطة التجارب الفصلية مع معلمي العلوم.']}},
  biology:{label:'الأحياء والمجاهر',slide:13,cls:'biology',prefix:'lsb_',goals:'lsb_goals',steps:'lsb_steps',results:'lsb_results',recommendations:'lsb_recommendations',school:'lsb_school',year:'lsb_year_term',term:'lsb_term',responsible:'lsb_responsible',scope:'lsb_field',secondary:'lsb_microscopes',tertiary:'lsb_beneficiaries',record:'lsb_lab_record',principal:'lsb_principal',signature:'lsb_lab_signature',principalSignature:'lsb_principal_signature',goalTitle:'أهداف تجهيز ركن الأحياء',stepsTitle:'إجراءات التجهيز والفحص',resultTitle:'النتائج والتوصيات العلمية',defaults:{goals:['تهيئة المجاهر الضوئية والشرائح الجاهزة والمحضرة بدقة ووضوح.','تنظيم النماذج التشريحية والمجسمات التعليمية في عرض واضح ومنظم.','دعم تطبيقات الفحص المجهري واكتشاف عالم الخلايا والأنسجة.'],steps:['فحص إضاءة وعدسات جميع المجاهر وتنظيفها بورق العدسات المخصص.','تصنيف الشرائح الميكروسكوبية في علب مفهرسة حسب الوحدات الدراسية.','تجهيز أدوات تحضير الشرائح الطازجة والصبغات الآمنة لكل درس عملي.']}},
  physics:{label:'الفيزياء والكهرباء',slide:14,cls:'physics',prefix:'lsp_',goals:'lsp_goals',steps:'lsp_steps',results:'lsp_results',recommendations:'lsp_recommendations',school:'lsp_school',year:'lsp_year_term',term:'lsp_term',responsible:'lsp_responsible',scope:'lsp_scope',secondary:'lsp_equipment',tertiary:'lsp_beneficiaries',record:'lsp_lab_record',principal:'lsp_principal',signature:'lsp_lab_signature',principalSignature:'lsp_principal_signature',goalTitle:'أهداف التجهيز',stepsTitle:'إجراءات التحضير',resultTitle:'النتائج والأثر التربوي',defaults:{goals:['توفير دوائر كهربائية وأجهزة قياس آمنة ودقيقة لتجارب الفيزياء.','تسهيل فهم قوانين الحركة والضوء والمغناطيسية بالتطبيق المباشر.','ضبط معايير السلامة الكهربائية أثناء استخدام مصادر الجهد.'],steps:['فحص أجهزة الأميتر والفولتميتر والأسلاك والبطاريات قبل كل حصة.','تجهيز العدسات والمرايا والمنشورات الضوئية وحوامل التجارب.','اختبار التجارب مسبقاً للتأكد من دقة القراءات وسهولة التركيب.']}},
  chemistry:{label:'الكيمياء والتفاعلات',slide:15,cls:'chemistry',prefix:'lsc_',goals:'lsc_goals',steps:'lsc_steps',results:'lsc_impact',recommendations:'lsc_recommendations',school:'lsc_school',year:'lsc_year_term',term:'lsc_term',responsible:'lsc_responsible',scope:'lsc_field',secondary:'lsc_solutions',tertiary:'lsc_beneficiaries',record:'lsc_lab_record',principal:'lsc_principal',signature:'lsc_lab_signature',principalSignature:'lsc_principal_signature',goalTitle:'أهداف تحضير تجارب الكيمياء',stepsTitle:'إجراءات التحضير والتنفيذ',resultTitle:'الأثر والتوصيات',defaults:{goals:['تحضير المحاليل بالتراكيز الدقيقة المطلوبة لنجاح التفاعلات المنهجية.','تطبيق أعلى معايير السلامة عند التعامل مع اللهب والمواد الكيميائية.'],steps:['تحضير المحاليل والكواشف مسبقاً ووضع بطاقات التركيز واسم المادة.','تجهيز أنابيب الاختبار والدوارق والماصات وأدوات المعايرة لكل مجموعة.','تنظيف وتعقيم الزجاجيات بعد انتهاء الحصة وإعادة المواد لأماكنها.']}}
};
function labSetupVariant(){return S.v&&LAB_SETUP_META[S.v.lab_setup_variant]?S.v.lab_setup_variant:''}
function labSetupEnsureDefaults(v){var m=LAB_SETUP_META[v];if(!m)return;if(!Array.isArray(S.l[m.goals])||!S.l[m.goals].length)S.l[m.goals]=m.defaults.goals.slice();if(!Array.isArray(S.l[m.steps])||!S.l[m.steps].length)S.l[m.steps]=m.defaults.steps.slice()}
function labSetupSelectVariant(v){if(!LAB_SETUP_META[v])return;var old=labSetupVariant();if(old&&old!==v&&typeof resetEvidenceForNewReport==='function')resetEvidenceForNewReport();S.v.lab_setup_variant=v;labSetupEnsureDefaults(v);save();render();toast('تم اختيار «'+LAB_SETUP_META[v].label+'»؛ ابدأ تعبئة حقول هذا التخصص')}
function labSetupField(k,ph,cls){var w=el('span','lab-setup-field'+(cls?' '+cls:''));w.appendChild(ed(k,ph));if(k==='lsg_scope'){w.appendChild(el('span','lab-setup-extra-label','المقاعد والأجهزة:'));w.appendChild(ed('lsg_seats_devices','المقاعد والأجهزة'));w.appendChild(el('span','lab-setup-extra-label','التوصيلات والمرافق:'));w.appendChild(ed('lsg_connections_facilities','التوصيلات والمرافق'))}if(k==='lsb_field'){w.appendChild(el('span','lab-setup-extra-label','المجاهر والشرائح والنماذج:'));w.appendChild(ed('lsb_microscopes','المجاهر والشرائح والنماذج الحيوية'));w.appendChild(el('span','lab-setup-extra-label','المستفيدون:'));w.appendChild(ed('lsb_beneficiaries','المستفيدون'))}return w}
function labSetupInfo(label,key,ph){var row=el('div','lab-setup-info-row');row.appendChild(el('b','',label));row.appendChild(labSetupField(key,ph));return row}
function labSetupPanel(key,title,cls,kind){var panel=el('section','lab-setup-panel '+(cls||'')),head=el('div','lab-setup-panel-head');head.appendChild(hed('s_'+key,title));panel.appendChild(head);var bodyBox=el('div','lab-setup-panel-body');if(kind==='list')bodyBox.appendChild(body([key,title,'l']));else bodyBox.appendChild(labSetupField(key,'اكتب '+title));panel.appendChild(bodyBox);return panel}
function labSetupGov(m){var g=el('div','lab-setup-gov');g.appendChild(el('span','', 'المملكة العربية السعودية'));g.appendChild(el('br'));g.appendChild(el('span','', 'وزارة التعليم'));g.appendChild(el('br'));g.appendChild(el('span','', 'الإدارة العامة للتعليم بمنطقة _______'));return g}
function labSetupSchoolLine(m){var line=el('div','lab-setup-school-line');line.appendChild(el('b','', 'المدرسة:'));line.appendChild(labSetupField(m.school,'اسم المدرسة'));line.appendChild(el('b','', 'الفصل:'));line.appendChild(labSetupField(m.term,'الفصل الدراسي'));line.appendChild(el('b','', 'المسؤول:'));line.appendChild(labSetupField(m.responsible,'المسؤول'));return line}
function labSetupSwitcher(current){var wrap=el('div','lab-setup-switcher');wrap.setAttribute('data-html2canvas-ignore','true');wrap.appendChild(el('span','', 'التخصص: '+LAB_SETUP_META[current].label));var b=el('button','', 'تغيير الاختيار');b.type='button';b.addEventListener('click',function(){if(typeof resetEvidenceForNewReport==='function')resetEvidenceForNewReport();delete S.v.lab_setup_variant;save();render()});wrap.appendChild(b);return wrap}
function labSetupChoice(){var b=el('div','ct lab-setup-choice'),h=el('div','lab-setup-choice-head','اختر تخصص التقرير قبل تعبئة البيانات');b.appendChild(h);var note=el('p','', 'سيظهر بعد الاختيار التصميم الأصلي للشريحة المناسبة، وتبقى بيانات كل تخصص مستقلة.');b.appendChild(note);var grid=el('div','lab-setup-choice-grid');Object.keys(LAB_SETUP_META).forEach(function(v){var m=LAB_SETUP_META[v],bt=el('button','lab-setup-choice-card');bt.type='button';bt.appendChild(el('b','',m.label));bt.appendChild(el('small','', 'التصميم الأصلي — الشريحة '+m.slide));bt.addEventListener('click',function(){labSetupSelectVariant(v)});grid.appendChild(bt)});b.appendChild(grid);return b}
function labSetupSignoff(m,b){var qrArea=el('section','lab-setup-qr-area');qrArea.appendChild(el('div','lab-setup-qr-label','باركود الشواهد'));var ev=el('div','lab-setup-evidence');ev.id='pg-ev';if(tplOpt('evp',S.evp)!==false)appendEvidenceQr(ev);qrArea.appendChild(ev);b.appendChild(qrArea);var sign=el('section','lab-setup-signoff');var rec=el('div','lab-setup-signoff-row');rec.appendChild(el('b','', 'محضر المختبر / '));rec.appendChild(labSetupField(m.record,'اسم محضر المختبر'));sign.appendChild(rec);var pri=el('div','lab-setup-signoff-row');pri.appendChild(el('b','', 'مدير المدرسة / '));pri.appendChild(labSetupField(m.principal,'اسم مدير المدرسة'));sign.appendChild(pri);var sigs=el('div','lab-setup-signatures');[[m.signature,'توقيع مسؤول المختبر'],[m.principalSignature,'توقيع مدير المدرسة']].forEach(function(x){var c=el('div','lab-setup-signature');c.appendChild(el('span','',x[1]));c.appendChild(labSetupField(x[0],'التوقيع'));sigs.appendChild(c)});sign.appendChild(sigs);b.appendChild(sign)}
function labSetupTitle(t){var title=el('div','lab-setup-title');title.appendChild(hed('title',t.title));var v=labSetupVariant();if(v)title.appendChild(labSetupSchoolLine(LAB_SETUP_META[v]));return title}
function labSetupBento(t,m){var b=el('div','ct lab-setup-content lab-setup-bento');b.appendChild(labSetupGov(m));b.appendChild(labSetupTitle(t));b.appendChild(labSetupSwitcher(labSetupVariant()));var meta=el('div','lab-setup-bento-meta');[['المشرف:',m.responsible,'اسم المشرف'],['الفترة الزمنية:',m.year,'العام الدراسي والفصل'],['نطاق التجهيز:',m.scope,m.cls==='biology'?'المجال العلمي':'نطاق التجهيز']].forEach(function(x){var card=el('section','lab-setup-meta-card');card.appendChild(el('b','',x[0]));card.appendChild(labSetupField(x[1],x[2]));meta.appendChild(card)});b.appendChild(meta);var goal=labSetupPanel(m.goals,m.goalTitle,'lab-setup-goals','list'),steps=labSetupPanel(m.steps,m.stepsTitle,'lab-setup-steps','list');b.appendChild(goal);b.appendChild(steps);var result=labSetupPanel(m.results,m.resultTitle,'lab-setup-results','field');result.appendChild(el('div','lab-setup-rec-row'));var rec=result.querySelector('.lab-setup-rec-row');rec.appendChild(el('b','', 'التوصيات المستقلة:'));rec.appendChild(labSetupField(m.recommendations,'اكتب التوصيات التطويرية'));b.appendChild(result);labSetupSignoff(m,b);return b}
function labSetupPhysics(t,m){var b=el('div','ct lab-setup-content lab-setup-physics-content');b.appendChild(labSetupGov(m));b.appendChild(labSetupTitle(t));b.appendChild(labSetupSwitcher(labSetupVariant()));var basic=el('section','lab-setup-physics-basic');basic.appendChild(el('b','', 'البيانات الأساسية'));[['نطاق التجهيز:',m.scope,'نطاق التجهيز'],['الأجهزة والمجالات:',m.secondary,'الدوائر الكهربائية والبصريات والمغناطيسية والميكانيكا'],['الفترة:',m.year,'العام الدراسي والفصل'],['المستفيدون:',m.tertiary,'المستفيدون']].forEach(function(x){basic.appendChild(labSetupInfo(x[0],x[1],x[2]))});b.appendChild(basic);b.appendChild(labSetupPanel(m.goals,m.goalTitle,'lab-setup-physics-goals','list'));b.appendChild(labSetupPanel(m.steps,m.stepsTitle,'lab-setup-physics-steps','list'));b.appendChild(labSetupPanel(m.results,m.resultTitle,'lab-setup-physics-results','field'));var rec=labSetupPanel(m.recommendations,'التوصيات والمقترحات','lab-setup-physics-recommendations','field');b.appendChild(rec);labSetupSignoff(m,b);return b}
function labSetupChemistry(t,m){var b=el('div','ct lab-setup-content lab-setup-chemistry-content');b.appendChild(labSetupGov(m));b.appendChild(labSetupTitle(t));b.appendChild(labSetupSwitcher(labSetupVariant()));b.appendChild(labSetupPanel(m.goals,m.goalTitle,'lab-setup-chemistry-goals','list'));b.appendChild(labSetupPanel(m.steps,m.stepsTitle,'lab-setup-chemistry-steps','list'));var impact=labSetupPanel(m.results,'الأثر','lab-setup-chemistry-impact','field'),rec=el('div','lab-setup-chemistry-rec-row');rec.appendChild(el('b','', 'التوصيات:'));rec.appendChild(labSetupField(m.recommendations,'اكتب التوصيات'));impact.appendChild(rec);b.appendChild(impact);var side=el('aside','lab-setup-chemistry-side');side.appendChild(labSetupInfo('المجال العلمي:',m.scope,'المجال العلمي'));side.appendChild(labSetupInfo('المحاليل والتجارب:',m.secondary,'المحاليل القياسية وتجارب التفاعلات'));side.appendChild(labSetupInfo('الفترة الزمنية:',m.year,'العام الدراسي والفصل'));side.appendChild(labSetupInfo('المستفيدون:',m.tertiary,'المستفيدون'));b.appendChild(side);labSetupSignoff(m,b);return b}
function contentLabSetup(t){var v=labSetupVariant();if(!v)return labSetupChoice();labSetupEnsureDefaults(v);var m=LAB_SETUP_META[v];return v==='physics'?labSetupPhysics(t,m):v==='chemistry'?labSetupChemistry(t,m):labSetupBento(t,m)}
function content(t){
  if(t.custom==='lab-virtual')return contentLabVirtual(t);
  if(t.custom==='lab-weekly')return contentLabWeekly(t);
  if(t.custom==='lab-schedule')return contentLabSchedule(t);
  if(t.custom==='lab-setup')return contentLabSetup(t);
  if(t.custom==='visit')return contentVisit(t);
  if(t.custom==='plc')return contentPlc(t);
  if(t.custom==='card')return contentCard(t);
  if(t.custom==='tasks')return contentTasks(t);
  if(S.type==='نافس')return contentNafs(t);
  if(FR()==='plc')return contentStd(t);
  var b=el('div','ct'),hp0=el('div','hp');hp0.appendChild(hed('title',t.title||('تقرير '+S.type)));b.appendChild(hp0);
  var tb=el('div','tbl blk');
  t.f.forEach(function(f){tb.appendChild(el('div','lb',gl(f[1])));var v=el('div','cv'+(f[2]?' full':''));v.appendChild(ed(f[0],'—'));tb.appendChild(v)});
  b.appendChild(tb);
  var secs=xsecs(t);
  appendOrderedContent(b,t,secs,function(s){var r=el('div','sec blk'),lb0=el('div','lb');lb0.appendChild(hed('s_'+s[0],s[1]));r.appendChild(lb0);var c=el('div','cv');c.appendChild(body(s));r.appendChild(c);return r});
  if(tplOpt('appr',S.appr))b.appendChild(appr());
  return b;
}

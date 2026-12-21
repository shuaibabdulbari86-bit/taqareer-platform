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
function content(t){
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

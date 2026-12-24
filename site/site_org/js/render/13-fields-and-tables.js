/* ============================================================
   js/render/13-fields-and-tables.js
   جداول الحقول والتخطيط التلقائي وعناصر الوسائط (fiEl/evCanvas)
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var FIH=130;
function rowH(rows){return rows<=1?132:rows===2?80:54}
function fiLayout(i,count,stored){var h=rowH(Math.max(1,Math.ceil(count/3))),c=i%3,r=Math.floor(i/3);return {x:68-c*34,y:r*(h+6),w:32,h:h,f:stored&&stored.f==='n'?'n':'c',z:1}}
function fiDef(i,count){return fiLayout(i,count==null?Math.max(PK.length,i+1):count)}
function fiActual(k,i){var stored=S.fi&&S.fi[k];return S.fiManual&&stored?stored:fiLayout(i,PK.length,stored)}
function autoLay(){if(!S.fi)S.fi={};PK.forEach(function(k,i){S.fi[k]=fiLayout(i,PK.length,S.fi[k])})}
function minH(){var m=100;PK.forEach(function(k,i){var f=fiActual(k,i);m=Math.max(m,f.y+f.h+8)});return m}
function zhv(){return Math.max(S.zh||142,minH())}
function select(d){document.querySelectorAll('.fi.sel').forEach(function(x){x.classList.remove('sel')});if(d)d.classList.add('sel')}
document.addEventListener('pointerdown',function(e){if(!e.target.closest('.fi'))select(null)});
function fsz(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function mediaNode(i){var b=PB[i]||{},t=b.type||'',nm=b.name||'';
  if(/^video\//.test(t)){var d=el('div','mv'),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='metadata';v.src=P[i]+'#t=0.1';d.appendChild(v);d.appendChild(el('b','pl','▶'));d.appendChild(el('span','nm',nm));return d}
  if(t&&!/^image\//.test(t)){var c=el('div','mf');c.appendChild(el('i',null,/^audio\//.test(t)?'🎧':'📄'));c.appendChild(el('span','nm',nm||'ملف'));c.appendChild(el('small',null,(/^audio\//.test(t)?'تسجيل صوتي':'ملف')+(b.size?' · '+fsz(b.size):'')));return c}
  var im=new Image();im.src=P[i];im.alt='شاهد';im.draggable=false;return im}
function fiEl(k,i,box,size){
  var f=fiActual(k,i),d=el('div','fi');d.tabIndex=0;d.setAttribute('role','img');d.setAttribute('aria-label','صورة شاهد. الأسهم للتحريك، + و − للحجم، Delete للحذف');
  var im=mediaNode(i);d.appendChild(im);
  function paint(){d.style.cssText='left:'+f.x+'%;top:'+f.y+'px;width:'+f.w+'%;height:'+f.h+'px;z-index:'+(f.z||1);im.style.objectFit=f.f==='n'?'contain':'cover';var vv=im.querySelector&&im.querySelector('video');if(vv)vv.style.objectFit=im.style.objectFit}
  paint();
  var tb=el('div','fb');
  [['⤢','ملء / احتواء',function(){f.f=f.f==='n'?'c':'n';paint();done()}],['↑','إلى الأمام',function(){var mz=0;for(var kk in S.fi)mz=Math.max(mz,S.fi[kk].z||1);f.z=mz+1;paint();done()}],['×','حذف الصورة',function(){rmPhoto(i)}]].forEach(function(b){var x=el('button',null,b[0]);x.type='button';x.title=b[1];x.setAttribute('aria-label',b[1]);x.addEventListener('pointerdown',function(e){e.stopPropagation()});x.addEventListener('click',b[2]);tb.appendChild(x)});
  d.appendChild(tb);var hd=el('i','rzh');d.appendChild(hd);
  function done(){
    if(!S.fi)S.fi={};
    if(!S.fiManual){PK.forEach(function(pk,j){S.fi[pk]=fiLayout(j,PK.length,S.fi[pk])});S.fiManual=true}
    S.fi[k]=f;size();save();schedule()
  }
  function drag(e,mode){e.preventDefault();e.stopPropagation();select(d);d.focus({preventScroll:true});var zr=box.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,o={x:f.x,y:f.y,w:f.w,h:f.h};
    function mv(ev){var dx=(ev.clientX-sx)/zr.width*100,dy=(ev.clientY-sy)/scl();
      if(mode==='m'){f.x=Math.max(0,Math.min(100-f.w,o.x+dx));f.y=Math.max(0,o.y+dy)}else{f.w=Math.max(8,Math.min(100-f.x,o.w+dx));f.h=Math.max(40,o.h+dy)}
      paint();size()}
    function up(){window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);done()}
    window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)}
  d.addEventListener('pointerdown',function(e){if(e.target.closest('.fb')||e.target===hd)return;drag(e,'m')});
  hd.addEventListener('pointerdown',function(e){drag(e,'r')});
  d.addEventListener('keydown',function(e){var st=e.shiftKey?5:1,sy=e.shiftKey?20:4,u=true;
    if(e.key==='ArrowLeft')f.x=Math.max(0,f.x-st);else if(e.key==='ArrowRight')f.x=Math.min(100-f.w,f.x+st);else if(e.key==='ArrowUp')f.y=Math.max(0,f.y-sy);else if(e.key==='ArrowDown')f.y+=sy;
    else if(e.key==='+'||e.key==='='){f.w=Math.min(100-f.x,f.w+2);f.h+=8}else if(e.key==='-'){f.w=Math.max(8,f.w-2);f.h=Math.max(40,f.h-8)}
    else if(e.key==='Delete'||e.key==='Backspace'){rmPhoto(i);return}else u=false;
    if(u){e.preventDefault();paint();done()}});
  return d;
}
function evCanvas(){
  var wrap=el('div','evz'),bar=el('div','evt'),box=el('div','evbox');
  wrap.dataset.empty=PK.length?'false':'true';
  var ad=el('button','add','+ إضافة شواهد');ad.type='button';ad.addEventListener('click',function(){qrOpen('inline')});
  var rs=el('button','add','↺ ترتيب تلقائي');rs.type='button';rs.addEventListener('click',function(){S.fiManual=false;autoLay();S.zh=null;save();render()});
  bar.appendChild(ad);bar.appendChild(rs);bar.appendChild(el('small','','اسحب الصورة لنقلها، واسحب النقطة الزرقاء لتغيير حجمها'));wrap.appendChild(bar);
  function size(){box.style.height=zhv()+'px'}size();
  PK.forEach(function(k,i){box.appendChild(fiEl(k,i,box,size))});
  for(var j=P.length;j<3;j++){var d=el('button','evph','＋ إضافة صورة'),fd=fiDef(j,Math.max(PK.length,3));d.type='button';d.style.cssText='left:'+fd.x+'%;top:'+fd.y+'px;width:'+fd.w+'%;height:'+fd.h+'px';d.addEventListener('click',function(){qrOpen('inline')});box.appendChild(d)}
  var hd=el('div','evh');hd.title='اسحب لتغيير ارتفاع المنطقة';
  hd.addEventListener('pointerdown',function(e){e.preventDefault();var sy=e.clientY,o=zhv();function mv(ev){S.zh=Math.max(minH(),o+(ev.clientY-sy)/scl());size()}function up(){window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);save();schedule()}window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)});
  box.appendChild(hd);wrap.appendChild(box);return wrap;
}
function vmv(){var r=el('div','vmv blk');[['رؤية المدرسة','sv'],['الرسالة','sm'],['القيم','sval']].forEach(function(x){var c=el('div','vc');c.appendChild(el('div','vh',x[0]));var b=el('div','vb');b.appendChild(ed(x[1],'اكتب هنا','para'));c.appendChild(b);r.appendChild(c)});return r}

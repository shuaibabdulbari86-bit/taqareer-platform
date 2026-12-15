/* ============================================================
   js/ui/23-progress-nav.js
   شريط التقدم والتنقل بين الصفحات وترقيمها
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- progress ---- */
var NAV=[['pg-cover','الغلاف',function(){return S.school.trim()&&S.teacher.trim()&&S.principal.trim()}],
 ['pg-content','المحتوى',function(){var t=T[S.type];if(t.custom==='tasks')return get('ttl').trim()&&get('s_tgoal').trim();if(t.custom==='plc')return get('ptopic').trim()&&L('plcg').some(function(x){return x.trim()});if(t.custom==='card')return get('cname').trim();if(t.custom==='visit')return get('vtopic').trim()&&VI().some(function(r){return r.r>=0});return get('target').trim()&&xsecs(t).every(function(s){return s[2]==='p'?get('s_'+s[0]).trim():L(s[0]).some(function(x){return x.trim()})})}],
 ['pg-ev','الشواهد',function(){return S.url.trim()||P.length}],
 ['pg-end','الختام',function(){return true}]];
function nav(){var u=$('#nav');u.innerHTML='';NAV.forEach(function(n){if(!document.getElementById(n[0]))return;var li=el('li');li.innerHTML='<a href="#'+n[0]+'" data-n="'+n[0]+'"><i>✓</i>'+n[1]+'</a>';u.appendChild(li)})}
function prog(){
  var d=0,tot=0;NAV.forEach(function(n,i){var ok=!!n[2]();if(i<3&&document.getElementById(n[0])){tot++;if(ok)d++}var a=$('[data-n="'+n[0]+'"]');a&&a.classList.toggle('done',ok)});
  var p=Math.round(d/Math.max(1,tot)*100);$('#ring').style.setProperty('--p',p);$('#pct').textContent=p+'%';
}
function renumber(){document.querySelectorAll('.pg').forEach(function(p,i){var n=p.querySelector('.pn');if(n)n.textContent=(S.pn&&i>0)?(i+1):''})}

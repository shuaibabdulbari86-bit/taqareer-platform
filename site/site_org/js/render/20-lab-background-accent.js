/* ============================================================
   Laboratory background accent compositor
   ------------------------------------------------------------
   The JPG remains the page background. Each mask stores the source
   lightness/saturation in RGB and the recolourable area in alpha.
   ============================================================ */

var LAB_ACCENT_SPECS={
  'f-lab-virtual':{image:'./assets/lab-virtual-original-slide-08.jpg',mask:'./assets/lab-virtual-original-slide-08-accent-mask.png'},
  'f-lab-weekly':{image:'./assets/lab-weekly-original-slide-04.jpg',mask:'./assets/lab-weekly-original-slide-04-accent-mask.png'},
  'f-lab-schedule':{image:'./assets/lab-occupancy-original-slide-07.jpg',mask:'./assets/lab-occupancy-original-slide-07-accent-mask.png'},
  'f-lab-setup-general':{image:'./assets/lab-setup-original-slide-01.jpg',mask:'./assets/lab-setup-original-slide-01-accent-mask.png'},
  'f-lab-setup-biology':{image:'./assets/lab-setup-original-slide-13.jpg',mask:'./assets/lab-setup-original-slide-13-accent-mask.png'},
  'f-lab-setup-physics':{image:'./assets/lab-setup-original-slide-14.jpg',mask:'./assets/lab-setup-original-slide-14-accent-mask.png'},
  'f-lab-setup-chemistry':{image:'./assets/lab-setup-original-slide-15.jpg',mask:'./assets/lab-setup-original-slide-15-accent-mask.png'}
};
var LAB_ACCENT_CLASSES=Object.keys(LAB_ACCENT_SPECS),LAB_ACCENT_MAX_CACHE=6;
var LAB_ACCENT_MASKS=Object.create(null),LAB_ACCENT_RESULTS=Object.create(null),LAB_ACCENT_RESULT_ORDER=[];
var LAB_ACCENT_GENERATION=0,LAB_ACCENT_READY=Promise.resolve(true),LAB_ACCENT_SCHEDULE_TIMER=null,LAB_ACCENT_SCHEDULE_RESOLVE=null;

function labAccentPromiseImage(url){
  if(LAB_ACCENT_MASKS[url])return LAB_ACCENT_MASKS[url];
  LAB_ACCENT_MASKS[url]=new Promise(function(resolve,reject){
    var img=new Image();
    img.onload=function(){resolve(img)};
    img.onerror=function(){reject(new Error('تعذر تحميل قناع لون قالب المختبر: '+url))};
    img.src=url;
  });
  return LAB_ACCENT_MASKS[url];
}
function labAccentParseColor(value){
  value=String(value||'').trim();var m;
  if((m=/^#([0-9a-f]{6})$/i.exec(value)))return [parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16)];
  if((m=/^rgb\(\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*\)$/i.exec(value)))return [Number(m[1]),Number(m[2]),Number(m[3])].map(function(v){return v<=1?v*255:v>100&&value.indexOf('%')>-1?255:v});
  return null;
}
function labAccentRgbToHsl(rgb){
  var r=rgb[0]/255,g=rgb[1]/255,b=rgb[2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,h=0,s=0,l=(max+min)/2;
  if(d){s=l>.5?d/(2-max-min):d/(max+min);if(max===r)h=(g-b)/d+(g<b?6:0);else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h/=6}
  return [h,s,l];
}
function labAccentHueToRgb(p,q,t){if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p}
function labAccentHslToRgb(h,s,l){
  var r,g,b,q,p;if(!s)return [l*255,l*255,l*255];
  q=l<.5?l*(1+s):l+s-l*s;p=2*l-q;
  r=labAccentHueToRgb(p,q,h+1/3);g=labAccentHueToRgb(p,q,h);b=labAccentHueToRgb(p,q,h-1/3);
  return [r*255,g*255,b*255];
}
function labAccentCacheTouch(key){
  var i=LAB_ACCENT_RESULT_ORDER.indexOf(key);if(i>-1)LAB_ACCENT_RESULT_ORDER.splice(i,1);LAB_ACCENT_RESULT_ORDER.push(key);
  while(LAB_ACCENT_RESULT_ORDER.length>LAB_ACCENT_MAX_CACHE){delete LAB_ACCENT_RESULTS[LAB_ACCENT_RESULT_ORDER.shift()]}
}
function labAccentBuild(spec,color,key){
  var hsl=labAccentRgbToHsl(color);
  return labAccentPromiseImage(spec.mask).then(function(maskImage){
    var w=maskImage.naturalWidth||maskImage.width,h=maskImage.naturalHeight||maskImage.height;
    if(!w||!h)throw new Error('قناع لون قالب المختبر بلا أبعاد');
    var source=document.createElement('canvas');source.width=w;source.height=h;
    var sourceCtx=source.getContext('2d'),data;
    if(!sourceCtx)throw new Error('Canvas غير متاح لمعالجة قناع قالب المختبر');
    sourceCtx.drawImage(maskImage,0,0,w,h);data=sourceCtx.getImageData(0,0,w,h).data;
    var out=document.createElement('canvas');out.width=w;out.height=h;var outCtx=out.getContext('2d'),outData=outCtx.createImageData(w,h),o=outData.data;
    for(var i=0;i<data.length;i+=4){
      var alpha=data[i+3];if(!alpha)continue;
      var light=data[i]/255,sourceSat=data[i+1]/255;
      var sat=Math.max(.22,Math.min(.9,hsl[1]*Math.max(.25,Math.min(1,sourceSat/.78))));
      var rgb=labAccentHslToRgb(hsl[0],sat,light);
      o[i]=Math.round(rgb[0]);o[i+1]=Math.round(rgb[1]);o[i+2]=Math.round(rgb[2]);o[i+3]=alpha;
    }
    outCtx.putImageData(outData,0,0);
    return {url:out.toDataURL('image/png'),width:w,height:h,key:key};
  });
}
function labAccentCachedOverlay(spec,color){
  var key=spec.image+'|'+spec.mask+'|'+color,entry=LAB_ACCENT_RESULTS[key];
  if(entry){labAccentCacheTouch(key);return entry.promise}
  entry={promise:labAccentBuild(spec,color,key)};LAB_ACCENT_RESULTS[key]=entry;labAccentCacheTouch(key);
  entry.promise.catch(function(){if(LAB_ACCENT_RESULTS[key]===entry)delete LAB_ACCENT_RESULTS[key]});
  return entry.promise;
}
function labAccentPage(root){
  var pages=root&&root.querySelectorAll?root.querySelectorAll('.pg'):[];
  for(var i=0;i<pages.length;i++)for(var j=0;j<LAB_ACCENT_CLASSES.length;j++)if(pages[i].classList.contains(LAB_ACCENT_CLASSES[j]))return {page:pages[i],spec:LAB_ACCENT_SPECS[LAB_ACCENT_CLASSES[j]]};
  return null;
}
function labAccentRemove(root){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('.lab-accent-canvas').forEach(function(canvas){canvas.remove()});
}
function labAccentSelectedColor(){
  var value=window.getComputedStyle(document.documentElement).getPropertyValue('--lab-acc').trim();
  return labAccentParseColor(value);
}
function labAccentPaint(page,overlay){
  var canvas=page.querySelector('.lab-accent-canvas');
  if(!canvas){canvas=document.createElement('canvas');canvas.className='lab-accent-canvas';canvas.setAttribute('aria-hidden','true');page.insertBefore(canvas,page.firstChild)}
  canvas.width=overlay.width;canvas.height=overlay.height;canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;';
  var ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas غير متاح لعرض لون قالب المختبر');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  var image=new Image();
  return new Promise(function(resolve,reject){
    image.onload=function(){ctx.drawImage(image,0,0,canvas.width,canvas.height);canvas.dataset.accentColor=overlay.key.split('|').pop();resolve(true)};
    image.onerror=function(){reject(new Error('تعذر فك طبقة لون قالب المختبر'))};
    image.src=overlay.url;
  });
}
function labAccentRefresh(root){
  if(LAB_ACCENT_SCHEDULE_TIMER){clearTimeout(LAB_ACCENT_SCHEDULE_TIMER);LAB_ACCENT_SCHEDULE_TIMER=null;if(LAB_ACCENT_SCHEDULE_RESOLVE){LAB_ACCENT_SCHEDULE_RESOLVE(true);LAB_ACCENT_SCHEDULE_RESOLVE=null}}
  var token=++LAB_ACCENT_GENERATION,found=labAccentPage(root);labAccentRemove(root);
  if(!found){LAB_ACCENT_READY=Promise.resolve(true);return LAB_ACCENT_READY}
  var color=labAccentSelectedColor();
  if(!color){LAB_ACCENT_READY=Promise.resolve(true);return LAB_ACCENT_READY}
  LAB_ACCENT_READY=labAccentCachedOverlay(found.spec,color).then(function(overlay){
    if(token!==LAB_ACCENT_GENERATION||!document.documentElement.contains(found.page))return false;
    return labAccentPaint(found.page,overlay);
  }).catch(function(error){console.error('[lab-background-accent]',error);return false});
  return LAB_ACCENT_READY;
}
function labAccentSchedule(root){
  if(LAB_ACCENT_SCHEDULE_TIMER)clearTimeout(LAB_ACCENT_SCHEDULE_TIMER);
  if(LAB_ACCENT_SCHEDULE_RESOLVE){LAB_ACCENT_SCHEDULE_RESOLVE(true);LAB_ACCENT_SCHEDULE_RESOLVE=null}
  var resolve;LAB_ACCENT_READY=new Promise(function(done){resolve=done});LAB_ACCENT_SCHEDULE_RESOLVE=resolve;
  LAB_ACCENT_SCHEDULE_TIMER=setTimeout(function(){
    LAB_ACCENT_SCHEDULE_TIMER=null;LAB_ACCENT_SCHEDULE_RESOLVE=null;
    labAccentRefresh(root).then(resolve,resolve);
  },60);
  return LAB_ACCENT_READY;
}
function labAccentAwait(){return LAB_ACCENT_READY||Promise.resolve(true)}

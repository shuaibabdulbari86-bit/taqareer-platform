/* ============================================================
   js/evidence/20-cloud-api.js
   إعدادات الشواهد السحابية وروابطها ورموزها
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

var CLOUD_KEY=KEY+'-cloud',CLOUD_DEFAULT='https://starter-function-bv2x.fra.appwrite.run',CLOUD_OWNER_PREFIX=KEY+'-cloud-owner-',dqBlob=null,dqHas=false,dqModeVal='qr',EV_Q=[],EV_LAST=[],cloudMetaTimer=null,lastCloudMetaSignature='',evChoiceResolve=null,currentCloudEvidenceBytes=0,currentCloudEvidenceCount=0,evUploadBusy=false,pendingCloudMetaSync=false;
function getCloudUrl(){try{var v=localStorage.getItem(CLOUD_KEY);if(v&&/(workers\.dev|cloudflareworkers\.com)/i.test(v))v=CLOUD_DEFAULT;return (v===null?CLOUD_DEFAULT:v).trim().replace(/\/+$/,'')}catch(e){return CLOUD_DEFAULT}}
function setCloudUrl(u){try{if(u)localStorage.setItem(CLOUD_KEY,u);else localStorage.removeItem(CLOUD_KEY)}catch(e){}}
function normalizeCloudReportUrl(reportUrl,endpoint){
  try{
    var u=new URL(reportUrl),b=new URL(endpoint);
    if(u.protocol==='http:'&&b.protocol==='https:'&&u.hostname.toLowerCase()===b.hostname.toLowerCase()){
      u.protocol='https:';
      return u.href;
    }
    return reportUrl;
  }catch(e){return reportUrl}
}
function getCloudShareToken(reportUrl,endpoint){
  try{
    var u=new URL(reportUrl),b=new URL(endpoint);
    if(b.protocol!=='https:')return '';
    var protoOk=(u.protocol==='https:')||(u.protocol==='http:'&&u.hostname.toLowerCase()===b.hostname.toLowerCase());
    if(!protoOk)return '';
    var m=u.pathname.match(/^\/s\/([A-Za-z0-9_-]{40,50})\/?$/);
    return m?m[1]:'';
  }catch(e){return ''}
}
function getCloudOwnerToken(token){try{return localStorage.getItem(CLOUD_OWNER_PREFIX+token)||''}catch(e){return ''}}
function saveCloudOwnerToken(token,secret){try{if(token&&secret)localStorage.setItem(CLOUD_OWNER_PREFIX+token,secret)}catch(e){}}
function scheduleCloudMetadataSync(){
  clearTimeout(cloudMetaTimer);
  if(evUploadBusy){pendingCloudMetaSync=true;return;}
  var ep=getCloudUrl(),token=getCloudShareToken(S.url,ep),owner=token?getCloudOwnerToken(token):'';
  if(!token||!owner)return;
  var data={ownerToken:owner,title:libTitle(),school:S.school||'',type:S.type||'',date:get('date')||''};
  var signature=token+'|'+JSON.stringify(data);
  if(signature===lastCloudMetaSignature)return;
  cloudMetaTimer=setTimeout(function(){
    fetch(ep+'/api/report/'+encodeURIComponent(token),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){if(!r.ok)throw Error('metadata-sync');lastCloudMetaSignature=signature;})
      .catch(function(){lastCloudMetaSignature='';});
  },900);
}

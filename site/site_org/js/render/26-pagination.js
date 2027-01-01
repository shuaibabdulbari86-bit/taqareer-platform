/* ============================================================
   js/render/26-pagination.js
   التقسيم التلقائي للصفحات ومراقبة تغيّر الحجم
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- automatic pagination (content + evidence) ---- */
function over(c){return c.scrollHeight>c.clientHeight}
var paginationWarnings={};
function pageNodeRect(n){
  if(n.nodeType===1)return n.getBoundingClientRect();
  var r=document.createRange();r.selectNode(n);return r.getBoundingClientRect();
}
function pageUnits(nodes,g){
  var units=[],pending=[],seen={};
  function add(ns,block){
    var key=block.dataset.pageId||block.dataset.lab||block.id;
    if(!key){
      var heading=block.querySelector('[aria-label^="تحرير العنوان:"]');
      if(heading)key=heading.getAttribute('aria-label');
    }
    if(!key){
      var field=block.querySelector('[data-k]');
      if(field)key=field.dataset.k;
    }
    if(!key)key=block.className||block.tagName.toLowerCase();
    key=String(key).trim().replace(/\s+/g,'-');
    var base=S.type+':'+g+':'+key;
    seen[base]=(seen[base]||0)+1;
    units.push({nodes:ns,block:block,id:base+(seen[base]>1?':'+seen[base]:'')});
  }
  nodes.forEach(function(n){
    if(n.nodeType===1&&n.classList.contains('blk')){
      pending.push(n);add(pending,n);pending=[];
    }else pending.push(n);
  });
  if(pending.length){
    if(units.length)units[units.length-1].nodes=units[units.length-1].nodes.concat(pending);
    else add(pending,pending[0].nodeType===1?pending[0]:document.createElement('div'));
  }
  return units;
}
function paginationCollection(unit){
  var found=[];
  if(unit.block.hasAttribute('data-pagination-kind')||unit.block.classList.contains('tbl')||unit.block.classList.contains('pgrid'))found.push(unit.block);
  found=found.concat([].slice.call(unit.block.querySelectorAll('[data-pagination-kind]')));
  [].slice.call(unit.block.querySelectorAll('.tbl')).concat([].slice.call(unit.block.querySelectorAll('.pgrid'))).forEach(function(grid){if(found.indexOf(grid)<0)found.push(grid)});
  if(found.length!==1)return null;
  if(found[0].classList.contains('tbl')||found[0].classList.contains('pgrid')){found[0].dataset.paginationKind='grid';markFieldGridRows(found[0])}
  return found[0];
}
function markFieldGridRows(collection){
  var children=[].slice.call(collection.children),pending=[],row=0;
  if(children.some(function(node){return node.hasAttribute('data-pagination-row')}))return;
  children.forEach(function(node){delete node.dataset.paginationRow});
  function flush(){pending.forEach(function(node){node.dataset.paginationRow=String(row)});pending=[];row++}
  for(var i=0;i<children.length;i+=2){var pair=children.slice(i,i+2);if(pair.length<2)break;var full=pair[1].classList.contains('full');
    if(full&&pending.length)flush();pending=pending.concat(pair);if(full||pending.length>=4)flush();}
  if(pending.length)flush();
}
function paginationGroups(collection){
  var children=[].slice.call(collection.children);
  if(collection.dataset.paginationKind==='list')return children.map(function(node){return {nodes:[node],start:Number(node.dataset.paginationIndex)||0}});
  if(collection.dataset.paginationKind!=='grid')return [];
  if(collection.classList.contains('tbl')||collection.classList.contains('pgrid'))markFieldGridRows(collection);
  var groups=[],byRow={};
  children.forEach(function(node){if(!node.hasAttribute('data-pagination-row'))return;var row=node.dataset.paginationRow;if(!byRow[row]){byRow[row]={nodes:[],start:groups.length};groups.push(byRow[row])}byRow[row].nodes.push(node)});
  return groups;
}
function paginationCollectionKey(unit,collection,g){
  if(collection.dataset.paginationKey)return collection.dataset.paginationKey;
  var key=S.type+':'+g+':'+unit.id+':'+collection.dataset.paginationKind;
  collection.dataset.paginationKey=key;return key;
}
function appendPaginationGroup(collection,group){
  if(collection.dataset.paginationKind==='list'&&!collection.children.length)collection.style.counterReset='n '+group.start;
  group.nodes.forEach(function(node){collection.appendChild(node)});
}
function removePaginationGroup(group){group.nodes.forEach(function(node){if(node.parentNode)node.parentNode.removeChild(node)})}
function makePaginationContinuation(unit,collection,key){
  if(collection===unit.block){var direct=unit.block.cloneNode(false);direct.removeAttribute('id');direct.classList.add('pagination-continuation');direct.dataset.paginationContinuation=key;return {root:direct,collection:direct}}
  var chain=[],node=collection;while(node&&node!==unit.block){chain.unshift(node);node=node.parentElement}
  if(node!==unit.block||!chain.length)return null;
  var root=unit.block.cloneNode(false),parent=root;root.removeAttribute('id');root.classList.add('pagination-continuation');root.dataset.paginationContinuation=key;
  chain.forEach(function(original){var copy=original.cloneNode(false);copy.removeAttribute('id');copy.removeAttribute('data-pagination-text-source');parent.appendChild(copy);parent=copy});
  return {root:root,collection:parent};
}
function isPaginationContinuation(node){for(var p=node;p;p=p.parentElement)if(p.hasAttribute('data-pagination-continuation'))return true;return false}
function restorePaginationContinuations(pages){
  var roots=[];pages.forEach(function(page){[].slice.call(page.querySelectorAll('[data-pagination-continuation]')).forEach(function(root){roots.push(root)})});
  roots.forEach(function(root){
    if(root.hasAttribute('data-pagination-text-row')){
      var textRowCollection=root.hasAttribute('data-pagination-key')?root:root.querySelector('[data-pagination-key]'),sourceCollection=null;
      [].slice.call(root.querySelectorAll('[data-pagination-text-key]')).forEach(function(part){
        var textKey=part.dataset.paginationTextKey,source=null;
        pages.some(function(page){return [].slice.call(page.querySelectorAll('[data-pagination-text-key]')).some(function(candidate){if(candidate.dataset.paginationTextKey===textKey&&(candidate.hasAttribute('data-pagination-text-source')||!isPaginationContinuation(candidate))){source=candidate;return true}return false})});
        if(source){source.textContent+=part.textContent;if(!sourceCollection)sourceCollection=source.closest('[data-pagination-key]')}
      });
      if(textRowCollection&&sourceCollection)[].slice.call(textRowCollection.children).forEach(function(child){
        if(!child.hasAttribute('data-pagination-row'))return;
        if(child.matches('[data-pagination-text-key], [data-pagination-text-key] *')||child.querySelector('[data-pagination-text-key]'))child.remove();
        else sourceCollection.appendChild(child);
      });
      root.remove();return;
    }
    var textContinuation=root.dataset.paginationTextContinuation;
    if(textContinuation){
      var textSource=null,textPart=root.matches('[data-pagination-text-key]')?root:root.querySelector('[data-pagination-text-key="'+textContinuation+'"]');
      pages.some(function(page){return [].slice.call(page.querySelectorAll('[data-pagination-text-key="'+textContinuation+'"][contenteditable]')).some(function(candidate){if(candidate.hasAttribute('data-pagination-text-source')||!isPaginationContinuation(candidate)){textSource=candidate;return true}return false})});
      if(textSource&&textPart&&textPart!==textSource)textSource.textContent+=textPart.textContent;
      root.remove();return;
    }
    var textKey=root.dataset.paginationTextKey;
    if(textKey){
      var source=null,part=root.querySelector('[data-pagination-text-key="'+textKey+'"]');
      pages.some(function(page){return [].slice.call(page.querySelectorAll('[data-pagination-text-key="'+textKey+'"]')).some(function(candidate){if(candidate.hasAttribute('data-pagination-text-source')||!isPaginationContinuation(candidate)){source=candidate;return true}return false})});
      if(source&&part)source.textContent+=part.textContent;
      root.remove();return;
    }
    var key=root.dataset.paginationContinuation,fragment=root.hasAttribute('data-pagination-key')?root:root.querySelector('[data-pagination-key]'),source=null;
    if(!key||!fragment)return;
    pages.some(function(page){return [].slice.call(page.querySelectorAll('[data-pagination-key]')).some(function(candidate){if(candidate.dataset.paginationKey===key&&!isPaginationContinuation(candidate)){source=candidate;return true}return false})});
    if(!source)return;
    [].slice.call(fragment.children).forEach(function(child){if(fragment.dataset.paginationKind==='list'||child.hasAttribute('data-pagination-row'))source.appendChild(child)});
    if(source.dataset.paginationKind==='list')source.style.counterReset='n 0';
    root.remove();
  });
}
function discardPaginationContinuations(key){
  [].slice.call(document.querySelectorAll('[data-pagination-continuation]')).forEach(function(root){if(root.dataset.paginationContinuation===key)root.remove()});
}
function unitBounds(unit){
  var first=pageNodeRect(unit.nodes[0]),last=pageNodeRect(unit.nodes[unit.nodes.length-1]);
  return {top:first.top,bottom:last.bottom,height:Math.max(0,last.bottom-first.top)};
}
function textBoundary(node,last){
  var root=node.nodeType===1?node:node.parentElement,walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),texts=[];
  while(walker.nextNode())if((walker.currentNode.nodeValue||'').trim())texts.push(walker.currentNode);
  if(!texts.length)return root.getBoundingClientRect();
  var t=last?texts[texts.length-1]:texts[0],value=t.nodeValue,start;
  if(last){start=value.length-1;while(start>0&&/\s/.test(value.charAt(start)))start--}
  else{start=0;while(start<value.length&&/\s/.test(value.charAt(start)))start++}
  var r=document.createRange();r.setStart(t,start);r.setEnd(t,Math.min(value.length,start+1));return r.getBoundingClientRect();
}
function boundaryAccessible(unit,last){
  var node=last?unit.nodes[unit.nodes.length-1]:unit.nodes[0],rect=textBoundary(node,last);
  if(!rect||(!rect.width&&!rect.height))return false;
  var el0=node.nodeType===1?node:node.parentElement;
  for(;el0;el0=el0.parentElement){
    var cs=getComputedStyle(el0),ox=cs.overflowX,oy=cs.overflowY;
    if(ox==='hidden'||ox==='clip'||oy==='hidden'||oy==='clip'){
      var b=el0.getBoundingClientRect();
      if(rect.left<b.left-1||rect.right>b.right+1||rect.top<b.top-1||rect.bottom>b.bottom+1)return false;
    }
  }
  return true;
}
function updatePaginationDiagnostics(g,items){
  var old=window.REPORT_PAGINATION_DIAGNOSTICS||[];
  window.REPORT_PAGINATION_DIAGNOSTICS=old.filter(function(x){return x.group!==g}).concat(items);
}
function reportOversized(g,page,ct,unit,available){
  var bounds=unitBounds(unit),ctRect=ct.getBoundingClientRect(),scale=ctRect.height?ct.clientHeight/ctRect.height:1;
  page.classList.add('pagination-overflow');
  var diagnostic={
    group:g,
    reportType:S.type,
    blockId:unit.id,
    blockType:unit.block.className||unit.block.tagName.toLowerCase(),
    height:Math.ceil(bounds.height*scale),
    availableHeight:Math.ceil(available),
    clippedAtA4:true,
    startAccessible:boundaryAccessible(unit,false),
    endAccessible:boundaryAccessible(unit,true),
    clippedOrHidden:!boundaryAccessible(unit,false)||!boundaryAccessible(unit,true),
    handled:false
  };
  diagnostic.scrollHeight=ct.scrollHeight;
  var warningKey=diagnostic.blockId+':'+diagnostic.height+':'+diagnostic.availableHeight;
  if(!paginationWarnings[warningKey]){
    paginationWarnings[warningKey]=true;
    console.warn('[pagination] Unhandled oversized block',diagnostic);
  }
  return diagnostic;
}
function newContentPage(g,index){
  var ct=el('div','ct'),p=frame('pg-'+g+'-auto-'+index,ct,1,g);
  p.dataset.paginationGenerated='true';
  return p;
}
function splitLongEditable(unit,current,currentCt,g,advancePage){
  var candidates=[];
  var editableSelector='[data-k][contenteditable], .hed-in[contenteditable]';
  unit.nodes.forEach(function(node){if(node.nodeType!==1)return;if(node.matches&&node.matches(editableSelector))candidates.push(node);candidates=candidates.concat([].slice.call(node.querySelectorAll(editableSelector)))});
  candidates=candidates.filter(function(field){return (field.textContent||'').length>=80&&!field.closest('.tbl,.pgrid')&&!field.querySelector('img,canvas,table')});
  candidates.sort(function(a,b){return b.textContent.length-a.textContent.length});
  if(!candidates.length)return false;
  var field=candidates[0],whole=field.textContent||'';
  var key=unit.id+':text';field.dataset.paginationTextKey=key;
  field.dataset.paginationTextSource='true';
  var remaining=whole,first=true;
  while(remaining.length){
    var target=field;
    if(!first){
      var shell;
      if(unit.block.contains(field))shell=makePaginationContinuation(unit,field,key);
      else{var detached=field.cloneNode(false);detached.removeAttribute('id');detached.classList.add('pagination-continuation');detached.dataset.paginationContinuation=key;shell={root:detached,collection:detached}}
      if(!shell)return false;
      shell.root.dataset.paginationTextContinuation=key;
      target=shell.collection;target.dataset.paginationTextKey=key;target.textContent='';
      currentCt.appendChild(shell.root);field=target;
    }else field.textContent='';
    var baseOver=over(currentCt),lo=0,hi=remaining.length,best=0;
    if(baseOver){field.textContent=remaining;return false}
    while(lo<=hi){var mid=(lo+hi)>>1;field.textContent=remaining.slice(0,mid);if(over(currentCt)){hi=mid-1}else{best=mid;lo=mid+1}}
    if(best<remaining.length){
      var cut=remaining.lastIndexOf(' ',best);
      if(cut>Math.floor(best*.55)){best=cut;field.textContent=remaining.slice(0,best);while(over(currentCt)&&best>0){var prior=remaining.lastIndexOf(' ',best-1);best=prior>0?prior:best-1;field.textContent=remaining.slice(0,best)}}
    }
    if(best<=0){field.textContent=remaining;return false}
    field.textContent=remaining.slice(0,best);
    remaining=remaining.slice(best);
    if(remaining.length){currentCt=advancePage()||currentCt;first=false}
  }
  return true;
}
function cloneGridCellForText(cell,fields,keys){
  var copy=cell.cloneNode(false);
  fields.forEach(function(field,index){
    if(!cell.contains(field))return;
    var chain=[],node=field;while(node&&node!==cell){chain.unshift(node);node=node.parentElement}
    if(node!==cell)return;
    var parent=copy;
    chain.forEach(function(original){var child=original.cloneNode(false);child.removeAttribute('id');child.removeAttribute('data-pagination-text-source');parent.appendChild(child);parent=child});
    parent.textContent='';parent.dataset.paginationTextKey=keys[index];
  });
  return copy;
}
function splitOversizedGridGroup(unit,sourceCollection,group,key,currentCt,g,advancePage){
  var fields=[];
  group.nodes.forEach(function(cell){
    if(cell.nodeType!==1)return;
    if(cell.matches&&cell.matches('[contenteditable]'))fields.push(cell);
    fields=fields.concat([].slice.call(cell.querySelectorAll('[contenteditable]')));
  });
  fields=fields.filter(function(field){return (field.textContent||'').length>=80&&!field.querySelector('img,canvas,table')});
  if(!fields.length)return false;
  var remaining=fields.map(function(field){return field.textContent||''}),keys=fields.map(function(field,index){var k=unit.id+':row:'+group.start+':'+index;field.dataset.paginationTextKey=k;field.dataset.paginationTextSource='true';return k});
  var firstCollection=group.nodes[0].parentElement;
  removePaginationGroup(group);
  var first=true;
  while(remaining.some(function(text){return text.length>0})){
    var fragmentCells,fragmentFields,activeCollection;
    if(first){
      fragmentCells=group.nodes;fragmentFields=fields;activeCollection=firstCollection;
      fragmentCells.forEach(function(cell){activeCollection.appendChild(cell)});
    }else{
      var shell=makePaginationContinuation(unit,sourceCollection,key);if(!shell)return false;
      shell.root.dataset.paginationTextRow='true';activeCollection=shell.collection;
      currentCt.appendChild(shell.root);
      fragmentCells=group.nodes.map(function(cell){return cloneGridCellForText(cell,fields,keys)});
      fragmentCells.forEach(function(cell){cell.dataset.paginationRow=group.nodes[0].dataset.paginationRow;activeCollection.appendChild(cell)});
      fragmentFields=keys.map(function(textKey){return activeCollection.querySelector('[data-pagination-text-key="'+textKey+'"]')});
    }
    fragmentFields.forEach(function(field){if(field)field.textContent=''});
    function setRatio(ratio){
      return remaining.map(function(text,index){
        if(!text.length)return '';
        var end=Math.floor(text.length*ratio);
        if(end>0&&end<text.length){var space=text.lastIndexOf(' ',end);if(space>Math.floor(end*.5))end=space}
        return text.slice(0,end);
      });
    }
    var lo=0,hi=10000,best=0,bestParts=[];
    while(lo<=hi){var mid=(lo+hi)>>1,parts=setRatio(mid/10000);fragmentFields.forEach(function(field,index){if(field)field.textContent=parts[index]});
      if(!over(currentCt)){best=mid;bestParts=parts;lo=mid+1}else hi=mid-1;}
    if(best===0){fragmentFields.forEach(function(field,index){if(field)field.textContent=remaining[index]});return false}
    fragmentFields.forEach(function(field,index){if(field)field.textContent=bestParts[index]});
    remaining=remaining.map(function(text,index){return text.slice(bestParts[index].length)});
    if(remaining.some(function(text){return text.length>0})){currentCt=advancePage()||currentCt;first=false}
  }
  return {collection:activeCollection};
}
document.addEventListener('input',function(event){
  var field=event.target;if(!field||!field.dataset||!field.dataset.paginationTextKey||field._paginationRelay)return;
  var textKey=field.dataset.paginationTextKey,parts=[].slice.call(document.querySelectorAll('[data-pagination-text-key][contenteditable]')).filter(function(part){return part.dataset.paginationTextKey===textKey}),source=parts.filter(function(part){return part.hasAttribute('data-pagination-text-source')||!isPaginationContinuation(part)})[0];
  if(!source)return;
  source.textContent=parts.map(function(part){return part.textContent||''}).join('');
  parts.forEach(function(part){if(part!==source)part.textContent=''});
  source._paginationRelay=true;source.dispatchEvent(new Event('input',{bubbles:true}));source._paginationRelay=false;
});
/* ===== تكملة حقول تقارير المختبر =====
   يعاد بناؤها بعد كل تقسيم؛ ويُفحص كل صفحات المحتوى لا الصفحة الأولى فقط. */
var LAB_ANNEX_TYPES=['lab-virtual','lab-weekly','lab-schedule','lab-setup'];
function isLabAnnexReport(){return !!(T[S.type]&&LAB_ANNEX_TYPES.indexOf(T[S.type].custom)>-1)}
function clearLabAnnex(){
  [].slice.call(document.querySelectorAll('.pg[data-lab-annex]')).forEach(function(page){page.remove()});
  [].slice.call(document.querySelectorAll('[data-annex]')).forEach(function(field){field.removeAttribute('data-annex')});
  [].slice.call(document.querySelectorAll('.lab-signoff-expanded')).forEach(function(node){node.classList.remove('lab-signoff-expanded')});
}
function labBoxOverflows(node){
  if(!node||!node.getClientRects().length)return false;
  var style=getComputedStyle(node);
  if(style.display==='none'||style.visibility==='hidden'||!node.clientHeight||!node.clientWidth)return false;
  return node.scrollHeight>node.clientHeight+2||node.scrollWidth>node.clientWidth+2;
}
function labAnnexLabel(field,page){
  var row=field.closest('.lab-weekly-info-row,.lab-virtual-info-row,.lab-setup-info-row,.lab-schedule-info-row,.lab-weekly-meta-row,.lab-schedule-impact-row,.lab-setup-signoff-row,.lab-weekly-signoff-row,.lab-virtual-signoff-row,.lab-schedule-signoff-row');
  var labelNode=row&&row.querySelector(':scope > b,:scope > .lab-weekly-info-key,:scope > .lab-virtual-info-key,:scope > .lab-schedule-info-key');
  var li=field.closest('li');
  var box=field.closest('.lab-weekly-signoff,.lab-virtual-signoff,.lab-schedule-signoff,.lab-setup-signoff,.lab-setup-school-line,.lab-setup-meta-card,.lab-weekly-info,.lab-virtual-info,.lab-schedule-side-card,.lab-weekly-column,.lab-virtual-column,.lab-setup-panel,.lab-setup-physics-basic,.lab-setup-chemistry-side');
  var heading=box&&box.querySelector('.lab-weekly-info-label,.lab-virtual-info-label,.lab-schedule-side-title,.lab-weekly-column-head .hed-in,.lab-virtual-column-head .hed-in,.lab-setup-panel-head .hed-in,.lab-schedule-panel-head .hed-in,:scope > b');
  var section='بيانات التقرير';
  if(box){
    if(/signoff/.test(box.className))section='التوقيعات والاعتماد';
    else if(/school-line/.test(box.className))section='بيانات المدرسة';
    else if(heading&&heading.textContent.trim())section=heading.textContent.trim();
    else if(/physics-basic/.test(box.className))section='البيانات الأساسية';
    else if(/chemistry-side/.test(box.className))section='بيانات المختبر الكيميائي';
    else if(/meta-card/.test(box.className))section=(box.querySelector(':scope > b')||{}).textContent||'بيانات التجهيز';
  }
  var label=labelNode?labelNode.textContent.trim():'';
  if(!label&&li)label='البند '+([].indexOf.call(li.parentNode.children,li)+1);
  if(!label&&field.previousElementSibling&&/^(B|LABEL|SPAN)$/.test(field.previousElementSibling.tagName)&&!field.previousElementSibling.hasAttribute('contenteditable'))label=field.previousElementSibling.textContent.trim();
  if(!label&&row){var prior=row.querySelector('b');if(prior)label=prior.textContent.trim()}
  return {section:String(section||'بيانات التقرير').replace(/[:：]+$/,'').trim(),label:String(label||'').replace(/[:：\/\s]+$/,'').trim()};
}
function labFieldEligible(field){
  if(!field||field.hasAttribute('data-annex')||!field.matches('[contenteditable]')||isPaginationContinuation(field)||field.closest('.tools,.rm,.qrbox,.agrid,.lab-annex'))return false;
  return (field.textContent||'').trim().length>=8;
}
function labCollisionField(page,seen){
  var fields=[].slice.call(page.querySelectorAll('.ct [contenteditable]')).filter(function(field){return labFieldEligible(field)&&seen.indexOf(field)<0}),best=null;
  for(var i=0;i<fields.length;i++){
    var a=fields[i].getBoundingClientRect();if(!a.width||!a.height)continue;
    for(var j=i+1;j<fields.length;j++){
      var b=fields[j].getBoundingClientRect();
      var overlapX=Math.min(a.right,b.right)-Math.max(a.left,b.left),overlapY=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if(overlapX>3&&overlapY>Math.min(a.height,b.height)*.35){
        var choice=fields[i].textContent.length>=fields[j].textContent.length?fields[i]:fields[j];
        if(!best||choice.textContent.length>best.textContent.length)best=choice;
      }
    }
  }
  return best;
}
function markLabOverflow(page){
  var entries=[],seen=[];
  function mark(field){
    if(!labFieldEligible(field)||seen.indexOf(field)>-1)return false;
    seen.push(field);
    var info=labAnnexLabel(field,page);info.text=field.textContent;info.field=field;
    /* Keep original layout unchanged during measurements; the final annex marker is applied after detection. */
    entries.push(info);return true;
  }
  /* These compact rows clip long values even when their parent does not report scroll overflow. */
  [].slice.call(page.querySelectorAll('.lab-weekly-info-row [contenteditable],.lab-virtual-info-row [contenteditable],.lab-setup-physics-basic [contenteditable],.lab-setup-chemistry-side [contenteditable],.lab-setup-school-line [contenteditable],.lab-weekly-signoff [contenteditable],.lab-virtual-signoff [contenteditable],.lab-schedule-signoff [contenteditable],.lab-setup-signoff [contenteditable]')).forEach(function(field){if((field.textContent||'').trim().length>=25)mark(field)});
  var boxes=[].slice.call(page.querySelectorAll('section,aside,[class*=signoff],[class*=school-line],[class$=-card],[class*=meta-card],[class*=info-value],[class*=column-body],[class*=panel-body]'));
  for(var guard=0;guard<120;guard++){
    var candidate=null;
    boxes.some(function(box){
      /* The page itself is a clipping boundary, not a movable card. */
      if(box.classList.contains('pg')||!labBoxOverflows(box)||box.closest('.agrid,.qrbox,.tools'))return false;
      var inside=[].slice.call(box.querySelectorAll('[contenteditable]')).filter(function(field){return labFieldEligible(field)&&seen.indexOf(field)<0});
      if(box.matches('[contenteditable]')&&labFieldEligible(box)&&seen.indexOf(box)<0)inside.push(box);
      inside.forEach(function(field){if(!candidate||field.textContent.length>candidate.textContent.length)candidate=field});
      return !!candidate;
    });
    if(!candidate)candidate=labCollisionField(page,seen);
    if(!candidate||!mark(candidate))break;
  }
  /* When one fixed card is already crowded, move its other long values with it. */
  entries.slice().forEach(function(entry){
    var group=entry.field.closest('.lab-weekly-info,.lab-virtual-info,.lab-schedule-side-card,.lab-setup-meta-card,.lab-setup-physics-basic,.lab-setup-chemistry-side,.lab-weekly-signoff,.lab-virtual-signoff,.lab-schedule-signoff,.lab-setup-signoff,.lab-setup-school-line');
    if(!group)return;
    [].slice.call(group.querySelectorAll('[contenteditable]')).forEach(function(field){if((field.textContent||'').trim().length>=25)mark(field)});
  });
  /* Exact check: any value cut by a clipping ancestor (a long list inside a
     fixed card, for example) must also move to the continuation page. */
  [].slice.call(page.querySelectorAll('.ct [contenteditable]')).forEach(function(field){
    if(seen.indexOf(field)>-1||!field.textContent.trim()||isPaginationContinuation(field)||field.closest('.tools,.rm,.qrbox,.agrid,.lab-annex')||!field.getClientRects().length)return;
    var r=field.getBoundingClientRect();
    for(var node=field;node&&node!==page;node=node.parentElement){
      var style=getComputedStyle(node);if(style.overflowX==='visible'&&style.overflowY==='visible')continue;
      var box=node.getBoundingClientRect();
      if(r.bottom>box.bottom+3||r.top<box.top-3){var info=labAnnexLabel(field,page);info.text=field.textContent;info.field=field;seen.push(field);entries.push(info);break}
    }
  });
  entries.sort(function(a,b){return a.field.compareDocumentPosition(b.field)&4?-1:1});
  return entries;
}
function appendLabAnnexPage(last,state){
  var ct=el('div','ct lab-annex'),page=frame('pg-c-lab-annex-'+(++state.count),ct,1,'c');
  page.dataset.paginationGenerated='true';page.dataset.labAnnex='true';
  var title=el('div','lab-annex-title');title.appendChild(el('span','', 'تكملة البيانات'));page.appendChild(title);
  last.parentNode.insertBefore(page,last.nextSibling);state.last=page;state.ct=ct;return ct;
}
function buildLabAnnex(){
  if(!isLabAnnexReport())return;
  var pages=[].slice.call(document.querySelectorAll('.pg[data-g="c"]:not([data-lab-annex])'));
  if(!pages.length)return;
  var wasPv=document.body.classList.contains('pv');document.body.classList.add('pv');
  try{
    var entries=[];
    pages.forEach(function(page){
      if(!page.querySelector('.ct')||!page.clientHeight)return;
      var found=markLabOverflow(page);found.forEach(function(entry){entries.push(entry)});
    });
    if(!entries.length)return;
    entries.sort(function(a,b){
      var pos=a.field.compareDocumentPosition(b.field);
      return pos&4?-1:pos&2?1:0;
    });
    entries.forEach(function(entry,index){entry.n=index+1;entry.field.setAttribute('data-annex',String(index+1))});
    var state={count:0,last:pages[pages.length-1],ct:null},section=null;
    var ct=appendLabAnnexPage(state.last,state);
    entries.forEach(function(entry){
      var remaining=String(entry.text||''),part=0;
      while(remaining.length){
        var needHeading=section!==entry.section;
        var heading=needHeading?el('h3','',entry.section):null;
        var row=el('p'),label=part===0?el('b','',entry.n+'. '+(entry.label?entry.label+': ':'')):el('b','','(متابعة): ');
        var value=el('span','',remaining);
        if(label)row.appendChild(label);row.appendChild(value);
        if(heading)ct.appendChild(heading);ct.appendChild(row);
        if(!over(ct)){section=entry.section;break}
        row.remove();if(heading)heading.remove();
        if(ct.children.length){ct=appendLabAnnexPage(state.last,state);continue}
        /* Empty page: binary-search the largest safe character chunk; fall back to characters for long URLs/names. */
        if(heading)ct.appendChild(heading);
        row=el('p');if(label)row.appendChild(label);value=el('span');row.appendChild(value);ct.appendChild(row);
        var lo=0,hi=remaining.length,best=0;
        while(lo<=hi){var mid=(lo+hi)>>1;value.textContent=remaining.slice(0,mid);if(over(ct)){hi=mid-1}else{best=mid;lo=mid+1}}
        if(best<remaining.length){var boundary=remaining.lastIndexOf(' ',best);if(boundary>Math.floor(best*.65))best=boundary+1}
        if(best<=0){
          /* A long label can consume the remaining line. Retry without the label before giving up. */
          if(label&&label.parentNode){label.remove();lo=0;hi=remaining.length;best=0;
            while(lo<=hi){var retry=(lo+hi)>>1;value.textContent=remaining.slice(0,retry);if(over(ct)){hi=retry-1}else{best=retry;lo=retry+1}}
          }
          if(best<=0){
            row.remove();if(heading)heading.remove();
            /* Never hide the source value if even the first character cannot be laid out. */
            entries.forEach(function(item){if(item===entry)item.field.removeAttribute('data-annex')});
            console.warn('[lab-annex] Could not place this value; it remains visible in its original field.',entry.label||entry.section);
            break;
          }
        }
        value.textContent=remaining.slice(0,best);remaining=remaining.slice(best);part++;section=entry.section;
        if(remaining.length)ct=appendLabAnnexPage(state.last,state);
      }
    });
  }finally{if(!wasPv)document.body.classList.remove('pv')}
}
/* Schedule report: page 1 is the fixed slide; the operational table and the
   indicators flow to following pages, splitting by table row. */
function paginateLabSchedule(pages){
  var first=pages[0],ct=first.querySelector('.lab-schedule-content');if(!ct)return;
  var box=null,indicators=null,rows=[];
  pages.forEach(function(page){
    box=box||page.querySelector('.lab-schedule-table-box:not([data-schedule-part])');
    indicators=indicators||page.querySelector('.lab-schedule-indicators');
  });
  var grid=box&&box.querySelector('.agrid');if(!grid)return;
  pages.forEach(function(page){[].slice.call(page.querySelectorAll('.agrid>[data-pagination-row]')).forEach(function(cell){rows.push(cell)})});
  rows.forEach(function(cell){grid.appendChild(cell)});
  ct.appendChild(box);if(indicators)ct.appendChild(indicators);
  pages.slice(1).forEach(function(page){page.remove()});
  var last=first,current=null,index=1;
  function addPage(){var page=newContentPage('c',++index),title=el('div','lab-annex-title',T[S.type].title);page.appendChild(title);last.parentNode.insertBefore(page,last.nextSibling);last=page;current=page.querySelector('.ct');return current}
  addPage().appendChild(box);
  var groups=[];
  rows.forEach(function(cell){var n=cell.getAttribute('data-pagination-row');if(!groups.length||groups[groups.length-1][0].getAttribute('data-pagination-row')!==n)groups.push([]);groups[groups.length-1].push(cell)});
  groups.forEach(function(group){group.forEach(function(cell){cell.remove()})});
  var target=grid,placed=0;
  groups.forEach(function(group){
    group.forEach(function(cell){target.appendChild(cell)});
    if(placed&&over(current)){
      addPage();
      var part=box.cloneNode(false);part.dataset.schedulePart='true';
      var bar=box.querySelector('.pbar').cloneNode(true),tools=bar.querySelector('.tools');if(tools)tools.remove();
      target=grid.cloneNode(false);
      [].slice.call(grid.children).forEach(function(cell){if(cell.classList.contains('pl')&&!cell.hasAttribute('data-pagination-row'))target.appendChild(cell.cloneNode(true))});
      part.appendChild(bar);part.appendChild(target);current.appendChild(part);
      group.forEach(function(cell){target.appendChild(cell)});placed=0;
    }
    placed++;
  });
  if(indicators){current.appendChild(indicators);if(over(current))addPage().appendChild(indicators)}
}
function paginate(g){
  if(g==='c')clearLabAnnex();
  paginateBase(g);
  if(g==='c')buildLabAnnex();
}
function paginateBase(g){
  var pages=[].slice.call(document.querySelectorAll('.pg[data-g="'+g+'"]'));if(!pages.length)return;
  if(g==='c'&&T[S.type]&&T[S.type].custom==='lab-schedule'){paginateLabSchedule(pages);return}
  restorePaginationContinuations(pages);
  var first=pages[0],all=[];
  pages.forEach(function(p){
    p.classList.remove('pagination-overflow');
    var ct=p.querySelector('.ct');if(!ct)return;
    ct.classList.remove('pagination-overflow');
    while(ct.firstChild)all.push(ct.removeChild(ct.firstChild));
  });
  pages.slice(1).forEach(function(p){p.remove()});
  var units=pageUnits(all,g),diagnostics=[],current=first,currentCt=first.querySelector('.ct'),used=0,pageIndex=1,overflowedCurrent=false;
  function advancePage(){
    var next=newContentPage(g,++pageIndex);
    current.parentNode.insertBefore(next,current.nextSibling);
    current=next;currentCt=next.querySelector('.ct');used=0;overflowedCurrent=false;
    return currentCt;
  }
  units.forEach(function(unit){
    if(overflowedCurrent)advancePage();
    unit.nodes.forEach(function(n){currentCt.appendChild(n)});
    if(over(currentCt)){
      var collection=paginationCollection(unit),groups=collection?paginationGroups(collection):[];
      if(collection&&groups.length){
        var key=paginationCollectionKey(unit,collection,g),activeCollection=collection;
        groups.forEach(removePaginationGroup);
        if(over(currentCt)&&used){unit.nodes.forEach(function(n){if(n.parentNode===currentCt)currentCt.removeChild(n)});advancePage();unit.nodes.forEach(function(n){currentCt.appendChild(n)})}
        groups.forEach(function(group){
          if(overflowedCurrent){
            advancePage();var nextShell=makePaginationContinuation(unit,collection,key);
            if(nextShell){currentCt.appendChild(nextShell.root);activeCollection=nextShell.collection}
          }
          appendPaginationGroup(activeCollection,group);
          if(over(currentCt)){
            removePaginationGroup(group);
            advancePage();var shell=makePaginationContinuation(unit,collection,key);
            if(shell){currentCt.appendChild(shell.root);activeCollection=shell.collection;appendPaginationGroup(activeCollection,group);
              if(over(currentCt)){var splitGroup=splitOversizedGridGroup(unit,collection,group,key,currentCt,g,advancePage);if(splitGroup){activeCollection=splitGroup.collection;overflowedCurrent=false;used++;return}}
              if(over(currentCt)){var continuationUnit={nodes:[shell.root],block:shell.root,id:unit.id+':item:'+group.start};diagnostics.push(reportOversized(g,current,currentCt,continuationUnit,currentCt.clientHeight));overflowedCurrent=true}
            }else{
              appendPaginationGroup(collection,group);var fallbackUnit={nodes:unit.nodes,block:unit.block,id:unit.id+':item:'+group.start};diagnostics.push(reportOversized(g,current,currentCt,fallbackUnit,currentCt.clientHeight));overflowedCurrent=true;
            }
          }
        });
        used++;return;
      }
      if(used){unit.nodes.forEach(function(n){if(n.parentNode===currentCt)currentCt.removeChild(n)});advancePage();unit.nodes.forEach(function(n){currentCt.appendChild(n)})}
      if(over(currentCt)&&splitLongEditable(unit,current,currentCt,g,advancePage)){used++;return}
    }
    used++;
    if(over(currentCt)){
      var available=currentCt.clientHeight;
      diagnostics.push(reportOversized(g,current,currentCt,unit,available));
      overflowedCurrent=true;
    }
  });
  updatePaginationDiagnostics(g,diagnostics);
  if(!units.length){
    first.classList.remove('pagination-overflow');
    var emptyCt=first.querySelector('.ct');if(emptyCt)emptyCt.classList.remove('pagination-overflow');
  }
}
function keepFocus(fn){
  var a=document.activeElement,sel=window.getSelection(),r=sel&&sel.rangeCount?sel.getRangeAt(0):null,an=r&&r.startContainer,ao=r&&r.startOffset;
  fn();
  if(a&&a.isContentEditable&&document.activeElement!==a&&document.body.contains(a)){
    a.focus();try{if(an&&a.contains(an)){var nr=document.createRange();nr.setStart(an,ao);nr.collapse(true);sel.removeAllRanges();sel.addRange(nr)}}catch(e){}
  }
}
var tm,touched=null,paginationPending=false;
document.addEventListener('pointerdown',function(e){touched=(e.target.closest&&e.target.closest('.pg'))?e.target:null},true);
document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.pg'))touched=e.target});
function keepView(fn){
  var ae=document.activeElement,a=(ae&&ae.closest&&ae.closest('.pg'))?ae:touched,t0=(a&&document.body.contains(a))?a.getBoundingClientRect().top:null,y0=window.scrollY,x0=window.scrollX;
  fn();
  if(t0!==null&&document.body.contains(a)){var t1=a.getBoundingClientRect().top;if(Math.abs(t1-t0)>1)window.scrollBy(0,t1-t0)}else window.scrollTo(x0,y0);
}
function schedule(){clearTimeout(tm);paginationPending=true;tm=setTimeout(function(){keepView(function(){keepFocus(function(){paginate('c');paginate('e');renumber();paginationPending=false;})})},300)}
window.addEventListener('resize',schedule);

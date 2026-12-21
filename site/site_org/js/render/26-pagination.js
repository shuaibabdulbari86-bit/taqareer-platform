/* ============================================================
   js/render/26-pagination.js
   التقسيم التلقائي للصفحات ومراقبة تغيّر الحجم
   ------------------------------------------------------------
   ملاحظة: سكربت عادي (غير module) يشارك المتغيرات والدوال العامة
   مع بقية ملفات js/ — ترتيب التحميل في index.html مهم.
   ============================================================ */

/* ---- automatic pagination (content + evidence) ---- */
function over(c){return c.scrollHeight>c.clientHeight+1}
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
  chain.forEach(function(original){var copy=original.cloneNode(false);copy.removeAttribute('id');parent.appendChild(copy);parent=copy});
  return {root:root,collection:parent};
}
function isPaginationContinuation(node){for(var p=node;p;p=p.parentElement)if(p.hasAttribute('data-pagination-continuation'))return true;return false}
function restorePaginationContinuations(pages){
  var roots=[];pages.forEach(function(page){[].slice.call(page.querySelectorAll('[data-pagination-continuation]')).forEach(function(root){roots.push(root)})});
  roots.forEach(function(root){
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
function paginate(g){
  var pages=[].slice.call(document.querySelectorAll('.pg[data-g="'+g+'"]'));if(!pages.length)return;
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
              if(over(currentCt)){var continuationUnit={nodes:[shell.root],block:shell.root,id:unit.id+':item:'+group.start};diagnostics.push(reportOversized(g,current,currentCt,continuationUnit,currentCt.clientHeight));overflowedCurrent=true}
            }else{
              appendPaginationGroup(collection,group);var fallbackUnit={nodes:unit.nodes,block:unit.block,id:unit.id+':item:'+group.start};diagnostics.push(reportOversized(g,current,currentCt,fallbackUnit,currentCt.clientHeight));overflowedCurrent=true;
            }
          }
        });
        used++;return;
      }
      if(used){unit.nodes.forEach(function(n){if(n.parentNode===currentCt)currentCt.removeChild(n)});advancePage();unit.nodes.forEach(function(n){currentCt.appendChild(n)})}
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
var tm,touched=null;
document.addEventListener('pointerdown',function(e){touched=(e.target.closest&&e.target.closest('.pg'))?e.target:null},true);
document.addEventListener('focusin',function(e){if(e.target.closest&&e.target.closest('.pg'))touched=e.target});
function keepView(fn){
  var ae=document.activeElement,a=(ae&&ae.closest&&ae.closest('.pg'))?ae:touched,t0=(a&&document.body.contains(a))?a.getBoundingClientRect().top:null,y0=window.scrollY,x0=window.scrollX;
  fn();
  if(t0!==null&&document.body.contains(a)){var t1=a.getBoundingClientRect().top;if(Math.abs(t1-t0)>1)window.scrollBy(0,t1-t0)}else window.scrollTo(x0,y0);
}
function schedule(){clearTimeout(tm);tm=setTimeout(function(){keepView(function(){keepFocus(function(){paginate('c');paginate('e');renumber();})})},300)}
window.addEventListener('resize',schedule);

/* Derived subentity reference data. Never copied into project owners or DXF.
 * Keep geometry, visibility ancestry and off-geometry snap origins independent. */
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},B=()=>M.cadBlocks;
 let generation=0,metadata=new WeakMap(),pointCache=new WeakMap(),indexes=new WeakMap(),retained=new Map(),cost=0;
 const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 function clear(){generation++;metadata=new WeakMap();pointCache=new WeakMap();indexes=new WeakMap();retained=new Map();cost=0;}
 function note(o,layers,invisible=false){metadata.set(o,Object.freeze({layers:Object.freeze([...new Set(layers)]),invisible:Boolean(invisible)}));}
 const info=o=>metadata.get(o)||null;
 const hidden=o=>M.architecturalDxf?.isInvisible?.(o)??Boolean(o?.dxfInvisible);
 function visible(o,layerVisible=()=>true){const q=info(o)||(!o.type&&Array.isArray(o.referenceLayers)?{layers:o.referenceLayers,invisible:o.referenceInvisible}:null);return !hidden(o)&&!q?.invisible&&(!q||q.layers.every(layerVisible));}
 function queryLeaves(leaves,rect,bounds){if(!rect)return leaves;let cache=indexes.get(leaves);if(!cache){cache=new Map();indexes.set(leaves,cache);}let index=cache.get(bounds);if(!index){index=M.cadSpatialTree.create(leaves.map(o=>({o,b:bounds(o)})).filter(x=>x.b&&Object.values(x.b).every(Number.isFinite)));cache.set(bounds,index);}return index.query(rect).map(x=>x.o);}
 function query(instance,rect,bounds){
  const leaves=instance.type==='cadDxfRecord'?B().recordPreview(instance):B().expand(instance);
  return queryLeaves(leaves,rect,bounds);
 }
 function intersectionLeaves(owner,rect,bounds){
  if(B().is(owner))return query(owner,rect,bounds);
  if(B().nativeInsertion?.(owner)){
   const leaves=B().recordPreview(owner);
   if(leaves.length&&leaves!==owner.preview)return queryLeaves(leaves,rect,bounds);
  }
  return [owner];
 }
 function points(instance,leafPoints,{revision=0,rect=null}={}){
  B().get(instance.blockName); // Resolve a changed library before checking our generation.
  const sig=JSON.stringify([instance.matrix,instance.cadLayer,instance.dxfInvisible]),styles=M.cadDimensionStyles?.library?.();
  let entry=pointCache.get(instance);
  if(!entry||entry.generation!==generation||entry.sig!==sig||entry.raw!==instance.rawGroups||entry.styles!==styles||entry.revision!==revision||entry.leafPoints!==leafPoints){
   const items=[],nativeItems=[],seen=[],identity=B().matrix();let visited=0,gridAllowed,nativeLimitReached=false;
   function canIndexGrid(){
    if(gridAllowed!==undefined)return gridAllowed;
    try{B().previewBudget(instance);return gridAllowed=true;}
    catch(error){if(error.message!=='block-preview-geometry-budget')throw error;return gridAllowed=false;}
   }
   function walk(o,m,parentLayer,path,ancestors=[],invisible=false,dimensionText=false,definition=null,inNative=false){
    const native=B().nativeInsertion?.(o),regular=B().is(o);
    const nativeBranch=Boolean(native)||inNative;
    if(inNative&&!regular&&!native)return;
    if(nativeBranch&&nativeLimitReached)return;
    if(!nativeBranch&&++visited>100000)throw Error('block-reference-budget');
    const layer=(o.cadLayer||'0')==='0'?(parentLayer||'0'):o.cadLayer,layers=[...ancestors,layer],inheritedHidden=invisible||hidden(o);
    const target=nativeBranch?nativeItems:items;
    const emit=(p,kind,subentityId=path)=>{if(finite(p))target.push({...p,kind,objectId:instance.id,ownerId:instance.id,subentityId,source:'cad',referenceLayers:[...new Set(layers)],referenceInvisible:inheritedHidden});};
    if(regular||native){
     const name=String(native?.blockName??o.blockName).toUpperCase(),d=B().get(name),cycle=seen.includes(name)||seen.length>=32;
     if(!d||cycle){
      if(native||inNative)return;
      throw Error(cycle?'cyclic-or-deep-block':'missing-block-definition:'+name);
     }
     const grid=native?.grid,frame=native?B().sourceFrame(m,{definition}):m;
     if(grid&&!canIndexGrid())return;
     seen.push(name);
     let slot=0;
     for(const placement of B().instanceFrames(frame,grid)){
      if(nativeBranch&&(nativeLimitReached||nativeItems.length>=100000)){nativeLimitReached=true;break;}
      const combined=B().multiply(placement,native?.matrix??o.matrix);
      const id=grid?path+'/cell-'+slot++:path;
      emit({x:combined.tx,y:combined.ty},'insertion',id);
      for(const child of d.objects)walk(child,combined,layer,id+'/'+child.id,layers,inheritedHidden,dimensionText,d,nativeBranch);
     }
     seen.pop();return;
    }
    for(const q of leafPoints(o))if(finite(q))emit(B().point(m,q),q.kind);
    if(dimensionText&&o.type==='cadText')emit(B().point(m,o.point),'node');
    if(o.type==='cadDimension'){
     const picture=M.cadDimensionStyles?.presentation?.(o);
     if(picture)walk(picture,m,layer,path+'/presentation',layers,inheritedHidden,true);
    }
   }
   walk(instance,identity,null,instance.id);
   entry={generation,sig,raw:instance.rawGroups,styles,revision,leafPoints,items:nativeLimitReached?items:items.concat(nativeItems),index:null};
   if(retained.has(instance)){cost-=retained.get(instance);retained.delete(instance);}
   pointCache.set(instance,entry);retained.set(instance,entry.items.length);cost+=entry.items.length;
   while(cost>200000&&retained.size){const [old,n]=retained.entries().next().value;retained.delete(old);pointCache.delete(old);cost-=n;}
  }
  if(!rect)return entry.items;
  if(!entry.index)entry.index=M.cadSpatialTree.create(entry.items.map(q=>({q,b:{minx:q.x,maxx:q.x,miny:q.y,maxy:q.y}})));
  return entry.index.query(rect).map(x=>x.q);
 }
 function intersections(owners,rect,{bounds,intersect,allowed=()=>true}={}){
  const items=[];for(const owner of owners)for(const leaf of intersectionLeaves(owner,rect,bounds)){if(!allowed(leaf))continue;const b=bounds(leaf);if(b&&Object.values(b).every(Number.isFinite)&&M.cadSpatialTree.overlap(b,rect))items.push({leaf,owner,b,index:items.length});}
  const tree=M.cadSpatialTree.create(items),out=[];
  function add(points,a,b=a){const aa=info(a.leaf),bb=info(b.leaf),layers=[...new Set([...(aa?.layers||[]),...(bb?.layers||[])])];for(const p of points)if(finite(p)&&p.x>=rect.minx&&p.x<=rect.maxx&&p.y>=rect.miny&&p.y<=rect.maxy)out.push({...p,kind:'intersection',objectIds:[...new Set([a.owner.id,b.owner.id])],referenceLayers:layers,referenceInvisible:Boolean(aa?.invisible||bb?.invisible)});}
  for(const a of items){if(M.cadPolyline?.is(a.leaf))add(intersect(a.leaf,a.leaf,undefined,rect),a);for(const b of tree.query(a.b))if(b.index>a.index)add(intersect(a.leaf,b.leaf,undefined,rect),a,b);}
  return out;
 }
 M.cadBlockReferences=Object.freeze({clear,note,info,visible,query,points,intersections});
})();

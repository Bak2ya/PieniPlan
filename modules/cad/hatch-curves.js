/* Exact closed-path HATCH snapshots and document-owned associations.
 * Only display clipping is derived; curved source authority is never flattened. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},copy=o=>JSON.parse(JSON.stringify(o)),is=o=>o?.type==='cadHatch'&&Array.isArray(o.boundaryCurves),closed=o=>root.cadPolyline?.is(o)&&o.closed||o?.type==='cadBoundaryLoop'||o?.type==='cadCircle'||root.cadEllipse?.is(o)&&root.cadEllipse.full(o);
 function snapshot(o){if(o?.type==='cadBoundaryLoop')return copy(root.cadHatchBoundaries.validateLoop(o));if(!closed(o)||o.planRole||o.floorId)throw Error('hatch-needs-closed-cad-boundary');if(root.cadPolyline.is(o))return{type:o.type,id:o.id,closed:true,vertices:copy(o.vertices).map(v=>({...v,outgoing:{id:v.outgoing.id,bulge:v.outgoing.bulge},...(v.tangent!=null?{tangent:v.tangent}:{})})),...(o.curveFit?{curveFit:copy(o.curveFit)}:{})};return o.type==='cadCircle'?{id:o.id,type:o.type,center:{...o.center},radius:o.radius}:{id:o.id,type:o.type,center:{...o.center},major:{...o.major},ratio:o.ratio,startParam:o.startParam,sweepParam:o.sweepParam};}
 function validate(o){if(!is(o)||o.boundaryCurves.length<1||o.boundaryCurves.length>1000||o.points!=null||o.loops!=null)throw Error('invalid-hatch-curves');for(const q of o.boundaryCurves){if(!closed(q))throw Error('invalid-hatch-loop');if(q.type==='cadBoundaryLoop')root.cadHatchBoundaries.validateLoop(q);else if(root.cadPolyline.is(q))root.cadPolyline.validate(q);else if(root.cadEllipse.is(q))root.cadEllipse.validate(q);else if(!q.center||![q.center.x,q.center.y,q.radius].every(Number.isFinite)||q.radius<=0)throw Error('invalid-hatch-circle');}if(multipleSplines(o))validateLoopPairs(o.boundaryCurves);for(const k of ['spacingWorld','patternScale'])if(o[k]!=null&&(!Number.isFinite(o[k])||o[k]<=0))throw Error('invalid-hatch-pattern-scale');if(o.boundaryTransform&&!root.cadBlocks.matrixValid(o.boundaryTransform))throw Error('invalid-hatch-transform');if(o.sourceBoundaryIds!=null&&(!Array.isArray(o.sourceBoundaryIds)||o.sourceBoundaryIds.length!==o.boundaryCurves.length||o.sourceBoundaryIds.some(id=>typeof id!=='string')))throw Error('invalid-hatch-association');root.cadHatchBoundaries?.validateGroups(o);root.cadHatchBoundaries?.validatePartial(o);return o;}
 function multipleSplines(o){return is(o)&&o.boundaryCurves.filter(q=>q.curveFit?.kind==='spline').length>1;}
 const boundaryEdges=o=>o.type==='cadBoundaryLoop'?o.edges:root.cadPolyline.is(o)?root.cadPolyline.get(o).edges:[o];
 function edgeExtents(edges,geometry){
  const extent={minx:Infinity,miny:Infinity,maxx:-Infinity,maxy:-Infinity};
  for(const edge of edges){
   const box=geometry.bounds(edge);
   extent.minx=Math.min(extent.minx,box.minx);extent.miny=Math.min(extent.miny,box.miny);
   extent.maxx=Math.max(extent.maxx,box.maxx);extent.maxy=Math.max(extent.maxy,box.maxy);
  }
  return extent;
 }
 function validateLoopPairs(boundaries,{changed=null}={}){
  let pairs=0;
  const G=root.geometryQuery.create(),extent=boundaries.map(o=>o.type==='cadBoundaryLoop'?edgeExtents(o.edges,G):G.bounds(o));
  for(let i=0;i<boundaries.length;i++)for(let j=i+1;j<boundaries.length;j++){
   if(changed&&!changed.has(i)&&!changed.has(j)||!root.geometryQuery.overlap(extent[i],extent[j]))continue;
   const a=boundaries[i],b=boundaries[j];
   const first=root.cadPolyline.is(a)?root.cadPolyline.candidates(a,extent[j]):boundaryEdges(a);
   for(const edge of first){
    const box=G.bounds(edge),second=root.cadPolyline.is(b)?root.cadPolyline.candidates(b,box):boundaryEdges(b);
    for(const other of second){
     if(!root.geometryQuery.overlap(box,G.bounds(other)))continue;
     if(++pairs>20000)throw Error('hatch-loop-query-budget');
     if(root.cadBezier.is(edge)&&root.cadBezier.is(other)){
      const q=root.cadBezier.pair(edge,other);
      if(q.status==='budget-exceeded')throw Error('hatch-loop-query-budget');
      if(q.status==='coincident'||q.points.length)throw Error('intersecting-hatch-loops');
     }else if(G.intersections(edge,other).length)throw Error('intersecting-hatch-loops');
    }
   }
  }
  return true;
 }
 function loops(o){return o.boundaryCurves.map(q=>{let es=boundaryEdges(q);if(o.boundaryTransform){const m=o.boundaryTransform;es=es.map(e=>{if(e.type==='cadLine')return{...e,a:root.cadBlocks.point(m,e.a),b:root.cadBlocks.point(m,e.b)};if(e.type==='cadBezier')return{...e,controls:e.controls.map(p=>root.cadBlocks.point(m,p))};const ellipse=root.cadEllipse.is(e)?e:{type:'cadEllipse',center:e.center,major:{x:e.radius,y:0},ratio:1,startParam:(e.startAngle||0)*Math.PI/180,sweepParam:(e.type==='cadCircle'?360:e.sweep)*Math.PI/180};return root.cadEllipse.transform(ellipse,m);});}return es;});}
 function nativeIslandPolicy(o){
  const raw=o.dxf?.raw;
  if(raw?.[0]?.[0]!==0||raw[0][1]!=='HATCH')return null;
  const style=Number(raw.find(([code])=>code===75)?.[1]??0);
  if(![0,1,2].includes(style))return null;
  // Boundary classification survives changing the polyline encoding to edges.
  const flags=raw.filter(([code])=>code===92).map(([,value])=>Number(value));
  const count=o.boundaryCurves?.length??o.loops?.length??(o.points?1:0);
  if(flags.length!==count||flags.some(flag=>!Number.isInteger(flag)||flag<0||flag>31))return null;
  return{style,flags:flags.map(flag=>flag&(1|16))};
 }
 function renderingLoops(o){
  const boundaries=loops(o),policy=nativeIslandPolicy(o);
  if(!policy?.style)return boundaries;
  const included=policy.style===1?(1|16):1;
  return boundaries.filter((edges,i)=>policy.flags[i]&included);
 }
 function at(e,t){return root.cadBezier?.is(e)?root.cadBezier.at(e,t):root.cadEllipse.is(e)?root.cadEllipse.at(e,t):e.type==='cadLine'?{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:root.geometryQuery.pointAt(e,(e.startAngle||0)+(e.type==='cadCircle'?360:e.sweep)*t);}
 function progress(e,p){return root.cadBezier?.is(e)?root.cadBezier.nearest(e,p).t:root.cadEllipse.is(e)?root.cadEllipse.progress(e,p):e.type==='cadLine'?root.geometryQuery.parameter(e,p):(((Math.atan2(p.y-e.center.y,p.x-e.center.x)*180/Math.PI-(e.startAngle||0))*Math.sign(e.sweep||360))%360+360)%360/Math.abs(e.sweep||360);}
 function contains(o,p){let inside=false;for(const es of renderingLoops(o)){const ray={type:'cadLine',a:p,b:{x:p.x+1,y:p.y},mode:'ray'};for(let i=0;i<es.length;i++){const e=es[i],hits=root.geometryQuery.intersections(e,ray);for(const q of hits){const t=progress(e,q);if(t>1-1e-8)continue;if(Math.hypot(q.x-p.x,q.y-p.y)<1e-7)return true;let a,b;if(t<1e-8){a=at(es[(i-1+es.length)%es.length],1-1e-6);b=at(e,1e-6);}else{a=at(e,Math.max(0,t-1e-6));b=at(e,Math.min(1,t+1e-6));}if((a.y>p.y)!==(b.y>p.y))inside=!inside;}}}return inside;}
 function path(e){if(root.cadBezier?.is(e))return root.cadBezier.svgPath(e);if(root.cadEllipse.is(e))return root.cadEllipse.svgPath(e);if(e.type==='cadLine')return`M ${e.a.x} ${-e.a.y} L ${e.b.x} ${-e.b.y}`;return root.cadEllipse.svgPath({type:'cadEllipse',center:e.center,major:{x:e.radius,y:0},ratio:1,startParam:(e.startAngle||0)*Math.PI/180,sweepParam:(e.type==='cadCircle'?360:e.sweep)*Math.PI/180});}
 function svgPath(o,origin=null){
  const local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  function edgePath(edge){
   if(!origin)return path(edge);
   if(edge.type==='cadLine')return path({...edge,a:local(edge.a),b:local(edge.b)});
   if(root.cadBezier?.is(edge))return path({...edge,controls:edge.controls.map(local)});
   return path({...edge,center:local(edge.center)});
  }
  return renderingLoops(o).map(edges=>edges.map((edge,i)=>{
   const data=edgePath(edge);
   return i?data.replace(/^M [^ ]+ [^ ]+ /,''):data;
  }).join(' ')+' Z').join(' ');
 }
 function bounds(o){const bs=loops(o).flat().map(e=>root.geometryQuery.create().bounds(e));return{minx:Math.min(...bs.map(b=>b.minx)),maxx:Math.max(...bs.map(b=>b.maxx)),miny:Math.min(...bs.map(b=>b.miny)),maxy:Math.max(...bs.map(b=>b.maxy))};}
 function create(id,boundaries,data={}){const q={id,type:'cadHatch',...data,boundaryCurves:boundaries.map(snapshot),sourceBoundaryIds:boundaries.map(o=>o.id),sourceBoundaryId:boundaries[0].id};return validate(q);}
 function retainsLoopLayout(before,after){
  if(before.length<2)return true;
  const changed=new Set(after.flatMap((loop,i)=>JSON.stringify(loop)===JSON.stringify(before[i])?[]:[i]));
  if(!changed.size)return true;
  try{validateLoopPairs(after,{changed});}
  catch(error){if(['hatch-loop-query-budget','intersecting-hatch-loops'].includes(error.message))return false;throw error;}
  const G=root.geometryQuery.create(),tolerance=root.geometryQuery.tolerance.model;
  const inspect=boundary=>{
   const edges=boundaryEdges(boundary);
   return {box:edgeExtents(edges,G),point:at(edges[0],.37),hatch:{type:'cadHatch',boundaryCurves:[boundary]}};
  };
  const old=before.map(inspect),next=after.map(inspect);
  const overlaps=(a,b)=>root.geometryQuery.overlap(a.box,b.box);
  const encloses=(a,b)=>a.box.minx<=b.box.minx+tolerance&&a.box.miny<=b.box.miny+tolerance&&
   a.box.maxx>=b.box.maxx-tolerance&&a.box.maxy>=b.box.maxy-tolerance&&contains(a.hatch,b.point);
  let pairs=0;
  for(let i=0;i<after.length;i++)for(let j=i+1;j<after.length;j++){
   if(!changed.has(i)&&!changed.has(j))continue;
   const a=next[i],b=next[j],contactPossible=overlaps(a,b);
   if(!contactPossible&&!overlaps(old[i],old[j]))continue;
   if(++pairs>20000)return false;
   if(contactPossible&&
      (G.projectNearest(a.hatch,b.point)?.distance<=tolerance||G.projectNearest(b.hatch,a.point)?.distance<=tolerance))return false;
   if(encloses(old[i],old[j])!==encloses(a,b)||encloses(old[j],old[i])!==encloses(b,a))return false;
  }
  return true;
 }
 function regenerateFromMap(h,map,retainedFaces){
  const B=root.cadHatchBoundaries,groups=B?.groups(h)||h.sourceBoundaryIds?.map(id=>[id]);
  if(!is(h)||!groups?.length)return h;
  const walks=h.boundaryFace120?.slice();
  const refs=groups.map((ids,i)=>{
   const owners=ids.map(id=>map.get(id));
   if(owners.some(o=>!o))return null;
   const previous=h.boundaryCurves[i],walk=walks?.[i];
   if(walk){
    if(retainedFaces?.has(i))return previous;
    const linked=B.resolvePartial(owners,previous.id,{walk,previous:h.boundaryTransform?null:previous,includeExteriors:i>0});
    if(!linked)return null;
    walks[i]=linked.walk;
    return linked.boundary;
   }
   return h.boundarySourceGroups95?B.assemble(owners,previous.id):closed(owners[0])?snapshot(owners[0]):null;
  });
  if(refs.some(o=>!o)||!retainsLoopLayout(h.boundaryCurves,refs)){
   const out={...h,sourceBoundaryId:null};delete out.sourceBoundaryIds;delete out.boundarySourceGroups95;delete out.boundaryFace120;return out;
  }
  const out={...h,boundaryCurves:refs,...(walks?{boundaryFace120:walks}:{})};delete out.boundaryTransform;return out;
 }
 function regenerate(h,objects){return regenerateFromMap(h,new Map(objects.map(o=>[o.id,o])));}
 // A block definition is its own association scope.
 function refreshDefinition(before,after){
  const B=root.cadHatchBoundaries,linked=after.filter(h=>is(h)&&B.groups(h));
  if(!linked.length)return after;
  const previous=new Map(before.map(o=>[o.id,o])),current=new Map(after.map(o=>[o.id,o]));
  const dependencyIds=new Set(linked.flatMap(h=>B.groups(h).flat()));
  const changed=new Set([...dependencyIds].filter(id=>JSON.stringify(previous.get(id))!==JSON.stringify(current.get(id))));
  if(!changed.size)return after;
  return after.map(o=>is(o)&&B.groups(o)?.some(ids=>ids.some(id=>changed.has(id)))?regenerateFromMap(o,current):o);
 }
 function keepTransformedHatchLinks(original,h,bySourceId){
  if(!is(original)||!is(h))return h;
  const B=root.cadHatchBoundaries,groups=B.groups(original);
  if(!groups?.length)return h;
  const owners=groups.map(ids=>ids.map(id=>bySourceId.get(id)));
  if(owners.some(group=>group.some(o=>!o||o.id===h.id)))return h;
  const actual=loops(h),walks=original.boundaryFace120?.slice();
  const boundaryCurves=owners.map((group,i)=>{
   const id=original.boundaryCurves[i].id;
   if(!walks?.[i])return B.assemble(group,id);
   const expected=B.fromEdges(actual[i],id);
   const linked=expected&&B.resolvePartial(group,id,{expected,includeExteriors:i>0});
   if(!linked)return null;
   walks[i]=linked.walk;
   return linked.boundary;
  });
  if(boundaryCurves.some((boundary,i)=>{
   if(!boundary)return true;
   const expected=B.fromEdges(actual[i],boundary.id);
   return !expected||!(walks?.[i]?B.equivalentPartial(boundary,expected):B.equivalent(boundary,expected));
  }))return h;
  const localIds=owners.map(group=>group.map(o=>o.id));
  const linked={...h,boundaryCurves,sourceBoundaryId:localIds[0][0]};
  if(original.boundarySourceGroups95)linked.boundarySourceGroups95=localIds;
  else linked.sourceBoundaryIds=localIds.map(ids=>ids[0]);
  if(walks)linked.boundaryFace120=walks;
  delete linked.boundaryTransform;
  return validate(linked);
 }
 function keepTransformedLinks(originals,transformed){
  const sourceById=new Map(originals.map(o=>[o.id,o])),localById=new Map(transformed.map(o=>[o.id,o]));
  return transformed.map(h=>is(h)?keepTransformedHatchLinks(sourceById.get(h.id),h,localById):h);
 }
 function remapPartialBoundary(ids,walk,boundary,index,next,boundaryFragments,joinBoundaries){
  let edited=false;
  const replacements=[],splitGroups=[],optionalOwners=new Set();
  for(const id of ids){
   const edit=boundaryFragments?.get(id);
   if(edit?.breakSource&&edit.ids.length){
    edited=true;
    splitGroups.push(edit.ids);
    for(const fragment of edit.ids){replacements.push(fragment);optionalOwners.add(fragment);}
   }else if((edit?.refinedSpline||edit?.splitEdgeId||edit?.reverseFitted)&&edit.ids.length===1&&edit.ids[0]===id){
    // The face must match exactly before accepting a different edge walk on the retained owner.
    edited=true;
    replacements.push(id);
   }else if(joinBoundaries&&edit?.retypePointSource&&edit.ids.length===1){
    edited=true;
    replacements.push(edit.ids[0]);
   }else replacements.push(id);
  }
  if(!edited)return null;
  const sources=[...new Set(replacements)],owners=sources.map(id=>next.get(id));
  if(owners.some(o=>!o))return null;
  const linked=root.cadHatchBoundaries.resolvePartial(owners,boundary.id,{
   expected:boundary,includeExteriors:index>0,exteriorOnly:Boolean(walk.exterior),optionalOwners,
  });
  if(!linked)return null;
  const refs=linked.walk.exterior||linked.walk,used=new Set(refs.map(([slot])=>slot));
  if(used.size===sources.length)return{sources,walk:linked.walk};
  const usedIds=new Set([...used].map(slot=>sources[slot]));
  if(splitGroups.some(fragments=>!fragments.some(id=>usedIds.has(id))))return null;
  const kept=[],slots=new Map();
  sources.forEach((id,slot)=>{if(used.has(slot)){slots.set(slot,kept.length);kept.push(id);}});
  const remapped=refs.map(([slot,edge,direction])=>[slots.get(slot),edge,direction]);
  return{sources:kept,walk:linked.walk.exterior?{exterior:remapped}:remapped};
 }
 function remapBoundaries(h,touched,next,boundaryFragments,retainedFaces,joinBoundaries){
  if(!h.boundarySourceGroups95||h.boundaryTransform)return h;
  const walks=h.boundaryFace120?.slice();
  let updated=false;
  const groups=h.boundarySourceGroups95.map((ids,index)=>{
   if(walks?.[index]){
    const linked=remapPartialBoundary(ids,walks[index],h.boundaryCurves[index],index,next,boundaryFragments,joinBoundaries);
    if(!linked)return ids;
    updated=true;
    walks[index]=linked.walk;
    retainedFaces.add(index);
    return linked.sources;
   }
   const parts=ids.flatMap(id=>{
    const edit=boundaryFragments?.get(id);
    return edit?.ids.length&&(edit.breakSource||joinBoundaries&&edit.retypePointSource)?edit.ids:[id];
   });
   const remapped=[...new Set(parts)];
   if(remapped.length&&(remapped.length!==ids.length||remapped.some((id,i)=>id!==ids[i]))){
    const owners=remapped.map(id=>next.get(id)),B=root.cadHatchBoundaries;
    const rebuilt=owners.every(Boolean)&&B.assemble(owners,h.boundaryCurves[index].id);
    if(rebuilt&&B.equivalentPartial(h.boundaryCurves[index],rebuilt)){
     updated=true;
     return remapped;
    }
   }
   if(!joinBoundaries||ids.length<2||!ids.every(id=>touched.has(id)))return ids;
   const survivors=ids.filter(id=>next.has(id));
   if(survivors.length!==1)return ids;
   const owner=next.get(survivors[0]);
   // The joined owner must originate in this loop and match its saved geometry.
   if(!closed(owner)||!root.cadHatchBoundaries.equivalent(h.boundaryCurves[index],owner))return ids;
   updated=true;
   return survivors;
  });
  return updated?{...h,boundarySourceGroups95:groups,sourceBoundaryId:groups[0][0],
   ...(walks?{boundaryFace120:walks}:{})}:h;
 }
 function augment(objects,changes,{defer=()=>false,joinBoundaries=false,boundaryFragments}={}){
  const touched=new Set(changes.map(c=>(c.before||c.after).id)),result=changes.slice();
  const remap=joinBoundaries||Boolean(boundaryFragments&&[...boundaryFragments.values()].some(edit=>edit.breakSource||edit.refinedSpline||edit.splitEdgeId||edit.reverseFitted));
  let next=null;
  function update(o,index,explicit){
   if(!is(o)||defer(o)&&!touched.has(o.id))return;
   const ids=o.boundarySourceGroups95?.flat()||o.sourceBoundaryIds;
   if(!ids?.some(id=>touched.has(id)))return;
   if(!next){
    next=new Map(objects.map(owner=>[owner.id,owner]));
    for(const change of changes){
     if(change.after)next.set(change.after.id,change.after);
     else next.delete(change.before.id);
    }
   }
   const retainedFaces=remap?new Set():null;
   const source=remap?remapBoundaries(o,touched,next,boundaryFragments,retainedFaces,joinBoundaries):o;
   const after=regenerateFromMap(source,next,retainedFaces);
   if(JSON.stringify(after)===JSON.stringify(o))return;
   if(explicit)result[index]={...result[index],after};
   else result.push({before:o,after,index});
  }
  objects.forEach((o,i)=>{if(!touched.has(o.id))update(o,i,false);});
  changes.forEach((change,i)=>{if(change.after)update(change.after,i,true);});
  return result;
 }
 function transform(o,m){const q={...o,boundaryTransform:root.cadBlocks.multiply(m,o.boundaryTransform||root.cadBlocks.matrix()),sourceBoundaryId:null};delete q.sourceBoundaryIds;delete q.boundarySourceGroups95;delete q.boundaryFace120;return q;}
 function dxfEdgeAngles(e){
  const normalize=a=>(a%360+360)%360;
  let start,end,ccw;
  if(root.cadEllipse.is(e)){
   const angle=t=>normalize(Math.atan2(e.ratio*Math.sin(t),Math.cos(t))*180/Math.PI);
   start=angle(e.startParam);const last=angle(e.startParam+e.sweepParam);ccw=e.sweepParam>0;
   const full=Math.abs(Math.abs(e.sweepParam)-Math.PI*2)<1e-12;
   end=full?start+(ccw?360:-360):ccw?start+normalize(last-start):start-normalize(start-last);
  }else{start=e.startAngle||0;const sweep=e.type==='cadCircle'?360:e.sweep;end=start+sweep;ccw=sweep>0;}
  // Native clockwise HATCH edge angles are complementary, not signed sweeps.
  return ccw?[start,end,1]:[360-start,360-end,0];
 }
 function dxfPaths(o,f,links=[],flags=null){const out=[];for(const [i,es]of loops(o).entries()){out.push([92,flags?.[i]??(i===0?1:0)],[93,es.length]);for(const e of es){if(e.type==='cadLine')out.push([72,1],[10,e.a.x/f],[20,e.a.y/f],[11,e.b.x/f],[21,e.b.y/f]);else if(root.cadBezier?.is(e)){const p=e.controls.length-1;out.push([72,4],[94,p],[73,0],[74,0],[95,2*(p+1)],[96,p+1]);for(let i=0;i<=p;i++)out.push([40,0]);for(let i=0;i<=p;i++)out.push([40,1]);for(const v of e.controls)out.push([10,v.x/f],[20,v.y/f]);out.push([97,0]);}
    else if(root.cadEllipse.is(e)){const a=dxfEdgeAngles(e);out.push([72,3],[10,e.center.x/f],[20,e.center.y/f],[11,e.major.x/f],[21,e.major.y/f],[40,e.ratio],[50,a[0]],[51,a[1]],[73,a[2]]);}else{const a=dxfEdgeAngles(e);out.push([72,2],[10,e.center.x/f],[20,e.center.y/f],[40,e.radius/f],[50,a[0]],[51,a[1]],[73,a[2]]);}}out.push([97,links[i]?.length||0],...(links[i]||[]).map(h=>[330,h]));}return out;}
 function nativeMatches(o,raw,f){
  try{
   const paths=root.cadHatchBoundaries.nativePaths(raw,f);
   if(!paths||paths.length!==o.boundaryCurves.length||paths.some(p=>!p.boundary))return false;
   const B=root.cadHatchBoundaries;
   return loops(o).every((edges,i)=>{
    const actual=B.fromEdges(edges,'native-check-'+i);
    return actual&&(o.boundaryFace120?.[i]?B.equivalentPartial(actual,paths[i].boundary):B.equivalent(actual,paths[i].boundary));
   });
  }catch{return false;}
 }
 function fingerprint(raw){const data=JSON.stringify(raw.filter(p=>[2,10,20,11,21,40,41,42,50,51,70,71,72,73,74,75,76,91,92,93,94,95,96,97].includes(p[0])).map(([c,v])=>[c,c===2?String(v):Number(v)]));let h=2166136261;for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619);return(h>>>0).toString(16);}
 function dxfData(o,f,body){const data=JSON.stringify({version:1,unitFactor:f,boundaryCurves:o.boundaryCurves,boundaryTransform:o.boundaryTransform,spacingWorld:o.spacingWorld,patternScale:o.patternScale,fingerprint:fingerprint(body)});if(data.length>500000)throw Error('hatch-dxf-boundary-budget');return[[1001,'PIENIPLAN_HATCH'],...root.cadPolylineFit.chunks(data).map(s=>[1000,s])];}
 function fromDxf(raw,f,external=null){const i=raw.findIndex(p=>p[0]===1001&&p[1]==='PIENIPLAN_HATCH');if(i<0&&!external)return null;let data=external||'';if(!external)for(let j=i+1;j<raw.length&&raw[j][0]===1000;j++)data+=raw[j][1];try{const q=JSON.parse(data);if(q.version!==1||q.unitFactor!==f||q.fingerprint!==fingerprint(raw))return null;return{boundaryCurves:q.boundaryCurves,...(Number.isFinite(q.spacingWorld)&&q.spacingWorld>0?{spacingWorld:q.spacingWorld}:{}),...(Number.isFinite(q.patternScale)&&q.patternScale>0?{patternScale:q.patternScale}:{}),...(q.boundaryTransform?{boundaryTransform:q.boundaryTransform}:{}),sourceBoundaryId:null};}catch{return null;}}
 function reframeDxf(raw,converted,original,factor,ownerScale,external=null){
  const stored=fromDxf(raw,original,external);
  if(!stored||!(Number.isFinite(ownerScale)&&ownerScale>0))throw Error('dxf-unit-conversion-hatch-metadata');
  let hatch={...stored,type:'cadHatch'};
  validate(hatch);
  if(ownerScale!==1){
   hatch=transform(hatch,root.cadBlocks.matrix({x:0,y:0},0,ownerScale));
   if(hatch.spacingWorld!=null)hatch.spacingWorld*=ownerScale;
   validate(hatch);
  }
  return dxfData(hatch,factor,converted);
 }
 root.cadHatchCurves=Object.freeze({capability:'cad.hatch.curve.v1',multiSplineCapability:'cad.hatch.multispline.v1',multipleSplines,validateLoopPairs,is,closed,snapshot,validate,loops,nativeIslandPolicy,renderingLoops,at,contains,svgPath,bounds,create,regenerate,refreshDefinition,keepTransformedLinks,keepTransformedHatchLinks,augment,transform,dxfPaths,dxfData,fromDxf,reframeDxf,nativeMatches});
})();

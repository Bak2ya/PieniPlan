/* Explicit association edits. Existing saved anchors are never migrated on read. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=o=>JSON.parse(JSON.stringify(o)),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 function slots(o){if(M.cadAngularAssociation?.grouped(o))return M.cadAngularAssociation.slots(o);if(o?.type!=='cadDimension')return[];return o.kind==='joggedRadius'?['jogged']:o.kind==='arcLength'?['arc']:o.kind==='ordinate'?['feature']:['linear','aligned'].includes(o.kind||'aligned')?['p1','p2']:o.kind==='angular'?['vertex','ray1','ray2']:['radius','diameter'].includes(o.kind)?['radial']:[];}
 function linked(o,slot,byId){const a=o.association?.anchors?.[slot];return Boolean(a&&(o.association.version===2||o.association.status==='current')&&M.cadDimensionAssociation.resolve(a,byId));}
 function assign(q,anchors,lost={}){delete q.association;const r=M.cadDimensionPartial.relation(q,anchors,lost);if(r)q.association=r;return q;}
 function prepare(o,byId){const q=clone(o),anchors={},lost=clone(o.association?.lost||{});for(const [slot,a]of Object.entries(o.association?.anchors||{}))if(linked(o,slot,byId))anchors[slot]=clone(a);else lost[slot]=clone(a);return assign(q,anchors,lost);}
 function finish(q,byId){for(const [slot,a]of Object.entries(q.association?.anchors||{})){const value=M.cadDimensionAssociation.resolve(a,byId);if(!value)throw Error('invalid-dimension-anchor');if(slot==='jogged'){const next=M.cadJoggedRadius.regenerate(q,value);if(!next)throw Error('no-valid-result');if(!next.sourceArc)delete q.sourceArc;Object.assign(q,next);}else if(slot==='arc')Object.assign(q,M.cadArcLength.sourceUpdate(q,value.arc));else if(slot==='radial')Object.assign(q,q.radialOptions99?M.cadRadialPlacement.merge(q,value):value);else q[slot]=value.point;}const g=M.cadAnnotation2.geometry(q);if(!g?.segments?.length)throw Error('no-valid-result');q.segments=g.segments;delete q.dxfPresentation;if(q.association)q=M.cadDimensionAssociation.regenerate(q,byId);M.cadDimensionAssociation.validate(q);return q;}
 function edit(o,slot,point,anchor,byId){if(M.cadAngularAssociation?.grouped(o))return M.cadAngularAssociation.edit(o,slot,point,anchor,byId);if(!slots(o).includes(slot))throw Error('unsupported-dimension');const q=prepare(o,byId),anchors=q.association?.anchors||{},lost=q.association?.lost||{};delete anchors[slot];delete lost[slot];
  if(slot==='jogged'){const value=anchor?.kind==='jogged98'&&M.cadDimensionAssociation.resolve(anchor,byId),next=value&&M.cadJoggedRadius.regenerate(q,value);if(!next)throw Error('unsupported-geometry');if(!next.sourceArc)delete q.sourceArc;Object.assign(q,next);}
  else if(slot==='arc'){const value=anchor?.kind==='arc96'&&M.cadDimensionAssociation.resolve(anchor,byId);if(!value?.arc)throw Error('unsupported-geometry');Object.assign(q,M.cadArcLength.sourceUpdate(q,value.arc));}
  else if(slot==='radial'){const value=anchor?.kind==='radial'&&M.cadDimensionAssociation.resolve(anchor,byId);if(!value)throw Error('unsupported-geometry');Object.assign(q,q.radialOptions99?M.cadRadialPlacement.merge(q,value):value);}
  else{if(!finite(point))throw Error('invalid-coordinate');q[slot]={x:point.x,y:point.y};}
  if(anchor)anchors[slot]=clone(anchor);assign(q,anchors,lost);return finish(q,byId);
 }
 function disassociate(o){const q=clone(o);delete q.association;return q;}
 function linearSourceType(owner){
  if(owner.type==='cadLine')return 'line';
  if(owner.type==='cadArc')return 'arc';
  if(owner.type==='cadCircle')return 'circle';
  if(M.cadEllipse.is(owner)&&!M.cadEllipse.full(owner))return 'ellipse';
  return M.cadPolyline.is(owner)?'polyline':null;
 }
 function endpointOrder(o,[first,last]){
  // Retain the dimension's endpoint direction when either source order is possible.
  const dot=(o.p2.x-o.p1.x)*(last.x-first.x)+(o.p2.y-o.p1.y)*(last.y-first.y);
  return dot<0?[1,0]:[0,1];
 }
 function circleSource(o,owner,pick,byId){
  const placement=M.cadLinearPlacement,selected=placement.source(owner,pick);
  if(!selected?.circle)throw Error('unsupported-geometry');
  const pair=o.kind==='linear'?placement.circlePoints(selected.circle,o.dimensionAngle,true):selected;
  if(!pair)throw Error('unsupported-geometry');
  const points=[pair.p1,pair.p2],keys=['p1','p2'],q=prepare(o,byId),anchors={};
  for(const [index,reference] of endpointOrder(o,points).entries()){
   const slot=keys[index];
   q[slot]={...points[reference]};
   anchors[slot]=pair.anchors[keys[reference]];
  }
  if((o.linearOptions99?.circleSource||o.dxf?.raw)&&o.association?.status==='current'&&keys.every(slot=>{
   const previous=o.association.anchors[slot];
   return previous?.kind==='geometry96'&&previous.sourceId===owner.id&&previous.feature==='parameter'
    &&!previous.edgeId&&Math.hypot(q[slot].x-o[slot].x,q[slot].y-o[slot].y)<1e-7&&linked(o,slot,byId);
  }))return o;
  q.linearOptions99={...q.linearOptions99,version:1,circleSource:true};
  assign(q,anchors);
  return finish(q,byId);
 }
 function source(o,source,pick,byId,{keepArcInterval=false}={}){if(M.cadAngularAssociation?.grouped(o))return M.cadAngularAssociation.source(o,source,pick,byId);if(!source||source.readonly||source.floorId||source.planRole)throw Error('unsupported-geometry');
  if(o.kind==='joggedRadius'){const a=M.cadJoggedRadius.anchor(source,pick);if(!a)throw Error('unsupported-geometry');return edit(o,'jogged',null,a,byId);}
  if(o.kind==='arcLength'){
   const A=M.cadArcLength,a=A.reassociationAnchor(source,pick,o);
   if(!a)throw Error('unsupported-geometry');
   const active=o.association?.anchors?.arc,previous=active||o.association?.lost?.arc;
   if(keepArcInterval){
    // A reversed polyline's saved witness can still describe the same directed edge.
    if(previous?.sourceId===a.sourceId&&previous.edgeId===a.edgeId&&a.direction&&
        previous.direction?.every(id=>a.direction.includes(id)))a.direction=clone(previous.direction);
    const retained=a.periodic?a:A.boundedAnchor(a,o,byId);
    if(!retained)throw Error('arc-interval-outside-source');
    if(active?.sourceId===retained.sourceId&&active.edgeId===retained.edgeId&&
        active.periodic===retained.periodic&&JSON.stringify(active.direction)===JSON.stringify(retained.direction)&&
        Math.abs(active.from-retained.from)<1e-9&&Math.abs(active.to-retained.to)<1e-9)return o;
    return edit(o,'arc',null,retained,byId);
   }
   if(a.periodic){
    if(active?.periodic&&active.sourceId===a.sourceId&&linked(o,'arc',byId)){
     const difference=Math.abs(active.from-a.from);
     if(Math.min(difference,1-difference)<1e-9&&Math.abs((active.to-active.from)-(a.to-a.from))<1e-9)return o;
    }
   }else if(previous?.kind==='arc96'&&!previous.periodic&&previous.sourceId===a.sourceId&&previous.edgeId===a.edgeId){
    a.from=previous.from;a.to=previous.to;
    if(a.direction&&previous.direction?.length===2&&previous.direction.every(id=>a.direction.includes(id)))a.direction=clone(previous.direction);
    const value=A.resolve(a,byId)?.arc;
    const sameDirection=!a.direction&&!previous.direction||a.direction&&previous.direction&&a.direction.every((id,i)=>id===previous.direction[i]);
    if(active===previous&&sameDirection&&value&&value.center.x===o.center.x&&value.center.y===o.center.y&&['radius','startAngle','sweep'].every(k=>value[k]===o[k]))return o;
   }
   return edit(o,'arc',null,a,byId);
  }
  if(['radius','diameter'].includes(o.kind)){const a=M.cadRadialPlacement.anchor(source,pick),s=M.cadRadialPlacement.source(source,pick);if(!a||!s)throw Error('unsupported-geometry');const previous=o.association?.anchors?.radial||o.association?.lost?.radial;if(a.direction&&previous?.sourceId===a.sourceId&&previous.edgeId===a.edgeId&&previous.direction?.length===2&&previous.direction.every(id=>a.direction.includes(id)))a.direction=clone(previous.direction);const q=M.cadRadialPlacement.merge(o,{...s,sourceArc:s.sourceArc??null}),active=o.association?.anchors?.radial;if(active&&(o.association.version===2||o.association.status==='current')&&JSON.stringify(active)===JSON.stringify(a)&&q.center.x===o.center.x&&q.center.y===o.center.y&&q.radius===o.radius&&JSON.stringify(q.radialOptions99)===JSON.stringify(o.radialOptions99))return o;return edit(q,'radial',null,a,byId);}
  if(o.kind==='angular'){if(!['cadCircle','cadArc'].includes(source.type))throw Error('unsupported-geometry');return edit(o,'vertex',source.center,{kind:'point',sourceId:source.id,key:'center'},byId);}
  if(!['linear','aligned'].includes(o.kind||'aligned'))throw Error('unsupported-dimension');let ends,edge;const geometry=linearSourceType(source);
  if(geometry==='circle')return circleSource(o,source,pick,byId);
  if(geometry==='line')ends=[source.a,source.b];
  else if(geometry==='arc')ends=[M.geometryQuery.pointAt(source,source.startAngle),M.geometryQuery.pointAt(source,source.startAngle+source.sweep)];
  else if(geometry==='ellipse')ends=[M.cadEllipse.at(source,0),M.cadEllipse.at(source,1)];
  else if(geometry==='polyline'){
   const edges=M.cadPolyline.get(source).edges;
   const ranked=edges.map(e=>({e,d:M.geometryQuery.projectNearest(e,pick)?.distance??Infinity})).sort((a,b)=>a.d-b.d);
   if(!ranked.length||ranked[1]&&Math.abs(ranked[0].d-ranked[1].d)<1e-7)throw Error('ambiguous-dimension-edge');
   edge=ranked[0].e;
   const at=t=>M.cadBezier.is(edge)?M.cadBezier.at(edge,t):edge.a?{...(t?edge.b:edge.a)}:M.geometryQuery.pointAt(edge,edge.startAngle+edge.sweep*t);
   ends=[at(0),at(1)];
  }else throw Error('unsupported-geometry');
  const order=endpointOrder(o,ends),q=prepare(o,byId),anchors={};
  for(const [index,endIndex] of order.entries()){
   const slot='p'+(index+1),point=ends[endIndex],snap={objectId:source.id,kind:'endpoint'};
   if(edge){
    snap.edgeId=edge.edgeId;
    if(!source.curveFit)snap.vertexId=endIndex?edge.toVertexId:edge.fromVertexId;
   }
   const anchor=M.cadDimensionAssociation.capture(point,snap,byId);
   if(!anchor)throw Error('invalid-dimension-anchor');
   q[slot]={...point};anchors[slot]=anchor;
  }
  if(!o.linearOptions99?.circleSource&&o.association?.status==='current'&&Object.entries(anchors).every(([slot,anchor])=>{
   const previous=o.association.anchors[slot],point=q[slot];
   return previous&&o[slot].x===point.x&&o[slot].y===point.y&&Object.keys(previous).length===Object.keys(anchor).length
    &&Object.keys(anchor).every(key=>JSON.stringify(previous[key])===JSON.stringify(anchor[key]));
  }))return o;
  if(q.linearOptions99?.circleSource){
   if(q.linearOptions99.textAngle==null)delete q.linearOptions99;
   else delete q.linearOptions99.circleSource;
  }
  assign(q,anchors);return finish(q,byId);
 }
 M.cadDimensionManagement=Object.freeze({slots,linked,edit,source,linearSourceType,disassociate,pairSource:(...args)=>M.cadAngularAssociation.pairSource(...args)});
})();

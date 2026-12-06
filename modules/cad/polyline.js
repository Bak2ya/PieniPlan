/* P1/P2 candidate: vertices/outgoing bulge are the sole persistent authority.
 * Identity is owner + vertex/edge ID. Document validation enforces unique IDs
 * within each namespace. Geometry edits replace vertices or call invalidate().
 */
(() => {
 const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 const capability='cad.polyline.lineArc.v1',is=e=>e?.type==='cadPolyline',finite=Number.isFinite,id=v=>typeof v==='string'&&v.length>0;
 const widthData=(s,e)=>({...((Number(s)||0)?{startWidth:Number(s)}:{}),...((Number(e)||0)?{endWidth:Number(e)}:{})});
 const bad=why=>{throw new Error('invalid-polyline:'+why);};
 function edge(a,b,ownerId){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),bulge=a.outgoing.bulge,meta={ownerId,edgeId:a.outgoing.id,fromVertexId:a.id,toVertexId:b.id,...(a.outgoing.startWidth?{startWidth:a.outgoing.startWidth}:{}),...(a.outgoing.endWidth?{endWidth:a.outgoing.endWidth}:{})};
  if(!bulge)return{type:'cadLine',a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},...meta};
  const offset=len*(1/bulge-bulge)/4,center={x:(a.x+b.x)/2-dy/len*offset,y:(a.y+b.y)/2+dx/len*offset},radius=Math.hypot(len/2,offset),startAngle=Math.atan2(a.y-center.y,a.x-center.x)*180/Math.PI,sweep=4*Math.atan(bulge)*180/Math.PI;
  if(![center.x,center.y,radius,startAngle,sweep].every(finite)||radius<=0||Math.abs(sweep)>=360)bad('unrepresentable-arc');
  return{type:'cadArc',center,radius,startAngle,sweep,...meta};
 }
 function validate(o){
  if(!is(o)||!id(o.id)||typeof o.closed!=='boolean'||!Array.isArray(o.vertices)||o.vertices.length<2)bad('owner');
  for(const key of ['a','b','point','polygon','segments','points','center','radius','startAngle','sweep','derived','cache'])if(Object.hasOwn(o,key))bad('duplicate-authority');
  root.cadPolylineFit?.validate(o);const vertices=new Set(),edges=new Set();
  o.vertices.forEach((v,i)=>{if(!v||Object.keys(v).some(k=>!['id','x','y','outgoing','tangent'].includes(k))||!id(v.id)||vertices.has(v.id)||!finite(v.x)||!finite(v.y))bad('vertex');if(v.tangent!=null&&!finite(v.tangent))bad('tangent');vertices.add(v.id);
   const last=i===o.vertices.length-1;if(last&&!o.closed){if(Object.hasOwn(v,'outgoing'))bad('open-last-edge');return;}
   const e=v.outgoing;if(!e||!id(e.id)||edges.has(e.id)||!finite(e.bulge)||Object.keys(e).some(k=>!['id','bulge','startWidth','endWidth'].includes(k)))bad('edge');for(const k of ['startWidth','endWidth'])if(e[k]!=null&&(!finite(e[k])||e[k]<0||e[k]>1e7))bad('width');edges.add(e.id);
   const next=o.vertices[(i+1)%o.vertices.length];if(!next||!finite(next.x)||!finite(next.y)||!Number.isFinite(Math.hypot(next.x-v.x,next.y-v.y))||!(Math.hypot(next.x-v.x,next.y-v.y)>0)&&!(o.curveFit?.kind==='spline'&&o.curveFit.knots))bad('zero-length-edge');if(Math.hypot(next.x-v.x,next.y-v.y)>0)edge(v,next,o.id);
  });return o;
 }
 let owners=new WeakMap(),byId=new Map(),serial=0,decodes=0;
 function invalidate(o){owners.delete(o);byId.delete(o.id);}
 function retain(objects){const ids=new Set(objects.filter(is).map(o=>o.id));for(const key of byId.keys())if(!ids.has(key))byId.delete(key);}
 function clear(){owners=new WeakMap();byId.clear();}
 function get(o){let known=owners.get(o);if(known&&known.vertices===o.vertices&&known.closed===o.closed&&known.fit===o.curveFit)return known.entry;
  validate(o);const signature=JSON.stringify([o.closed,o.vertices,o.curveFit]),old=byId.get(o.id);let entry;
  if(old?.signature===signature)entry=old;else{
   const q=root.geometryQuery.create(),edges=[];if(o.curveFit)edges.push(...root.cadPolylineFit.derive(o));else for(let i=0;i<o.vertices.length-(o.closed?0:1);i++){const e=edge(o.vertices[i],o.vertices[(i+1)%o.vertices.length],o.id);for(const key of ['a','b','center'])if(e[key])Object.freeze(e[key]);edges.push(Object.freeze(e));}
   const index=root.cadSpatialTree.create(edges.map(e=>({e,b:q.bounds(e)})));entry=Object.freeze({signature,revision:++serial,edges:Object.freeze(edges),index,bounds:index.bounds});byId.set(o.id,entry);decodes++;
  }owners.set(o,{vertices:o.vertices,closed:o.closed,fit:o.curveFit,entry});return entry;
 }
 function candidates(o,rect){const c=get(o);return rect?c.index.query(rect).map(x=>x.e):c.edges;}
 function nearest(o,p){return get(o).index.nearest(p,({e})=>{const hit=root.geometryQuery.projectNearest(e,p);return hit?{...hit,ownerId:o.id,edgeId:e.edgeId,parameter:parameter(e,hit.point)}:null;});}
 function parameter(e,p){if(e.type==='cadBezier')return root.cadBezier.nearest(e,p).t;if(e.type==='cadLine')return root.geometryQuery.parameter(e,p);const angle=Math.atan2(p.y-e.center.y,p.x-e.center.x)*180/Math.PI,delta=e.sweep>=0?angle-e.startAngle:e.startAngle-angle;return Math.max(0,Math.min(1,((delta%360+360)%360)/Math.abs(e.sweep)));}
 function reverse(o){validate(o);const n=o.vertices.length,vertices=o.vertices.slice().reverse().map((v,i)=>{const original=n-1-i,previous=o.vertices[(original-1+n)%n],out={...v,id:v.id,x:v.x,y:v.y,...(v.tangent!=null?{tangent:v.tangent+180}:{})};delete out.outgoing;if(i<n-1||o.closed)out.outgoing={...previous.outgoing,bulge:-previous.outgoing.bulge,...(previous.outgoing.endWidth?{startWidth:previous.outgoing.endWidth}:{}),...(previous.outgoing.startWidth?{endWidth:previous.outgoing.startWidth}:{})};if(out.outgoing){if(!previous.outgoing.endWidth)delete out.outgoing.startWidth;if(!previous.outgoing.startWidth)delete out.outgoing.endWidth;}return out;});return validate({...o,vertices,...(o.curveFit?.knots?{curveFit:{...o.curveFit,knots:o.curveFit.knots.slice().reverse().map(k=>o.curveFit.knots[0]+o.curveFit.knots.at(-1)-k)}}:{})});}
 // Similarity only; helper contract, not a user-facing Modify command.
 function transform(o,{a,b,c,d,tx=0,ty=0}){validate(o);const sx=Math.hypot(a,b),sy=Math.hypot(c,d),det=a*d-b*c;if(![a,b,c,d,tx,ty].every(finite)||!sx||!sy||Math.abs(sx-sy)>1e-10*Math.max(sx,sy)||Math.abs(a*c+b*d)>1e-10*sx*sy)bad('unsupported-transform');return validate({...o,vertices:o.vertices.map(v=>({...v,id:v.id,x:a*v.x+c*v.y+tx,y:b*v.x+d*v.y+ty,...(v.tangent!=null?{tangent:Math.atan2(b*Math.cos(v.tangent*Math.PI/180)+d*Math.sin(v.tangent*Math.PI/180),a*Math.cos(v.tangent*Math.PI/180)+c*Math.sin(v.tangent*Math.PI/180))*180/Math.PI}:{}),...(v.outgoing?{outgoing:{...v.outgoing,bulge:v.outgoing.bulge*Math.sign(det),...(v.outgoing.startWidth?{startWidth:v.outgoing.startWidth*sx}:{}),...(v.outgoing.endWidth?{endWidth:v.outgoing.endWidth*sx}:{})}}:{})}))});}
 function deriveEdge(a,b,bulge=0){if(!a||!b||![a.x,a.y,b.x,b.y,bulge].every(finite)||Math.hypot(b.x-a.x,b.y-a.y)<=0)bad('preview-edge');return edge({id:'__preview_v0__',x:a.x,y:a.y,outgoing:{id:'__preview_e__',bulge:Number(bulge)||0}},{id:'__preview_v1__',x:b.x,y:b.y},'__preview_owner__');}
 function snapPoints(o){if(o.curveFit){const es=get(o).edges,out=[];for(let i=0;i<es.length;i++){const e=es[i],point=t=>e.type==='cadBezier'?root.cadBezier.at(e,t):e.type==='cadLine'?{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:root.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);out.push({...point(.5),objectId:o.id,ownerId:o.id,edgeId:e.edgeId,kind:'midpoint'});if(e.type==='cadArc')out.push({...e.center,objectId:o.id,ownerId:o.id,edgeId:e.edgeId,kind:'center'});if(!o.closed&&(i===0||i===es.length-1))out.push({...point(i===0?0:1),objectId:o.id,ownerId:o.id,edgeId:e.edgeId,kind:'endpoint'});}return out;}const out=o.vertices.map(v=>({x:v.x,y:v.y,objectId:o.id,ownerId:o.id,vertexId:v.id,kind:'endpoint',vertex:true}));for(const e of get(o).edges){const point=e.type==='cadLine'?{x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2}:root.geometryQuery.pointAt(e,e.startAngle+e.sweep/2);out.push({...point,objectId:o.id,ownerId:o.id,edgeId:e.edgeId,kind:'midpoint'});if(e.type==='cadArc')out.push({...e.center,objectId:o.id,ownerId:o.id,edgeId:e.edgeId,kind:'center'});}return out;}

 // P3.2 EXTEND terminal policy:
 // - only open owners can extend; clicking an interior edge does not choose a distant endpoint;
 // - the first/last terminal edge may be LINE or ARC; owner/vertex/edge identity is preserved;
 // - ARC extension stays on the same circle and signed traversal direction, with bulge recomputed;
 // - cutters are read-only boundaries and may include primitive or Polyline owners.
 const EXTEND_EPS=1e-8;
 const norm360=a=>((a%360)+360)%360;
 const pointDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function extensionSupport(o,p){if(o.curveFit)return null;validate(o);if(o.closed)return null;const cached=get(o),edges=cached.edges;if(!edges.length)return null;const hit=nearest(o,p);if(!hit)return null;const i=edges.findIndex(e=>e.edgeId===hit.edgeId);if(i<0)return null;let side=null;if(edges.length===1)side=pointDistance(p,o.vertices[0])<=pointDistance(p,o.vertices.at(-1))?'start':'end';else if(i===0)side='start';else if(i===edges.length-1)side='end';else return null;const e=side==='start'?edges[0]:edges.at(-1);if(e.type==='cadLine'){const fixed=side==='start'?e.b:e.a,terminal=side==='start'?e.a:e.b;return{side,edge:e,queryKind:'ray',query:{type:'cadLine',a:{...fixed},b:{...terminal},mode:'ray'},terminal:{...terminal}};}if(e.type==='cadArc'){return{side,edge:e,queryKind:'circle',query:{type:'cadCircle',center:{...e.center},radius:e.radius},terminal:side==='start'?root.geometryQuery.pointAt(e,e.startAngle):root.geometryQuery.pointAt(e,e.startAngle+e.sweep)};}return null;}
 function extendTerminal(o,p,cutters){if(o.curveFit?.kind==='spline')return root.cadFittedOperations.extend(o,p,cutters);if(o.curveFit){const frozen=root.cadPolylineFit.permanentArcs(o,{trackBoundary:true}),q=frozen&&extendTerminal(frozen,p,cutters);return q?{...q,before:o}:null;}const support=extensionSupport(o,p);if(!support||!Array.isArray(cutters))return null;const e=support.edge,side=support.side,candidates=[];if(e.type==='cadLine'){const len=pointDistance(support.query.a,support.query.b);if(!(len>EXTEND_EPS))return null;for(const cutter of cutters){if(!cutter||cutter.id===o.id)continue;for(const q of root.geometryQuery.intersections(support.query,cutter)){const t=root.geometryQuery.parameter(support.query,q),extra=(t-1)*len;if(extra>EXTEND_EPS)candidates.push({point:{x:q.x,y:q.y},distance:extra});}}}
  else{const sign=Math.sign(e.sweep)||1,oldAngle=side==='start'?e.startAngle:e.startAngle+e.sweep;for(const cutter of cutters){if(!cutter||cutter.id===o.id)continue;for(const q of root.geometryQuery.intersections(support.query,cutter)){const angle=Math.atan2(q.y-e.center.y,q.x-e.center.x)*180/Math.PI,delta=side==='end'?(sign>0?norm360(angle-oldAngle):norm360(oldAngle-angle)):(sign>0?norm360(oldAngle-angle):norm360(angle-oldAngle));if(delta<=EXTEND_EPS)continue;const total=Math.abs(e.sweep)+delta;if(!(total<360-1e-7))continue;candidates.push({point:{x:q.x,y:q.y},distance:e.radius*delta*Math.PI/180,delta,angle});}}}
  if(!candidates.length)return null;candidates.sort((a,b)=>a.distance-b.distance);const best=candidates[0],out=clone(o),oldTerminal={...support.terminal},previewGeometry=[];if(e.type==='cadLine'){if(side==='start'){out.vertices[0].x=best.point.x;out.vertices[0].y=best.point.y;}else{out.vertices.at(-1).x=best.point.x;out.vertices.at(-1).y=best.point.y;}previewGeometry.push({type:'cadLine',a:oldTerminal,b:{...best.point}});}
  else{const sign=Math.sign(e.sweep)||1,total=Math.abs(e.sweep)+best.delta,newSweep=sign*total,bulge=Math.tan(newSweep*Math.PI/180/4);if(!Number.isFinite(bulge))return null;if(side==='start'){out.vertices[0].x=best.point.x;out.vertices[0].y=best.point.y;out.vertices[0].outgoing.bulge=bulge;previewGeometry.push({type:'cadArc',center:{...e.center},radius:e.radius,startAngle:best.angle,sweep:sign*best.delta});}else{out.vertices.at(-1).x=best.point.x;out.vertices.at(-1).y=best.point.y;out.vertices.at(-2).outgoing.bulge=bulge;previewGeometry.push({type:'cadArc',center:{...e.center},radius:e.radius,startAngle:e.startAngle+e.sweep,sweep:sign*best.delta});}}
  validate(out);root.cadPolylineFit?.transferArcBoundaryDraft?.(o,out);return{kind:'extend',topology:'cadPolyline',targetId:o.id,before:o,after:[out],a:oldTerminal,b:{...best.point},cuts:[],endpoint:side,edgeId:e.edgeId,previewGeometry};}

 // P3.1 BREAK topology policy:
 // - existing untouched vertex/edge IDs survive;
 // - a split edge keeps its original ID on the first retained fragment, later fragments get fresh placeholders;
 // - the first retained owner in traversal order keeps the owner ID, additional owners get fresh placeholders;
 // - BREAK results are open polylines; closed owners remove the forward path from first pick to second pick.
 const BREAK_EPS=1e-8;
 const clone=o=>JSON.parse(JSON.stringify(o));
 function edgePoint(e,t){t=Math.max(0,Math.min(1,Number(t)||0));if(e.type==='cadLine')return{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t};return root.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);}
 function edgeFragment(e,t0,t1){const a=edgePoint(e,t0),b=edgePoint(e,t1);if(e.type==='cadLine')return{type:'cadLine',a,b,ownerId:e.ownerId,edgeId:e.edgeId};return{type:'cadArc',center:{...e.center},radius:e.radius,startAngle:e.startAngle+e.sweep*t0,sweep:e.sweep*(t1-t0),ownerId:e.ownerId,edgeId:e.edgeId};}
 function locateBreak(o,p){const hit=nearest(o,p);if(!hit)return null;const edges=get(o).edges,i=edges.findIndex(e=>e.edgeId===hit.edgeId);if(i<0)return null;let t=Math.max(0,Math.min(1,Number(hit.parameter)||0));if(t<BREAK_EPS)t=0;else if(1-t<BREAK_EPS)t=1;let pos=i+t;if(o.closed&&Math.abs(pos-edges.length)<BREAK_EPS)pos=0;return{pos,point:{...hit.point},edgeIndex:i,t};}
 function fragmentsForRange(o,start,end){const edges=get(o).edges,N=edges.length,out=[];if(!(end-start>BREAK_EPS))return out;const first=Math.floor(start),last=Math.ceil(end-BREAK_EPS);for(let k=first;k<last;k++){const t0=Math.max(start,k)-k,t1=Math.min(end,k+1)-k;if(t1-t0<=BREAK_EPS)continue;const index=((k%N)+N)%N;out.push({absIndex:k,index,t0:Math.max(0,t0),t1:Math.min(1,t1),edge:edges[index]});}return out;}
 function buildBreakPiece(o,start,end,ownerId,fresh,edgeUses){const frags=fragmentsForRange(o,start,end);if(!frags.length)return null;const N=get(o).edges.length,vertices=[];let current=null;
  const sourceVertex=(absEdge,atEnd=false)=>{const raw=absEdge+(atEnd?1:0),vi=o.closed?((raw%o.vertices.length)+o.vertices.length)%o.vertices.length:raw,v=o.vertices[vi];return{id:v.id,x:v.x,y:v.y};};
  for(let fi=0;fi<frags.length;fi++){const f=frags[fi],source=o.vertices[f.index],origBulge=Number(source.outgoing?.bulge)||0;
   if(!current){current=f.t0<=BREAK_EPS?sourceVertex(f.absIndex,false):{id:fresh('cadVertex'),...edgePoint(f.edge,f.t0)};vertices.push(current);}
   const endVertex=f.t1>=1-BREAK_EPS?sourceVertex(f.absIndex,true):{id:fresh('cadVertex'),...edgePoint(f.edge,f.t1)};
   const used=edgeUses.get(f.index)||0,edgeId=used===0?source.outgoing.id:fresh('cadEdge');edgeUses.set(f.index,used+1);
   const sweep=f.edge.type==='cadArc'?f.edge.sweep*(f.t1-f.t0):0,bulge=f.edge.type==='cadArc'?Math.tan(sweep*Math.PI/180/4):origBulge*0;
   const sw=Number(source.outgoing.startWidth)||0,ew=Number(source.outgoing.endWidth)||0,w0=sw+(ew-sw)*f.t0,w1=sw+(ew-sw)*f.t1;current.outgoing={id:edgeId,bulge:Number.isFinite(bulge)?bulge:0,...(w0?{startWidth:w0}:{}),...(w1?{endWidth:w1}:{})};vertices.push(endVertex);current=endVertex;
  }
  const out=clone(o);out.id=ownerId;out.closed=false;out.vertices=vertices;validate(out);
  return root.cadPolylineFit?.transferArcBoundaryDraft?.(o,out,frags.map(f=>f.index))||out;
 }
 function breakBetween(o,p1,p2){if(o.curveFit?.kind==='spline')return root.cadFittedOperations.breakBetween(o,p1,p2);if(o.curveFit){const frozen=root.cadPolylineFit.permanentArcs(o,{trackBoundary:true}),q=frozen&&breakBetween(frozen,p1,p2);return q?{...q,before:[o],splitSource:o}:null;}validate(o);const a=locateBreak(o,p1),b=locateBreak(o,p2);if(!a||!b)return null;const N=get(o).edges.length;if(!N)return null;const fresh=polylineFreshFactory(o,'break'),edgeUses=new Map(),after=[],removed=[];
  if(!o.closed){let lo=Math.min(a.pos,b.pos),hi=Math.max(a.pos,b.pos);if(hi-lo<=BREAK_EPS&&(lo<=BREAK_EPS||N-lo<=BREAK_EPS))return null;const ranges=[];if(lo>BREAK_EPS)ranges.push([0,lo]);if(N-hi>BREAK_EPS)ranges.push([hi,N]);for(const f of fragmentsForRange(o,lo,hi))removed.push(edgeFragment(f.edge,f.t0,f.t1));for(let i=0;i<ranges.length;i++){const ownerId=i===0?o.id:fresh('cadPolyline'),piece=buildBreakPiece(o,ranges[i][0],ranges[i][1],ownerId,fresh,edgeUses);if(piece)after.push(piece);}}
  else{let start=a.pos,end=b.pos;if(Math.abs(start-end)<=BREAK_EPS){let source=o,index=a.t>=1-BREAK_EPS?(a.edgeIndex+1)%o.vertices.length:a.edgeIndex;if(a.t>BREAK_EPS&&a.t<1-BREAK_EPS){const inserted=insertVertexAt(o,a.point);if(!inserted)return null;source=inserted.after[0];index=source.vertices.findIndex(v=>v.id===inserted.newVertexId);}const q=breakVertices(source,index,index);return q?{...q,before:[o],splitSource:o}:null;}if(end<=start)end+=N;for(const f of fragmentsForRange(o,start,end))removed.push(edgeFragment(f.edge,f.t0,f.t1));const keepStart=end,keepEnd=start+N,piece=buildBreakPiece(o,keepStart,keepEnd,o.id,fresh,edgeUses);if(piece)after.push(piece);}
  const usedVertices=new Set();for(const owner of after)for(const v of owner.vertices){if(usedVertices.has(v.id))v.id=fresh('cadVertex');usedVertices.add(v.id);}
  return{kind:'BREAK',topology:'cadPolyline',before:[o],after,removed,splitSource:o};
 }

 // P3.3 TRIM topology policy:
 // - the clicked analytic edge is the local trim domain; other owner edges are not silently consumed;
 // - only intersections strictly inside that edge are trim boundaries; the edge endpoints bound the terminal intervals;
 // - removing an interval may split an open owner into two owners, while a closed owner becomes one open owner;
 // - retained topology follows BREAK identity rules so untouched vertex/edge IDs survive and only new cut boundaries get fresh IDs.
 function trimAt(o,p,cutters,{reservedIds}={}){if(o.curveFit?.kind==='spline')return root.cadFittedOperations.trim(o,p,cutters);if(o.curveFit){const frozen=root.cadPolylineFit.permanentArcs(o,{trackBoundary:true}),q=frozen&&trimAt(frozen,p,cutters,{reservedIds});return q?{...q,before:o,splitSource:o}:null;}validate(o);if(!Array.isArray(cutters))return null;const hit=nearest(o,p);if(!hit)return null;const edges=get(o).edges,index=edges.findIndex(e=>e.edgeId===hit.edgeId);if(index<0)return null;const e=edges[index],length=e.type==='cadLine'?pointDistance(e.a,e.b):Math.abs(e.sweep)*Math.PI/180*e.radius;if(!(length>BREAK_EPS))return null;const modelTol=root.geometryQuery?.tolerance?.model||1e-7,paramTol=Math.min(.1,Math.max(BREAK_EPS,modelTol/length)),ts=[];
  for(const cutter of cutters){if(!cutter||cutter.id===o.id)continue;for(const q of root.geometryQuery.intersections(e,cutter)){const t=Math.max(0,Math.min(1,parameter(e,q)));if(!(t>paramTol&&t<1-paramTol))continue;if(!ts.some(v=>Math.abs(v-t)<=paramTol))ts.push(t);}}
  if(!ts.length)return null;ts.sort((a,b)=>a-b);const cuts=[0,...ts,1],clickT=Math.max(0,Math.min(1,Number(hit.parameter)||0));let slot=cuts.length-2;for(let i=0;i<cuts.length-1;i++){if(clickT<=cuts[i+1]+paramTol){slot=i;break;}}const lo=cuts[slot],hi=cuts[slot+1];if(!(hi-lo>paramTol))return null;
  const start=index+lo,end=index+hi,N=edges.length,fresh=polylineFreshFactory(o,'break',reservedIds),edgeUses=new Map(),after=[];
  if(!o.closed){const ranges=[];if(start>BREAK_EPS)ranges.push([0,start]);if(N-end>BREAK_EPS)ranges.push([end,N]);for(let i=0;i<ranges.length;i++){const ownerId=i===0?o.id:fresh('cadPolyline'),piece=buildBreakPiece(o,ranges[i][0],ranges[i][1],ownerId,fresh,edgeUses);if(piece)after.push(piece);}}
  else{const piece=buildBreakPiece(o,end,start+N,o.id,fresh,edgeUses);if(piece)after.push(piece);}
  const removed=[edgeFragment(e,lo,hi)],a=edgePoint(e,lo),b=edgePoint(e,hi),cutPoints=[...(lo>paramTol?[a]:[]),...(hi<1-paramTol?[b]:[])];
  return{kind:'trim',topology:'cadPolyline',targetId:o.id,before:o,after,removed,previewGeometry:removed,a,b,cuts:cutPoints,edgeId:e.edgeId,t0:lo,t1:hi,splitSource:o};
 }


 // P3.4 JOIN topology policy:
 // - primitive LINE JOIN remains owned by cadLinearOperations; this helper joins two distinct open cadPolyline owners only;
 // - only one coincident endpoint pair within model tolerance is accepted. JOIN never bridges a visible gap, guesses an interior attachment, or silently closes a loop;
 // - the first/source owner survives. Its coincident terminal vertex survives as the shared junction; the second owner's coincident terminal vertex is retired;
 // - retained IDs survive unless two old namespaces have the same ID. The source ID always wins;
 // - owner-level metadata must match so JOIN cannot silently discard layer/appearance/provenance data.
 const JOIN_META_EXCLUDE=new Set(['id','type','closed','vertices']);
 function joinMetadataEqual(a,b){const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})].filter(k=>!JOIN_META_EXCLUDE.has(k)));for(const k of keys){const av=a?.[k]??null,bv=b?.[k]??null;if(JSON.stringify(av)!==JSON.stringify(bv))return false;}return true;}
 function reconcileJoinIds(vertices,primaryVertices,primaryEdges){
  function reconcile(records,primary,kind){
   const reserved=new Set(records.map(record=>record.id));
   const used=new Set(records.filter(record=>primary.has(record)).map(record=>record.id));
   let serial=0;
   for(const record of records){
    if(primary.has(record))continue;
    if(used.has(record.id)){
     do{record.id='__join_new_'+kind+'_namespace_'+serial+++'__';}while(reserved.has(record.id));
     reserved.add(record.id);
    }
    used.add(record.id);
   }
  }
  reconcile(vertices,primaryVertices,'cadVertex');
  reconcile(vertices.flatMap(v=>v.outgoing?[v.outgoing]:[]),primaryEdges,'cadEdge');
 }
 function straighten(o,start,end,{direction=1}={}){if(!is(o)||!Number.isInteger(start)||!Number.isInteger(end)||!o.vertices[start]||!o.vertices[end])return null;const q=clone(o);if(start===end){const v=q.vertices[start];if(!v.outgoing)return null;v.outgoing.bulge=0;}else if(!o.closed){const a=Math.min(start,end),b=Math.max(start,end),first=q.vertices[a],lastIncoming=q.vertices[b-1].outgoing;first.outgoing={id:first.outgoing.id,bulge:0,...widthData(first.outgoing.startWidth,lastIncoming.endWidth)};q.vertices.splice(a+1,b-a-1);}else{if(direction<0)[start,end]=[end,start];const n=q.vertices.length,remove=new Set();let i=(start+1)%n;while(i!==end){remove.add(i);i=(i+1)%n;if(remove.size>=n-1)return null;}const first=q.vertices[start],lastIncoming=q.vertices[(end-1+n)%n].outgoing;first.outgoing={id:first.outgoing.id,bulge:0,...widthData(first.outgoing.startWidth,lastIncoming.endWidth)};q.vertices=q.vertices.filter((_,i)=>!remove.has(i));}try{if(q.curveFit?.knots&&q.vertices.length!==o.vertices.length){delete q.curveFit.knots;if(q.closed&&pointDistance(q.vertices[0],q.vertices.at(-1))<1e-8)q.vertices.pop();}validate(q);if(q.curveFit)root.cadPolylineFit.derive(q);}catch{return null;}return{before:[o],after:[q],topology:'cadPolyline',kind:'PEDIT STRAIGHTEN'};}

 function breakVertices(o,start,end){
  if(!is(o)||!o.vertices[start]||!o.vertices[end])return null;
  const source=o.curveFit?root.cadPolylineFit.set(o,'decurve')?.after[0]:o;
  if(!source)return null;
  const n=source.vertices.length,splitSource=o.curveFit?undefined:o;
  if(!source.closed&&(start===0&&end===n-1||end===0&&start===n-1||start===end&&(start===0||start===n-1)))return null;
  if(start!==end){
   const q=breakBetween(source,source.vertices[start],source.vertices[end]);
   return q?{...q,before:[o],splitSource}:null;
  }
  const fresh=polylineFreshFactory(source,'break');
  if(source.closed){
   const vertices=[...source.vertices.slice(start),...source.vertices.slice(0,start+1)].map(v=>clone(v));
   vertices.at(-1).id=fresh('cadVertex');delete vertices.at(-1).outgoing;
   const after=validate({...source,closed:false,vertices});
   root.cadPolylineFit?.transferArcBoundaryDraft?.(source,after,Array.from({length:n},(_,i)=>(start+i)%n));
   return{before:[o],after:[after],topology:'cadPolyline',splitSource};
  }
  const left={...clone(source),vertices:source.vertices.slice(0,start+1).map(v=>clone(v))};
  const right={...clone(source),id:fresh('cadPolyline'),vertices:source.vertices.slice(start).map(v=>clone(v))};
  delete left.vertices.at(-1).outgoing;right.vertices[0].id=fresh('cadVertex');
  validate(left);validate(right);
  root.cadPolylineFit?.transferArcBoundaryDraft?.(source,left,Array.from({length:start},(_,i)=>i));
  root.cadPolylineFit?.transferArcBoundaryDraft?.(source,right,Array.from({length:n-1-start},(_,i)=>start+i));
  return{before:[o],after:[left,right],topology:'cadPolyline',splitSource};
 }
 function joinSupport(e){return e.type==='cadLine'?{...e,mode:'line'}:e.type==='cadArc'?{type:'cadCircle',center:e.center,radius:e.radius}:null;}
 function joinMoveEnd(o,p,atStart){const q=clone(o),es=get(q).edges,e=atStart?es[0]:es.at(-1),moving=atStart?q.vertices[0]:q.vertices.at(-1),fixed=atStart?q.vertices[1]:q.vertices.at(-2);if(pointDistance(fixed,p)<BREAK_EPS)return null;if(e.type==='cadLine'){const t=root.geometryQuery.parameter(e,p);if(atStart?t>=1-1e-9:t<=1e-9)return null;}else if(e.type==='cadArc'){const angle=Math.atan2(p.y-e.center.y,p.x-e.center.x)*180/Math.PI,sign=Math.sign(e.sweep),fixedAngle=atStart?e.startAngle+e.sweep:e.startAngle,mag=atStart?norm360((fixedAngle-angle)*sign):norm360((angle-fixedAngle)*sign);if(mag<1e-8||mag>=360-1e-8)return null;const vertex=atStart?q.vertices[0]:q.vertices.at(-2);vertex.outgoing.bulge=Math.tan(sign*mag*Math.PI/720);}else return null;moving.x=p.x;moving.y=p.y;try{return validate(q);}catch{return null;}}
 function joinOpen(a,b,{fuzz=0,jointype='add',inheritProperties=false}={}){
  const originalA=a,originalB=b;
  if(a?.curveFit?.knots||b?.curveFit?.knots)return null;
  if(a?.curveFit)a=root.cadPolylineFit.set(a,'decurve')?.after[0];
  if(b?.curveFit)b=root.cadPolylineFit.set(b,'decurve')?.after[0];
  if(!is(a)||!is(b))return null;
  validate(a);validate(b);
  if(a.id===b.id||a.closed||b.closed||!inheritProperties&&!joinMetadataEqual(a,b))return null;
  if(inheritProperties)b={...clone(a),id:b.id,closed:b.closed,vertices:clone(b.vertices)};
  const modelTolerance=Math.max(BREAK_EPS,root.geometryQuery?.tolerance?.model||1e-7);
  const tol=Math.max(modelTolerance,Number(fuzz)||0);
  const ae=[a.vertices[0],a.vertices.at(-1)],be=[b.vertices[0],b.vertices.at(-1)],matches=[];
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(pointDistance(ae[i],be[j])<=tol)matches.push([i,j]);
  if(matches.length!==1)return null;
  const [i,j]=matches[0],sourceReversed=i===0,targetReversed=j===1;
  const source=sourceReversed?reverse(a):clone(a),target=targetReversed?reverse(b):clone(b);
  // A loop requires an explicit Close/Open contract; do not create an open owner whose remote endpoints are already coincident.
  if(pointDistance(source.vertices[0],target.vertices.at(-1))<=tol)return null;
  const shared=source.vertices.at(-1),incoming=target.vertices[0],retiredVertexId=incoming.id;
  if(!incoming.outgoing)return null;
  const exact=pointDistance(shared,incoming)<=modelTolerance;
  if(!exact&&['extend','both'].includes(jointype)){
   const sa=joinSupport(get(source).edges.at(-1)),sb=joinSupport(get(target).edges[0]);
   const hits=sa&&sb?root.geometryQuery.intersections(sa,sb):[];
   const distanceToTerminals=p=>pointDistance(p,shared)+pointDistance(p,incoming);
   hits.sort((p,q)=>distanceToTerminals(p)-distanceToTerminals(q));
   for(const p of hits){
    const x=joinMoveEnd(source,p,false),y=joinMoveEnd(target,p,true);
    if(!x||!y)continue;
    const joined=joinOpen(x,y,{fuzz:0,jointype:'add',inheritProperties});
    if(joined)return{...joined,before:[originalA,originalB],jointype:'extend'};
   }
   if(jointype==='extend')return null;
  }else if(!exact&&jointype!=='add')return null;
  const primaryVertices=new Set(source.vertices);
  const primaryEdges=new Set(source.vertices.map(v=>v.outgoing));
  shared.outgoing=exact?{...incoming.outgoing}:{
   id:'__join_new_cadEdge_'+b.id+'__',bulge:0,
   ...widthData(source.vertices.at(-2).outgoing.endWidth,incoming.outgoing.startWidth)
  };
  const vertices=[...source.vertices,...target.vertices.slice(exact?1:0).map(clone)];
  reconcileJoinIds(vertices,primaryVertices,primaryEdges);
  const out=validate({...source,vertices});
  return{kind:'JOIN',topology:'cadPolyline',before:[originalA,originalB],after:[out],junction:{x:shared.x,y:shared.y},
   survivorOwnerId:a.id,retiredOwnerId:b.id,survivorVertexId:shared.id,retiredVertexId,sourceReversed,targetReversed};
 }

 // P3.5 OFFSET topology policy:
 // - OFFSET creates a new Polyline owner; the source owner and all of its persistent IDs remain untouched;
 // - one side click chooses a signed left/right offset relative to owner traversal and that side is applied consistently to every LINE/ARC edge;
 // - LINE edges remain parallel, ARC edges remain concentric with the same signed traversal, and adjacent offset supports are trimmed/extended to their analytic intersection;
 // - open and closed owners are accepted when every adjacent support has one unambiguous local junction. Degenerate/collapsed ARC radii and unresolved joins are rejected rather than approximated;
 // - every new owner/vertex/edge receives fresh identity at commit. PPRJ schema/capability remain unchanged.
 const OFFSET_EPS=Math.max(BREAK_EPS,root.geometryQuery?.tolerance?.model||1e-7),OFFSET_ANGLE_EPS=1e-8;
 const offsetFreshFactory=()=>{let n=0;return kind=>`__offset_new_${kind}_${n++}__`;};
 const offsetNorm=a=>((a%360)+360)%360;
 function offsetEdgeSideSign(e,p){const hit=root.geometryQuery.projectNearest(e,p);if(!hit)return 0;const q=hit.point;let tx,ty;if(e.type==='cadLine'){const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,len=Math.hypot(dx,dy);if(!(len>OFFSET_EPS))return 0;tx=dx/len;ty=dy/len;}else if(e.type==='cadArc'){const angle=Math.atan2(q.y-e.center.y,q.x-e.center.x),sign=Math.sign(e.sweep)||1;tx=-Math.sin(angle)*sign;ty=Math.cos(angle)*sign;}else return 0;const lx=-ty,ly=tx,dot=(p.x-q.x)*lx+(p.y-q.y)*ly;return Math.abs(dot)<=OFFSET_EPS?0:Math.sign(dot);}
 function offsetSupport(e,signedDistance){if(e.type==='cadLine'){const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,len=Math.hypot(dx,dy);if(!(len>OFFSET_EPS))return null;const nx=-dy/len,ny=dx/len,a={x:e.a.x+nx*signedDistance,y:e.a.y+ny*signedDistance},b={x:e.b.x+nx*signedDistance,y:e.b.y+ny*signedDistance};return{kind:'line',source:e,support:{type:'cadLine',a,b,mode:'line'},start:a,end:b};}
  if(e.type==='cadArc'){const sign=Math.sign(e.sweep)||1,radius=e.radius-sign*signedDistance;if(!(radius>OFFSET_EPS))return null;const start=root.geometryQuery.pointAt({center:e.center,radius},e.startAngle),end=root.geometryQuery.pointAt({center:e.center,radius},e.startAngle+e.sweep);return{kind:'arc',source:e,support:{type:'cadCircle',center:{...e.center},radius},start,end};}return null;}
 function offsetJoinPoint(prev,next,original){const a=prev.end,b=next.start,tol=Math.max(OFFSET_EPS,1e-7);if(pointDistance(a,b)<=tol*8)return{x:(a.x+b.x)/2,y:(a.y+b.y)/2};const hits=root.geometryQuery.intersections(prev.support,next.support,tol);if(!hits.length)return null;hits.sort((p,q)=>pointDistance(p,original)-pointDistance(q,original));return{x:hits[0].x,y:hits[0].y};}
 function offsetArcBulge(source,support,a,b){const sa=Math.atan2(a.y-support.support.center.y,a.x-support.support.center.x)*180/Math.PI,ea=Math.atan2(b.y-support.support.center.y,b.x-support.support.center.x)*180/Math.PI,sign=Math.sign(source.sweep)||1,delta=sign>0?offsetNorm(ea-sa):offsetNorm(sa-ea);if(!(delta>OFFSET_ANGLE_EPS&&delta<360-OFFSET_ANGLE_EPS))return null;const sweep=sign*delta,bulge=Math.tan(sweep*Math.PI/180/4);return Number.isFinite(bulge)?bulge:null;}
 function offset(o,distance,sidePoint,{through=false}={}){
  if(!is(o)||o.curveFit?.kind==='spline'||!sidePoint||![sidePoint.x,sidePoint.y].every(finite))return null;
  const edges=get(o).edges,hit=nearest(o,sidePoint);
  const clicked=hit&&edges.find(e=>e.edgeId===hit.edgeId);
  if(!clicked)return null;
  let signedDistance;
  if(through){
   signedDistance=root.cadLinearOperations.offsetDistance(clicked,sidePoint);
   if(clicked.type==='cadArc')signedDistance*=-Math.sign(clicked.sweep);
  }else signedDistance=offsetEdgeSideSign(clicked,sidePoint)*Number(distance);
  if(!finite(signedDistance)||Math.abs(signedDistance)<=OFFSET_EPS||!through&&!(Number(distance)>OFFSET_EPS))return null;
  const sideSign=Math.sign(signedDistance),supports=edges.map(e=>offsetSupport(e,signedDistance));
  if(supports.some(x=>!x))return null;
  const points=o.closed?[]:[{...supports[0].start}];
  for(let i=o.closed?0:1;i<edges.length;i++){
   const original=o.curveFit?edgePoint(edges[i],0):o.vertices[i];
   const p=offsetJoinPoint(supports[(i-1+edges.length)%edges.length],supports[i],original);
   if(!p)return null;
   points.push(p);
  }
  if(!o.closed)points.push({...supports.at(-1).end});
  const fresh=offsetFreshFactory(),vertices=points.map(p=>({id:fresh('cadVertex'),x:p.x,y:p.y}));
  for(let i=0;i<edges.length;i++){
   const a=points[i],b=points[(i+1)%points.length],edge=edges[i];
   if(pointDistance(a,b)<=OFFSET_EPS)return null;
   if(edge.type==='cadLine'){
    const along=((b.x-a.x)*(edge.b.x-edge.a.x)+(b.y-a.y)*(edge.b.y-edge.a.y))/edgeLength(edge);
    if(along<=OFFSET_EPS)return null;
   }
   const bulge=edge.type==='cadArc'?offsetArcBulge(edge,supports[i],a,b):0;
   if(bulge===null)return null;
   const widths=o.curveFit?widthData(edge.startWidth,edge.endWidth):o.vertices[i].outgoing;
   vertices[i].outgoing={...widths,id:fresh('cadEdge'),bulge};
  }
  const out={...clone(o),id:fresh('cadPolyline'),vertices};
  delete out.curveFit;
  validate(out);
  return {kind:'OFFSET',topology:'cadPolyline',before:[],after:[out],sourceId:o.id,
   distance:Math.abs(signedDistance),side:sideSign>0?'left':'right'};
 }

 // P3.6/P3.7 FILLET topology policy:
 // - FILLET operates on two adjacent analytic edges of the same cadPolyline owner. Primitive LINE↔LINE FILLET remains owned by cadLinearOperations;
 // - LINE↔LINE, LINE↔ARC and ARC↔ARC corners use exact tangent-locus intersections. The source ARC circles are never linearized or approximated;
 // - the two picks identify the exact adjacent edges, so the command never guesses a remote corner and never crosses owner boundaries;
 // - the owner survives. Both original edge IDs survive on their retained fragments; the shared corner vertex ID survives at the incoming tangent point;
 // - one fresh vertex and one fresh ARC edge are inserted for the fillet. Open/closed topology and owner metadata are preserved;
 // - ambiguous/non-local tangent solutions, oversize radii and degenerate loci fail closed rather than choosing an arbitrary result.
 const FILLET_EPS=Math.max(BREAK_EPS,root.geometryQuery?.tolerance?.model||1e-7),FILLET_ANGLE_EPS=1e-8;
 function polylineFreshFactory(polyline, operation, reservedIds = []){
  const used = new Set(reservedIds);
  used.add(polyline.id);
  for(const vertex of polyline.vertices){
   used.add(vertex.id);
   if(vertex.outgoing) used.add(vertex.outgoing.id);
  }
  let serial = 0;
  return type=>{
   let id;
   do { id = `__${operation}_new_${type}_${serial++}__`; } while(used.has(id));
   used.add(id);
   return id;
  };
 }
 function filletPair(o,p1,p2,edgeIds){
  const edges=get(o).edges,h1=edgeIds?null:nearest(o,p1),h2=edgeIds?null:nearest(o,p2);
  const [id1,id2]=edgeIds||[h1?.edgeId,h2?.edgeId];
  const i=edges.findIndex(e=>e.edgeId===id1),j=edges.findIndex(e=>e.edgeId===id2),n=edges.length;
  if(i<0||j<0||i===j)return null;
  const pair=(prev,next)=>({cornerIndex:next,prev:edges[prev],next:edges[next],firstIsPrev:prev===i});
  if(!o.closed){if(i+1===j)return pair(i,j);if(j+1===i)return pair(j,i);return null;}
  // A two-edge loop shares both vertices. Keep the corner near the two
  // picks, using traversal order only for equal distances (Polyline mode).
  if(n===2&&!edgeIds){
   const pickDistance=k=>pointDistance(h1.point,o.vertices[k])+pointDistance(h2.point,o.vertices[k]);
   if(pickDistance(i)+FILLET_EPS<pickDistance(j))return pair(j,i);
  }
  if((i+1)%n===j)return pair(i,j);if((j+1)%n===i)return pair(j,i);return null;
 }
 const edgeLength=e=>e.type==='cadLine'?pointDistance(e.a,e.b):Math.abs(e.sweep)*Math.PI/180*e.radius;
 function filletOffsetLoci(e,r){if(e.type==='cadLine'){const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,len=Math.hypot(dx,dy);if(!(len>FILLET_EPS))return[];const nx=-dy/len,ny=dx/len;return[-1,1].map(sign=>({type:'cadLine',mode:'line',a:{x:e.a.x+nx*r*sign,y:e.a.y+ny*r*sign},b:{x:e.b.x+nx*r*sign,y:e.b.y+ny*r*sign}}));}
  if(e.type==='cadArc'){const radii=[e.radius+r,Math.abs(e.radius-r)].filter(v=>v>FILLET_EPS),uniq=[];for(const radius of radii)if(!uniq.some(v=>Math.abs(v-radius)<=FILLET_EPS))uniq.push(radius);return uniq.map(radius=>({type:'cadCircle',center:{...e.center},radius}));}return[];}
 function filletTangencies(e,center,r){if(e.type==='cadLine'){const hit=root.geometryQuery.projectNearest({...e,mode:'line'},center);if(!hit||Math.abs(hit.distance-r)>Math.max(FILLET_EPS*20,r*1e-7))return[];return[{point:{...hit.point},t:parameter(e,hit.point)}];}
  if(e.type==='cadArc'){const dx=center.x-e.center.x,dy=center.y-e.center.y,d=Math.hypot(dx,dy);if(!(d>FILLET_EPS))return[];const ux=dx/d,uy=dy/d,out=[];for(const sign of[1,-1]){const point={x:e.center.x+ux*e.radius*sign,y:e.center.y+uy*e.radius*sign};if(Math.abs(pointDistance(center,point)-r)>Math.max(FILLET_EPS*20,r*1e-7))continue;if(!root.geometryQuery.onArc(e,point,Math.max(FILLET_EPS*20,e.radius*1e-9)))continue;const t=parameter(e,point);if(!out.some(v=>pointDistance(v.point,point)<=FILLET_EPS*10))out.push({point,t});}return out;}return[];}
 function filletEdgeTangent(e,p){if(e.type==='cadLine'){const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,len=Math.hypot(dx,dy);return len>FILLET_EPS?{x:dx/len,y:dy/len}:null;}if(e.type==='cadArc'){const a=Math.atan2(p.y-e.center.y,p.x-e.center.x),sign=Math.sign(e.sweep)||1;return{x:-Math.sin(a)*sign,y:Math.cos(a)*sign};}return null;}
 function filletArcSweep(center,a,b,prev,next){const ta=filletEdgeTangent(prev,a),tb=filletEdgeTangent(next,b);if(!ta||!tb)return null;const aa=Math.atan2(a.y-center.y,a.x-center.x),ba=Math.atan2(b.y-center.y,b.x-center.x),startAngle=aa*180/Math.PI,endAngle=ba*180/Math.PI;let best=null;
  for(const sign of[1,-1]){const tsa={x:-Math.sin(aa)*sign,y:Math.cos(aa)*sign},tsb={x:-Math.sin(ba)*sign,y:Math.cos(ba)*sign},da=tsa.x*ta.x+tsa.y*ta.y,db=tsb.x*tb.x+tsb.y*tb.y;if(da<1-1e-6||db<1-1e-6)continue;const mag=sign>0?norm360(endAngle-startAngle):norm360(startAngle-endAngle),sweep=sign*mag;if(!(Math.abs(sweep)>FILLET_ANGLE_EPS&&Math.abs(sweep)<180+1e-6))continue;const candidate={startAngle,sweep,alignment:da+db};if(!best||candidate.alignment>best.alignment)best=candidate;}return best;}
 function filletCandidate(prev,next,corner,r){const lociA=filletOffsetLoci(prev,r),lociB=filletOffsetLoci(next,r),candidates=[],tol=Math.max(FILLET_EPS*20,r*1e-8);for(const la of lociA)for(const lb of lociB)for(const center of root.geometryQuery.intersections(la,lb,tol)){for(const pa of filletTangencies(prev,center,r))for(const pb of filletTangencies(next,center,r)){const tPrev=pa.t,tNext=pb.t;if(!(tPrev>FILLET_EPS&&tPrev<1-FILLET_EPS&&tNext>FILLET_EPS&&tNext<1-FILLET_EPS))continue;const arc=filletArcSweep(center,pa.point,pb.point,prev,next);if(!arc)continue;const trimPrev=edgeLength(prev)*(1-tPrev),trimNext=edgeLength(next)*tNext;if(!(trimPrev>FILLET_EPS&&trimNext>FILLET_EPS))continue;const score=trimPrev+trimNext+pointDistance(center,corner)*1e-6;candidates.push({center:{x:center.x,y:center.y},a:pa.point,b:pb.point,tPrev,tNext,trimPrev,trimNext,...arc,score});}}
  if(!candidates.length)return null;candidates.sort((x,y)=>x.score-y.score);if(candidates.length>1&&Math.abs(candidates[1].score-candidates[0].score)<=Math.max(FILLET_EPS*50,candidates[0].score*1e-9)&&pointDistance(candidates[0].center,candidates[1].center)>FILLET_EPS*50)return null;return candidates[0];}
 function filletRetainedBulge(e,t0,t1){if(e.type!=='cadArc')return 0;const sweep=e.sweep*(t1-t0),bulge=Math.tan(sweep*Math.PI/180/4);return Number.isFinite(bulge)?bulge:null;}
 function filletAt(o,p1,p2,radius,{reservedCornerIds,edgeIds}={}){if(o.curveFit)return null;if(!is(o)||!(Number(radius)>FILLET_EPS)||!p1||!p2)return null;validate(o);const pair=filletPair(o,p1,p2,edgeIds);if(!pair)return null;const corner=o.vertices[pair.cornerIndex],solution=filletCandidate(pair.prev,pair.next,corner,Number(radius));if(!solution)return null;const filletBulge=Math.tan(solution.sweep*Math.PI/180/4),prevBulge=filletRetainedBulge(pair.prev,0,solution.tPrev),nextBulge=filletRetainedBulge(pair.next,solution.tNext,1);if(!Number.isFinite(filletBulge)||prevBulge===null||nextBulge===null)return null;
  const out=clone(o),fresh=polylineFreshFactory(o,'fillet',reservedCornerIds),count=out.vertices.length,prevVertexIndex=(pair.cornerIndex-1+count)%count,oldCorner=out.vertices[pair.cornerIndex],nextEdgeId=oldCorner.outgoing?.id;if(!nextEdgeId)return null;const prevOutgoing=out.vertices[prevVertexIndex]?.outgoing;if(!prevOutgoing||prevOutgoing.id!==pair.prev.edgeId)return null;const wa=(pair.prev.startWidth||0)+((pair.prev.endWidth||0)-(pair.prev.startWidth||0))*solution.tPrev,wb=(pair.next.startWidth||0)+((pair.next.endWidth||0)-(pair.next.startWidth||0))*solution.tNext;if(wa)prevOutgoing.endWidth=wa;else delete prevOutgoing.endWidth;prevOutgoing.bulge=prevBulge;oldCorner.x=solution.a.x;oldCorner.y=solution.a.y;oldCorner.outgoing={id:fresh('cadEdge'),bulge:filletBulge,...widthData(wa,wb)};const inserted={id:fresh('cadVertex'),x:solution.b.x,y:solution.b.y,outgoing:{id:nextEdgeId,bulge:nextBulge,...widthData(wb,pair.next.endWidth)}};out.vertices.splice(pair.cornerIndex+1,0,inserted);validate(out);
  return{kind:'FILLET',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,cornerVertexId:corner.id,retainedEdgeIds:[pair.prev.edgeId,pair.next.edgeId],filletEdgeId:oldCorner.outgoing.id,filletVertexId:inserted.id,radius:Number(radius),removed:[edgeFragment(pair.prev,solution.tPrev,1),edgeFragment(pair.next,0,solution.tNext)],fillet:{center:solution.center,radius:Number(radius),startAngle:solution.startAngle,sweep:solution.sweep},sourceTypes:[pair.prev.type,pair.next.type]};}


 // Build55 CHAMFER: equal-distance line-line corner cut. It preserves the owner and
 // the two retained source edge identities, adding only the straight bevel edge/vertex.
 function chamferAt(o,p1,p2,distanceValue,{distance2=distanceValue,angle=null,reservedCornerIds,edgeIds}={}){if(o.curveFit)return null;if(!is(o)||!Number.isFinite(Number(distanceValue))||Number(distanceValue)<0||!p1||!p2)return null;validate(o);const pair=filletPair(o,p1,p2,edgeIds);if(!pair||pair.prev.type!=='cadLine'||pair.next.type!=='cadLine')return null;if(angle!==null){const corner=o.vertices[pair.cornerIndex],first=pair.firstIsPrev,a=first?pair.prev.a:pair.next.b,b=first?pair.next.b:pair.prev.a,u={x:a.x-corner.x,y:a.y-corner.y},v={x:b.x-corner.x,y:b.y-corner.y},theta=Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/(Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y))))),alpha=angle*Math.PI/180;if(!(alpha>1e-8&&theta+alpha<Math.PI-1e-8))return null;distance2=Number(distanceValue)*Math.sin(alpha)/Math.sin(theta+alpha);}const corner=o.vertices[pair.cornerIndex],first=pair.firstIsPrev,d0=Number(first?distanceValue:distance2),d1=Number(first?distance2:distanceValue),lp=pointDistance(pair.prev.a,pair.prev.b),ln=pointDistance(pair.next.a,pair.next.b);if(!(d0>=0&&d1>=0)||d0>=lp-FILLET_EPS||d1>=ln-FILLET_EPS)return null;const tPrev=1-d0/lp,tNext=d1/ln,a={x:pair.prev.a.x+(pair.prev.b.x-pair.prev.a.x)*tPrev,y:pair.prev.a.y+(pair.prev.b.y-pair.prev.a.y)*tPrev},b={x:pair.next.a.x+(pair.next.b.x-pair.next.a.x)*tNext,y:pair.next.a.y+(pair.next.b.y-pair.next.a.y)*tNext};if(!a||!b||pointDistance(a,b)<=FILLET_EPS)return null;const out=clone(o),fresh=polylineFreshFactory(o,'chamfer',reservedCornerIds),count=out.vertices.length,prevVertexIndex=(pair.cornerIndex-1+count)%count,oldCorner=out.vertices[pair.cornerIndex],nextEdgeId=oldCorner.outgoing?.id,prevOutgoing=out.vertices[prevVertexIndex]?.outgoing;if(!nextEdgeId||!prevOutgoing||prevOutgoing.id!==pair.prev.edgeId)return null;const wa=(pair.prev.startWidth||0)+((pair.prev.endWidth||0)-(pair.prev.startWidth||0))*tPrev,wb=(pair.next.startWidth||0)+((pair.next.endWidth||0)-(pair.next.startWidth||0))*tNext;if(wa)prevOutgoing.endWidth=wa;else delete prevOutgoing.endWidth;prevOutgoing.bulge=0;oldCorner.x=a.x;oldCorner.y=a.y;oldCorner.outgoing={id:fresh('cadEdge'),bulge:0,...widthData(wa,wb)};const inserted={id:fresh('cadVertex'),x:b.x,y:b.y,outgoing:{id:nextEdgeId,bulge:0,...widthData(wb,pair.next.endWidth)}};out.vertices.splice(pair.cornerIndex+1,0,inserted);validate(out);return{kind:'CHAMFER',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,cornerVertexId:corner.id,retainedEdgeIds:[pair.prev.edgeId,pair.next.edgeId],chamferEdgeId:oldCorner.outgoing.id,chamferVertexId:inserted.id,distance:d0,removed:[edgeFragment(pair.prev,tPrev,1),edgeFragment(pair.next,0,tNext)]};}

 // P3.7 explicit Polyline Close/Open topology policy:
 // - this is a direct owner-level action, separate from JOIN. JOIN still never auto-closes a loop;
 // - Close adds one straight last→first edge with fresh identity and preserves every existing vertex/edge ID;
 // - Open removes only that stored closing edge (last→first) and preserves the remaining traversal/identity;
 // - coincident open endpoints fail closed because adding a zero-length closing edge would violate the persistent topology contract.
 const topologyFreshFactory=()=>{let n=0;return kind=>`__topology_new_${kind}_${n++}__`;};
 function setClosed(o,closed){if(!is(o))return null;if(o.curveFit?.knots&&Boolean(closed)!==o.closed){const frame=clone(o);delete frame.curveFit.knots;if(frame.closed&&pointDistance(frame.vertices[0],frame.vertices.at(-1))<1e-8)frame.vertices.pop();try{validate(frame);const q=setClosed(frame,closed);if(q?.after[0]?.curveFit)root.cadPolylineFit.derive(q.after[0]);return q?{...q,before:[o]}:null;}catch{return null;}}validate(o);closed=Boolean(closed);if(o.closed===closed)return null;const out=clone(o),fresh=topologyFreshFactory();if(closed){const first=out.vertices[0],last=out.vertices.at(-1);if(pointDistance(first,last)<=FILLET_EPS)return null;const w=Number(out.vertices.at(-2).outgoing.endWidth)||0;last.outgoing={id:fresh('cadEdge'),bulge:0,...(w?{startWidth:w,endWidth:w}:{})};out.closed=true;validate(out);return{kind:'POLYLINE_CLOSE',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,edgeId:last.outgoing.id};}
  const closing=get(o).edges.at(-1),last=out.vertices.at(-1);if(!closing||!last?.outgoing)return null;delete last.outgoing;out.closed=false;validate(out);return{kind:'POLYLINE_OPEN',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,removed:[closing],edgeId:closing.edgeId};}

 // Build58 vertex topology editing:
 // - insert keeps the split source edge ID on the first fragment and allocates one new vertex/edge ID;
 // - arc insertion splits the original analytic sweep exactly instead of flattening it;
 // - delete preserves owner identity. Open endpoints may be removed, LINE↔LINE corners collapse to one LINE,
 //   and compatible same-circle ARC↔ARC segments merge analytically. Mixed/incompatible curved corners fail closed.
 const vertexEditFreshFactory=o=>{let n=0;const used=new Set(o.vertices.flatMap(v=>[v.id,v.outgoing?.id]).filter(Boolean));return kind=>{let id;do{id=`__vertexedit_new_${kind}_${n++}__`;}while(used.has(id));used.add(id);return id;};};
 function insertVertexAt(o,p,{edgeId=null}={}){if(o.curveFit?.kind==='spline')return root.cadFittedOperations.refineAt(o,p);if(o.curveFit){const frozen=root.cadPolylineFit.permanentArcs(o,{trackBoundary:true}),q=frozen&&insertVertexAt(frozen,p);return q?{...q,before:[o]}:null;}if(!is(o)||!p)return null;validate(o);const selected=edgeId?get(o).edges.find(e=>e.edgeId===edgeId):null,projection=selected&&root.geometryQuery.projectNearest(selected,p),hit=edgeId?projection&&{...projection,edgeId:selected.edgeId,parameter:parameter(selected,projection.point)}:nearest(o,p);if(!hit)return null;const t=Math.max(0,Math.min(1,Number(hit.parameter)||0));if(t<=BREAK_EPS||1-t<=BREAK_EPS)return null;const info=get(o),i=info.edges.findIndex(e=>e.edgeId===hit.edgeId);if(i<0)return null;const e=info.edges[i],out=clone(o),source=out.vertices[i],fresh=vertexEditFreshFactory(o),point=edgePoint(e,t);let firstBulge=0,secondBulge=0;if(e.type==='cadArc'){firstBulge=Math.tan((e.sweep*t)*Math.PI/180/4);secondBulge=Math.tan((e.sweep*(1-t))*Math.PI/180/4);if(!Number.isFinite(firstBulge)||!Number.isFinite(secondBulge))return null;}const sw=Number(source.outgoing.startWidth)||0,ew=Number(source.outgoing.endWidth)||0,mw=sw+(ew-sw)*t;source.outgoing={id:source.outgoing.id,bulge:firstBulge,...(sw?{startWidth:sw}:{}),...(mw?{endWidth:mw}:{})};const vertex={id:fresh('cadVertex'),x:point.x,y:point.y,outgoing:{id:fresh('cadEdge'),bulge:secondBulge,...(mw?{startWidth:mw}:{}),...(ew?{endWidth:ew}:{})}};out.vertices.splice(i+1,0,vertex);validate(out);root.cadPolylineFit?.transferArcBoundaryDraft?.(o,out,Array.from({length:info.edges.length+1},(_,j)=>j>i?j-1:j));return{kind:'POLYLINE_VERTEX_INSERT',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,edgeId:e.edgeId,newVertexId:vertex.id,newEdgeId:vertex.outgoing.id,point:{...point},parameter:t,sourceType:e.type};}
 function compatibleArcMerge(prev,next){if(prev?.type!=='cadArc'||next?.type!=='cadArc')return null;const tol=Math.max(FILLET_EPS*50,Math.max(prev.radius,next.radius)*1e-8);if(pointDistance(prev.center,next.center)>tol||Math.abs(prev.radius-next.radius)>tol||Math.sign(prev.sweep)!==Math.sign(next.sweep))return null;const sweep=prev.sweep+next.sweep;if(!(Math.abs(sweep)>FILLET_ANGLE_EPS&&Math.abs(sweep)<360-1e-7))return null;const bulge=Math.tan(sweep*Math.PI/180/4);return Number.isFinite(bulge)?bulge:null;}
 function deleteVertex(o,index,{straighten=false}={}){if(!is(o)||!Number.isInteger(index))return null;validate(o);const n=o.vertices.length,min=straighten?2:o.closed?3:2;if(n<=min||index<0||index>=n)return null;const out=clone(o),info=get(o);if(o.curveFit){if(n<=(o.curveFit.kind==='spline'?o.curveFit.degree+1:min))return null;const removed=out.vertices.splice(index,1)[0];if(out.curveFit.knots)delete out.curveFit.knots;if(out.closed&&pointDistance(out.vertices[0],out.vertices.at(-1))<1e-8)out.vertices.pop();if(!out.closed)delete out.vertices.at(-1).outgoing;try{validate(out);root.cadPolylineFit.derive(out);}catch{return null;}return{before:[o],after:[out],topology:'cadPolyline',kind:'PEDIT DELETE FRAME VERTEX',removedVertexId:removed.id};}
  if(!o.closed&&index===0){const removedVertex=out.vertices.shift(),removedEdge=removedVertex.outgoing;validate(out);return{kind:'POLYLINE_VERTEX_DELETE',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,removedVertexId:removedVertex.id,removedEdgeId:removedEdge?.id||null};}
  if(!o.closed&&index===n-1){const removedVertex=out.vertices.pop(),prev=out.vertices.at(-1),removedEdge=prev?.outgoing;delete prev.outgoing;validate(out);return{kind:'POLYLINE_VERTEX_DELETE',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,removedVertexId:removedVertex.id,removedEdgeId:removedEdge?.id||null};}
  const prevEdgeIndex=(index-1+n)%n,nextEdgeIndex=index%n,prevEdge=info.edges[prevEdgeIndex],nextEdge=info.edges[nextEdgeIndex];let mergedBulge=null;if(prevEdge.type==='cadLine'&&nextEdge.type==='cadLine')mergedBulge=0;else mergedBulge=compatibleArcMerge(prevEdge,nextEdge);if(mergedBulge===null){if(!straighten)return null;mergedBulge=0;}const prevVertexIndex=(index-1+n)%n,prevVertex=out.vertices[prevVertexIndex],removedVertex=out.vertices[index],retainedEdgeId=prevVertex.outgoing?.id,removedEdgeId=removedVertex.outgoing?.id;if(!retainedEdgeId||!removedEdgeId)return null;prevVertex.outgoing={id:retainedEdgeId,bulge:mergedBulge,...(prevEdge.startWidth?{startWidth:prevEdge.startWidth}:{}),...(nextEdge.endWidth?{endWidth:nextEdge.endWidth}:{})};out.vertices.splice(index,1);validate(out);return{kind:'POLYLINE_VERTEX_DELETE',topology:'cadPolyline',before:[o],after:[out],ownerId:o.id,removedVertexId:removedVertex.id,retainedEdgeId,removedEdgeId,mergedType:mergedBulge===0?'cadLine':'cadArc'};}

 function moveVertex(o,index,p){if(!is(o)||!Number.isInteger(index)||!o.vertices[index]||!p||![p.x,p.y].every(finite))return null;const out=clone(o);Object.assign(out.vertices[index],{x:p.x,y:p.y});if(o.closed&&o.curveFit?.knots&&pointDistance(o.vertices[0],o.vertices.at(-1))<1e-8&&(index===0||index===o.vertices.length-1))Object.assign(out.vertices[index===0?out.vertices.length-1:0],{x:p.x,y:p.y});try{validate(out);if(out.curveFit)root.cadPolylineFit.derive(out);}catch{return null;}return{before:[o],after:[out],topology:'cadPolyline',kind:'PEDIT MOVE VERTEX'};}
 function segment(o,index,bulge){if(!is(o)||o.curveFit||!o.vertices[index]?.outgoing||!finite(bulge))return null;const out=clone(o);out.vertices[index].outgoing.bulge=bulge;try{validate(out);}catch{return null;}return{before:[o],after:[out],topology:'cadPolyline',kind:'PEDIT SEGMENT'};}
 function insertVertex(o,index,p,{reshape=false}={}){if(!is(o)||!Number.isInteger(index)||!o.vertices[index]||!p||![p.x,p.y].every(finite))return null;const v=o.vertices[index];
  if(o.curveFit?.kind==='spline'){
   const fitted=root.cadFittedOperations,hit=fitted.position(o,p);
   if(hit?.distance<1e-7)return fitted.refineAt(o,p,hit);
  }
  if(v.outgoing&&!v.outgoing.bulge&&!o.curveFit){
   const hit=root.geometryQuery.projectNearest(get(o).edges[index],p);
   if(hit?.distance<1e-7){
    const split=insertVertexAt(o,p,{edgeId:v.outgoing.id});
    if(split)return split;
   }
  }
  if(v.outgoing?.bulge&&!o.curveFit){const hit=root.geometryQuery.projectNearest(get(o).edges[index],p);if(hit?.distance<1e-7)return insertVertexAt(o,p,{edgeId:v.outgoing.id});if(!reshape)return null;const e=get(o).edges[index],q=insertVertexAt(o,root.geometryQuery.pointAt(e,e.startAngle+e.sweep/2),{edgeId:e.edgeId});const moved=q&&moveVertex(q.after[0],index+1,p);return moved?{...moved,before:[o]}:null;}const out=clone(o),fresh=vertexEditFreshFactory(o),old=out.vertices[index].outgoing,w=old?.endWidth||out.vertices.at(-2)?.outgoing?.endWidth||0;out.vertices[index].outgoing={...(old||{}),id:old?.id||fresh('cadEdge'),bulge:0};out.vertices.splice(index+1,0,{id:fresh('cadVertex'),x:p.x,y:p.y,...(old?{outgoing:{id:fresh('cadEdge'),bulge:0,...widthData(w,w)}}:{})});try{if(out.curveFit?.knots)delete out.curveFit.knots;validate(out);if(out.curveFit)root.cadPolylineFit.derive(out);}catch{return null;}return{before:[o],after:[out],topology:'cadPolyline',kind:'PEDIT INSERT VERTEX'};}
 function chamferAll(o,distance,options={}){if(!is(o)||o.curveFit)return null;const reservedCornerIds=o.vertices.flatMap(v=>v.outgoing?[v.id,v.outgoing.id]:[v.id]);let current=o,changed=0,skipped=0;const corners=o.vertices.slice(o.closed?0:1,o.closed?undefined:-1).map(v=>v.id);for(const id of corners){const i=current.vertices.findIndex(v=>v.id===id),es=get(current).edges,n=es.length,prev=es[(i-1+n)%n],next=es[i%n];if(!prev||!next||prev.type!=='cadLine'||next.type!=='cadLine'){skipped++;continue;}const pa={x:(prev.a.x+prev.b.x)/2,y:(prev.a.y+prev.b.y)/2},pb={x:(next.a.x+next.b.x)/2,y:(next.a.y+next.b.y)/2},q=chamferAt(current,pa,pb,distance,{...options,reservedCornerIds,edgeIds:[prev.edgeId,next.edgeId]});if(!q){skipped++;continue;}current=q.after[0];changed++;}return changed?{before:[o],after:[current],topology:'cadPolyline',kind:'CHAMFER POLYLINE',changed,skipped}:null;}
 function strokeAppearance(o){
  const style={};
  for(const key of ['cadLayer','layer','color','colorIndex','adaptiveColor','linetype','linetypeScale','lineweight','transparency','transparency98']){
   if(o[key]!==undefined)style[key]=o[key];
  }
  if(o.colorSource100){
   style.colorSource100={...o.colorSource100};
  }else if(root.cadNativeColor?.rgb(o.color)!=null&&(o.dxf?.raw?.length||o.colorIndex!=null)){
   const native=root.cadNativeColor.snapshot(o);
   if(native?.kind==='aci'||native?.name){
    const {type,...appearance}=root.cadNativeColor.assign({type:o.type,...style},native);
    return appearance;
   }
  }
  return style;
 }
 function canExplode(o){return is(o)&&(o.curveFit?.kind!=='spline'||get(o).edges.length>1);}
 function explode(o,uid){
  if(!canExplode(o)||o.readonly)throw Error('unsupported-geometry');
  // Independent LINE/ARC pieces do not own the editable ribbon or corner joins.
  if(o.vertices.some(v=>v.outgoing&&(v.outgoing.startWidth>0||v.outgoing.endWidth>0)))throw Error('explode-polyline-width-protected');
  const style=strokeAppearance(o);
  return get(o).edges.map(edge=>{
   const {type}=edge;
   if(type==='cadBezier'){
    const fitted=root.cadFittedOperations.fromSpans({id:uid('cadPolyline'),type:'cadPolyline',vertices:[],...style,
     ...(o.linetypeGeneration!==undefined?{linetypeGeneration:o.linetypeGeneration}:{})},[{...edge,spanDuration:1}]);
    if(!fitted)throw Error('unsupported-geometry');
    for(const vertex of fitted.vertices){
     vertex.id=uid('cadVertex');
     if(vertex.outgoing)vertex.outgoing.id=uid('cadEdge');
    }
    return fitted;
   }
   const geometry=type==='cadLine'?{a:{...edge.a},b:{...edge.b}}
    :{center:{...edge.center},radius:edge.radius,startAngle:edge.startAngle,sweep:edge.sweep};
   return {id:uid(type),type,...style,...(style.colorSource100?{colorSource100:{...style.colorSource100}}:{}),...geometry};
  });
 }
 root.cadPolyline=Object.freeze({is,capability,requiresClosed2:objects=>objects.some(o=>is(o)&&o.closed&&o.vertices.length===2||o.type==='cadHatch'&&(o.boundaryCurves||[]).some(q=>is(q)&&q.closed&&q.vertices.length===2)),validate,get,candidates,nearest,parameter,reverse,transform,deriveEdge,extensionSupport,extendTerminal,breakBetween,breakVertices,straighten,trimAt,joinOpen,reconcileJoinIds,offset,filletAt,chamferAt,chamferAll,setClosed,insertVertexAt,deleteVertex,moveVertex,segment,insertVertex,strokeAppearance,canExplode,explode,invalidate,clear,retain,snapPoints,get stats(){return{decodes,revisions:serial,owners:byId.size};}});
})();

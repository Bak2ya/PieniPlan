/* Native JOIN rules. PEDIT Join intentionally keeps its separate frame/decurve
 * contract. Primary/source owner appearance wins on an explicit JOIN. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},copy=o=>JSON.parse(JSON.stringify(o)),EPS=1e-6,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),norm=(n,t=360)=>(n%t+t)%t;
 const finiteLine=o=>o.type==='cadLine'&&o.mode!=='ray'&&o.mode!=='line';
 const fittedJoinDrafts=new WeakMap();
 function rememberFittedJoin(output,route){
  if(!output)return output;
  const P=M.cadPolyline,spans=[];
  for(const {owner,part,reversed} of route){
   const segmentCount=P.get(part).edges.length,inherited=fittedJoinDrafts.get(owner);
   const source=inherited||(P.is(owner)?P.get(owner).edges.map(e=>({sourceId:owner.id,edgeId:e.edgeId,reversed:false})):
    segmentCount===1&&finiteLine(owner)?[{sourceId:owner.id,edgeId:undefined,reversed:false}]:Array(segmentCount).fill(null));
   if(source.length!==segmentCount)return output;
   if(reversed){
    for(let i=source.length-1;i>=0;i--){
     const witness=source[i];
     spans.push(witness?{...witness,reversed:!witness.reversed}:null);
    }
   }else for(const witness of source)spans.push(witness);
  }
  if(spans.length===P.get(output).edges.length)fittedJoinDrafts.set(output,spans);
  return output;
 }
 function fittedJoinWitness(draft,sourceId,edgeId){
  const spans=fittedJoinDrafts.get(draft);
  if(!spans)return null;
  let match=null;
  for(const [index,span] of spans.entries()){
   if(!span||span.sourceId!==sourceId||span.edgeId!==edgeId)continue;
   if(match)return null;
   match={index,reversed:span.reversed};
  }
  return match;
 }
 function poly(o){if(M.cadPolyline.is(o))return o.curveFit?.kind==='arc'?M.cadPolylineFit.permanentArcs(o):o;if(!finiteLine(o)&&o.type!=='cadArc')return null;const ps=o.type==='cadLine'?[o.a,o.b]:[M.geometryQuery.pointAt(o,o.startAngle),M.geometryQuery.pointAt(o,o.startAngle+o.sweep)],q={...copy(o),type:'cadPolyline',closed:false,vertices:ps.map((p,i)=>({id:'__join_new_cadVertex_'+o.id+'_'+i+'__',...p,...(!i?{outgoing:{id:'__join_new_cadEdge_'+o.id+'__',bulge:o.type==='cadArc'?Math.tan(o.sweep*Math.PI/720):0}}:{})}))};for(const k of ['a','b','center','radius','startAngle','sweep','mode'])delete q[k];return q;}
 function inherit(a,b){return{...copy(a),id:b.id,type:b.type,closed:b.closed,vertices:copy(b.vertices)};}
 function close(o){if(o.type==='cadArc'){const q={...copy(o),type:'cadCircle'};delete q.startAngle;delete q.sweep;return{before:[o],after:[q]};}if(M.cadEllipse.is(o)&&!M.cadEllipse.full(o))return{before:[o],after:[{...copy(o),sweepParam:Math.sign(o.sweepParam)*M.cadEllipse.TAU}]};return null;}
 // Cut the periodic parameter space at the source start. If geometry reaches
 // that cut from behind, keep that part of the source's connected component.
 // Disjoint targets still fill the forward gap in source order.
 function conicSpan(spans,period,tolerance){
  const origin=spans[0].start;
  const ranges=[];
  for(const {start,length} of spans){
   const offset=norm(start-origin,period);
   const end=offset+length;
   ranges.push([offset,Math.min(end,period)]);
   if(end>period)ranges.push([0,end-period]);
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for(const range of ranges){
   const previous=merged.at(-1);
   if(previous&&range[0]<=previous[1]+tolerance)previous[1]=Math.max(previous[1],range[1]);
   else merged.push(range);
  }
  const last=merged.at(-1);
  if(merged.length===1&&last[1]>=period-tolerance)return {start:origin,length:period};
  if(last[1]>=period-tolerance){
   return {start:origin+last[0]-period,length:period-last[0]+merged.at(-2)[1]};
  }
  return {start:origin,length:last[1]};
 }
 function sameCircularEllipseSupport(a,b){
  const E=M.cadEllipse;
  const arc=E.is(a)?b:a,ellipse=E.is(a)?a:b;
  // A true ellipse needs its own support. Only ratio 1 shares an ARC's circle.
  return ['cadArc','cadCircle'].includes(arc?.type)&&E.is(ellipse)&&ellipse.ratio===1&&
   dist(arc.center,ellipse.center)<EPS&&Math.abs(arc.radius-Math.hypot(ellipse.major.x,ellipse.major.y))<EPS;
 }
 function conicMember(source,target){
  const E=M.cadEllipse;
  if(!target.center||dist(source.center,target.center)>EPS)return null;
  if(source.type!==target.type){
   const sourceIsArc=source.type==='cadArc',arc=sourceIsArc?source:target,ellipse=sourceIsArc?target:source;
   if(!sameCircularEllipseSupport(arc,ellipse)||E.full(ellipse))return null;
   const axis=Math.atan2(ellipse.major.y,ellipse.major.x),rad=Math.PI/180;
   return sourceIsArc?{start:(axis+ellipse.startParam+Math.min(ellipse.sweepParam,0))/rad,length:Math.abs(ellipse.sweepParam)/rad}:
    {start:(arc.startAngle+Math.min(arc.sweep,0))*rad-axis,length:Math.abs(arc.sweep)*rad};
  }
  if(source.type==='cadArc'){
   const length=Math.abs(target.sweep);
   if(Math.abs(source.radius-target.radius)>EPS||!(length>0&&length<360))return null;
   return {start:target.startAngle+Math.min(target.sweep,0),length};
  }
  if(E.full(target))return null;
  const a=Math.hypot(source.major.x,source.major.y);
  const ux=source.major.x/a,uy=source.major.y/a;
  const local=v=>({x:(v.x*ux+v.y*uy)/a,y:(-v.x*uy+v.y*ux)/(a*source.ratio)});
  const u=local(target.major),v=local(E.minor(target));
  if(![u.x*u.x+u.y*u.y-1,v.x*v.x+v.y*v.y-1,u.x*v.x+u.y*v.y].every(n=>Math.abs(n)<1e-9))return null;
  // A relative axis test alone can merge visibly different large ellipses.
  // Bound the pointwise displacement over the entire parameter interval.
  const normU=Math.hypot(u.x,u.y),c=u.x/normU,s=u.y/normU;
  const major=source.major,minor=E.minor(source),otherMinor=E.minor(target);
  const majorError=Math.hypot(target.major.x-(major.x*c+minor.x*s),target.major.y-(major.y*c+minor.y*s));
  const minorError=Math.hypot(otherMinor.x-(minor.x*c-major.x*s),otherMinor.y-(minor.y*c-major.y*s));
  if(dist(source.center,target.center)+Math.hypot(majorError,minorError)>EPS)return null;
  return {start:target.startParam+Math.min(target.sweepParam,0)+Math.atan2(u.y,u.x),length:Math.abs(target.sweepParam)};
 }
 function conicJoin(source,targets){
  const ellipse=M.cadEllipse.is(source);
  const origin=conicMember(source,source);
  if(!origin)return null;
  const spans=[origin],before=[source];
  for(const target of targets){
   const span=conicMember(source,target);
   if(span){spans.push(span);before.push(target);}
  }
  if(before.length===1)return null;
  const period=ellipse?M.cadEllipse.TAU:360;
  const {start,length}=conicSpan(spans,period,ellipse?1e-9:EPS);
  if(length===period)return {...close(source),before};
  const sign=Math.sign(ellipse?source.sweepParam:source.sweep);
  const first=sign<0?start+length:start,sweep=sign*length;
  const after=ellipse?{...copy(source),startParam:first,sweepParam:sweep}
   :{...copy(source),startAngle:first,sweep};
  return {before,after:[after]};
 }
 function lineJoin(source,targets){
  const G=M.geometryQuery;
  const len=dist(source.a,source.b);
  if(len<EPS)return null;
  const axis={...source,mode:'line'};
  const before=[source];
  let first=source.a,last=source.b,min=0,max=1;
  for(const target of targets){
   if(!finiteLine(target)||[target.a,target.b].some(p=>G.projectNearest(axis,p).distance>EPS))continue;
   before.push(target);
   for(const point of [target.a,target.b]){
    const parameter=G.parameter(source,point);
    if(parameter<min){min=parameter;first=point;}
    if(parameter>max){max=parameter;last=point;}
   }
  }
  return before.length>1?{before,after:[{...copy(source),a:{...first},b:{...last}}]}:null;
 }
 const polynomial=e=>e.type==='cadLine'||e.type==='cadBezier';
 function asBezier(edge,degree){
  let controls=edge.type==='cadLine'?Array.from({length:degree+1},(_,i)=>({
   x:edge.a.x+(edge.b.x-edge.a.x)*i/degree,y:edge.a.y+(edge.b.y-edge.a.y)*i/degree
  })):copy(edge.controls);
  if(controls.length===3&&degree===3){
   const [a,b,c]=controls;
   controls=[a,{x:(a.x+2*b.x)/3,y:(a.y+2*b.y)/3},{x:(2*b.x+c.x)/3,y:(2*b.y+c.y)/3},c];
  }
  return {...edge,type:'cadBezier',controls};
 }
 function reverseBezier(edge){
  return {...edge,controls:edge.controls.slice().reverse(),startWidth:edge.endWidth||0,endWidth:edge.startWidth||0};
 }
 function fromJoinedSpans(template,spans){
  const after=M.cadFittedOperations.fromSpans(template,spans);
  if(!after)return null;
  if(dist(spans[0].controls[0],spans.at(-1).controls.at(-1))<EPS){
   after.closed=true;
   after.vertices.at(-1).outgoing={id:'__join_new_cadEdge_close__',bulge:0};
   M.cadPolyline.validate(after);
  }
  return after;
 }
 function spline(a,b){
  const P=M.cadPolyline,aa=poly(a),bb=poly(b);
  if(!aa||!bb||aa.closed||bb.closed)return null;
  // The joined knot spline has no native DXF ribbon width, in either pick order.
  if(M.cadPolylineWidth.has(aa)||M.cadPolylineWidth.has(bb))return null;
  const first=P.get(aa).edges,second=P.get(bb).edges,all=[...first,...second];
  if(!all.every(polynomial))return null;
  const degree=all.some(e=>e.controls?.length===4)?3:2;
  let es=first.map(e=>asBezier(e,degree)),bs=second.map(e=>asBezier(e,degree));
  const ends=q=>[q[0].controls[0],q.at(-1).controls.at(-1)],x=ends(es),y=ends(bs),matches=[];
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(dist(x[i],y[j])<EPS)matches.push([i,j]);
  if(!matches.length||matches.length>2)return null;
  matches.sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
  const [i,j]=matches[0];
  if(i===0)es=es.reverse().map(reverseBezier);
  if(j===1)bs=bs.reverse().map(reverseBezier);
  const after=rememberFittedJoin(fromJoinedSpans({...aa,vertices:[...aa.vertices,...bb.vertices]},[...es,...bs]),
   [{owner:a,part:aa,reversed:i===0},{owner:b,part:bb,reversed:j===1}]);
  return after?{before:[a,b],after:[after],topology:'cadPolyline',kind:'JOIN SPLINE'}:null;
 }
 function pair(a,b){if(!canJoin(a)||!canJoin(b)||a.id===b.id)return null;
  if(M.cadFittedOperations.is(a))return spline(a,b);
  if(a.type==='cadLine')return lineJoin(a,[b]);
  if(a.type==='cadArc'||M.cadEllipse.is(a))return conicJoin(a,[b]);
  const P=M.cadPolyline;
  if(!P.is(a))return null;
  const aa=poly(a),bb=poly(b);
  if(!aa||!bb)return null;
  // A straight polyline can own an exact polynomial result. A native SPLINE
  // cannot display polyline ribbon widths in an independent DXF editor.
  if(bb.curveFit?.kind==='spline')return !a.curveFit&&!M.cadPolylineWidth.has(aa)&&
   !M.cadPolylineWidth.has(bb)?spline(a,b):null;
  const target=inherit(aa,bb),joined=P.joinOpen(aa,target);
  if(joined){
   rememberFittedJoin(joined.after[0],[{owner:a,part:aa,reversed:joined.sourceReversed},{owner:b,part:bb,reversed:joined.targetReversed}]);
   return{...joined,before:[a,b]};
  }
  const tailReversed=dist(aa.vertices.at(-1),target.vertices.at(-1))<EPS;
  const tail=tailReversed?P.reverse(target):target;
  if(dist(aa.vertices.at(-1),tail.vertices[0])>=EPS||dist(aa.vertices[0],tail.vertices.at(-1))>=EPS)return null;
  const vertices=copy(aa.vertices),primaryVertices=new Set(vertices),primaryEdges=new Set(vertices.map(v=>v.outgoing));
  vertices.at(-1).outgoing=copy(tail.vertices[0].outgoing);
  for(const vertex of tail.vertices.slice(1,-1))vertices.push(copy(vertex));
  P.reconcileJoinIds(vertices,primaryVertices,primaryEdges);
  const after={...copy(aa),closed:true,vertices};
  try{P.validate(after);}catch{return null;}
  rememberFittedJoin(after,[{owner:a,part:aa,reversed:false},{owner:b,part:bb,reversed:tailReversed}]);
  return{before:[a,b],after:[after],topology:'cadPolyline',kind:'JOIN CLOSED POLYLINE'};
 }
 function canJoin(o){return Boolean(o&&!o.readonly&&!o.closed&&(
  finiteLine(o)||o.type==='cadArc'||M.cadEllipse.is(o)&&!M.cadEllipse.full(o)||M.cadPolyline.is(o)));}
 function batch(source,targets){
  if(!canJoin(source))return null;
  const unique=new Map();
  for(const target of targets)if(canJoin(target)&&target.id!==source.id)unique.set(target.id,target);
  const remaining=[...unique.values()];
  if(source.type==='cadLine')return lineJoin(source,remaining);
  if(source.type==='cadArc'||M.cadEllipse.is(source))return conicJoin(source,remaining);
  let merged=source;
  const before=[source];
  // Retry only when an accepted join can make a previously isolated endpoint reachable.
  for(let i=0;i<remaining.length;){
   const plan=pair(merged,remaining[i]);
   if(!plan){i++;continue;}
   before.push(remaining.splice(i,1)[0]);
   merged=plan.after[0];
   i=0;
  }
  return before.length>1?{before,after:[merged],...(M.cadPolyline.is(merged)?{topology:'cadPolyline'}:{})}:null;
 }
 function endpointMember(owner){
  const P=M.cadPolyline;
  let part=null, ends;
  if(P.is(owner)&&M.cadFittedOperations.is(owner)){
   const edges=P.get(owner).edges;
   if(edges.length)ends=[edges[0].controls[0],edges.at(-1).controls.at(-1)];
  }else if(M.cadEllipse.is(owner)){
   ends=[M.cadEllipse.at(owner,0),M.cadEllipse.at(owner,1)];
  }else{
   part=poly(owner);
   if(part)ends=[part.vertices[0],part.vertices.at(-1)];
  }
  return ends?.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y))?{owner,part,ends}:null;
 }

 function endpointComponents(members,tolerance){
  // Collapse exact endpoint matches first, including large stacks of coincident geometry.
  const points=[],byPoint=new Map(),parents=[];
  for(const member of members){
   member.nodes=member.ends.map(p=>{
    const key=p.x+','+p.y;
    if(!byPoint.has(key)){
     const index=points.length;
     byPoint.set(key,index);
     parents.push(index);
     points.push({index,b:{minx:p.x,maxx:p.x,miny:p.y,maxy:p.y},p});
    }
    return byPoint.get(key);
   });
  }
  const index=M.cadSpatialTree.create(points);
  const find=id=>{
   while(id!==parents[id]){
    parents[id]=parents[parents[id]];
    id=parents[id];
   }
   return id;
  };
  for(const point of points){
   const {x,y}=point.p;
   for(const candidate of index.query({minx:x-tolerance,maxx:x+tolerance,miny:y-tolerance,maxy:y+tolerance})){
    if(candidate.index>point.index&&dist(point.p,candidate.p)<=tolerance){
     const a=find(point.index),b=find(candidate.index);
     parents[Math.max(a,b)]=Math.min(a,b);
    }
   }
  }
  const byNode=new Map();
  for(const member of members){
   member.nodes=member.nodes.map(find);
   for(const node of member.nodes){
    if(!byNode.has(node))byNode.set(node,[]);
    byNode.get(node).push(member);
   }
  }
  const seen=new Set(),components=[];
  for(const first of members){
   if(seen.has(first))continue;
   seen.add(first);
   const list=[first],nodes=new Map();
   for(const member of list){
    for(const node of member.nodes){
     if(nodes.has(node))continue;
     const incident=byNode.get(node);
     nodes.set(node,incident);
     for(const next of incident)if(!seen.has(next)){
      seen.add(next);list.push(next);
     }
    }
   }
   components.push({list,nodes});
  }
  return components;
 }

 function endpointRoute(list,nodes,primary){
  const terminal=[...nodes].find(([,incident])=>incident.length===1);
  const closed=!terminal;
  let node=terminal?terminal[0]:primary.nodes[0];
  const route=[],used=new Set();
  while(route.length<list.length){
   const member=nodes.get(node).find(candidate=>!used.has(candidate));
   if(!member)return null;
   const reversed=node!==member.nodes[0];
   route.push({member,reversed});
   used.add(member);
   node=member.nodes[reversed?0:1];
  }
  if(route.find(step=>step.member===primary).reversed){
   route.reverse();
   for(const step of route)step.reversed=!step.reversed;
  }
  return {route,closed};
 }

 function splinePath(list,nodes,primary){
  const P=M.cadPolyline,path=endpointRoute(list,nodes,primary);
  if(!path)return null;
  const parts=[];
  let degree=2;
  for(const {member,reversed} of path.route){
   const part=member.part??member.owner;
   if(!P.is(part)||M.cadPolylineWidth.has(part))return null;
   const edges=P.get(part).edges;
   if(!edges.every(polynomial))return null;
   if(edges.some(edge=>edge.controls?.length===4))degree=3;
   parts.push({owner:member.owner,part,edges,reversed});
  }
  const owner=primary.owner,vertices=owner.vertices.slice(),spans=[];
  for(const {part,edges,reversed} of parts){
   if(part!==owner)for(const vertex of part.vertices)vertices.push(vertex);
   const oriented=reversed?edges.slice().reverse():edges;
   for(const edge of oriented){
    const span=asBezier(edge,degree);
    spans.push(reversed?reverseBezier(span):span);
   }
  }
  const after=fromJoinedSpans({...owner,vertices},spans);
  return after?.closed===path.closed?rememberFittedJoin(after,parts):null;
 }

 function polylinePath(list,nodes,tolerance){
  const P=M.cadPolyline,primary=list[0];
  if(list.some(member=>!member.part||member.part.closed))return null;
  const path=endpointRoute(list,nodes,primary);
  if(!path)return null;
  const {route,closed}=path;
  const vertices=[],primaryVertices=new Set(),primaryEdges=new Set();
  for(const {member,reversed} of route){
   const part=reversed?P.reverse(member.part):member.part;
   const source=copy(part.vertices),shared=vertices.at(-1);
   if(member===primary){
    for(const vertex of source){
     primaryVertices.add(vertex);
     if(vertex.outgoing)primaryEdges.add(vertex.outgoing);
    }
   }
   if(shared){
    if(dist(shared,source[0])>tolerance)return null;
    // The survivor keeps its original vertex identity at an incoming junction.
    if(member===primary)vertices[vertices.length-1]=source[0];
    else shared.outgoing=source[0].outgoing;
   }
   for(let i=shared?1:0;i<source.length;i++)vertices.push(source[i]);
  }
  if(closed){
   if(dist(vertices[0],vertices.at(-1))>tolerance)return null;
   vertices.pop();
  }
  // IDs from independent owners can have the same names. Resolve only surviving
  // collisions after removing the shared terminals, with the primary IDs first.
  P.reconcileJoinIds(vertices,primaryVertices,primaryEdges);
  const result={...copy(primary.part),vertices,closed};
  try{
   P.validate(result);
   return rememberFittedJoin(result,route.map(({member,reversed})=>({owner:member.owner,part:member.part,reversed})));
  }catch{return null;}
 }

 function multiple(owners){
  const unique=new Map();
  for(const owner of owners)if(canJoin(owner)&&!unique.has(owner.id))unique.set(owner.id,owner);
  const order=new Map([...unique.keys()].map((id,i)=>[id,i]));
  const members=[...unique.values()].map(endpointMember).filter(Boolean);
  if(members.length<2)return null;
  const tolerance=Math.max(1e-7,M.geometryQuery.tolerance.model);
  const components=endpointComponents(members,tolerance);
  const before=[],after=[],loose=new Map(),joinedSources=new Map();
  const add=plan=>{
   before.push(...plan.before);
   after.push(...plan.after);
   joinedSources.set(plan.after[0],plan.before.map(owner=>owner.id));
  };
  for(const {list,nodes} of components){
   if(list.length===1){loose.set(list[0].owner.id,list[0].owner);continue;}
   if([...nodes.values()].some(incident=>incident.length>2))continue;
   list.sort((a,b)=>order.get(a.owner.id)-order.get(b.owner.id));
   const selected=list.map(member=>member.owner),primary=selected[0],targets=selected.slice(1);
   const fitted=list.find(member=>M.cadFittedOperations.is(member.owner));
   if(fitted){
    const result=splinePath(list,nodes,fitted);
    if(result)add({before:selected,after:[result]});
    continue;
   }
   const homogeneous=primary.type==='cadLine'?selected.every(owner=>owner.type==='cadLine'):
    ['cadArc','cadEllipse'].includes(primary.type)&&selected.every(owner=>conicMember(primary,owner));
   if(homogeneous){
    const plan=batch(primary,targets);
    if(plan?.before.length===selected.length){
     for(const owner of selected)loose.set(owner.id,owner);
     continue;
    }
   }
   const result=polylinePath(list,nodes,tolerance);
   if(result)add({before:selected,after:[result]});
  }
  // Disconnected lines on one axis or conics on one support may bridge gaps.
  // Do not revisit an endpoint component that was rejected for branching.
  for(const owner of loose.values()){
   if(!['cadLine','cadArc','cadEllipse'].includes(owner.type))continue;
   const plan=batch(owner,[...loose.values()].filter(target=>target!==owner));
   if(!plan)continue;
   for(const member of plan.before)loose.delete(member.id);
   add(plan);
  }
  before.sort((a,b)=>order.get(a.id)-order.get(b.id));
  after.sort((a,b)=>order.get(a.id)-order.get(b.id));
  return after.length?{before,after,joinedSources,...(after.some(M.cadPolyline.is)?{topology:'cadPolyline'}:{})}:null;
 }
 function dropsDxfOwnership(plan,{unitFactor=1,knownReactors=()=>[],managedDrop=()=>false,breaksIncomingReference}={}){
  if(!plan)return false;
  const retained=new Map(plan.after.map(o=>[o.id,o.type]));
  let managedReactors;
  for(const owner of plan.before){
   const raw=owner.dxf?.raw;
   if(!raw?.length||retained.get(owner.id)===owner.type)continue;
   for(let i=0;i<raw.length;i++){
    const [code,value]=raw[i];
    if(code===102){
     if(!String(value).startsWith('{'))return true;
     let depth=1,end=i+1;
     for(;end<raw.length&&depth;end++)if(raw[end][0]===102){
      const name=String(raw[end][1]);
      if(name.startsWith('{'))depth++;
      else if(name==='}')depth--;
     }
     if(depth)return true;
     const group=raw.slice(i,end);
     if(!managedDrop(owner,group)){
      if(value!=='{ACAD_REACTORS')return true;
      managedReactors??=new Set(knownReactors().map(handle=>String(handle).toUpperCase()));
      if(group.slice(1,-1).some(([tag,handle])=>tag!==330||!managedReactors.has(String(handle).toUpperCase())))return true;
     }
     i=end-1;
     continue;
    }
    if(code<1000)continue;
    if(code!==1001)return true;
    let end=i+1;
    while(end<raw.length&&raw[end][0]>=1000&&raw[end][0]!==1001)end++;
    const group=raw.slice(i,end);
    const fitted=value==='PIENIPLAN_FIT'&&owner.curveFit&&group.slice(1).every(([tag])=>tag===1000)&&M.cadPolylineFit?.fromDxf(raw,unitFactor);
    if(!fitted&&!managedDrop(owner,group))return true;
    i=end-1;
   }
  }
  return Boolean(breaksIncomingReference?.(plan));
 }
 M.cadJoin=Object.freeze({pair,batch,multiple,canJoin,close,spline,poly,fittedJoinWitness,dropsDxfOwnership,sameCircularEllipseSupport});
})();

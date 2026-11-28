/* Circular arc length dimensions. Source spans remain analytic circular geometry. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},capability='cad.dimension.arclength.v1',clone=o=>JSON.parse(JSON.stringify(o)),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),rad=n=>n*Math.PI/180,at=(c,r,a)=>({x:c.x+r*Math.cos(rad(a)),y:c.y+r*Math.sin(rad(a))}),norm=n=>(n%360+360)%360;
 function validate(o){if(o?.kind!=='arcLength'||!point(o.center)||!point(o.arcPoint)||!Number.isFinite(o.radius)||o.radius<=0||!Number.isFinite(o.startAngle)||!Number.isFinite(o.sweep)||Math.abs(o.sweep)<1e-8||Math.abs(o.sweep)>=360-1e-8||o.textAngle!=null&&!Number.isFinite(o.textAngle)||o.arcSymbol!=null&&![0,1,2].includes(o.arcSymbol)||o.leader!=null&&typeof o.leader!=='boolean'||o.leaderPoints!=null&&(!Array.isArray(o.leaderPoints)||o.leaderPoints.length!==2||!o.leaderPoints.every(point)))throw Error('invalid-arc-length-dimension');return true;}
 function circularArc(o,periodic=false){
  if(o?.type==='cadArc')return periodic?null:o;
  if(!M.cadEllipse?.is(o)||o.ratio!==1||M.cadEllipse.full(o)!==periodic)return null;
  return{type:'cadArc',center:o.center,radius:Math.hypot(o.major.x,o.major.y),
   startAngle:(Math.atan2(o.major.y,o.major.x)+o.startParam)*180/Math.PI,
   sweep:periodic?Math.sign(o.sweepParam)*360:o.sweepParam*180/Math.PI};
 }
 function source(o,p){if(!o||o.readonly||o.floorId||o.planRole)return null;const arc=circularArc(o);if(arc&&point(arc.center)&&Number.isFinite(arc.radius)&&Math.abs(arc.sweep)>1e-8&&Math.abs(arc.sweep)<360-1e-8)return{center:{...arc.center},radius:arc.radius,startAngle:arc.startAngle,sweep:arc.sweep};if(M.cadPolyline?.is(o)&&!o.curveFit){const edges=M.cadPolyline.get(o).edges,e=edges.map(e=>({e,n:M.geometryQuery.projectNearest(e,p)})).filter(q=>q.n).sort((a,b)=>a.n.distance-b.n.distance)[0]?.e;return e?.type==='cadArc'?{center:{...e.center},radius:e.radius,startAngle:e.startAngle,sweep:e.sweep,edgeId:e.edgeId}:null;}return null;}
 function anchor(o,p){const q=source(o,p);if(!q)return null;const e=q.edgeId?M.cadPolyline.get(o).edges.find(e=>e.edgeId===q.edgeId):null;return{kind:'arc96',sourceId:o.id,...(q.edgeId?{edgeId:q.edgeId,...(typeof e?.fromVertexId==='string'&&typeof e?.toVertexId==='string'?{direction:[e.fromVertexId,e.toVertexId]}:{})}:{}),from:0,to:1};}
 function closedSource(o){
  if(!o||o.readonly||o.floorId||o.planRole)return null;
  const frame=circularArc(o,true);
  return frame&&point(frame.center)&&Number.isFinite(frame.radius)&&frame.radius>0&&Number.isFinite(frame.startAngle)&&Math.abs(frame.sweep)===360?frame:null;
 }
 function reassociationAnchor(o,p,dimension){
  const frame=closedSource(o);
  if(!frame)return anchor(o,p);
  // A full ellipse has no measured endpoints. Recover the existing physical
  // arc from the dimension, using the selected owner's parameter direction.
  if(!dimension||!point(dimension.center)||!point(frame.center)||
    !(Math.hypot(frame.center.x-dimension.center.x,frame.center.y-dimension.center.y)<1e-6)||
    !(Math.abs(frame.radius-dimension.radius)<1e-6))return null;
  const direction=Math.sign(frame.sweep),reversed=direction!==Math.sign(dimension.sweep);
  const start=dimension.startAngle+(reversed?dimension.sweep:0);
  const offset=norm((start-frame.startAngle)*direction);
  const from=(360-offset<1e-7?0:offset)/360,to=from+Math.abs(dimension.sweep)/360;
  return validSpan(from,to,true)?{kind:'arc96',sourceId:o.id,from,to,periodic:true}:null;
 }
 function validSpan(from,to,periodic){
  if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||to-from<=1e-9)return false;
  return periodic?from<1&&to-from<1-1e-9:to<=1;
 }
 function boundedAnchor(reference,dimension,byId){
  const frame=resolve({...reference,from:0,to:1},byId)?.arc;
  if(!frame||Math.hypot(frame.center.x-dimension.center.x,frame.center.y-dimension.center.y)>=1e-6||
    Math.abs(frame.radius-dimension.radius)>=1e-6)return null;
  const direction=Math.sign(frame.sweep);
  const start=dimension.startAngle+(direction===Math.sign(dimension.sweep)?0:dimension.sweep);
  const offset=norm((start-frame.startAngle)*direction),tolerance=1e-7;
  const first=360-offset<tolerance?0:offset;
  const end=first+Math.abs(dimension.sweep),length=Math.abs(frame.sweep);
  if(end>length+tolerance)return null;
  const from=first/length,to=Math.min(1,end/length);
  return validSpan(from,to,false)?{...reference,from,to}:null;
 }
 function validateAnchor(a){if(!a||a.kind!=='arc96'||typeof a.sourceId!=='string'||!a.sourceId||a.edgeId!=null&&(typeof a.edgeId!=='string'||!a.edgeId)||!validSpan(a.from,a.to,a.periodic)||Object.keys(a).some(k=>!['kind','sourceId','edgeId','from','to','direction','periodic'].includes(k))||Object.hasOwn(a,'periodic')&&(a.periodic!==true||Object.hasOwn(a,'edgeId')||Object.hasOwn(a,'direction'))||Object.hasOwn(a,'direction')&&(!a.edgeId||!Array.isArray(a.direction)||a.direction.length!==2||a.direction.some(v=>typeof v!=='string'||!v)||a.direction[0]===a.direction[1]))throw Error('invalid-arc-dimension-anchor');return true;}
 function resolve(a,byId){try{validateAnchor(a);const o=byId(a.sourceId);if(!o||o.readonly||o.floorId||o.planRole)return null;let e;if(a.edgeId){if(!M.cadPolyline?.is(o)||o.curveFit)return null;e=M.cadPolyline.get(o).edges.find(e=>e.edgeId===a.edgeId&&e.type==='cadArc');if(e&&a.direction){if(e.fromVertexId===a.direction[0]&&e.toVertexId===a.direction[1]){}else if(e.fromVertexId===a.direction[1]&&e.toVertexId===a.direction[0])e={...e,startAngle:e.startAngle+e.sweep,sweep:-e.sweep};else return null;}}else e=circularArc(o,a.periodic===true);if(!e||!Number.isFinite(e.radius)||e.radius<=0)return null;return{arc:{center:{...e.center},radius:e.radius,startAngle:e.startAngle+e.sweep*a.from,sweep:e.sweep*(a.to-a.from)}};}catch{return null;}}
 function sourceUpdate(o,arc,{followSource=false}={}){
  const dx=arc.center.x-o.center.x,dy=arc.center.y-o.center.y;
  const rigid=followSource&&Math.abs(arc.radius-o.radius)<=1e-10*Math.max(1,o.radius)&&
    Math.abs(Math.abs(arc.sweep)-Math.abs(o.sweep))<=1e-8;
  const oldMid=o.startAngle+o.sweep/2,newMid=arc.startAngle+arc.sweep/2;
  const turned=norm(newMid-oldMid+180)-180,reflected=Math.sign(o.sweep)!==Math.sign(arc.sweep);
  const reorient=rigid&&(reflected||Math.abs(turned)>1e-8);
  if(!dx&&!dy&&!reorient)return arc;
  let place=p=>({x:p.x+dx,y:p.y+dy});
  if(reorient){
   // The old and new angular bisectors define the corresponding local axes.
   const a=rad(oldMid),b=rad(newMid),c0=Math.cos(a),s0=Math.sin(a),c1=Math.cos(b),s1=Math.sin(b);
   place=p=>{
    const x=p.x-o.center.x,y=p.y-o.center.y,along=x*c0+y*s0,across=(-x*s0+y*c0)*(reflected?-1:1);
    return {x:arc.center.x+along*c1-across*s1,y:arc.center.y+along*s1+across*c1};
   };
  }
  return {...arc,arcPoint:place(o.arcPoint),...(o.leaderPoints?{leaderPoints:o.leaderPoints.map(place)}:{})};
 }
 function fraction(o,p){const a=Math.atan2(p.y-o.center.y,p.x-o.center.x)*180/Math.PI,d=norm((a-o.startAngle)*Math.sign(o.sweep)),s=Math.abs(o.sweep);if(d<=s)return d/s;const start=at(o.center,o.radius,o.startAngle),end=at(o.center,o.radius,o.startAngle+o.sweep);return Math.hypot(p.x-start.x,p.y-start.y)<Math.hypot(p.x-end.x,p.y-end.y)?0:1;}
 function geometry(o,{gap=0,beyond=0,textGap=0,textHeight=250,textWidth=0}={}){try{validate(o);}catch{return null;}const radius=Math.hypot(o.arcPoint.x-o.center.x,o.arcPoint.y-o.center.y);if(!(radius>1e-8))return null;const mid=o.startAngle+o.sweep/2,value=o.radius*Math.abs(rad(o.sweep)),start=at(o.center,radius,o.startAngle),end=at(o.center,radius,o.startAngle+o.sweep),sourceStart=at(o.center,o.radius,o.startAngle),sourceEnd=at(o.center,o.radius,o.startAngle+o.sweep),extension=(p,q)=>{const n=Math.hypot(q.x-p.x,q.y-p.y);if(n<1e-8)return null;const u={x:(q.x-p.x)/n,y:(q.y-p.y)/n};return{a:{x:p.x+u.x*Math.min(gap,n),y:p.y+u.y*Math.min(gap,n)},b:{x:q.x+u.x*beyond,y:q.y+u.y*beyond}};};let ext1,ext2;
  // Acute extension lines are parallel to the bisector. Their exact line/circle
  // intersections establish the displayed dimension arc, never chord lengths.
  let dimStart=o.startAngle,dimSweep=o.sweep;
  if(Math.abs(o.sweep)<90-1e-8&&radius>o.radius*Math.abs(Math.sin(rad(o.sweep/2)))+1e-8){const u={x:Math.cos(rad(mid)),y:Math.sin(rad(mid))},hit=p=>{const d={x:p.x-o.center.x,y:p.y-o.center.y},dot=d.x*u.x+d.y*u.y,disc=dot*dot+radius*radius-d.x*d.x-d.y*d.y;if(disc<0)return null;const t=-dot+Math.sqrt(Math.max(0,disc));return{x:p.x+t*u.x,y:p.y+t*u.y};},p=hit(sourceStart),q=hit(sourceEnd);if(p&&q){ext1=extension(sourceStart,p);ext2=extension(sourceEnd,q);dimStart=Math.atan2(p.y-o.center.y,p.x-o.center.x)*180/Math.PI;dimSweep=Math.sign(o.sweep)*norm((Math.atan2(q.y-o.center.y,q.x-o.center.x)*180/Math.PI-dimStart)*Math.sign(o.sweep));}}
  if(!ext1||!ext2){ext1=extension(sourceStart,start);ext2=extension(sourceEnd,end);}const actualStart=at(o.center,radius,dimStart),actualEnd=at(o.center,radius,dimStart+dimSweep),rotation0=o.textAngle??mid+90,textRad=rad(rotation0),radial={x:Math.cos(rad(mid)),y:Math.sin(rad(mid))},extent=(Math.abs(Math.cos(textRad)*radial.x+Math.sin(textRad)*radial.y)*textWidth+Math.abs(-Math.sin(textRad)*radial.x+Math.cos(textRad)*radial.y)*textHeight)/2,labelPoint=at(o.center,radius+textGap+Math.max(textHeight*.65,extent),mid),arc={type:'cadArc',center:{...o.center},radius,startAngle:dimStart,sweep:dimSweep},segments=[ext1,ext2].filter(Boolean);const n=Math.max(4,Math.ceil(Math.abs(dimSweep)/10));let previous=actualStart;for(let i=1;i<=n;i++){const p=at(o.center,radius,dimStart+dimSweep*i/n);segments.push({a:previous,b:p});previous=p;}const leader=o.leader?(o.leaderPoints?{a:{...o.leaderPoints[0]},b:{...o.leaderPoints[1]}}:{a:at(o.center,o.radius,mid),b:at(o.center,radius,mid)}):null;if(leader)segments.push(leader);let rotation=o.textAngle??mid+90;if(o.textAngle==null){rotation=((rotation+180)%360+360)%360-180;if(rotation>90)rotation-=180;if(rotation<=-90)rotation+=180;}if(!Number.isFinite(value)||!point(labelPoint)||segments.some(e=>!point(e.a)||!point(e.b)))return null;return{kind:'arcLength',value,vertex:{...o.center},radius,startAngle:dimStart,sweep:dimSweep,start:actualStart,end:actualEnd,sourceStart,sourceEnd,labelPoint,rotation,arc,extensions:[ext1,ext2].filter(Boolean),leader,segments};}
 function transform(o,m){validate(o);const T=M.cadTransformOperations,angle=a=>{const p=at({x:0,y:0},1,a);return Math.atan2(m.b*p.x+m.d*p.y,m.a*p.x+m.c*p.y)*180/Math.PI;},q={...o,center:T.point(m,o.center),radius:o.radius*T.scaleOf(m),arcPoint:T.point(m,o.arcPoint),startAngle:angle(o.startAngle),sweep:o.sweep*Math.sign(T.det(m)),...(o.textAngle!=null?{textAngle:angle(o.textAngle)}:{}),...(o.leaderPoints?{leaderPoints:o.leaderPoints.map(p=>T.point(m,p))}:{})};delete q.dxfPresentation;return q;}
 function stretch(o,hot,delta,target){
  const keys=new Set(hot.map(h=>h.key)),allowed=['center','arcSourceStart','arcSourceEnd','arcPoint'];
  if(!point(delta)||!keys.size||[...keys].some(key=>!allowed.includes(key)))return null;
  const endpoint=hot.length===1&&['arcSourceStart','arcSourceEnd'].includes(hot[0].key)&&point(target)?target:null;
  if(!delta.x&&!delta.y&&(!endpoint||endpoint.x===hot[0].point.x&&endpoint.y===hot[0].point.y))return o;
  const q=clone(o),shift=p=>({x:p.x+delta.x,y:p.y+delta.y});
  const centerMoved=keys.has('center'),startMoved=keys.has('arcSourceStart'),endMoved=keys.has('arcSourceEnd');
  if(centerMoved)q.center=shift(o.center);
  if(keys.has('arcPoint'))q.arcPoint=shift(o.arcPoint);
  if(!centerMoved&&(startMoved||endMoved)){
   const angle=vector=>Math.atan2(vector.y,vector.x)*180/Math.PI;
   const end=o.startAngle+o.sweep;
   const targetVector=angle=>endpoint?{x:endpoint.x-o.center.x,y:endpoint.y-o.center.y}:({x:o.radius*Math.cos(rad(angle))+delta.x,y:o.radius*Math.sin(rad(angle))+delta.y});
   const first=startMoved?targetVector(o.startAngle):null,last=endMoved?targetVector(end):null;
   if([first,last].some(v=>v&&Math.hypot(v.x,v.y)<=1e-8))return null;
   // Solve both selected rays together. A temporary coincident ray is not a collapsed final span.
   q.startAngle=first?angle(first):o.startAngle;
   q.sweep=Math.sign(o.sweep)*norm(((last?angle(last):end)-q.startAngle)*Math.sign(o.sweep));
  }
  if(o.leaderPoints&&allowed.every(key=>keys.has(key)))q.leaderPoints=o.leaderPoints.map(shift);
  const g=geometry(q);
  if(!g?.segments?.length)return null;
  q.segments=g.segments;
  delete q.dxfPresentation;
  return q;
 }
 const referenceCapability='cad.dimension.arc-reference.v1',referenceRequired=(objects=[])=>objects.some(o=>Object.values({...o.association?.anchors,...o.association?.lost}).some(a=>a?.kind==='arc96'&&Object.hasOwn(a,'direction')));
 const ellipseReferenceCapability='cad.dimension.circular-ellipse-reference.v1';
 function ellipseReferenceRequired(objects,definitions=[]){
  return [objects,...definitions.map(d=>d.objects||[])].some(scope=>{
   const ellipseIds=new Set(scope.filter(o=>M.cadEllipse?.is(o)).map(o=>o.id));
   return scope.some(o=>{
    if(o.kind!=='arcLength')return false;
    const active=o.association?.anchors?.arc,lost=o.association?.lost?.arc;
    // The stored periodic range still requires its decoder when its owner is deleted.
    return active?.kind==='arc96'&&(active.periodic===true||ellipseIds.has(active.sourceId))||
      lost?.kind==='arc96'&&lost.periodic===true;
   });
  });
 }
 const dxfSpanTag='PIENIPLAN_ARC_SPAN';
 const isSpanTag=([code,value])=>code===1001&&String(value).toUpperCase()===dxfSpanTag;
 function readDxfSpan(raw){
  if(raw[0]?.[0]!==0||raw[0][1]!=='ARC_DIMENSION')return null;
  const start=raw.findIndex(isSpanTag);
  if(start<0||raw.findIndex((pair,index)=>index>start&&isSpanTag(pair))>=0)return null;
  let end=start+1;
  while(end<raw.length&&raw[end][0]>=1000&&raw[end][0]!==1001)end++;
  const fields=raw.slice(start+1,end);
  if(fields.length!==5||fields.some(([code],i)=>code!==[1070,1005,1071,1040,1040][i]))return null;
  const [version,handle,edge,from,to]=fields.map(([,value])=>value);
  const target=String(handle).toUpperCase(),ordinal=Number(edge),first=Number(from),last=Number(to),periodic=Number(version)===2;
  if(![1,2].includes(Number(version))||!/^[0-9A-F]{1,16}$/.test(target)||/^0+$/.test(target)||
    ![edge,from,to].every(value=>String(value).trim().length>0)||!Number.isSafeInteger(ordinal)||ordinal<0||ordinal>2147483647||
    periodic&&ordinal!==0||!validSpan(first,last,periodic))return null;
  return {start,end,target,ordinal,from:first,to:last,pointer:fields[1],...(periodic?{periodic:true}:{})};
 }
 function writeDxfSpan(raw,span){
  const previous=readDxfSpan(raw);
  if(!previous&&(!span||raw.some(isSpanTag)))return raw;
  if(previous&&span&&previous.target===String(span.target).toUpperCase()&&previous.ordinal===span.ordinal&&Boolean(previous.periodic)===Boolean(span.periodic)&&
    Math.abs(previous.from-span.from)<=1e-12&&Math.abs(previous.to-span.to)<=1e-12)return raw;
  const retained=previous?[...raw.slice(0,previous.start),...raw.slice(previous.end)]:raw.slice();
  if(span)retained.push([1001,dxfSpanTag],[1070,span.periodic?2:1],[1005,span.target],[1071,span.ordinal],[1040,span.from],[1040,span.to]);
  return retained;
 }
 M.cadArcLength=Object.freeze({capability,referenceCapability,referenceRequired,ellipseReferenceCapability,ellipseReferenceRequired,validate,circularArc,closedSource,source,anchor,reassociationAnchor,boundedAnchor,validateAnchor,resolve,sourceUpdate,fraction,geometry,transform,stretch,at,clone,dxfSpanTag,readDxfSpan,writeDxfSpan});
})();

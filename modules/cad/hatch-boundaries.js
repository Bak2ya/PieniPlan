/* Exact native HATCH paths and multi-owner boundary relations. No display samples
 * become authoring geometry. Unsupported rational/mixed conics remain opaque. */
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},copy=o=>JSON.parse(JSON.stringify(o)),EPS=1e-5;
 const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<=EPS,normal=n=>(n%360+360)%360;
 const endpoints=e=>e.type==='cadLine'?[e.a,e.b]:e.type==='cadBezier'?[e.controls[0],e.controls.at(-1)]:e.type==='cadEllipse'?[M.cadEllipse.at(e,0),M.cadEllipse.at(e,1)]:[M.geometryQuery.pointAt(e,e.startAngle||0),M.geometryQuery.pointAt(e,(e.startAngle||0)+(e.type==='cadCircle'?360:e.sweep))];
 function reverse(e){if(e.type==='cadLine')return{...e,a:e.b,b:e.a};if(e.type==='cadBezier')return{...e,controls:e.controls.slice().reverse()};if(e.type==='cadEllipse')return{...e,startParam:e.startParam+e.sweepParam,sweepParam:-e.sweepParam};return{...e,startAngle:(e.startAngle||0)+(e.type==='cadCircle'?360:e.sweep),sweep:-(e.sweep||360)};}
 function fromEdges(edges,id){
  if(!edges.length||edges.length>3000)return null;
  if(edges.some((e,i)=>!near(endpoints(e)[1],endpoints(edges[(i+1)%edges.length])[0])))return null;
  if(edges.length===1){const e=edges[0];if(e.type==='cadCircle'||e.type==='cadArc'&&Math.abs(Math.abs(e.sweep)-360)<1e-7)return{id,type:'cadCircle',center:{...e.center},radius:e.radius};if(e.type==='cadEllipse'&&M.cadEllipse.full(e))return{id,type:'cadEllipse',center:{...e.center},major:{...e.major},ratio:e.ratio,startParam:e.startParam,sweepParam:e.sweepParam};}
  if(edges.every(e=>['cadLine','cadArc'].includes(e.type))){const q={id,type:'cadPolyline',closed:true,vertices:edges.map((e,i)=>({id:id+'-v'+i,...endpoints(e)[0],outgoing:{id:id+'-e'+i,bulge:e.type==='cadArc'?Math.tan(e.sweep*Math.PI/720):0}}))};try{return M.cadPolyline.validate(q);}catch{return null;}}
  if(!edges.every(e=>['cadLine','cadBezier'].includes(e.type))){const q={id,type:'cadBoundaryLoop',edges:edges.map(canonicalEdge)};try{validateLoop(q);return q;}catch{return null;}}
  const degree=Math.max(2,...edges.map(e=>e.controls?.length-1||1));if(degree>3)return null;
  const controls=[],knots=Array(degree+1).fill(0);let time=0;
  for(const [i,e]of edges.entries()){let ps=e.type==='cadLine'?Array.from({length:degree+1},(_,j)=>({x:e.a.x+(e.b.x-e.a.x)*j/degree,y:e.a.y+(e.b.y-e.a.y)*j/degree})):copy(e.controls);if(ps.length===3&&degree===3)ps=[ps[0],{x:(ps[0].x+2*ps[1].x)/3,y:(ps[0].y+2*ps[1].y)/3},{x:(2*ps[1].x+ps[2].x)/3,y:(2*ps[1].y+ps[2].y)/3},ps[2]];controls.push(...ps.slice(i?1:0));time++;knots.push(...Array(i===edges.length-1?degree+1:degree).fill(time));}
  const q={id,type:'cadPolyline',closed:true,curveFit:{kind:'spline',degree,knots},vertices:controls.map((p,i)=>({id:id+'-v'+i,...p,outgoing:{id:id+'-e'+i,bulge:0}}))};try{M.cadPolyline.validate(q);M.cadPolyline.get(q);return q;}catch{return null;}
 }
 function sourceEdges(o){if(!o||o.readonly||o.floorId||o.planRole)return null;if(M.cadPolyline.is(o))return M.cadPolyline.get(o).edges;if(['cadLine','cadArc','cadCircle','cadEllipse'].includes(o.type))return[o];return null;}
 function assemble(owners,id){
  if(owners.length===1&&M.cadHatchCurves.closed(owners[0]))return{...M.cadHatchCurves.snapshot(owners[0]),id};
  const pieces=owners.map(sourceEdges);if(pieces.some(q=>!q?.length)||pieces.reduce((n,q)=>n+q.length,0)>3000)return null;
  const remaining=pieces.flat().map(copy),ordered=[remaining.shift()];
  while(remaining.length){const end=endpoints(ordered.at(-1))[1],choices=[];for(let i=0;i<remaining.length;i++){const es=endpoints(remaining[i]);if(near(end,es[0]))choices.push([i,false]);else if(near(end,es[1]))choices.push([i,true]);}if(choices.length!==1)return null;const [i,flip]=choices[0],e=remaining.splice(i,1)[0];ordered.push(flip?reverse(e):e);}
  return fromEdges(ordered,id);
 }
 function canonicalEdge(e){const keys={cadLine:['a','b'],cadArc:['center','radius','startAngle','sweep'],cadCircle:['center','radius'],cadEllipse:['center','major','ratio','startParam','sweepParam'],cadBezier:['controls']}[e.type];if(!keys)throw Error('invalid-hatch-loop-edge');return{type:e.type,...Object.fromEntries(keys.map(k=>[k,copy(e[k])]))};}
 function validateLoop(q){if(q.type!=='cadBoundaryLoop'||typeof q.id!=='string'||!q.id||Object.keys(q).some(k=>!['id','type','edges'].includes(k))||!Array.isArray(q.edges)||!q.edges.length||q.edges.length>3000)throw Error('invalid-hatch-exact-loop');const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Object.keys(p).every(k=>['x','y'].includes(k));for(const e of q.edges){const known=Object.keys(canonicalEdge(e));if(Object.keys(e).some(k=>!known.includes(k)))throw Error('invalid-hatch-edge-fields');if(e.type==='cadLine'){if(!point(e.a)||!point(e.b)||near(e.a,e.b))throw Error('invalid-hatch-line');}else if(e.type==='cadArc'||e.type==='cadCircle'){if(!point(e.center)||!Number.isFinite(e.radius)||e.radius<=0||e.type==='cadArc'&&(!Number.isFinite(e.startAngle)||!Number.isFinite(e.sweep)||Math.abs(e.sweep)<1e-9||Math.abs(e.sweep)>360))throw Error('invalid-hatch-arc');}else if(e.type==='cadEllipse'){M.cadEllipse.validate(e);}else if(e.type==='cadBezier'&&(![3,4].includes(e.controls?.length)||!e.controls.every(point)||e.controls.every(p=>near(p,e.controls[0]))))throw Error('invalid-hatch-bezier');}if(q.edges.some((e,i)=>!near(endpoints(e)[1],endpoints(q.edges[(i+1)%q.edges.length])[0])))throw Error('open-hatch-loop');return q;}
 function comparableEdge(edge){
   if(edge.type==='cadBezier'){
    const controls=edge.controls,a=controls[0],b=controls.at(-1),degree=controls.length-1;
    const dx=b.x-a.x,dy=b.y-a.y;
    if(!near(a,b)&&controls.every((p,i)=>Math.hypot((p.x-a.x)-dx*i/degree,(p.y-a.y)-dy*i/degree)<=EPS))
     return{type:'cadLine',a,b};
    if(degree===2){
     const middle=controls[1],toward=p=>({x:p.x+(middle.x-p.x)*(2/3),y:p.y+(middle.y-p.y)*(2/3)});
     return {...edge,controls:[a,toward(a),toward(b),b]};
    }
    return edge;
   }
   if(edge.type!=='cadEllipse')return edge;
   const radius=Math.hypot(edge.major.x,edge.major.y),difference=Math.abs(edge.ratio-1);
   if(M.cadEllipse.full(edge)&&difference<1e-10)return{type:'cadCircle',center:edge.center,radius};
   // A similarity transform may carry a circular arc through the ellipse representation.
   // Only absorb roundoff smaller than the existing model-space comparison tolerance.
   if(difference>16*Number.EPSILON||radius*difference>EPS)return edge;
   const axis=Math.atan2(edge.major.y,edge.major.x);
   const parameter=Math.atan2(Math.sin(edge.startParam),Math.cos(edge.startParam));
   return{type:'cadArc',center:edge.center,radius,startAngle:(axis+parameter)*180/Math.PI,
    sweep:edge.sweepParam*180/Math.PI};
 }
 const comparisonEdges=o=>(o.type==='cadBoundaryLoop'?o.edges:M.cadPolyline.is(o)?M.cadPolyline.get(o).edges:[o]).map(comparableEdge);
 function equivalent(a,b){
  const aa=comparisonEdges(a),bb=comparisonEdges(b);if(aa.length!==bb.length)return false;
  const equal=(x,y)=>{
   if(x.type!==y.type)return false;
   if(x.type==='cadLine')return near(x.a,y.a)&&near(x.b,y.b);
   if(x.type==='cadBezier')return x.controls.length===y.controls.length&&x.controls.every((p,i)=>near(p,y.controls[i]));
   if(x.type==='cadCircle')return near(x.center,y.center)&&Math.abs(x.radius-y.radius)<EPS;
   if(x.type==='cadArc')return near(x.center,y.center)&&Math.abs(x.radius-y.radius)<EPS&&endpoints(x).every((p,i)=>near(p,endpoints(y)[i]))&&Math.abs(x.sweep-y.sweep)<1e-6;
   return x.type==='cadEllipse'&&near(x.center,y.center)&&near(x.major,y.major)&&Math.abs(x.ratio-y.ratio)<1e-9&&Math.abs(x.sweepParam-y.sweepParam)<1e-7&&endpoints(x).every((p,i)=>near(p,endpoints(y)[i]));
  };
  for(const test of [bb,bb.slice().reverse().map(reverse)])for(let start=0;start<test.length;start++)if(aa.every((e,i)=>equal(e,test[(start+i)%test.length])))return true;return false;
 }
 function mergeBezierSpans(a,b){
  const left=a.controls,right=b.controls,first=left[0],last=right.at(-1);
  const delta=(p,q)=>({x:p.x-q.x,y:p.y-q.y});
  const differences=points=>points.slice(1).map((p,i)=>delta(p,points[i]));
  const from=(p,q,factor)=>({x:p.x+(q.x-p.x)*factor,y:p.y+(q.y-p.y)*factor});
  let da=left,db=right;
  for(let order=1;order<left.length;order++){
   da=differences(da);db=differences(db);
   const tail=da.at(-1),head=db[0],u=Math.hypot(tail.x,tail.y),v=Math.hypot(head.x,head.y);
   if(!(u>EPS&&v>EPS))continue;
   // An order-n derivative at the common end is scaled by each span's parameter interval to the nth power.
   const ratio=(v/u)**(1/order),t=1/(1+ratio);
   if(!(t>1e-8&&t<1-1e-8))continue;
   const merged={type:'cadBezier',controls:[first,from(first,left[1],1/t),from(last,right.at(-2),1/(1-t)),last]};
   const [splitLeft,splitRight]=M.cadBezier.split(merged,t);
   if(splitLeft.controls.every((p,i)=>near(p,left[i]))&&splitRight.controls.every((p,i)=>near(p,right[i])))return merged;
  }
  return null;
 }
 function mergeFaceEdges(a,b){
  if(a.type!==b.type||!near(endpoints(a)[1],endpoints(b)[0]))return null;
  if(a.type==='cadBezier')return mergeBezierSpans(a,b);
  if(a.type==='cadLine'){
   const dx=b.b.x-a.a.x,dy=b.b.y-a.a.y,length=Math.hypot(dx,dy);
   if(length<=EPS)return null;
   const x=a.b.x-a.a.x,y=a.b.y-a.a.y,along=(x*dx+y*dy)/length;
   return along>0&&along<length&&Math.abs(dx*y-dy*x)/length<=EPS?{...a,b:b.b}:null;
  }
  if(a.type==='cadArc'&&near(a.center,b.center)&&Math.abs(a.radius-b.radius)<=EPS&&Math.sign(a.sweep)===Math.sign(b.sweep)){
   const sweep=a.sweep+b.sweep;
   return Math.abs(sweep)<=360+1e-6?{...a,sweep}:null;
  }
  if(a.type==='cadEllipse'&&near(a.center,b.center)&&near(a.major,b.major)&&
     Math.abs(a.ratio-b.ratio)<1e-9&&Math.sign(a.sweepParam)===Math.sign(b.sweepParam)){
   const sweepParam=a.sweepParam+b.sweepParam;
   return Math.abs(sweepParam)<=2*Math.PI+1e-7?{...a,sweepParam}:null;
  }
  return null;
 }
 function compactFaceBoundary(boundary){
  const edges=[];
  for(const edge of comparisonEdges(boundary)){
   const merged=edges.length&&mergeFaceEdges(edges.at(-1),edge);
   if(merged)edges[edges.length-1]=merged;
   else edges.push(edge);
  }
  if(edges.length>1){
   const seam=mergeFaceEdges(edges.at(-1),edges[0]);
   if(seam){edges.pop();edges[0]=seam;}
  }
  const first=edges[0];
  if(edges.length===1&&first.type==='cadArc'&&Math.abs(Math.abs(first.sweep)-360)<1e-6)
   return{type:'cadCircle',center:first.center,radius:first.radius};
  return{type:'cadBoundaryLoop',edges};
 }
 function equivalentPartial(a,b){return equivalent(a,b)||equivalent(compactFaceBoundary(a),compactFaceBoundary(b));}
 function validateGroups(o){const g=o.boundarySourceGroups95;if(g==null)return;if(!M.cadHatchCurves.is(o)||!Array.isArray(g)||g.length!==o.boundaryCurves.length||g.length>1000||g.some(ids=>!Array.isArray(ids)||!ids.length||ids.length>3000||ids.some(id=>typeof id!=='string'||!id||id===o.id)||new Set(ids).size!==ids.length)||g.reduce((n,q)=>n+q.length,0)>10000)throw Error('invalid-hatch-source-groups');}
 const partialCapability='cad.hatch.partial-boundary.v1';
 function validatePartial(o){
  if(!Object.hasOwn(o,'boundaryFace120'))return;
  const loops=o.boundaryFace120,groups=o.boundarySourceGroups95;
  if(!Array.isArray(loops)||!groups||o.sourceBoundaryIds!=null||o.sourceBoundaryId!==groups[0][0]||
     loops.length!==groups.length||!loops.some(loop=>loop!==null))throw Error('invalid-hatch-face-references');
  let total=0;
  for(const [i,loop] of loops.entries()){
   if(loop===null)continue;
   const refs=Array.isArray(loop)?loop:loop?.exterior;
   if(!Array.isArray(refs)||refs.length<2||(total+=refs.length)>6000||
      (refs!==loop&&(i===0||Object.keys(loop).length!==1)))throw Error('invalid-hatch-face-references');
   const slots=new Set();
   for(const ref of refs){
    if(!Array.isArray(ref)||ref.length!==3||!Number.isInteger(ref[0])||ref[0]<0||ref[0]>=groups[i].length||
       typeof ref[1]!=='string'||!ref[1]||ref[1].length>1024||![1,-1].includes(ref[2]))throw Error('invalid-hatch-face-edge');
    slots.add(ref[0]);
   }
   if(slots.size!==groups[i].length)throw Error('invalid-hatch-face-owners');
  }
 }
 function groups(o){return o.boundarySourceGroups95||o.sourceBoundaryIds?.map(id=>[id])||null;}
 function pickClosed(owners,point,{selectedIds=[],pickedId=null,pairBudget=20000}={}){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isInteger(pairBudget)||pairBudget<1)throw Error('invalid-hatch-pick');
  const H=M.cadHatchCurves,G=M.geometryQuery.create(),selected=new Set(selectedIds),entries=owners.filter(o=>H.closed(o)&&!o.floorId&&!o.planRole).map(owner=>({owner,bounds:G.bounds(owner)}));
  const explicit=entries.some(e=>selected.has(e.owner.id));let candidates=explicit?entries.filter(e=>selected.has(e.owner.id)):entries;
  const snapshots=new Map(),asHatch=e=>{let h=snapshots.get(e.owner.id);if(!h){h=H.create('__hatch_pick__',[e.owner]);snapshots.set(e.owner.id,h);}return h;};
  const insideBox=(b,p)=>b&&p.x>=b.minx&&p.x<=b.maxx&&p.y>=b.miny&&p.y<=b.maxy;
  const overlapping=(a,b)=>a&&b&&a.minx<=b.maxx+1e-7&&a.maxx>=b.minx-1e-7&&a.miny<=b.maxy+1e-7&&a.maxy>=b.miny-1e-7;
  const area=e=>(e.bounds.maxx-e.bounds.minx)*(e.bounds.maxy-e.bounds.miny);
  const containing=choices=>choices.filter(e=>insideBox(e.bounds,point)&&H.contains(asHatch(e),point)).sort((a,b)=>area(a)-area(b));
  let outer=candidates.find(e=>e.owner.id===pickedId)||containing(candidates)[0];
  // A preselected inner loop is an explicit hole when the input lies in its
  // unselected outer. Keep only those selected holes, and validate them below;
  // invalid holes never trigger a fallback to a larger enclosing site.
  if(!outer&&explicit){outer=containing(entries.filter(e=>!selected.has(e.owner.id)))[0];if(outer)candidates=[outer,...candidates];}
  if(!outer)return null;
  let visits=0;
  const sample=e=>H.at(H.loops(asHatch(e))[0][0],0);
  function separate(a,b){
   if(!overlapping(a.bounds,b.bounds))return;
   if(++visits>pairBudget)throw Error('hatch-boundary-query-budget');
   if(equivalent(a.owner,b.owner))throw Error('hatch-ambiguous-duplicate-boundary');
   if(G.projectNearest(a.owner,sample(b))?.distance<=1e-7||G.projectNearest(b.owner,sample(a))?.distance<=1e-7)throw Error('hatch-intersecting-boundaries');
   try{H.validateLoopPairs([a.owner,b.owner]);}catch(error){if(String(error.message).includes('budget'))throw error;throw Error('hatch-intersecting-boundaries');}
  }
  const holes=[];
  for(const entry of candidates){
   if(entry===outer)continue;
   if(!overlapping(entry.bounds,outer.bounds)){if(explicit)throw Error('hatch-hole-outside-boundary');continue;}
   separate(outer,entry);
   if(!H.contains(asHatch(outer),sample(entry))){if(explicit)throw Error('hatch-hole-outside-boundary');continue;}
   for(const prior of holes)separate(prior,entry);
   holes.push(entry);
   if(holes.length>=1000)throw Error('hatch-boundary-count-budget');
  }
  return{outer:outer.owner,owners:[outer.owner,...holes.map(e=>e.owner)],explicit,pairVisits:visits};
 }
 function nativePaths(raw,f,frame){
  const number=(code,def=0)=>Number(raw.find(p=>p[0]===code)?.[1]??def),paths=[],total=number(91),start=raw.findIndex(p=>p[0]===91);let at=start+1,work=0;
  if(start<0||!Number.isInteger(total)||total<1||total>1000)return null;
  const read=(code)=>{if(++work>200000)throw Error('hatch-native-query-budget');if(raw[at]?.[0]!==code)throw Error('hatch-path-code-'+code);const value=raw[at++][1],n=Number(value);if(!Number.isFinite(n)||frame&&!String(value).trim())throw Error('hatch-path-number');return n;};
  const length=code=>{if(frame)frame.lengths.add(at);return read(code)*f;};
  const pt=code=>({x:length(code),y:length(code+10)});
  try{for(let loop=0;loop<total;loop++){
    const flags=read(92),edges=[];
    if(flags&2){const hasBulge=read(72),closed=read(73),n=read(93),vertices=[];if(!closed||!Number.isInteger(n)||n<2||n>3000)throw Error('hatch-polyline-domain');for(let i=0;i<n;i++){const p=pt(10),bulge=hasBulge&&raw[at]?.[0]===42?read(42):0;vertices.push({...p,bulge});}for(let i=0;i<n;i++){const a=vertices[i],b=vertices[(i+1)%n];edges.push(a.bulge?M.cadPolyline.deriveEdge(a,b,a.bulge):{type:'cadLine',a:{x:a.x,y:a.y},b:{x:b.x,y:b.y}});}}
    else{const n=read(93);if(!Number.isInteger(n)||n<1||n>3000)throw Error('hatch-edge-count');for(let i=0;i<n;i++){if(++work>200000)throw Error('hatch-edge-budget');const type=read(72);if(type===1)edges.push({type:'cadLine',a:pt(10),b:pt(11)});else if(type===2){const center=pt(10),radius=length(40),a=read(50),b=read(51),ccw=read(73),sweep=(ccw?1:-1)*(normal(b-a)||360);if(!(radius>0))throw Error('hatch-radius');edges.push({type:'cadArc',center,radius,startAngle:normal(ccw?a:-a),sweep});}else if(type===3){const center=pt(10),major=pt(11),ratio=read(40),a=read(50),b=read(51),ccw=read(73),tau=Math.PI*2,norm=t=>(t%tau+tau)%tau,param=angle=>norm(Math.atan2(Math.sin(angle*Math.PI/180)/ratio,Math.cos(angle*Math.PI/180))),start=param(ccw?a:-a),last=param(ccw?b:-b),e={type:'cadEllipse',center,major,ratio,startParam:start,sweepParam:ccw?(norm(last-start)||tau):-(norm(start-last)||tau)};M.cadEllipse.validate(e);edges.push(e);}else if(type===4){const degree=read(94),rational=read(73),periodic=read(74),nk=read(95),np=read(96);if(![2,3].includes(degree)||periodic||nk>12000||np>3000||nk!==np+degree+1)throw Error('hatch-spline-domain');const knots=Array.from({length:nk},()=>read(40)),vertices=[];for(let j=0;j<np;j++){const p=pt(10);if(rational&&Math.abs(read(42)-1)>1e-12)throw Error('hatch-rational');vertices.push({id:'native-v'+j,...p,...(j<np-1?{outgoing:{id:'native-e'+j,bulge:0}}:{})});}const fits=read(97);if(!Number.isInteger(fits)||fits<0||fits>3000)throw Error('hatch-fit-count');for(let j=0;j<fits;j++)pt(11);if(raw[at]?.[0]===12)pt(12);if(raw[at]?.[0]===13)pt(13);const q={id:'native-spline',type:'cadPolyline',closed:false,vertices,curveFit:{kind:'spline',degree,knots}};M.cadPolyline.validate(q);edges.push(...M.cadPolyline.get(q).edges);}else throw Error('hatch-edge-type');}}
    const ns=read(97),handles=[];if(!Number.isInteger(ns)||ns<0||ns>3000)throw Error('hatch-source-count');for(let j=0;j<ns;j++){if(raw[at]?.[0]!==330)throw Error('hatch-source-handle');handles.push(String(raw[at++][1]).toUpperCase());}const boundary=fromEdges(edges,'native-loop'+loop);paths.push({boundary,handles});
  }if(frame)frame.end=at;return paths;}catch{return null;}
 }
 // The graph is derived. Partial links retain the ordered source-edge walk
 // and rebuild its intersection vertices from the current source geometry.
 const wholeGraph112=(()=>{
 const EPS=1e-7,copy=x=>JSON.parse(JSON.stringify(x)),cross=(a,b)=>a.x*b.y-a.y*b.x,minus=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<=EPS;
 const elliptic=e=>e.type==='cadEllipse',bezier=e=>e.type==='cadBezier',linear=e=>e.type==='cadLine';
 function point(e,t){if(linear(e))return{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t};if(bezier(e))return M.cadBezier.at(e,t);if(elliptic(e))return M.cadEllipse.at(e,t);return M.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);}
 function parameter(e,p){if(linear(e))return M.geometryQuery.parameter(e,p);if(bezier(e))return M.cadBezier.nearest(e,p).t;if(elliptic(e))return M.cadEllipse.progress(e,p);return M.cadPolyline.parameter(e,p);}
 function tangent(e,t){if(linear(e))return minus(e.b,e.a);if(bezier(e))return M.cadBezier.derivative(e,t);const angle=elliptic(e)?e.startParam+e.sweepParam*t:(e.startAngle+e.sweep*t)*Math.PI/180,sweep=elliptic(e)?e.sweepParam:e.sweep*Math.PI/180,A=elliptic(e)?e.major:{x:e.radius,y:0},B=elliptic(e)?M.cadEllipse.minor(e):{x:0,y:e.radius};return{x:sweep*(-A.x*Math.sin(angle)+B.x*Math.cos(angle)),y:sweep*(-A.y*Math.sin(angle)+B.y*Math.cos(angle))};}
 function fragment(e,a,b){if(linear(e))return{type:'cadLine',a:point(e,a),b:point(e,b)};if(bezier(e))return{type:e.type,controls:M.cadBezier.fragment(e,a,b).controls};if(elliptic(e))return{...copy(e),startParam:e.startParam+e.sweepParam*a,sweepParam:e.sweepParam*(b-a)};return{type:'cadArc',center:copy(e.center),radius:e.radius,startAngle:e.startAngle+e.sweep*a,sweep:e.sweep*(b-a)};}
 function reverse(e){if(linear(e))return{...e,a:e.b,b:e.a};if(bezier(e))return{...e,controls:e.controls.slice().reverse()};if(elliptic(e))return{...e,startParam:e.startParam+e.sweepParam,sweepParam:-e.sweepParam};return{...e,startAngle:e.startAngle+e.sweep,sweep:-e.sweep};}
 function area(e,origin){
  if(linear(e))return cross(minus(e.a,origin),minus(e.b,origin))/2;
  if(bezier(e)){const local={...e,controls:e.controls.map(p=>minus(p,origin))},x=M.cadBezier.coefficients(local,'x'),y=M.cadBezier.coefficients(local,'y');let sum=0;for(let i=0;i<x.length;i++)for(let j=1;j<x.length;j++)sum+=j*(x[i]*y[j]-y[i]*x[j])/(i+j);return sum/2;}
  const A=elliptic(e)?e.major:{x:e.radius,y:0},B=elliptic(e)?M.cadEllipse.minor(e):{x:0,y:e.radius},start=elliptic(e)?e.startParam:e.startAngle*Math.PI/180,delta=elliptic(e)?e.sweepParam:e.sweep*Math.PI/180,end=start+delta;
  const center=minus(e.center,origin);
  return(cross(A,B)*delta+cross(center,A)*(Math.cos(end)-Math.cos(start))+cross(center,B)*(Math.sin(end)-Math.sin(start)))/2;
 }
 function build(owners,{pairBudget=50000,edgeBudget=12000,includeExteriors=false}={}){
  const G=M.geometryQuery.create(),sources=[];
  for(const owner of owners){
   let edges=M.cadPolyline.is(owner)?M.cadPolyline.get(owner).edges:['cadLine','cadArc','cadCircle','cadEllipse'].includes(owner.type)?[owner]:null;
   if(!edges||owner.floorId||owner.planRole||owner.readonly)throw Error('unsupported-face-source');
   for(const [i,input]of edges.entries()){
    const e=input.type==='cadCircle'?{type:'cadArc',center:copy(input.center),radius:input.radius,startAngle:0,sweep:360}:M.cadHatchBoundaries.canonicalEdge(input);
    const closed=near(point(e,0),point(e,1));sources.push({e,sourceId:owner.id,edgeId:input.edgeId||'primitive:'+i,cuts:new Set(closed?[0,.5,1]:[0,1]),bounds:G.bounds(e)});
   }
  }
  if(sources.length>edgeBudget)throw Error('face-edge-budget');
  const overlap=(a,b)=>a.minx<=b.maxx+EPS&&a.maxx>=b.minx-EPS&&a.miny<=b.maxy+EPS&&a.maxy>=b.miny-EPS;
  let visits=0;
  function add(s,p){const t=parameter(s.e,p);if(Number.isFinite(t)&&t>=-1e-9&&t<=1+1e-9&&G.projectNearest(s.e,p)?.distance<=EPS)s.cuts.add(Math.max(0,Math.min(1,t)));}
  const tree=M.cadSpatialTree.create(sources.map((s,i)=>({i,b:{minx:s.bounds.minx-EPS,miny:s.bounds.miny-EPS,maxx:s.bounds.maxx+EPS,maxy:s.bounds.maxy+EPS}})));
  for(let i=0;i<sources.length;i++)for(const item of tree.query(sources[i].bounds)){
   const j=item.i;if(j<=i)continue;const a=sources[i],b=sources[j];if(!overlap(a.bounds,b.bounds))continue;if(++visits>pairBudget)throw Error('face-intersection-budget');
   for(const p of G.intersections(a.e,b.e)){add(a,p);add(b,p);}
   for(const [from,to]of [[a,b],[b,a]])for(const t of [0,1]){const p=point(from.e,t);if(G.projectNearest(to.e,p)?.distance<=EPS){add(from,p);add(to,p);}}
  }
  const nodes=[],cells=new Map(),edges=[];
  function node(p){
   const origin=nodes[0]||p,x=Math.floor((p.x-origin.x)/EPS),y=Math.floor((p.y-origin.y)/EPS);
   if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('face-coordinate-domain');
   // Advance only small offsets. A large cell index can round x+1 back to x.
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)
    for(const i of cells.get((x+dx)+','+(y+dy))||[])if(near(nodes[i],p))return i;
   const id=nodes.length;
   nodes.push(copy(p));
   const key=x+','+y;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(id);
   return id;
  }
  const byEnds=new Map();
  for(const source of sources){const cuts=[...source.cuts].sort((a,b)=>a-b);for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i];if(b-a<1e-10)continue;const geometry=fragment(source.e,a,b),u=node(point(geometry,0)),v=node(point(geometry,1));
   if(u===v){
    const bounds=G.bounds(geometry);
    // Different solvers can return the same fitted endpoint. Only discard a
    // fragment that fits wholly inside the graph's point tolerance.
    if(Math.hypot(bounds.maxx-bounds.minx,bounds.maxy-bounds.miny)<=EPS)continue;
    throw Error('degenerate-face-fragment');
   }
   const key=[u,v].sort((a,b)=>a-b).join(':'),mid=point(geometry,.5),prior=(byEnds.get(key)||[]).find(id=>near(point(edges[id].geometry,.5),mid));
   const ref={sourceId:source.sourceId,edgeId:source.edgeId,t0:a,t1:b};
   if(prior!=null){edges[prior].alternatives.push({...ref,...(edges[prior].u!==u?{t0:b,t1:a}:{})});continue;}
   const id=edges.length;edges.push({id,u,v,geometry,alternatives:[ref]});if(!byEnds.has(key))byEnds.set(key,[]);byEnds.get(key).push(id);
   if(edges.length>edgeBudget)throw Error('face-fragment-budget');
  }}
  // Remove bridges before walking faces; a dangling line is not an area edge.
  const adj=nodes.map(()=>[]);for(const e of edges){adj[e.u].push(e.id);adj[e.v].push(e.id);}
  const time=Array(nodes.length).fill(-1),low=[],bridges=new Set();let timer=0;
  for(let start=0;start<nodes.length;start++){
   if(time[start]>=0)continue;time[start]=low[start]=timer++;const stack=[{u:start,parent:-1,from:-1,at:0}];
   while(stack.length){const frame=stack.at(-1),u=frame.u;
    if(frame.at>=adj[u].length){stack.pop();if(frame.from>=0){low[frame.from]=Math.min(low[frame.from],low[u]);if(low[u]>time[frame.from])bridges.add(frame.parent);}continue;}
    const id=adj[u][frame.at++];if(id===frame.parent)continue;const e=edges[id],v=e.u===u?e.v:e.u;
    if(time[v]<0){time[v]=low[v]=timer++;stack.push({u:v,parent:id,from:u,at:0});}else low[u]=Math.min(low[u],time[v]);
   }
  }
  const half=[],out=nodes.map(()=>[]);
  for(const e of edges){if(bridges.has(e.id))continue;const a=half.length;for(const flip of [false,true]){
   const geometry=flip?reverse(e.geometry):e.geometry,dir=tangent(geometry,0);if(Math.hypot(dir.x,dir.y)<1e-12)throw Error('ambiguous-face-tangent');
   const q={id:half.length,from:flip?e.v:e.u,to:flip?e.u:e.v,twin:flip?a:a+1,geometry,angle:Math.atan2(dir.y,dir.x),refs:e.alternatives.map(ref=>flip?{...ref,t0:ref.t1,t1:ref.t0}:{...ref})};half.push(q);out[q.from].push(q.id);
  }}
  for(const ids of out){ids.sort((a,b)=>half[a].angle-half[b].angle);for(let i=1;i<ids.length;i++)if(Math.abs(half[ids[i]].angle-half[ids[i-1]].angle)<1e-10)throw Error('ambiguous-tangent-node');}
  const visited=new Set(),faces=[],exteriors=[];
  for(const start of half){if(visited.has(start.id))continue;let current=start,walk=[],closed=false;
   for(let guard=0;guard<=half.length;guard++){
    if(visited.has(current.id)){closed=current.id===start.id;break;}visited.add(current.id);walk.push(current);const ids=out[current.to],index=ids.indexOf(current.twin);if(index<0)throw Error('broken-face-twin');current=half[ids[(index-1+ids.length)%ids.length]];
   }
   if(!closed)throw Error('open-face-walk');
   const origin=nodes[start.from];
   const signedArea=walk.reduce((sum,e)=>sum+area(e.geometry,origin),0);
   if(Math.abs(signedArea)<=EPS*EPS||signedArea<0&&!includeExteriors)continue;
   const exterior=signedArea<0,collection=exterior?exteriors:faces;
   const edgesInOrder=exterior?walk.slice().reverse().map(q=>({
    geometry:reverse(q.geometry),refs:q.refs.map(ref=>({...ref,t0:ref.t1,t1:ref.t0})),
   })):walk;
   const geometry=edgesInOrder.map(q=>q.geometry);
   const id=(exterior?'__hatch_exterior112_':'__hatch_face112_')+collection.length;
   const boundary=M.cadHatchBoundaries.fromEdges(geometry,id);if(!boundary)throw Error('unsupported-exact-face-loop');
   const fragments=edgesInOrder.map(q=>({geometry:copy(q.geometry),alternatives:q.refs}));
   collection.push({id,boundary,area:Math.abs(signedArea),fragments,
     sourceIds:[...new Set(fragments.flatMap(q=>q.alternatives.map(r=>r.sourceId)))],
     ...(includeExteriors?{simple:new Set(walk.map(edge=>edge.from)).size===walk.length}:{})});
  }
  return{faces,exteriors,stats:{sourceEdges:sources.length,intersectionPairs:visits,fragments:edges.length,bridges:bridges.size,halfEdges:half.length},ownersUnchanged:true};
 }
 return build;
 })();
 function faceWalk(face,slots,optionalOwners){
  if(face.fragments.some(fragment=>fragment.alternatives.length!==1))return null;
  const edges=[];
  for(const {alternatives:[ref]} of face.fragments){
   const slot=slots.get(ref.sourceId);
   if(slot===undefined)return null;
   const edge=[slot,ref.edgeId,Math.sign(ref.t1-ref.t0)];
   if(!sameFaceEdge(edges.at(-1),edge))edges.push(edge);
  }
  if(edges.length>1&&sameFaceEdge(edges[0],edges.at(-1)))edges.pop();
  if(edges.length<2)return null;
  const used=new Set(edges.map(edge=>edge[0]));
  return used.size===slots.size||optionalOwners&&[...slots].every(([id,slot])=>used.has(slot)||optionalOwners.has(id))?edges:null;
 }
 function sameFaceEdge(a,b,directed=true){return a?.[0]===b[0]&&a[1]===b[1]&&(!directed||a[2]===b[2]);}
 function sameFaceWalk(a,b,directed=true){
  return a.length===b.length&&b.some((edge,start)=>sameFaceEdge(a[0],edge,directed)&&
    a.every((ref,i)=>sameFaceEdge(ref,b[(start+i)%b.length],directed)));
 }
 function resolvePartial(owners,id,{expected=null,walk=null,previous=null,includeExteriors=false,exteriorOnly=false,optionalOwners=null}={}){
  const slots=new Map(owners.map((o,i)=>[o.id,i]));
  if(slots.size!==owners.length)return null;
  const exterior=exteriorOnly||Boolean(walk?.exterior);
  const wantedWalk=Array.isArray(walk)?walk:walk?.exterior;
  try{
   const graph=wholeGraph112(owners,{pairBudget:20000,edgeBudget:6000,includeExteriors:exterior||includeExteriors&&!wantedWalk});
   const candidates=[];
   function collect(faces,componentExterior){
    for(const face of faces){
     const refs=faceWalk(face,slots,expected&&optionalOwners);
     if(!refs)continue;
     if(componentExterior&&(!face.simple||candidates.some(q=>sameFaceWalk(q.refs,refs)&&equivalentPartial(q.boundary,face.boundary))))continue;
     candidates.push({boundary:{...face.boundary,id},refs,componentExterior});
    }
   }
   if(!exterior)collect(graph.faces,false);
   collect(graph.exteriors,true);
   const result=(entry,boundary=entry.boundary)=>({boundary,walk:entry.componentExterior?{exterior:entry.refs}:entry.refs});
   const uniqueInContext=q=>candidates.filter(other=>q.componentExterior===other.componentExterior&&sameFaceWalk(q.refs,other.refs)).length===1;
   // Reversing a source may invert the direction tags while leaving this
   // face exactly where it was. Resolve that before a direction-only match.
   const unchanged=previous?candidates.filter(q=>sameFaceWalk(q.refs,wantedWalk,false)&&equivalentPartial(q.boundary,previous)):[];
   if(unchanged.length===1&&uniqueInContext(unchanged[0]))return result(unchanged[0],previous);
   const matches=candidates.filter(q=>(!wantedWalk||sameFaceWalk(q.refs,wantedWalk))&&(!expected||equivalentPartial(q.boundary,expected)));
   if(matches.length!==1)return null;
   const match=matches[0];
   return expected&&!uniqueInContext(match)?null:result(match);
  }catch(error){
   if(/^(face-|unsupported-face-source|ambiguous-|degenerate-face-|open-face-|unsupported-exact-face-loop)/.test(error.message))return null;
   throw error;
  }
 }
 function pickWhole(owners,point,{pairBudget=20000,edgeBudget=6000,associative=true,partial=false}={}){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isInteger(pairBudget)||pairBudget<1||!Number.isInteger(edgeBudget)||edgeBudget<1)throw Error('invalid-hatch-pick');
  const sources=owners.filter(o=>sourceEdges(o)?.length&&!(o.type==='cadLine'&&o.mode&&o.mode!=='segment'));
  if(!sources.length)return null;
  if(new Set(sources.map(o=>o.id)).size!==sources.length)throw Error('duplicate-hatch-source-id');
  const graph=wholeGraph112(sources,{pairBudget,edgeBudget,includeExteriors:!associative||partial}),H=M.cadHatchCurves,byId=new Map(sources.map(o=>[o.id,o]));
  const entries=graph.faces.map(face=>{const hatch=H.create('__hatch_face_pick112__',[face.boundary]);return{face,hatch,bounds:H.bounds(hatch)};});
  const inBox=(b,p)=>p.x>=b.minx&&p.x<=b.maxx&&p.y>=b.miny&&p.y<=b.maxy;
  const containing=entries.filter(e=>inBox(e.bounds,point)&&H.contains(e.hatch,point)).sort((a,b)=>a.face.area-b.face.area);
  if(!containing.length)return null;
  const outer=containing[0],outerEdges=H.loops(outer.hatch).flat(),query=M.geometryQuery.create();
  const onOuter=p=>outerEdges.some(edge=>query.projectNearest(edge,p)?.distance<=1e-7);
  const strictlyInside=p=>inBox(outer.bounds,p)&&H.contains(outer.hatch,p)&&!onOuter(p);
  const inside=face=>face.fragments.every(fragment=>strictlyInside(wholeGraphPoint112(fragment.geometry)));
  if(!associative){
   // Nested components contribute their exterior only. Their internal dividers
   // separate selectable cells, but must not also become hole outlines.
   if(onOuter(point))throw Error('hatch-pick-interior');
   const nested=graph.exteriors.filter(inside);
   if(!outer.face.simple||nested.some(face=>!face.simple))throw Error('hatch-intersecting-boundaries');
   const boundaries=[outer.face.boundary,...nested.map(face=>face.boundary)];
   H.validateLoopPairs(boundaries);
   return{boundaries,groups:null,stats:graph.stats};
  }
  if(partial&&onOuter(point))throw Error('hatch-pick-interior');
  const nested=partial?graph.exteriors.filter(inside):entries.filter(e=>e!==outer&&inside(e.face)).map(e=>e.face);
  if(partial&&(!outer.face.simple||nested.some(face=>!face.simple)))throw Error('hatch-intersecting-boundaries');
  const chosen=[outer.face,...nested],boundaries=[],groups=[],links=[];
  for(const f of chosen){
   if(f.fragments.some(q=>q.alternatives.length!==1))throw Error('hatch-ambiguous-duplicate-boundary');
   const refs=f.fragments.flatMap(q=>q.alternatives);
   let complete=true;
   for(const id of f.sourceIds){
    const edges=sourceEdges(byId.get(id));
    for(const [i,edge]of edges.entries()){
     const edgeId=edge.edgeId||'primitive:'+i,spans=refs.filter(ref=>ref.sourceId===id&&ref.edgeId===edgeId).map(ref=>[Math.min(ref.t0,ref.t1),Math.max(ref.t0,ref.t1)]).sort((a,b)=>a[0]-b[0]);
     let end=0;for(const span of spans){if(span[0]>end+1e-9)break;end=Math.max(end,span[1]);}
     if(end<1-1e-9)complete=false;
    }
   }
   const sourceOwners=f.sourceIds.map(id=>byId.get(id)),id='__hatch_boundary112_'+boundaries.length;
   const boundary=complete?assemble(sourceOwners,id):null;
   const linked=!boundary&&partial?resolvePartial(sourceOwners,id,{expected:f.boundary,exteriorOnly:f!==outer.face}):null;
   if(!boundary&&!linked)throw Error('hatch-partial-source-boundary');
   boundaries.push(boundary||linked.boundary);groups.push(f.sourceIds.slice());links.push(linked?.walk||null);
  }
  if(partial&&boundaries.length>1)H.validateLoopPairs(boundaries);
  return{boundaries,groups,...(links.some(Boolean)?{links}:{}),stats:graph.stats};
 }
 function wholeGraphPoint112(e){return e.type==='cadLine'?{x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2}:M.cadHatchCurves.at(e,.5);}
 M.cadHatchBoundaries=Object.freeze({capability:'cad.hatch.groups.v1',partialCapability,canonicalEdge,validateLoop,endpoints,fromEdges,assemble,equivalent,equivalentPartial,groups,validateGroups,validatePartial,resolvePartial,pickClosed,pickWhole,nativePaths});
})();

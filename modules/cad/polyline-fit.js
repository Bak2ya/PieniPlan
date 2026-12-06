/* Exact derived arc pairs / B-spline spans, with the editable original frame.
 * No generated display vertices are stored as canonical geometry. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},EPS=1e-9;
 const has=o=>root.cadPolyline?.is(o)&&!!o.curveFit;
 const unit=v=>{const n=Math.hypot(v.x,v.y);return n>EPS?{x:v.x/n,y:v.y/n}:null;},sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),dot=(a,b)=>a.x*b.x+a.y*b.y;
 function validate(o){const f=o.curveFit;if(!f)return;if(o.vertices.length<3||o.vertices.length>10000||!['arc','spline'].includes(f.kind)||Object.keys(f).some(k=>!['kind','degree','knots'].includes(k))||f.kind==='spline'&&(![2,3].includes(f.degree)||o.vertices.length<f.degree+1))throw Error('invalid-polyline-fit');if(f.knots){const k=f.knots,p=f.degree,n=o.vertices.length;if(f.kind!=='spline'||!Array.isArray(k)||k.length!==n+p+1||k.length>40010||k.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>1e12||i>0&&v<k[i-1])||!(k[p]<k[n]))throw Error('invalid-spline-knots');let run=1;for(let i=1;i<k.length;i++){run=k[i]===k[i-1]?run+1:1;if(run>(k[i]===k[0]||k[i]===k.at(-1)?p+1:p))throw Error('invalid-spline-knot-multiplicity');}}}
 function arc(a,b,t){const d=sub(b,a),n={x:-t.y,y:t.x},den=2*dot(d,n);if(Math.abs(den)<EPS*Math.max(1,Math.hypot(d.x,d.y)))return{type:'cadLine',a:{...a},b:{...b}};const r=dot(d,d)/den,center={x:a.x+n.x*r,y:a.y+n.y*r},startAngle=Math.atan2(a.y-center.y,a.x-center.x)*180/Math.PI,end=Math.atan2(b.y-center.y,b.x-center.x)*180/Math.PI,sign=Math.sign(r),mag=(((end-startAngle)*sign)%360+360)%360;return{type:'cadArc',center,radius:Math.abs(r),startAngle,sweep:sign*mag};}
 function pair(a,b,t0,t1){const v=sub(b,a),k=2*(1-dot(t0,t1)),s=dot(v,{x:t0.x+t1.x,y:t0.y+t1.y}),d=Math.abs(k)<EPS?dot(v,v)/(2*s):(-s+Math.sqrt(s*s+k*dot(v,v)))/k;if(!Number.isFinite(d)||d<=EPS){const u=unit(v);if(u&&dot(u,t0)>1-1e-8&&dot(u,t1)>1-1e-8)return[{type:'cadLine',a:{x:a.x,y:a.y},b:{x:b.x,y:b.y}}];throw Error('fit-cusp-or-tangent-not-supported');}const m={x:(a.x+b.x+d*(t0.x-t1.x))/2,y:(a.y+b.y+d*(t0.y-t1.y))/2},u=arc(a,m,t0),v2=arc(b,m,{x:-t1.x,y:-t1.y});if(v2.type==='cadArc'){v2.startAngle+=v2.sweep;v2.sweep=-v2.sweep;}else[v2.a,v2.b]=[v2.b,v2.a];return[u,v2];}
 function splineFrame(o){
  const degree=o.curveFit.degree,frame=o.vertices;
  const controls=o.closed&&!o.curveFit.knots?[...frame,...frame.slice(0,degree)]:frame,n=controls.length-1;
  const knots=o.curveFit.knots||Array.from({length:n+degree+2},(_,i)=>o.closed?i:i<=degree?0:i>=n+1?n-degree+1:i-degree);
  return {controls,knots};
 }
 function explicitSpline(o){
  if(o.curveFit.knots)return o;
  const {controls,knots}=splineFrame(o),vertices=o.vertices.slice();
  const reserved=new Set(vertices.flatMap(v=>[v.id,v.outgoing?.id]));
  const fresh=(prefix,index)=>{let id=prefix+index;while(reserved.has(id))id+='_';reserved.add(id);return id;};
  for(let i=vertices.length;i<controls.length;i++){
   const v=controls[i];
   vertices.push({...v,id:fresh('__spline_wrap_vertex_',i),outgoing:{...v.outgoing,id:fresh('__spline_wrap_edge_',i)}});
  }
  return {...o,vertices,curveFit:{...o.curveFit,knots}};
 }
 function spline(o){const p=o.curveFit.degree,{controls,knots}=splineFrame(o),n=controls.length-1;
  function evalPoint(t,cs=controls,degree=p,ks=knots,span=null){const last=cs.length-1;let k=span??last;if(span===null&&t<ks[last+1]){let lo=degree,hi=last+1;while(hi-lo>1){const mid=(lo+hi)>>1;if(ks[mid]<=t)lo=mid;else hi=mid;}k=lo;}const d=Array.from({length:degree+1},(_,j)=>({x:cs[k-degree+j].x,y:cs[k-degree+j].y}));for(let r=1;r<=degree;r++)for(let j=degree;j>=r;j--){const i=k-degree+j,den=ks[i+degree-r+1]-ks[i],a=den?(t-ks[i])/den:0;d[j]={x:d[j-1].x+a*(d[j].x-d[j-1].x),y:d[j-1].y+a*(d[j].y-d[j-1].y)};}return d[degree];}
  const dc=controls.slice(1).map((q,i)=>{const den=knots[i+p+1]-knots[i+1];return{x:p*(q.x-controls[i].x)/den,y:p*(q.y-controls[i].y)/den};}),dk=knots.slice(1,-1),out=[];
  for(let i=p;i<=n;i++){const a=knots[i],b=knots[i+1];if(!(b>a))continue;const x=evalPoint(a,controls,p,knots,i),y=evalPoint(b,controls,p,knots,i),u=evalPoint(a,dc,p-1,dk,i-1),v=evalPoint(b,dc,p-1,dk,i-1),h=(b-a)/p;out.push({frameIndex:i-p,spanDuration:b-a,explicitKnots:!!o.curveFit.knots,type:'cadBezier',controls:p===2?[x,{x:x.x+u.x*h,y:x.y+u.y*h},y]:[x,{x:x.x+u.x*h,y:x.y+u.y*h},{x:y.x-v.x*h,y:y.y-v.y*h},y]});}return out;
 }
 function derive(o){validate(o);let es=[];if(o.curveFit.kind==='spline')es=spline(o);else{const ps=o.vertices,n=ps.length,ts=ps.map((v,i)=>{if(Number.isFinite(v.tangent))return{x:Math.cos(v.tangent*Math.PI/180),y:Math.sin(v.tangent*Math.PI/180)};const before=i>0||o.closed?unit(sub(v,ps[(i-1+n)%n])):null,after=i<n-1||o.closed?unit(sub(ps[(i+1)%n],v)):null;return before&&after?unit({x:before.x+after.x,y:before.y+after.y})||after:before||after;});for(let i=0;i<n-(o.closed?0:1);i++)es.push(...pair(ps[i],ps[(i+1)%n],ts[i],ts[(i+1)%n]).map(e=>({...e,frameIndex:i})));}
  const totals=new Map(),slots=new Map();for(const e of es)totals.set(e.frameIndex,(totals.get(e.frameIndex)||0)+1);const first=o.vertices[0].outgoing?.startWidth||0,last=o.vertices[o.vertices.length-(o.closed?1:2)].outgoing?.endWidth||0;
  return es.map((e,i)=>{let sw,ew;if(o.curveFit.kind==='spline'){if(e.explicitKnots){sw=o.vertices[e.frameIndex].outgoing?.startWidth||0;ew=o.vertices[e.frameIndex+o.curveFit.degree-1].outgoing?.endWidth||0;}else{sw=first+(last-first)*i/es.length;ew=first+(last-first)*(i+1)/es.length;}}else{const w=o.vertices[e.frameIndex].outgoing,count=totals.get(e.frameIndex),j=slots.get(e.frameIndex)||0;slots.set(e.frameIndex,j+1);sw=(w.startWidth||0)+((w.endWidth||0)-(w.startWidth||0))*j/count;ew=(w.startWidth||0)+((w.endWidth||0)-(w.startWidth||0))*(j+1)/count;}
   return{...e,ownerId:o.id,edgeId:o.id+'-fit-'+i,fromVertexId:o.vertices[e.frameIndex||0].id,toVertexId:o.vertices[((e.frameIndex||0)+1)%o.vertices.length].id,startWidth:sw,endWidth:ew};});
 }
 function set(o,kind,degree=3){if(!root.cadPolyline.is(o))return null;const q=JSON.parse(JSON.stringify(o));for(const v of q.vertices)if(v.outgoing)v.outgoing.bulge=0;if(kind==='decurve')delete q.curveFit;else q.curveFit=kind==='arc'?{kind}:{kind,degree};try{root.cadPolyline.validate(q);if(q.curveFit)derive(q);}catch{return null;}return{before:[o],after:[q],topology:'cadPolyline',kind:'PEDIT '+kind.toUpperCase()};}
 // Keep the fitted edge provenance on edit drafts, outside the persistent owner.
 const arcBoundaryDrafts=new WeakMap();
 function transferArcBoundaryDraft(source,destination,indices){
  const trace=arcBoundaryDrafts.get(source);
  if(trace)arcBoundaryDrafts.set(destination,indices?{owner:trace.owner,edges:indices.map(i=>trace.edges[i])}:trace);
  return destination;
 }
 function arcBoundaryIndices(owner,draft,edgeId){
  const trace=arcBoundaryDrafts.get(draft);
  return trace?.owner===owner?trace.edges.flatMap((id,index)=>id===edgeId?[index]:[]):[];
 }
 function permanentArcs(o,{trackBoundary=false}={}){if(o.curveFit?.kind!=='arc')return null;const es=derive(o),vertices=[],used=new Set(),point=(e,t)=>e.type==='cadLine'?{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:root.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);
  const vertex=p=>{const original=o.vertices.find(v=>!used.has(v.id)&&Math.hypot(v.x-p.x,v.y-p.y)<1e-7),id=original?.id||'__fit_new_cadVertex_'+vertices.length+'__';used.add(id);return{id,x:p.x,y:p.y};};
  for(const e of es){const v=vertex(point(e,0));v.outgoing={id:'__fit_new_cadEdge_'+vertices.length+'__',bulge:e.type==='cadArc'?Math.tan(e.sweep*Math.PI/720):0,...(e.startWidth?{startWidth:e.startWidth}:{}),...(e.endWidth?{endWidth:e.endWidth}:{})};vertices.push(v);}
  if(!o.closed)vertices.push(vertex(point(es.at(-1),1)));const q={...o,vertices};delete q.curveFit;
  try{root.cadPolyline.validate(q);}catch{return null;}
  if(trackBoundary)arcBoundaryDrafts.set(q,{owner:o,edges:es.map(e=>e.edgeId)});
  return q;
 }
 function extendFrame(o,p,cutters){if(!has(o)||o.closed)return null;const ps=o.vertices,first=ps[0],last=ps.at(-1),start=Math.hypot(p.x-first.x,p.y-first.y)<=Math.hypot(p.x-last.x,p.y-last.y),moving=start?first:last,fixed=start?ps[1]:ps.at(-2),ray={type:'cadLine',a:fixed,b:moving,mode:'ray'},hits=cutters.filter(c=>c.id!==o.id).flatMap(c=>root.geometryQuery.intersections(ray,c)).map(p=>({p,t:root.geometryQuery.parameter(ray,p)})).filter(q=>q.t>1+1e-9).sort((a,b)=>a.t-b.t);if(!hits.length)return null;
  const q=JSON.parse(JSON.stringify(o)),v={...hits[0].p,id:'__fit_extend_new_cadVertex__'};delete v.bezierParameters;
  if(start){v.outgoing={...q.vertices[0].outgoing,id:'__fit_extend_new_cadEdge__',bulge:0};q.vertices.unshift(v);}else{q.vertices.at(-1).outgoing={...q.vertices.at(-2).outgoing,id:'__fit_extend_new_cadEdge__',bulge:0};q.vertices.push(v);}
  try{root.cadPolyline.validate(q);derive(q);}catch{return null;}return{kind:'extend',topology:'cadPolyline',before:o,after:[q],removed:[],a:{x:moving.x,y:moving.y},b:{...hits[0].p},previewGeometry:derive(q)};
 }
 function fingerprint(pairs,knotted=false){const s=JSON.stringify(pairs.filter(p=>(knotted?[10,20,30,40,41,42,70,71,72,73,74,75]:[10,20,40,41,42,70,75]).includes(p[0])).map(([c,v])=>[c,Number(v)]));let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16);}
 const byteLength=s=>{let n=0;for(const c of String(s)){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;};
 function chunks(s){const out=[];let text='',bytes=0;for(const c of s){const size=byteLength(c);if(bytes+size>200){out.push(text);text='';bytes=0;}text+=c;bytes+=size;}if(text)out.push(text);return out;}
 function dxfData(o,f,body){const data=JSON.stringify({version:o.curveFit.knots?2:1,unitFactor:f,closed:o.closed,vertices:o.vertices,curveFit:o.curveFit,...(o.curveFit.knots&&typeof o.linetypeGeneration==='boolean'?{linetypeGeneration:o.linetypeGeneration}:{}),fingerprint:fingerprint(body,!!o.curveFit.knots)});if(data.length>500000)throw Error('fit-dxf-frame-budget');return[[1001,'PIENIPLAN_FIT'],...chunks(data).map(s=>[1000,s])];}
 function fromDxf(raw,f,external=null){const i=raw.findIndex(p=>p[0]===1001&&p[1]==='PIENIPLAN_FIT');if(i<0&&!external)return null;let data=external||'';if(!external)for(let j=i+1;j<raw.length&&raw[j][0]===1000;j++)data+=raw[j][1];try{const q=JSON.parse(data);if(![1,2].includes(q.version)||q.unitFactor!==f||q.fingerprint!==fingerprint(raw,q.version===2)||!Array.isArray(q.vertices))return null;return{closed:q.closed,vertices:q.vertices,curveFit:q.curveFit,...(typeof q.linetypeGeneration==='boolean'?{linetypeGeneration:q.linetypeGeneration}:{})};}catch{return null;}}
 function reframeDxf(raw,converted,original,factor,ownerScale,external=null){
  const stored=fromDxf(raw,original,external),fail=()=>{throw Error('dxf-unit-conversion-spline-metadata');};
  if(!stored?.curveFit?.knots||!(Number.isFinite(ownerScale)&&ownerScale>0))fail();
  const coordinates=code=>raw.filter(([key])=>key===code).map(([,value])=>Number(value));
  const xs=coordinates(10),ys=coordinates(20),knots=coordinates(40),[degree]=coordinates(71),[flags]=coordinates(70);
  const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=64*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));
  if(stored.vertices.length!==xs.length||xs.length!==ys.length||stored.closed!==Boolean(flags&1)||
     stored.curveFit.degree!==degree||stored.curveFit.knots.length!==knots.length||
     stored.curveFit.knots.some((n,i)=>n!==knots[i])||
     stored.vertices.some(({x,y},i)=>!close(xs[i]*original,x)||!close(ys[i]*original,y)))fail();
  let spline={...stored,id:raw.find(([code])=>code===5)?.[1],type:'cadPolyline'};
  root.cadPolyline.validate(spline);
  if(ownerScale!==1){
   spline=root.cadBlocks.transformLeaf(spline,root.cadBlocks.matrix({x:0,y:0},0,ownerScale));
   root.cadPolyline.validate(spline);
  }
  root.cadPolyline.get(spline);
  return dxfData(spline,factor,converted);
 }
 root.cadPolylineFit=Object.freeze({capability:'cad.polyline.fit.v1',knotsCapability:'cad.polyline.knots.v1',requiresKnots:objects=>objects.some(o=>has(o)&&!!o.curveFit.knots||o.type==='cadHatch'&&(o.boundaryCurves||[]).some(q=>has(q)&&!!q.curveFit.knots)),has,validate,derive,set,permanentArcs,transferArcBoundaryDraft,arcBoundaryIndices,explicitSpline,extendFrame,dxfData,fromDxf,reframeDxf,chunks,byteLength});
})();

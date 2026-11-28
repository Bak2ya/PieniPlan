/* Geometric polyline ribbon widths in document units. Lineweight is independent.
 * Persistent authority is each outgoing edge's startWidth/endWidth. Rendering
 * envelopes are derived; tapered arcs use bounded adaptive plotting only. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},EPS=1e-9;
 const widths=e=>({start:Number(e.startWidth)||0,end:Number(e.endWidth)||0});
 const requires=o=>root.cadPolyline?.is(o)&&o.vertices.some(v=>v.outgoing&&['startWidth','endWidth'].some(k=>Object.hasOwn(v.outgoing,k)));
 const has=o=>root.cadPolyline?.is(o)&&o.vertices.some(v=>v.outgoing&&(v.outgoing.startWidth>0||v.outgoing.endWidth>0));
 const point=(e,t)=>e.type==='cadLine'?{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:e.type==='cadBezier'?root.cadBezier.at(e,t):root.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);
 function normal(e,t){if(e.type==='cadLine'){const x=e.b.x-e.a.x,y=e.b.y-e.a.y,n=Math.hypot(x,y);return{x:-y/n,y:x/n};}if(e.type==='cadBezier'){const d=root.cadBezier.derivative(e,t),n=Math.hypot(d.x,d.y);return n>EPS?{x:-d.y/n,y:d.x/n}:null;}const p=point(e,t),sign=Math.sign(e.sweep);return{x:-(p.x-e.center.x)/e.radius*sign,y:-(p.y-e.center.y)/e.radius*sign};}
 function side(e,t,sign){const p=point(e,t),n=normal(e,t),w=widths(e),r=(w.start+(w.end-w.start)*t)*.5*sign;return n?{x:p.x+n.x*r,y:p.y+n.y*r}:p;}
 function plot(fn,t0,t1,tol,out,depth=0){const a=fn(t0),b=fn(t1),m=fn((t0+t1)/2),d=Math.hypot(m.x-(a.x+b.x)/2,m.y-(a.y+b.y)/2);if(depth<18&&(d>tol||t1-t0>.125)){plot(fn,t0,(t0+t1)/2,tol,out,depth+1);plot(fn,(t0+t1)/2,t1,tol,out,depth+1);}else out.push(b);if(out.length>32768)throw Error('polyline-width-preview-budget');}
 function polygon(e,tol=.05){const w=widths(e);if(!w.start&&!w.end)return[];if(e.type==='cadLine')return[side(e,0,1),side(e,1,1),side(e,1,-1),side(e,0,-1)];const left=[side(e,0,1)],right=[side(e,1,-1)];plot(t=>side(e,t,1),0,1,tol,left);plot(t=>side(e,1-t,-1),0,1,tol,right);return[...left,...right];}
 const path=ps=>ps.length?'M '+ps.map(p=>`${p.x} ${-p.y}`).join(' L ')+' Z':'';
 function svgEdge(e,tol=.05){const w=widths(e);if(!w.start&&!w.end)return'';
  if(e.type==='cadArc'&&Math.abs(w.start-w.end)<EPS&&w.start<2*e.radius){const p=side(e,0,1),q=side(e,1,1),r=side(e,1,-1),s=side(e,0,-1),a=Math.hypot(p.x-e.center.x,p.y-e.center.y),b=Math.hypot(r.x-e.center.x,r.y-e.center.y),large=Math.abs(e.sweep)>180?1:0,flag=e.sweep>0?0:1;return`M ${p.x} ${-p.y} A ${a} ${a} 0 ${large} ${flag} ${q.x} ${-q.y} L ${r.x} ${-r.y} A ${b} ${b} 0 ${large} ${1-flag} ${s.x} ${-s.y} Z`;}
  return path(polygon(e,tol));
 }
 function joins(o){const es=root.cadPolyline.get(o).edges,out=[];for(let i=0;i<es.length-(o.closed?0:1);i++){const a=es[i],b=es[(i+1)%es.length],p=point(a,1);if(!widths(a).end&&!widths(b).start)continue;const da=normal(a,1),db=normal(b,0);if(!da||!db)continue;for(const sign of [1,-1]){const x=side(a,1,sign),y=side(b,0,sign),det=da.x*db.y-da.y*db.x;if(Math.abs(det)<EPS){out.push([p,x,y]);continue;}const u={x:-da.y,y:da.x},v={x:-db.y,y:db.x},cross=u.x*v.y-u.y*v.x,t=((y.x-x.x)*v.y-(y.y-x.y)*v.x)/cross,m={x:x.x+u.x*t,y:x.y+u.y*t},limit=Math.max(widths(a).end,widths(b).start)*10;if(Math.hypot(m.x-p.x,m.y-p.y)<=limit)out.push([p,x,m,y]);else out.push([p,x,y]);}}return out;}
 function transformStraight(o,m){
  if(o.curveFit||o.vertices.some(v=>v.outgoing?.bulge))return null;
  const mapVector=(x,y)=>({x:m.a*x+m.c*y,y:m.b*x+m.d*y});
  const mapPoint=p=>root.cadBlocks.point(m,p);
  const sameAngleTolerance=32*Number.EPSILON;
  const vertices=o.vertices.map(v=>({...v,...mapPoint(v)}));
  for(let i=0;i<vertices.length;i++){
   const source=o.vertices[i],v=vertices[i];
   if(!Number.isFinite(v.x)||!Number.isFinite(v.y))return null;
   if(source.tangent!=null){
    const angle=source.tangent*Math.PI/180,t=mapVector(Math.cos(angle),Math.sin(angle));
    v.tangent=Math.atan2(t.y,t.x)*180/Math.PI;
   }
   const e=source.outgoing;
   if(!e)continue;
   const j=(i+1)%vertices.length,next=vertices[j];
   const mappedLength=Math.hypot(next.x-v.x,next.y-v.y);
   if(!mappedLength||!Number.isFinite(mappedLength))return null;
   if(!e.startWidth&&!e.endWidth)continue;
   const dx=o.vertices[j].x-source.x,dy=o.vertices[j].y-source.y,len=Math.hypot(dx,dy);
   const x=dx/len,y=dy/len,tangent=mapVector(x,y),normal=mapVector(-y,x);
   const tangentScale=Math.hypot(tangent.x,tangent.y),widthScale=Math.hypot(normal.x,normal.y);
   // Native widths are perpendicular to their edge. An affine image can tilt the caps.
   const projection=tangent.x/tangentScale*(normal.x/widthScale)+tangent.y/tangentScale*(normal.y/widthScale);
   if(!Number.isFinite(projection)||Math.abs(projection)>sameAngleTolerance)return null;
   v.outgoing={...e};
   for(const key of ['startWidth','endWidth']){
    if(e[key]==null)continue;
    const width=e[key]*widthScale;
    if(!Number.isFinite(width)||width>1e7||(e[key]>0&&width===0))return null;
    v.outgoing[key]=width;
   }
  }
  const result={...o,vertices};
  const before=joins(o),after=before.length?joins(result):[];
  const reflected=m.a*m.d-m.b*m.c<0;
  // A transformed miter can cross the normal join limit. Preserve the visible join as well.
  const sameJoins=before.length===after.length&&before.every((loop,i)=>{
   const actual=after[reflected?i^1:i];
   return loop.length===actual.length&&loop.every((p,j)=>{
    const q=mapPoint(p),r=actual[j];
    const tolerance=64*Number.EPSILON*Math.max(1,Math.abs(q.x),Math.abs(q.y));
    return Math.hypot(q.x-r.x,q.y-r.y)<=tolerance;
   });
  });
  return sameJoins?root.cadPolyline.validate(result):null;
 }
 function paths(o,tol=.05){return[...root.cadPolyline.get(o).edges.map(e=>svgEdge(e,tol)).filter(Boolean),...joins(o).map(path)];}
 function bounds(o){const b={...root.cadPolyline.get(o).bounds},max=o.vertices.reduce((n,v)=>Math.max(n,v.outgoing?.startWidth||0,v.outgoing?.endWidth||0),0)/2;b.minx-=max;b.miny-=max;b.maxx+=max;b.maxy+=max;for(const p of joins(o).flat()){b.minx=Math.min(b.minx,p.x);b.miny=Math.min(b.miny,p.y);b.maxx=Math.max(b.maxx,p.x);b.maxy=Math.max(b.maxy,p.y);}return b;}
 function contains(ps,p){let inside=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
 function distance(o,p){for(const e of root.cadPolyline.get(o).edges){const w=widths(e);if(!w.start&&!w.end)continue;if(e.type==='cadLine'){const t=root.geometryQuery.parameter(e,p);if(t>=0&&t<=1){const q=point(e,t);if(Math.hypot(q.x-p.x,q.y-p.y)<=(w.start+(w.end-w.start)*t)/2)return 0;}}else if(e.type==='cadArc'){const t=root.cadPolyline.parameter(e,p),angle=Math.atan2(p.y-e.center.y,p.x-e.center.x)*180/Math.PI;if(root.geometryQuery.onArc(e,p)&&Math.abs(Math.hypot(p.x-e.center.x,p.y-e.center.y)-e.radius)<=(w.start+(w.end-w.start)*t)/2)return 0;}else if(contains(polygon(e,Math.max(.001,Math.max(w.start,w.end)*1e-5)),p))return 0;}if(joins(o).some(ps=>contains(ps,p)))return 0;return Math.min(outlineDistance(o,p),root.cadPolyline.nearest(o,p)?.distance??Infinity);}
 function set(o,start,end=start,index=null){if(!root.cadPolyline.is(o)||![start,end].every(n=>Number.isFinite(n)&&n>=0&&n<=1e7))return null;const q=JSON.parse(JSON.stringify(o));for(let i=0;i<q.vertices.length;i++){const e=q.vertices[i].outgoing;if(!e||index!==null&&i!==index)continue;delete e.startWidth;delete e.endWidth;if(start)e.startWidth=start;if(end)e.endWidth=end;}if(index!==null&&!q.vertices[index]?.outgoing)return null;root.cadPolyline.validate(q);return{before:[o],after:[q],topology:'cadPolyline',kind:'PEDIT WIDTH'};}
 const isAffine=o=>o?.type==='cadAffinePolyline';
 function outlines(o,tol=.01){const original=isAffine(o)?o.original:o,ps=[...root.cadPolyline.get(original).edges.map(e=>polygon(e,tol)).filter(p=>p.length),...joins(original)];return isAffine(o)?ps.map(loop=>loop.map(p=>root.cadBlocks.point(o.matrix,p))):ps;}
 function affineBounds(o){const b=root.geometryQuery.create().bounds(o.original),ps=[{x:b.minx,y:b.miny},{x:b.minx,y:b.maxy},{x:b.maxx,y:b.miny},{x:b.maxx,y:b.maxy}].map(p=>root.cadBlocks.point(o.matrix,p));return{minx:Math.min(...ps.map(p=>p.x)),miny:Math.min(...ps.map(p=>p.y)),maxx:Math.max(...ps.map(p=>p.x)),maxy:Math.max(...ps.map(p=>p.y))};}
 function affineEdges(o){return root.cadPolyline.get(o.original).edges.map(e=>{let q;if(e.type==='cadLine')q={...e,a:root.cadBlocks.point(o.matrix,e.a),b:root.cadBlocks.point(o.matrix,e.b)};else if(e.type==='cadBezier')q={...e,controls:e.controls.map(p=>root.cadBlocks.point(o.matrix,p))};else q=root.cadEllipse.transform({type:'cadEllipse',center:e.center,major:{x:e.radius,y:0},ratio:1,startParam:e.startAngle*Math.PI/180,sweepParam:e.sweep*Math.PI/180},o.matrix);return{...q,id:o.id+'/'+e.edgeId,ownerId:o.blockOwnerId||o.id};});}
 function outlineDistance(o,p){let best=isAffine(o)?Math.min(Infinity,...affineEdges(o).map(e=>root.geometryQuery.projectNearest(e,p)?.distance??Infinity)):Infinity;for(const ps of outlines(o)){if(contains(ps,p))return 0;for(let i=0;i<ps.length;i++)best=Math.min(best,root.geometryQuery.projectNearest({a:ps[i],b:ps[(i+1)%ps.length]},p)?.distance??Infinity);}return best;}
 root.cadPolylineWidth=Object.freeze({capability:'cad.polyline.width.v1',has,requires,widths,point,normal,side,polygon,paths,bounds,distance,set,isAffine,outlines,affineBounds,affineEdges,outlineDistance,transformStraight});
})();

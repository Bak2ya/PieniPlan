/* Exact parameter-interval edits on a canonical ellipse; metadata is retained. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},E=()=>root.cadEllipse,T=Math.PI*2,norm=t=>(t%T+T)%T,part=(o,t,s)=>({...o,startParam:t,sweepParam:s}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function pickedProgress(o,p){
  const e=E(),point=e.nearest(o,p).point,tolerance=root.geometryQuery.tolerance.model;
  if(dist(point,e.at(o,0))<=tolerance)return 0;
  if(dist(point,e.at(o,1))<=tolerance)return 1;
  return Math.min(1,e.progress(o,point));
 }
 function trim(o,p,cutters){const e=E(),hits=cutters.flatMap(c=>root.geometryQuery.intersections(o,c));if(!hits.length)return null;
  if(e.full(o)){
   const sign=Math.sign(o.sweepParam),oriented=q=>norm(e.parameter(o,q)*sign);
   const cuts=hits.map(oriented).sort((a,b)=>a-b).filter((n,i,a)=>!i||n-a[i-1]>1e-8);
   if(cuts.length<2)return null;
   const t=oriented(p);let i=cuts.findLastIndex(a=>a<=t);if(i<0)i=cuts.length-1;
   const a=cuts[i],b=cuts[(i+1)%cuts.length],s=norm(a-b);
   return s>1e-9?{kind:'trim',before:o,after:[part(o,b*sign,s*sign)],removed:[part(o,a*sign,(T-s)*sign)]}:null;
  }
  const cuts=[0,...hits.map(q=>e.progress(o,q)).filter(t=>t>1e-9&&t<1-1e-9),1].sort((a,b)=>a-b).filter((n,i,a)=>!i||n-a[i-1]>1e-9);if(cuts.length<3)return null;const t=pickedProgress(o,p),i=cuts.findIndex((v,i)=>i<cuts.length-1&&t>=v-1e-10&&t<=cuts[i+1]+1e-10);if(i<0)return null;const a=cuts[i],b=cuts[i+1],after=[];if(a>1e-9)after.push(part(o,o.startParam,o.sweepParam*a));if(b<1-1e-9)after.push(part(o,o.startParam+o.sweepParam*b,o.sweepParam*(1-b)));return{kind:'trim',before:o,after,removed:[part(o,o.startParam+o.sweepParam*a,o.sweepParam*(b-a))]};
 }
 function extend(o,p,cutters){const e=E();if(e.full(o))return null;const atStart=dist(p,e.at(o,0))<dist(p,e.at(o,1)),sign=Math.sign(o.sweepParam),origin=atStart?o.startParam:o.startParam+o.sweepParam,direction=atStart?-sign:sign,full=part(o,0,T),options=cutters.flatMap(c=>root.geometryQuery.intersections(full,c)).map(q=>norm((e.parameter(o,q)-origin)*direction)).filter(d=>d>1e-8&&Math.abs(o.sweepParam)+d<T-1e-8).sort((a,b)=>a-b);if(!options.length)return null;const d=options[0];return{kind:'extend',before:o,after:[part(o,atStart?o.startParam-sign*d:o.startParam,o.sweepParam+sign*d)],removed:[]};}
 function breakBetween(o,p1,p2){
  const e=E();
  if(e.full(o)){
   const a=e.parameter(o,p1),b=e.parameter(o,p2),sign=Math.sign(o.sweepParam),s=norm((a-b)*sign);
   return s>1e-9?{before:[o],after:[part(o,b,s*sign)],removed:[part(o,a,(T-s)*sign)]}:null;
  }
  const first=pickedProgress(o,p1),second=pickedProgress(o,p2),a=Math.min(first,second),b=Math.max(first,second),after=[];
  if(a>1e-9)after.push(part(o,o.startParam,o.sweepParam*a));
  if(b<1-1e-9)after.push(part(o,o.startParam+o.sweepParam*b,o.sweepParam*(1-b)));
  return after.length?{before:[o],after,removed:b-a>1e-9?[part(o,o.startParam+o.sweepParam*a,o.sweepParam*(b-a))]:[]}:null;
 }
 function join(a,b){const e=E();if(!e.is(b)||a.id===b.id||e.full(a)||e.full(b)||dist(a.center,b.center)>1e-7||Math.sign(a.sweepParam)!==Math.sign(b.sweepParam))return null;const matrix=o=>{const m=e.minor(o);return[o.major.x**2+m.x**2,o.major.y**2+m.y**2,o.major.x*o.major.y+m.x*m.y];},aa=matrix(a),bb=matrix(b);if(aa.some((n,i)=>Math.abs(n-bb[i])>1e-9*Math.max(1,Math.abs(n))))return null;if(['cadLayer','color','linetype','lineweight','drawOrder','linetypeScale','transparency'].some(k=>(a[k]??null)!==(b[k]??null)))return null;const sweep=a.sweepParam+b.sweepParam;if(Math.abs(sweep)>T+1e-8)return null;let start;if(dist(e.at(a,1),e.at(b,0))<1e-7)start=a.startParam;else if(dist(e.at(b,1),e.at(a,0))<1e-7)start=e.parameter(a,e.at(b,0));else return null;return{before:[a,b],after:[part(a,start,Math.abs(Math.abs(sweep)-T)<1e-8?Math.sign(sweep)*T:sweep)]};}
 // Arc length is a numerical elliptic integral, not chord length or a new curve.
 function arcLength(o,start=o.startParam,sweep=o.sweepParam){const a=Math.hypot(o.major.x,o.major.y),b=a*o.ratio,speed=t=>Math.hypot(a*Math.sin(t),b*Math.cos(t)),simp=(l,r,fl,fm,fr)=>(r-l)*(fl+4*fm+fr)/6;
  function integrate(l,r,fl,fm,fr,old,tol,depth){const m=(l+r)/2,x=speed((l+m)/2),y=speed((m+r)/2),u=simp(l,m,fl,x,fm),v=simp(m,r,fm,y,fr),err=u+v-old;if(depth>=18||Math.abs(err)<=15*tol)return u+v+err/15;return integrate(l,m,fl,x,fm,u,tol/2,depth+1)+integrate(m,r,fm,y,fr,v,tol/2,depth+1);}
  let total=0;const n=Math.max(1,Math.ceil(Math.abs(sweep)/(Math.PI/4)));for(let i=0;i<n;i++){const l=start+sweep*i/n,r=start+sweep*(i+1)/n,fl=speed(l),fm=speed((l+r)/2),fr=speed(r);total+=integrate(l,r,fl,fm,fr,simp(l,r,fl,fm,fr),Math.max(1e-10,a*1e-11)/n,0);}return Math.abs(total);
 }
 function lengthen(o,p,mode,value){const e=E();if(!e.is(o)||e.full(o)||!Number.isFinite(value)||['angleDelta','angleTotal'].includes(mode))return null;const old=arcLength(o),desired=mode==='delta'?old+value:mode==='percent'?old*value/100:['total','dynamic'].includes(mode)?value:null;if(!(desired>1e-8))return null;const atStart=dist(p,e.at(o,0))<=dist(p,e.at(o,1)),sign=Math.sign(o.sweepParam),fixed=atStart?o.startParam+o.sweepParam:o.startParam;if(desired>=arcLength(o,0,T)-1e-8)return null;let lo=0,hi=T;for(let i=0;i<55;i++){const mag=(lo+hi)/2,s=sign*mag,start=atStart?fixed-s:fixed;if(arcLength(o,start,s)<desired)lo=mag;else hi=mag;}const sweep=sign*(lo+hi)/2,q=part(o,atStart?fixed-sweep:fixed,sweep);return{before:[o],after:[q]};}
 function dynamicLengthen(o,sourcePoint,p){const e=E();if(e.full(o))return null;const atStart=dist(sourcePoint,e.at(o,0))<=dist(sourcePoint,e.at(o,1)),t=e.parameter(o,p),sign=Math.sign(o.sweepParam),fixed=atStart?o.startParam+o.sweepParam:o.startParam,mag=norm((atStart?fixed-t:t-fixed)*sign);if(mag<1e-9)return null;return{before:[o],after:[part(o,atStart?t:fixed,sign*mag)]};}
 root.cadEllipseOperations=Object.freeze({trim,extend,breakBetween,join,arcLength,lengthen,dynamicLengthen});
})();

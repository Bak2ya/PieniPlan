/* Optional native dimension fit settings. Derived placement never edits definition points. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},capability='cad.dimension.fit.v1',keys=['mode','keepTextInside','suppressOutsideArrows','drawInside','textMovement','manualText'],defaults=()=>({version:1,mode:3,keepTextInside:false,suppressOutsideArrows:false,drawInside:true,textMovement:0,manualText:false}),tags={mode:289,keepTextInside:174,suppressOutsideArrows:175,drawInside:172,textMovement:279,manualText:288},bools=keys.filter(k=>!['mode','textMovement'].includes(k));
 function validate(q){if(!q||q.version!==1||Object.keys(q).some(k=>k!=='version'&&!keys.includes(k)))throw Error('invalid-dimension-fit');const n={...defaults(),...q};if(!Number.isInteger(n.mode)||n.mode<0||n.mode>3||!Number.isInteger(n.textMovement)||n.textMovement<0||n.textMovement>2||bools.some(k=>typeof n[k]!=='boolean'))throw Error('invalid-dimension-fit-value');return n;}
 const variables=Object.freeze({DIMATFIT:'mode',DIMTMOVE:'textMovement',DIMTIX:'keepTextInside',DIMSOXD:'suppressOutsideArrows',DIMTOFL:'drawInside',DIMUPT:'manualText'});
 function setting(id,n){const k=variables[id],max=k==='mode'?3:k==='textMovement'?2:1;if(!k||!Number.isInteger(n)||n<0||n>max)throw Error('invalid-dimension-fit-variable');return k;}
 function variableValue(id,n){const k=setting(id,n);return bools.includes(k)?Boolean(n):n;}
 const merge=(base,override)=>!base&&!override?null:validate({...base,...override,version:1}),required=(objects=[],styles=[])=>styles.some(s=>s.fit98)||objects.some(o=>o.styleOverrides?.fit98);
 function dxfPairs(q,{sparse=false}={}){const n=validate(q);return Object.entries(tags).filter(([k])=>!sparse||Object.hasOwn(q,k)).map(([k,c])=>[c,bools.includes(k)?Number(n[k]):n[k]]);}
 function fromDxf(pairs,{base=null,overrides=false}={}){const values=new Map();if(overrides){let acad=false,inside=false;for(let i=0;i<pairs.length;i++){const[c,v]=pairs[i];if(c===1001){acad=v==='ACAD';inside=false;}if(acad&&c===1000&&v==='DSTYLE')inside=true;else if(inside&&c===1002&&v==='}')inside=false;else if(inside&&c===1070&&pairs[i+1])values.set(Number(v),pairs[++i][1]);}}else for(const[c,v]of pairs)if(!values.has(c))values.set(c,v);const out={version:1};for(const[k,c]of Object.entries(tags))if(values.has(c)){const v=Number(values.get(c));if(bools.includes(k)&&![0,1].includes(v))return null;out[k]=bools.includes(k)?Boolean(v):v;}if(Object.keys(out).length===1)return null;try{validate({...base,...out});return out;}catch{return null;}}
 const at=(p,u,t)=>({x:p.x+u.x*t,y:p.y+u.y*t});
 function decide(span,width,arrow,gap,n){const full=width+2*gap+2*arrow<=span+1e-9,textFits=width+2*gap<=span+1e-9,arrowsFit=2*arrow<=span+1e-9;let textOutside=false,arrowsOutside=false;if(!full){if(n.mode===0)textOutside=arrowsOutside=true;else if(n.mode===1){arrowsOutside=true;textOutside=!textFits;}else if(n.mode===2){textOutside=true;arrowsOutside=!arrowsFit;}else if(textFits)arrowsOutside=true;else{textOutside=true;arrowsOutside=!arrowsFit;}}if(n.keepTextInside){textOutside=false;arrowsOutside=!full;}return{textOutside,arrowsOutside,arrowsSuppressed:n.keepTextInside&&n.suppressOutsideArrows&&arrowsOutside};}
 // Remove only the part of a straight dimension line that crosses its rotated
 // text footprint; this same vector geometry is used for screen and export.
 function clip(segment,center,width,height,rotation,gap=0){
  if(width<=0||height<=0)return[segment];
  const r=rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const halfWidth=width/2+gap,halfHeight=height/2+gap;
  // A line coincident with a label edge stays coincident across DXF unit changes.
  // Only absorb roundoff in the projection, bounded by the local box extent.
  function boundary(value,extent,projectionMagnitude){
   const tolerance=Math.min(extent*1e-8,16*Number.EPSILON*(projectionMagnitude+extent));
   return Math.abs(Math.abs(value)-extent)<=tolerance?Math.sign(value)*extent:value;
  }
  function local(p){
   const x=p.x-center.x,y=p.y-center.y;
   return {x:boundary(x*c+y*s,halfWidth,Math.abs(x*c)+Math.abs(y*s)),
    y:boundary(-x*s+y*c,halfHeight,Math.abs(x*s)+Math.abs(y*c))};
  }
  const a=local(segment.a),b=local(segment.b),dx=b.x-a.x,dy=b.y-a.y;
  let lo=0,hi=1;
  for(const [p,q] of [[-dx,a.x+halfWidth],[dx,halfWidth-a.x],[-dy,a.y+halfHeight],[dy,halfHeight-a.y]]){
   if(p===0){if(q<0)return[segment];continue;}
   const t=q/p;
   if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
   if(lo>=hi)return[segment];
  }
  const delta={x:segment.b.x-segment.a.x,y:segment.b.y-segment.a.y},out=[];
  if(lo>1e-10)out.push({a:segment.a,b:at(segment.a,delta,lo)});
  if(hi<1-1e-10)out.push({a:at(segment.a,delta,hi),b:segment.b});
  return out;
 }
 function linear(o,g,d,{width,height,rotation=0}){if(!d?.fit98||!['aligned','linear'].includes(g?.kind))return g;const n=validate(d.fit98),dx=g.d2.x-g.d1.x,dy=g.d2.y-g.d1.y,L=Math.hypot(dx,dy);if(L<1e-9)return g;const u={x:dx/L,y:dy/L},normal={x:-u.y,y:u.x},s=d.overallScale||1,gap=(d.textGap??.625)*s,arrow=d.arrow==='none'?0:(d.arrowSize??2.5)*s,rel=rotation*Math.PI/180-Math.atan2(u.y,u.x),projected=Math.abs(Math.cos(rel))*width+Math.abs(Math.sin(rel))*height,result=decide(L,projected,arrow,gap,n),tail=Math.max(arrow*1.5,height*.6,gap),shift=(g.labelPoint.x-(g.d1.x+g.d2.x)/2)*normal.x+(g.labelPoint.y-(g.d1.y+g.d2.y)/2)*normal.y;
  let labelPoint=g.labelPoint;if(!o.dimText96&&result.textOutside)labelPoint=at(at(g.d2,u,(result.arrowsOutside?tail:0)+gap+projected/2),normal,shift);if(o.dimText96){const t=(labelPoint.x-g.d1.x)*u.x+(labelPoint.y-g.d1.y)*u.y;result.textOutside=t-projected/2-gap<0||t+projected/2+gap>L;}
  const intervals=[];if(!result.textOutside||n.drawInside)intervals.push([0,L]);if(result.arrowsOutside&&!result.arrowsSuppressed)intervals.push([-tail,0],[L,L+tail]);if(result.textOutside&&!o.dimText96){const end=(labelPoint.x-g.d1.x)*u.x+(labelPoint.y-g.d1.y)*u.y-projected/2-gap;if(end>L+1e-9)intervals.push([L,end]);}
  // Union overlapping outside/inside ranges to avoid duplicate plot strokes.
  intervals.sort((a,b)=>a[0]-b[0]);const merged=[];for(const range of intervals){const last=merged.at(-1);if(last&&range[0]<=last[1]+1e-9)last[1]=Math.max(last[1],range[1]);else merged.push(range.slice());}const dimensionSegments=merged.flatMap(([a,b])=>clip({a:at(g.d1,u,a),b:at(g.d1,u,b)},labelPoint,width,height,rotation,gap)),extensions=g.segments.slice(0,2),manual=g.manualLeader?[g.manualLeader]:[],markers=result.arrowsSuppressed?[]:[[g.d1,at(g.d1,u,result.arrowsOutside?-1:1)],[g.d2,at(g.d2,u,result.arrowsOutside?1:-1)]];
  return{...g,labelPoint,dimensionSegments,arrowMarkers:markers,segments:[...extensions,...dimensionSegments,...manual],fit98:{...result,rotation}};
 }
 const radians=a=>a*Math.PI/180,pointAt=(c,r,a)=>({x:c.x+r*Math.cos(radians(a)),y:c.y+r*Math.sin(radians(a))}),norm=a=>(a%360+360)%360;
 function clipArc(arc,center,width,height,rotation,gap=0){if(width<=0||height<=0)return[arc];const a=radians(rotation),c=Math.cos(a),s=Math.sin(a),local=p=>({x:(p.x-center.x)*c+(p.y-center.y)*s,y:-(p.x-center.x)*s+(p.y-center.y)*c}),q=local(arc.center),w=width/2+gap,h=height/2+gap,ts=[0,1],R=arc.radius,accept=(x,y)=>{const angle=Math.atan2(y-q.y,x-q.x)*180/Math.PI+rotation,t=norm((angle-arc.startAngle)*Math.sign(arc.sweep))/Math.abs(arc.sweep);if(t>1e-10&&t<1-1e-10)ts.push(t);};for(const x of [-w,w]){const v=R*R-(x-q.x)**2;if(v>=-1e-9){const y=Math.sqrt(Math.max(0,v));accept(x,q.y-y);accept(x,q.y+y);}}for(const y of [-h,h]){const v=R*R-(y-q.y)**2;if(v>=-1e-9){const x=Math.sqrt(Math.max(0,v));accept(q.x-x,y);accept(q.x+x,y);}}ts.sort((a,b)=>a-b);const out=[];for(let i=1;i<ts.length;i++){if(ts[i]-ts[i-1]<1e-10)continue;const t=(ts[i]+ts[i-1])/2,p=local(pointAt(arc.center,R,arc.startAngle+arc.sweep*t));if(Math.abs(p.x)<w&&Math.abs(p.y)<h)continue;out.push({...arc,startAngle:arc.startAngle+arc.sweep*ts[i-1],sweep:arc.sweep*(ts[i]-ts[i-1])});}return out;}
 // A moved angular label uses the closest point on its measured arc, never
 // a point in a different quadrant. Clip the leader at the rotated text box.
 function angularLeader(g,labelPoint,width,height,rotation,gap){const theta=Math.atan2(labelPoint.y-g.vertex.y,labelPoint.x-g.vertex.x)*180/Math.PI,inside=M.cadAngularPlacement.inside(g.startAngle,g.sweep,theta),candidate=inside?pointAt(g.vertex,g.radius,theta):[g.start,g.end].sort((a,b)=>Math.hypot(a.x-labelPoint.x,a.y-labelPoint.y)-Math.hypot(b.x-labelPoint.x,b.y-labelPoint.y))[0],line={a:{...candidate},b:{...labelPoint}},part=clip(line,labelPoint,width,height,rotation,gap).find(s=>Math.hypot(s.a.x-candidate.x,s.a.y-candidate.y)<1e-8);return part&&Math.hypot(part.a.x-part.b.x,part.a.y-part.b.y)>1e-8?part:null;}
 function curved(o,g,d,{width,height,rotation=0}){if(!d?.fit98||!['angular','arcLength'].includes(g?.kind))return g;const n=validate(d.fit98),s=d.overallScale||1,gap=(d.textGap??.625)*s,arrow=d.arrow==='none'?0:(d.arrowSize??2.5)*s,mid=g.startAngle+g.sweep/2,tangent=radians(mid+90),rel=radians(rotation)-tangent,projected=Math.abs(Math.cos(rel))*width+Math.abs(Math.sin(rel))*height,span=g.radius*Math.abs(radians(g.sweep)),result=decide(span,projected,arrow,gap,n),sign=Math.sign(g.sweep),tail=Math.min(80,Math.max(arrow*1.5,height*.6,gap)/g.radius*180/Math.PI);let labelPoint=g.labelPoint;
  if(result.textOutside&&!o.labelPoint){const angle=g.startAngle+g.sweep+sign*(tail+(gap+projected/2)/g.radius*180/Math.PI),r=Math.hypot(g.labelPoint.x-g.vertex.x,g.labelPoint.y-g.vertex.y);labelPoint=pointAt(g.vertex,r,angle);}
  const arcs=[];if(!result.textOutside||n.drawInside)arcs.push({type:'cadArc',center:{...g.vertex},radius:g.radius,startAngle:g.startAngle,sweep:g.sweep});if(result.arrowsOutside&&!result.arrowsSuppressed){arcs.push({type:'cadArc',center:{...g.vertex},radius:g.radius,startAngle:g.startAngle-sign*tail,sweep:sign*tail},{type:'cadArc',center:{...g.vertex},radius:g.radius,startAngle:g.startAngle+g.sweep,sweep:sign*tail});}
  if(o.angularPlacement98&&g.dimensionArcs?.length>1)arcs.push(...g.dimensionArcs.slice(1));const renderArcs=o.angularPlacement98?M.cadAngularPlacement.mergeArcs(arcs):arcs;const dimensionArcs=renderArcs.flatMap(a=>clipArc(a,labelPoint,width,height,rotation,gap)),arrowMarkers=result.arrowsSuppressed?[]:[[g.start,pointAt(g.vertex,g.radius,g.startAngle+sign*(result.arrowsOutside?-.1:.1))],[g.end,pointAt(g.vertex,g.radius,g.startAngle+g.sweep+sign*(result.arrowsOutside?.1:-.1))]],extensions=g.extensions||g.segments.slice(0,2),leaders=g.kind==='arcLength'&&g.leader?[g.leader]:[],segments=[...extensions];
  const manualLeader=o.angularPlacement98&&o.labelPoint&&n.textMovement===1?angularLeader(g,labelPoint,width,height,rotation,gap):null;
  for(const arc of dimensionArcs){const count=Math.max(2,Math.ceil(Math.abs(arc.sweep)/10));for(let i=0;i<count;i++)segments.push({a:pointAt(arc.center,arc.radius,arc.startAngle+arc.sweep*i/count),b:pointAt(arc.center,arc.radius,arc.startAngle+arc.sweep*(i+1)/count)});}segments.push(...leaders,...(manualLeader?[manualLeader]:[]));return{...g,labelPoint,dimensionArcs,arrowMarkers,extensions,segments,...(manualLeader?{manualLeader}:{}),fit98:{...result,rotation}};
 }
 function radial(o,g,d,{width,height,rotation=0}){if(!d?.fit98||!['radius','diameter'].includes(g?.kind))return g;const n=validate(d.fit98),s=d.overallScale||1,gap=(d.textGap??.625)*s,arrow=d.arrow==='none'?0:(d.arrowSize??2.5)*s,L=g.kind==='diameter'?2*g.radius:g.radius,dx=g.edge.x-g.center.x,dy=g.edge.y-g.center.y,u={x:dx/g.radius,y:dy/g.radius},start=g.kind==='diameter'?pointAt(g.center,g.radius,Math.atan2(dy,dx)*180/Math.PI+180):g.center,rel=radians(rotation)-Math.atan2(u.y,u.x),projected=Math.abs(Math.cos(rel))*width+Math.abs(Math.sin(rel))*height,result=decide(L,projected,arrow,gap,n),tail=Math.max(arrow*1.5,height*.6,gap);let labelPoint=g.labelPoint;
  result.textOutside=n.keepTextInside||result.textOutside||Math.hypot(labelPoint.x-g.center.x,labelPoint.y-g.center.y)>g.radius+1e-9;result.arrowsOutside=result.textOutside;result.arrowsSuppressed=false;
  if(result.textOutside&&(!n.manualText||n.keepTextInside)&&!o.radialDirection105){const t=Math.max(g.radius+tail+gap+projected/2,Math.hypot(labelPoint.x-g.center.x,labelPoint.y-g.center.y));labelPoint=at(g.center,u,t);}
  const end=(labelPoint.x-start.x)*u.x+(labelPoint.y-start.y)*u.y,segments=[];if(!result.textOutside||n.drawInside)segments.push({a:start,b:g.edge});if(result.textOutside){const t=Math.max(L+tail,end-projected/2-gap);segments.push({a:g.edge,b:at(start,u,t)});if(g.kind==='diameter')segments.push({a:at(start,u,-tail),b:start});}const clipped=segments.flatMap(q=>clip(q,labelPoint,width,height,rotation,gap)),arrowMarkers=[[g.edge,at(g.edge,u,result.arrowsOutside?1:-1)]];if(g.kind==='diameter')arrowMarkers.push([start,at(start,u,result.arrowsOutside?-1:1)]);const leader=o.radialDirection105&&!o.radialDirection105.home&&n.textMovement===1?clip({a:g.edge,b:labelPoint},labelPoint,width,height,rotation,gap).find(e=>Math.hypot(e.a.x-g.edge.x,e.a.y-g.edge.y)<1e-8&&Math.hypot(e.a.x-e.b.x,e.a.y-e.b.y)>1e-8):null;return{...g,labelPoint,segments:[...clipped,...(leader?[leader]:[])],arrowMarkers,...(leader?{manualLeader:leader}:{}),fit98:{...result,rotation}};
 }
 function geometry(o,g,d,metrics){return ['aligned','linear'].includes(g?.kind)?linear(o,g,d,metrics):['angular','arcLength'].includes(g?.kind)?curved(o,g,d,metrics):radial(o,g,d,metrics);}
 const switchVariable=id=>bools.includes(variables[id]);
 M.cadDimensionFit=Object.freeze({capability,keys,defaults,validate,merge,required,dxfPairs,fromDxf,decide,clip,clipArc,linear,curved,radial,geometry,variables,setting,variableValue,switchVariable});
})();

/* Shared 2D continuation/baseline definitions. Never migrate saved dimensions. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},capability='cad.dimension.chain-settings.v1',clone=o=>JSON.parse(JSON.stringify(o)),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),kinds=['aligned','linear','angular','ordinate'];
 function validateSpacing(v){if(!Number.isFinite(v)||v<0||v>1e7)throw Error('invalid-dimension-baseline-spacing');return v;}
 function required(objects=[],styles=[],settings={}){return settings.cadDimdli98!=null||styles.some(s=>s.baselineSpacing98!=null)||objects.some(o=>o.styleOverrides?.baselineSpacing98!=null);}
 function eligible(o){return o?.type==='cadDimension'&&kinds.includes(o.kind||'aligned')&&Boolean(M.cadAnnotation2.geometry(o));}
 function originSlot(o,kind,pick=null){if(o.kind==='ordinate')return'feature';const slots=o.kind==='angular'?['ray1','ray2']:['p1','p2'],fallback=slots[kind==='continue'?1:0];if(!pick)return fallback;const g=M.cadAnnotation2.geometry(o),line=(slot,i)=>o.kind==='angular'?{a:o.vertex,b:i?g.end:g.start}:{a:o[slot],b:i?g.d2:g.d1},distance=e=>{const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((pick.x-e.a.x)*dx+(pick.y-e.a.y)*dy)/L)):0;return Math.hypot(pick.x-e.a.x-dx*t,pick.y-e.a.y-dy*t);};return distance(line(slots[0],0))<=distance(line(slots[1],1))?slots[0]:slots[1];}
 function pointBase(base,kind,slot){if(!base)return undefined;if(base.kind==='ordinate')return base.feature;if(base.kind==='angular')return base.vertex;return base[slot||originSlot(base,kind)];}
 function parallelOffset(base,p,slot,step){
  const origin=base[slot],offset=base.offset+step;
  if(base.kind==='linear'){
   const angle=base.dimensionAngle*Math.PI/180;
   // Rebase the signed perpendicular distance to the same dimension line.
   return offset-Math.sin(angle)*(base.p1.x-origin.x)+Math.cos(angle)*(base.p1.y-origin.y);
  }
  const dx=base.p2.x-base.p1.x,dy=base.p2.y-base.p1.y,rx=p.x-origin.x,ry=p.y-origin.y;
  const collinear=Math.abs(dx*ry-dy*rx)<=1e-10*Math.hypot(dx,dy)*Math.hypot(rx,ry);
  return collinear&&dx*rx+dy*ry<0?-offset:offset;
 }
 function build(base,p,{kind='continue',index=1,spacing=250,slot=originSlot(base,kind),inherit=true,currentStyle=null,currentLayer='0',baseAnchors={},anchor=null}={}){if(!eligible(base)||!finite(p)||!['continue','baseline'].includes(kind)||!Number.isInteger(index)||index<1)return null;validateSpacing(spacing);const layer=inherit?(base.cadLayer||'0'):currentLayer,style=inherit?{styleName:base.styleName,...(base.styleOverrides?{styleOverrides:clone(base.styleOverrides)}:{})}:{styleName:currentStyle||undefined},out={kind:base.kind||'aligned',cadLayer:layer,...style,chainKind:kind==='continue'?'continuous':'baseline',chainSourceId:base.id},anchors={},copyAnchor=(to,from)=>{if(baseAnchors[from])anchors[to]=clone(baseAnchors[from]);};
  if(out.kind==='ordinate'){Object.assign(out,{datum:{...base.datum},feature:{...p},leaderEnd:{...base.leaderEnd},ordinateAxis:base.ordinateAxis,ordinateAngle:base.ordinateAngle,...(base.textAngle!=null?{textAngle:base.textAngle}:{})});if(anchor)anchors.feature=clone(anchor);}
  else if(out.kind==='angular'){const g=M.cadAnnotation2.geometry(base),tag=base.angularPlacement98,ray=tag?g[slot]:base[slot];if(!['ray1','ray2'].includes(slot)||!finite(ray)||Math.hypot(p.x-base.vertex.x,p.y-base.vertex.y)<1e-8||Math.hypot(ray.x-base.vertex.x,ray.y-base.vertex.y)<1e-8)return null;Object.assign(out,{vertex:{...base.vertex},ray1:{...ray},ray2:{...p},radius:g.radius+(kind==='baseline'?spacing*index:0)});if(tag){const cross=(ray.x-base.vertex.x)*(p.y-base.vertex.y)-(ray.y-base.vertex.y)*(p.x-base.vertex.x);out.angularPlacement98={version:1,method:'points',clockwise:cross<0,flip1:false,flip2:false};}if(tag&&baseAnchors.angularSource){anchors.vertex=M.cadAngularSource.pointAnchor(baseAnchors.angularSource,'vertex');if(baseAnchors.angularSource.method==='circle'&&slot==='ray2')copyAnchor('ray1','ray2');else anchors.ray1=M.cadAngularSource.pointAnchor(baseAnchors.angularSource,slot,Boolean(tag[slot==='ray1'?'flip1':'flip2']));}else{copyAnchor('vertex','vertex');copyAnchor('ray1',slot);}if(anchor)anchors.ray2=clone(anchor);}
  else{Object.assign(out,{p1:{...base[slot]},p2:{...p},offset:parallelOffset(base,p,slot,kind==='baseline'?(base.offset<0?-1:1)*spacing*index:0),...(out.kind==='linear'?{dimensionAngle:base.dimensionAngle}:{}),...(base.oblique104?{oblique104:clone(base.oblique104)}:{})});copyAnchor('p1',slot);if(anchor)anchors.p2=clone(anchor);}
  const relation=M.cadDimensionPartial.relation(out,anchors);if(relation)out.association=relation;return M.cadAnnotation2.geometry(out)?.segments?.length?out:null;
 }
 M.cadDimensionChains=Object.freeze({capability,kinds,validateSpacing,required,eligible,originSlot,pointBase,build});
})();

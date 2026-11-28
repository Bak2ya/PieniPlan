/* Nonassociative HATCH boundary editing reuses canonical leaf grip/vertex algebra. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},copy=o=>JSON.parse(JSON.stringify(o)),associated=o=>Boolean(o.sourceBoundaryIds?.length||o.boundarySourceGroups95?.length||o.sourceBoundaryId),matrix=o=>o.boundaryTransform||M.cadBlocks.matrix();
 function boundaries(o){if(M.cadHatchCurves.is(o))return o.boundaryCurves;return(o.loops?.length?o.loops:[o.points||[]]).map((ps,i)=>({id:o.id+'/legacy-boundary'+i,type:'cadPolyline',closed:true,vertices:ps.map((p,j)=>({id:o.id+'/legacy-v'+i+'-'+j,...p,outgoing:{id:o.id+'/legacy-e'+i+'-'+j,bulge:0}}))}));}
 function handles(o){if(o.type!=='cadHatch'||associated(o))return[];const m=matrix(o),out=[];for(const[index,boundary]of boundaries(o).entries()){for(const h of (boundary.type==='cadBoundaryLoop'?M.cadHatchLoopGrips?.handles(boundary)||[]:M.cadGrips.handles(boundary)))out.push({...h,objectId:o.id,key:'boundary:'+index+':'+h.key,kind:'hatchBoundary',point:M.cadBlocks.point(m,h.point),boundaryIndex:index,nestedKey:h.key});if(out.length>50000)return out;}return out;}
 function publish(o,next){let q=copy(o);const ids=bs=>bs.flatMap(b=>(b.vertices||[]).flatMap(v=>[v.id,v.outgoing?.id].filter(Boolean))),old=new Set(ids(boundaries(o))),used=new Set([...old,...ids(next)]);let seq=0;const fresh=kind=>{let id;do{id=o.id+'/boundary-'+kind+'-'+seq++;}while(used.has(id));used.add(id);return id;};for(const b of next)for(const v of b.vertices||[]){if(/^__vertexedit_new_/.test(v.id)&&!old.has(v.id))v.id=fresh('vertex');if(v.outgoing&&/^__vertexedit_new_/.test(v.outgoing.id)&&!old.has(v.outgoing.id))v.outgoing.id=fresh('edge');}if(M.cadHatchCurves.is(o)){q.boundaryCurves=next;M.cadHatchCurves.validate(q);M.cadHatchCurves.validateLoopPairs(next);}else{if(next.some(b=>b.curveFit||b.vertices.some(v=>Math.abs(v.outgoing?.bulge||0)>1e-12))){q.boundaryCurves=next.map(M.cadHatchCurves.snapshot);delete q.points;delete q.loops;M.cadHatchCurves.validate(q);}else{const loops=next.map(b=>b.vertices.map(v=>({x:v.x,y:v.y})));if(o.loops?.length)q.loops=loops;q.points=loops[0];}}return q;}
 function stretch(o,hot,delta){
  if(associated(o)||hot.some(h=>h.kind!=='hatchBoundary'))return null;
  const next=copy(boundaries(o));
  try{
   const inverse=M.cadBlocks.inverse(matrix(o));
   const localDelta={x:inverse.a*delta.x+inverse.c*delta.y,y:inverse.b*delta.x+inverse.d*delta.y};
   for(const index of new Set(hot.map(h=>h.boundaryIndex))){
    const boundary=next[index];
    if(!boundary)return null;
    const keys=new Set(hot.filter(h=>h.boundaryIndex===index).map(h=>h.nestedKey));
    const mixed=boundary.type==='cadBoundaryLoop';
    const handles=mixed?M.cadHatchLoopGrips.handles(boundary):M.cadGrips.handles(boundary);
    const leafHot=handles.filter(h=>keys.has(h.key));
    if(leafHot.length!==keys.size)return null;
    const base=leafHot[0].point,target={x:base.x+localDelta.x,y:base.y+localDelta.y};
    const edited=mixed?M.cadHatchLoopGrips.stretch(boundary,leafHot,localDelta,target):
      M.cadGrips.plan([boundary],leafHot,{base,target})?.after[0];
    if(!edited)return null;
    next[index]=edited;
   }
   return publish(o,next);
  }catch{return null;}
 }
 function action(o,h,action,target=null){if(associated(o)||h.kind!=='hatchBoundary')return null;const next=copy(boundaries(o)),b=next[h.boundaryIndex];if(b?.type==='cadBoundaryLoop'){const p=target&&M.cadBlocks.point(M.cadBlocks.inverse(matrix(o)),target),q=M.cadHatchLoopGrips.action(b,h.nestedKey,action,p);if(!q)return null;next[h.boundaryIndex]=q;try{return{before:[o],after:[publish(o,next)]};}catch{return null;}}if(!M.cadPolyline.is(b))return null;const original=M.cadGrips.handles(b).find(q=>q.key===h.nestedKey);if(!original)return null;const index=original.indices?.[0],p=target&&M.cadBlocks.point(M.cadBlocks.inverse(matrix(o)),target);let plan=null;
  if(action==='hatchRemove'&&original.kind==='vertex')plan=M.cadPolyline.deleteVertex(b,index);
  else if(action==='hatchAdd'&&p)plan=M.cadPolyline.insertVertex(b,index,p,{reshape:true});
  else if(action==='hatchLine')plan=M.cadPolyline.segment(b,index,0);
  else if(action==='hatchArc'&&p&&!b.curveFit){const j=(index+1)%b.vertices.length,g=M.cadCreation.arc3(b.vertices[index],b.vertices[j],p);if(g)plan=M.cadPolyline.segment(b,index,Math.tan(g.sweep*Math.PI/720));}
  if(!plan)return null;next[h.boundaryIndex]=plan.after[0];try{return{before:[o],after:[publish(o,next)]};}catch{return null;}
 }
 function actions(o,h){if(associated(o)||h.kind!=='hatchBoundary')return[];const b=boundaries(o)[h.boundaryIndex];if(b?.type==='cadBoundaryLoop')return M.cadHatchLoopGrips.actions(b,h.nestedKey);if(!M.cadPolyline.is(b))return[];const leaf=M.cadGrips.handles(b).find(q=>q.key===h.nestedKey);if(!leaf)return[];if(leaf.kind==='vertex')return['hatchAdd',...(b.vertices.length>(b.curveFit?.kind==='spline'?b.curveFit.degree+1:2)?['hatchRemove']:[])];return b.curveFit?[]:['hatchAdd',leaf.kind==='bulge'?'hatchLine':'hatchArc'];}
 M.cadHatchGrips=Object.freeze({associated,boundaries,handles,stretch,action,actions});
})();

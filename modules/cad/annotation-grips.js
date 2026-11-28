/* Detached grip plans for the existing 2D annotation owners. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=o=>JSON.parse(JSON.stringify(o)),move=(p,d)=>({x:p.x+d.x,y:p.y+d.y}),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 function handles(o){const out=[],add=(key,point,kind)=>{if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))out.push({objectId:o.id,key,point:{...point},kind,indices:[]});};
  if(o.type==='cadDimension'){const g=M.cadDimensionStyles?.geometry(o)||M.cadAnnotation2.geometry(o);if(!g)return out;for(const key of ['feature','p1','p2','vertex','ray1','ray2'])if(o[key])add(key,o[key],'dimensionAnchor');if(o.kind==='joggedRadius'){add('centerOverride',o.centerOverride,'dimensionCenter');add('jogPoint',g.jogPoint,'dimensionLine');add('chordPoint',g.edge,'dimensionRadius');add('labelPoint',g.labelPoint,'dimensionLabel');}else if(o.kind==='arcLength'){add('center',o.center,'dimensionCenter');add('arcPoint',o.arcPoint,'arcDimensionLocation');add('arcSourceStart',g.sourceStart,'arcDimensionStart');add('arcSourceEnd',g.sourceEnd,'arcDimensionEnd');}else if(o.kind==='ordinate'){add('datum',o.datum,'dimensionDatum');add('leaderEnd',o.leaderEnd,'dimensionLabel');}else if(g.d1){add('dimLine1',g.d1,'dimensionLine');add('dimLine2',g.d2,'dimensionLine');add('dimText',g.labelPoint,'dimensionText');}else if(['radius','diameter'].includes(o.kind)){add('center',o.center,'dimensionCenter');add('radial',g.edge,'dimensionRadius');add('labelPoint',g.labelPoint,'dimensionLabel');}else if(o.kind==='angular'){add('angularRadius',M.cadAnnotation2.pointAt(o.vertex,g.radius,g.startAngle+g.sweep/2),'dimensionRadius');add('labelPoint',g.labelPoint,'dimensionLabel');}}
  else if(o.type==='cadLeader')for(const[i,p]of(o.points||[]).entries())add('leader:'+i,p,'leaderVertex');
  else if(o.type==='cadText'&&editableTextWidth(o)){const a=(o.rotation||0)*Math.PI/180;add('textWidth',{x:o.point.x+o.width*Math.cos(a),y:o.point.y+o.width*Math.sin(a)},'textWidth');}
  else if(o.type==='cadHatch'){const b=M.cadHatchCurves?.is(o)?M.cadHatchCurves.bounds(o):o.points?.length?{minx:Math.min(...o.points.map(p=>p.x)),miny:Math.min(...o.points.map(p=>p.y)),maxx:Math.max(...o.points.map(p=>p.x)),maxy:Math.max(...o.points.map(p=>p.y))}:null;if(b)add('hatchControl',mid({x:b.minx,y:b.miny},{x:b.maxx,y:b.maxy}),'move');}
  return out.concat(o.type==='cadHatch'?M.cadHatchGrips?.handles(o)||[]:[]);
 }
 function editableTextWidth(o){return o.mtext&&o.width>0&&!o.affine&&!o.planRole&&!M.cadTextStyles?.nativeColumns(o);}
 function stretch(o,hot,delta,target){if(o.type==='cadDimension'&&o.kind==='joggedRadius')return M.cadJoggedRadius.stretch(o,hot,delta);if(o.type==='cadDimension'&&['radius','diameter','angular'].includes(o.kind)&&hot.length===1&&hot[0].key==='labelPoint'&&M.cadDimensionTextEdit?.locationEligible(o)){try{return M.cadDimensionTextEdit.locate(o,move(M.cadDimensionStyles.geometry(o).labelPoint,delta));}catch{return null;}}if(o.type==='cadHatch')return M.cadHatchGrips?.stretch(o,hot,delta)||null;const q=clone(o);if(o.type==='cadLeader'){for(const h of hot){const i=Number(h.key.split(':')[1]);if(!q.points[i])return null;q.points[i]=move(q.points[i],delta);}return q.points.every((p,i)=>!i||Math.hypot(p.x-q.points[i-1].x,p.y-q.points[i-1].y)>1e-8)?q:null;}
  if(o.type==='cadText'&&hot.length===1&&hot[0].kind==='textWidth'){if(!editableTextWidth(o))return null;const a=(o.rotation||0)*Math.PI/180;q.width=(target.x-o.point.x)*Math.cos(a)+(target.y-o.point.y)*Math.sin(a);return q.width>1e-8?q:null;}
  if(o.type!=='cadDimension')return null;
  if(o.kind==='arcLength')return M.cadArcLength.stretch(o,hot,delta,target);
  const g=M.cadAnnotation2.geometry(q);if(!g)return null;
  const lineGrips=new Set();for(const h of hot){const gripTarget=hot.length===1?target:move(h.point,delta);if(h.kind==='dimensionAnchor'){if(!q[h.key])return null;q[h.key]=move(q[h.key],delta);}else if(h.kind==='dimensionLine'||h.kind==='dimensionText'){if(!['linear','aligned'].includes(q.kind||'aligned'))return null;if(h.kind==='dimensionText'&&q.dimText96){q.dimText96.point=move(q.dimText96.point,delta);continue;}lineGrips.add(h.key);}else if(h.kind==='dimensionDatum')q.datum=move(q.datum,delta);else if(h.kind==='dimensionLabel'){if(q.kind==='ordinate')q.leaderEnd=move(q.leaderEnd,delta);else q.labelPoint=move(q.labelPoint||g.labelPoint,delta);}else if(h.kind==='dimensionCenter'){q.center=move(q.center,delta);}else if(h.kind==='dimensionRadius'){q.radius=Math.hypot(gripTarget.x-(q.center||q.vertex).x,gripTarget.y-(q.center||q.vertex).y);if(q.radius<1e-8)return null;}else return null;}
  if(lineGrips.size){
   const angle=q.kind==='linear'?q.dimensionAngle*Math.PI/180:Math.atan2(q.p2.y-q.p1.y,q.p2.x-q.p1.x);
   const normalDistance=p=>-Math.sin(angle)*p.x+Math.cos(angle)*p.y;
   if(hot.some(h=>h.kind==='dimensionAnchor')){
    const first=lineGrips.has('dimLine1'),second=lineGrips.has('dimLine2');
    const reference=first===second?mid(g.d1,g.d2):first?g.d1:g.d2;
    // Locate the displaced line after all its definition points have moved.
    q.offset=normalDistance({x:reference.x+delta.x-q.p1.x,y:reference.y+delta.y-q.p1.y});
   }else q.offset+=normalDistance(delta);
  }
  const geometry=M.cadAnnotation2.geometry(q);if(!geometry?.segments?.length)return null;q.segments=geometry.segments;delete q.dxfPresentation;return q;
 }
 M.cadAnnotationGrips=Object.freeze({handles,stretch});
})();

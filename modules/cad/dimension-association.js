/* PPRJ geometry relations and bounded, ownership-checked native DIMASSOC exchange. */
(() => {
  'use strict';
  const root = globalThis.PieniPlanModules = globalThis.PieniPlanModules || {}, capability = 'cad.dimension.association.v1';
  const pointCapability='cad.dimension.point-source.v1',pointKeys=['point','insertion'];
  const pointSourcesRequired=(objects,archive=null)=>archive?.dimensionAssociations104?.pointSources===true||objects.some(o=>Object.values({...o.association?.anchors,...o.association?.lost}).some(a=>a.kind==='point'&&pointKeys.includes(a.key)));
  const clone = o => JSON.parse(JSON.stringify(o)), distance = (a, b) => a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;
  function validate(o) {
    if(root.cadAngularAssociation?.grouped(o))return root.cadAngularAssociation.validate(o);
    const r = o.association; if (!r) return;
    const slots = ['jogged','arc','feature','p1', 'p2', 'vertex', 'ray1', 'ray2', 'radial'];if(r.version===2){if(o.type!=='cadDimension'||!root.cadDimensionPartial)throw Error('invalid-partial-dimension-association');root.cadDimensionPartial.validate(o);}
    if (r.version!==2&&(o.type !== 'cadDimension' || r.version !== 1 || !['current', 'detached'].includes(r.status) || Object.keys(r).some(k => !['version', 'status', 'anchors'].includes(k)) || !r.anchors || typeof r.anchors !== 'object' || Array.isArray(r.anchors) || !Object.keys(r.anchors).length)) throw Error('invalid-dimension-association');
    for (const [slot, a] of Object.entries({...r.anchors,...(r.version===2?r.lost:{})})) {
      if (slot==='arc'&&o.kind!=='arcLength'||slot==='feature'&&o.kind!=='ordinate'||!slots.includes(slot) || !a || typeof a.sourceId !== 'string' || !a.sourceId || a.sourceId === o.id || (slot === 'radial') !== (a.kind === 'radial') || slot === 'radial' && !['radius', 'diameter'].includes(o.kind) || ['p1', 'p2'].includes(slot) && !['linear', 'aligned'].includes(o.kind || 'aligned') || ['vertex', 'ray1', 'ray2'].includes(slot) && o.kind !== 'angular') throw Error('invalid-dimension-anchor');
      if(root.cadRadialPlacement?.extended(a)){if(r.version!==2||!o.radialOptions99||slot!=='radial')throw Error('invalid-radial-source-owner');root.cadRadialPlacement.validateOwner(o);root.cadRadialPlacement.validateAnchor(a);continue;}if(slot==='jogged'){if(r.version!==2||o.kind!=='joggedRadius'||!root.cadJoggedRadius)throw Error('invalid-jogged-anchor');root.cadJoggedRadius.validateAnchor(a);continue;}if(slot==='arc'){if(!root.cadArcLength||a.kind!=='arc96')throw Error('invalid-arc-dimension-anchor');root.cadArcLength.validateAnchor(a);continue;}if(a.kind==='geometry96'){if(!root.cadDimensionReferences)throw Error('unsupported-dimension-subedge');root.cadDimensionReferences.validate(a);continue;}
      if(a.kind==='angularPoint99'){if(r.version!==2||o.kind!=='angular'||o.angularPlacement98?.method!=='points')throw Error('invalid-angular-point-owner');root.cadAngularSource.validatePoint(a);if(root.cadAngularSource.pointDependencies(a).includes(o.id))throw Error('invalid-angular-point-self-reference');continue;}
      if(!['vertex','point','radial'].includes(a.kind)||Object.keys(a).some(k=>!['sourceId','kind','vertexId','key'].includes(k))||a.kind==='vertex'&&(typeof a.vertexId!=='string'||!a.vertexId)||a.kind==='point'&&!['a','b','start','end','center','midpoint',...pointKeys].includes(a.key))throw Error('invalid-dimension-anchor');
    }
  }

  function resolve(anchor, byId) {
    if(root.cadRadialPlacement?.extended(anchor))return root.cadRadialPlacement.resolve(anchor,byId);
    if(anchor.kind==='angularPoint99')return root.cadAngularSource.pointValue(anchor,byId);
    if(anchor.kind==='angular98')return root.cadAngularSource.value(anchor,byId);
    if(anchor.kind==='jogged98')return root.cadJoggedRadius?.resolve(anchor,byId)||null;
    if(anchor.kind==='arc96')return root.cadArcLength?.resolve(anchor,byId)||null;
    if(anchor.kind==='geometry96')return root.cadDimensionReferences?.resolve(anchor,byId)||null;
    const o = byId(anchor.sourceId); if (!o || o.readonly || o.floorId || o.planRole || !['cadLine', 'cadArc', 'cadCircle', 'cadEllipse', 'cadPolyline','cadPoint','cadInsert'].includes(o.type)) return null;
    if (anchor.kind === 'radial') return ['cadCircle', 'cadArc'].includes(o.type) ? { center: { ...o.center }, radius: o.radius } : null;
    if (anchor.kind === 'vertex') { if (!root.cadPolyline.is(o)) return null; const v = o.vertices.find(v => v.id === anchor.vertexId); if (!v || o.curveFit && (o.closed || v !== o.vertices[0] && v !== o.vertices.at(-1))) return null; return { point: { x: v.x, y: v.y } }; }
    const key = anchor.key;
    if(key==='point')return o.type==='cadPoint'&&Number.isFinite(o.point?.x)&&Number.isFinite(o.point?.y)?{point:{...o.point}}:null;
    if(key==='insertion')return o.type==='cadInsert'&&root.cadBlocks.matrixValid(o.matrix)?{point:{x:o.matrix.tx,y:o.matrix.ty}}:null;
    if (key === 'center') return o.center ? { point: { ...o.center } } : null;
    if (o.type === 'cadLine') return { point: key === 'midpoint' ? { x: (o.a.x + o.b.x) / 2, y: (o.a.y + o.b.y) / 2 } : key === 'a' || key === 'b' ? { ...o[key] } : null };
    if (o.type === 'cadArc' && ['start', 'end', 'midpoint'].includes(key)) return { point: root.geometryQuery.pointAt(o, o.startAngle + o.sweep * (key === 'start' ? 0 : key === 'end' ? 1 : .5)) };
    if (root.cadEllipse.is(o) && !root.cadEllipse.full(o) && ['start', 'end'].includes(key)) return { point: root.cadEllipse.at(o, key === 'start' ? 0 : 1) };
    return null;
  }
  function capture(point, snap, byId) {
    if (!snap?.objectId) return null;
    const o = byId(snap.objectId); if (!o || o.floorId || o.planRole || o.readonly) return null;
    if(snap.kind==='node'&&o.type==='cadPoint'||snap.kind==='insertion'&&o.type==='cadInsert'){
      if(snap.subentityId&&snap.subentityId!==o.id)return null;
      const a={sourceId:o.id,kind:'point',key:o.type==='cadPoint'?'point':'insertion'};
      return distance(resolve(a,byId)?.point,point)<1e-6?a:null;
    }
    const anchors = [];
    if(['endpoint','midpoint','center'].includes(snap.kind)){
      if (root.cadPolyline.is(o)) {if(snap.kind==='endpoint')for(const v of o.vertices)if(!snap.vertexId||v.id===snap.vertexId)anchors.push({sourceId:o.id,kind:'vertex',vertexId:v.id});}
      else for (const key of ['a', 'b', 'start', 'end', 'center', 'midpoint']) anchors.push({ sourceId: o.id, kind: 'point', key });
      const legacy=anchors.find(a => distance(resolve(a, byId)?.point, point) < 1e-6);if(legacy)return legacy;
    }
    return root.cadDimensionReferences?.capture(point,snap,byId)||null;
  }

  function detached(o) {if(o.association?.version===2)return root.cadDimensionPartial.release(o,Object.keys(o.association.anchors));return o.association ? { ...o, association: { ...clone(o.association), status: 'detached' } } : o; }
  function circleWitnessMatches(o,source) {
    return distance(source.center,o.center)<1e-6&&Math.abs(source.radius-o.radius)<1e-6;
  }
  function witnessMatches(o,slot,value) {
    if(!value)return false;
    if(slot==='angularSource')return Object.entries(value).every(([field,p])=>distance(p,o[field])<1e-6);
    if(!['radial','arc','jogged'].includes(slot))return distance(value.point,o[slot])<1e-6;
    const source=slot==='arc'?value.arc:value;
    if(!circleWitnessMatches(o,source))return false;
    const span=slot==='arc'?source:source.sourceArc;
    const owner=slot==='arc'?o:slot==='jogged'?o.sourceArc:o.radialOptions99?.sourceArc;
    if(!span)return slot!=='jogged'||!owner;
    if(!owner)return false;
    const angle=((owner.startAngle-span.startAngle)%360+540)%360-180;
    return Math.abs(angle)<1e-7&&Math.abs(owner.sweep-span.sweep)<1e-7;
  }
  function scaledArcDependents(objects,before,after,matrix,allowed){
    const T=root.cadTransformOperations;
    if(!T.validMatrix(matrix)||Math.abs(T.scaleOf(matrix)-1)<=1e-10)return [];
    const original=new Map(before.map(o=>[o.id,o])),transformed=new Map(after.map(o=>[o.id,o]));
    const edits=[];
    for(const [index,dimension] of objects.entries()){
      const anchor=dimension.association?.anchors.arc;
      if(dimension.kind!=='arcLength'||dimension.association?.version!==2||!anchor||
          !original.has(anchor.sourceId)||original.has(dimension.id)||!allowed(dimension))continue;
      if(!witnessMatches(dimension,'arc',resolve(anchor,id=>original.get(id))))continue;
      const later=T.transform(dimension,matrix);
      if(later&&witnessMatches(later,'arc',resolve(anchor,id=>transformed.get(id))))
        edits.push({before:dimension,after:later,index});
    }
    return edits;
  }
  function copiedReference(a,{before,after}) {
    const P=root.cadPolyline,anchor={...a,sourceId:after.id};
    const vertex=id=>after.vertices?.[before.vertices?.findIndex(v=>v.id===id)]?.id;
    if(a.kind==='vertex'){
      anchor.vertexId=vertex(a.vertexId);
      if(!anchor.vertexId)return null;
    }
    if(a.edgeId){
      if(!P.is(before)||!P.is(after))return null;
      const index=P.get(before).edges.findIndex(e=>e.edgeId===a.edgeId),edge=P.get(after).edges[index];
      if(!edge)return null;
      anchor.edgeId=edge.edgeId;
      if(a.topology){
        anchor.topology=root.cadDimensionReferences.topology(after);
        if(!anchor.topology)return null;
      }
      if(a.direction){
        anchor.direction=a.direction.map(vertex);
        if(anchor.direction.some(id=>!id))return null;
      }
    }
    return anchor;
  }
  function copiedAngular(a,slot,copy,sourceCopy) {
    const S=root.cadAngularSource,group=a.kind==='angular98'?a:a.source,owners=new Map();
    const remap=ref=>{
      const pair=sourceCopy(ref.sourceId);
      if(!pair)return null;
      owners.set(pair.after.id,pair.after);
      return copiedReference(ref,pair);
    };
    const first=remap(group.first),second=group.second&&remap(group.second);
    if(!first||group.second&&!second)return null;
    const byId=id=>owners.get(id);
    let next={...group,first,...(second?{second}:{}),sourceId:first.sourceId};
    if(group.method==='circle'&&(a.kind==='angular98'||a.field==='ray1')){
      const point=copy[slot==='angularSource'?'ray1':slot],center=byId(first.sourceId).center;
      if(!point||!center)return null;
      const ray1=a.opposite?{x:2*center.x-point.x,y:2*center.y-point.y}:point;
      next=S.explicitCircle(next,{ray1},byId);
      if(!next)return null;
    }
    return {anchor:a.kind==='angular98'?next:{...a,sourceId:next.sourceId,source:next},byId};
  }
  function restoreCopied(original,copy,sourceCopy) {
    const r=original?.association;
    if(!r||r.status==='detached')return copy;
    const angular=root.cadAngularAssociation,grouped=angular?.grouped(copy),anchors={};
    const beforeById=id=>sourceCopy(id)?.before;
    for(const [slot,a] of Object.entries(r.anchors)){
      if(!witnessMatches(original,slot,resolve(a,beforeById)))continue;
      let anchor,byId;
      if(a.kind==='angular98'||a.kind==='angularPoint99'){
        const mapped=copiedAngular(a,slot,copy,sourceCopy);
        if(!mapped)continue;
        ({anchor,byId}=mapped);
      }else{
        const pair=sourceCopy(a.sourceId);
        if(!pair)continue;
        anchor=copiedReference(a,pair);
        if(!anchor)continue;
        byId=id=>id===pair.after.id?pair.after:null;
        if(a.kind==='geometry96'&&['quadrant','parameter'].includes(a.feature)
            &&!witnessMatches(copy,slot,resolve(anchor,byId))){
          const {sourceId,edgeId}=anchor,point=copy[slot],snap={objectId:sourceId,edgeId};
          const references=root.cadDimensionReferences;
          // World quadrants and circle parameters may rotate even when the circle itself is unchanged.
          anchor=(a.feature==='quadrant'&&references.capture(point,{...snap,kind:'quadrant'},byId))
            ||references.capture(point,{...snap,kind:'nearest'},byId);
        }
      }
      if(!anchor||!witnessMatches(copy,slot,resolve(anchor,byId)))continue;
      anchors[slot]=anchor;
    }
    const slots=Object.keys(anchors);
    if(!slots.length)return copy;
    if(r.version===1)return slots.length===Object.keys(r.anchors).length?{...copy,association:{...r,anchors}}:copy;
    const lost={...copy.association?.lost};
    for(const slot of slots)delete lost[slot];
    const association=grouped?angular.relation(copy,anchors,lost):root.cadDimensionPartial.relation(copy,anchors,lost);
    return {...copy,association};
  }
  function regenerate(o, byId) {
    if(o.association?.version===2)return root.cadDimensionPartial.regenerate(o,byId);
    if (o.association?.status !== 'current') return o;
    let q = clone(o);
    for (const [slot, anchor] of Object.entries(o.association.anchors)) {
      const value = resolve(anchor, byId); if (!value || slot !== 'radial' && slot!=='arc' && !value.point) return detached(o);
      if(slot==='arc')Object.assign(q,root.cadArcLength.sourceUpdate(q,value.arc));else if (slot === 'radial') Object.assign(q,q.radialOptions99?root.cadRadialPlacement.merge(q,value):value); else q[slot] = value.point;
    }
    const g = root.cadAnnotation2.geometry(q); if (!g?.segments?.length) return detached(o);
    q.segments = g.segments; if (JSON.stringify(q) === JSON.stringify(o)) return o;
    delete q.dxfPresentation; return q;
  }
  function retainArcGrip(before,after,byId){
    const previous=before.association?.anchors?.arc;
    if(previous?.kind!=='arc96'||before.association.status!=='current'||
      (before.startAngle===after.startAngle&&before.sweep===after.sweep))return after;
    if(!witnessMatches(before,'arc',resolve(previous,byId)))return after;
    const A=root.cadArcLength;
    const anchor=previous.periodic?A.reassociationAnchor(byId(previous.sourceId),null,after):
      A.boundedAnchor(previous,after,byId);
    if(!anchor||!witnessMatches(after,'arc',resolve(anchor,byId)))return after;
    const association={...after.association,anchors:{...after.association.anchors,arc:anchor}};
    return regenerate({...after,association},byId);
  }
  function ellipseQuadrantDependents(objects, plan, {defer=()=>false}={}) {
    if (!plan?.matrix || plan.copy || !plan.before.some(root.cadEllipse.is)) return plan;
    const previous = new Map(objects.map(o => [o.id,o]));
    const edited = new Map(plan.after.map((o,index) => [o.id,{owner:o,index}]));
    const byId = id => edited.get(id)?.owner || previous.get(id);
    const before = plan.before.slice(), after = plan.after.slice();
    for (const original of objects) {
      const edit = edited.get(original.id), owner = edit?.owner || original;
      if (owner.type!=='cadDimension' || owner.association?.version!==2 ||
          root.cadAngularAssociation?.grouped(owner) || (!edit && defer(original))) continue;
      let updated = owner;
      for (const [slot,a] of Object.entries(owner.association.anchors)) {
        if (a.kind!=='geometry96' || a.feature!=='quadrant' ||
            !edited.has(a.sourceId) || !root.cadEllipse.is(previous.get(a.sourceId)) ||
            !root.cadEllipse.is(byId(a.sourceId))) continue;
        const witness = resolve(a,id=>previous.get(id));
        if (!witnessMatches(original,slot,witness)) continue;
        const target = root.cadTransformOperations.point(plan.matrix,witness.point);
        const snap = {objectId:a.sourceId,kind:'quadrant'};
        const refs = root.cadDimensionReferences;
        // An exact circle-shaped ellipse can acquire a different principal axis.
        // Keep its material point using its analytic parameter in that case.
        const moved = refs.capture(target,snap,byId) || refs.capture(target,{...snap,kind:'nearest'},byId);
        if (!moved) continue;
        if (updated===owner) updated = clone(owner);
        updated.association.anchors[slot] = moved;
      }
      if (updated===owner) continue;
      const result = regenerate(updated,byId);
      if (JSON.stringify(result)===JSON.stringify(owner)) continue;
      if (edit) after[edit.index] = result;
      else { before.push(original); after.push(result); }
    }
    if (after.every((owner,index) => owner===plan.after[index])) return plan;
    return {...plan,before,after,primaryCount:plan.primaryCount??plan.before.length};
  }
  function retainArcBoundarySpan(owner, oldSource, fragments, {splitEdgeId,merge,corner,cornerEdges,retypePointSource,preserveBoundaryPoints}) {
    const anchor=owner.association?.anchors?.arc;
    if(!anchor||owner.association.status!=='current')return null;
    const split=Boolean(splitEdgeId&&anchor.edgeId===splitEdgeId);
    const mergedEdge=merge&&[merge.removed,merge.retained].includes(anchor.edgeId)?merge.retained:null;
    const mixed=source=>retypePointSource&&root.cadJoin?.sameCircularEllipseSupport?.(oldSource,source);
    const A=root.cadArcLength;
    const closes=source=>retypePointSource&&A.circularArc(source,true);
    const ellipseEdit=(preserveBoundaryPoints||retypePointSource)&&root.cadEllipse.is(oldSource);
    const whole=anchor.from===0&&anchor.to===1&&!mergedEdge&&!fragments.some(source=>mixed(source)||closes(source));
    if(whole&&!fragments.some(root.cadPolyline.is))return null;
    const oldArc=A.resolve(anchor,()=>oldSource)?.arc;
    if(!witnessMatches(owner,'arc',oldArc&&{arc:oldArc}))return detached(owner);
    const cornerEdge=cornerEdges?cornerEdges.get(anchor.edgeId??null):anchor.edgeId;
    if(cornerEdges&&!cornerEdge)return detached(owner);
    if((!cornerEdges||cornerEdge===anchor.edgeId)&&fragments.some(source=>source.id===anchor.sourceId&&witnessMatches(owner,'arc',A.resolve(anchor,()=>source))))return owner;

    const oldEdges=anchor.edgeId?new Set(root.cadPolyline.get(oldSource).edges.map(edge=>edge.edgeId)):null;
    const axis=Math.sign(oldArc.sweep),tolerance=1e-7,candidates=[];
    for(const source of fragments){
      const closedArc=closes(source),periodic=Boolean(closedArc);
      const spans=root.cadPolyline.is(source)&&!source.curveFit
        ?root.cadPolyline.get(source).edges.filter(edge=>edge.type==='cadArc'&&(corner?edge.edgeId===cornerEdge:mergedEdge
          ?edge.edgeId===mergedEdge:edge.edgeId===anchor.edgeId||!oldEdges?.has(edge.edgeId)))
        :!oldEdges&&(source.type==='cadArc'||mixed(source)||periodic||ellipseEdit&&root.cadEllipse.is(source))
          ?[closedArc||A.circularArc(source)].filter(Boolean):[];
      for(const span of spans){
        if(!circleWitnessMatches(oldArc,span))continue;
        const reversed=Math.sign(span.sweep)!==axis;
        const reverseOwner=reversed&&!span.edgeId;
        const start=span.startAngle+(reversed&&!reverseOwner?span.sweep:0),width=Math.abs(span.sweep);
        const measuredStart=oldArc.startAngle+(reverseOwner?oldArc.sweep:0);
        let progress=(((measuredStart-start)*(reverseOwner?-axis:axis))%360+360)%360;
        if(360-progress<=tolerance)progress=0;
        const end=progress+Math.abs(oldArc.sweep);
        if(!(whole&&corner)&&(!periodic&&end>width+tolerance||whole&&(!span.edgeId||Math.abs(Math.abs(oldArc.sweep)-width)>tolerance)))continue;
        const next={kind:'arc96',sourceId:source.id,from:whole?0:progress/width,to:whole?1:periodic?end/width:Math.min(1,end/width),
          ...(periodic?{periodic:true}:{})};
        if(span.edgeId){
          next.edgeId=span.edgeId;
          if(!anchor.edgeId||anchor.direction||reversed)next.direction=reversed?[span.toVertexId,span.fromVertexId]:[span.fromVertexId,span.toVertexId];
        }
        if(whole&&corner){
          // A full-edge dimension follows the trimmed original edge, including a new tangent endpoint.
          const association={...owner.association,anchors:{...owner.association.anchors,arc:next}};
          return regenerate({...owner,association},()=>source);
        }
        const measured=reverseOwner?{...owner,startAngle:owner.startAngle+owner.sweep,sweep:-owner.sweep}:owner;
        if(witnessMatches(measured,'arc',A.resolve(next,()=>source)))candidates.push({anchor:next,measured});
      }
    }
    const stable=candidates.filter(({anchor:next})=>next.sourceId===anchor.sourceId&&next.edgeId===anchor.edgeId);
    const matches=stable.length?stable:candidates;
    if(matches.length!==1)return whole&&!split&&!corner?null:detached(owner);
    const [{anchor:next,measured}]=matches;
    const updated={...measured,association:{...owner.association,anchors:{...owner.association.anchors,arc:next}}};
    if(measured!==owner){
      const rendered=root.cadAnnotation2.geometry(updated);
      if(!rendered?.segments?.length)return detached(owner);
      updated.segments=rendered.segments;
      delete updated.dxfPresentation;
    }
    return updated;
  }
  function boundaryPointEdge(source, edgeId) {
    if(!edgeId)return ['cadArc','cadCircle','cadEllipse','cadLine'].includes(source?.type)?source:null;
    if(!root.cadPolyline.is(source)||source.curveFit)return null;
    return root.cadPolyline.get(source).edges.find(edge=>edge.edgeId===edgeId&&
      (edge.type==='cadArc'||edge.type==='cadLine'));
  }
  function sameBoundarySupport(original, next){
    if(!next)return false;
    if(['cadArc','cadCircle'].includes(original.type))
      return ['cadArc','cadCircle'].includes(next.type)&&circleWitnessMatches(original,next);
    if(next.type!==original.type)return false;
    if(original.type==='cadEllipse'){
      const a=Math.hypot(original.major.x,original.major.y),b=Math.hypot(next.major.x,next.major.y);
      const minorA=a*original.ratio,minorB=b*next.ratio,tolerance=1e-6;
      if(distance(original.center,next.center)>=tolerance||Math.abs(a-b)>=tolerance||
        Math.abs(minorA-minorB)>=tolerance)return false;
      // Equal-axis ellipses may use different frames. Otherwise only a half-turn of the major axis is equivalent.
      return (a-minorA<tolerance&&b-minorB<tolerance)||distance(original.major,next.major)<tolerance||
        Math.hypot(original.major.x+next.major.x,original.major.y+next.major.y)<tolerance;
    }
    const length=distance(original.a,original.b);
    if(!(length>1e-8)||distance(next.a,next.b)<=1e-8)return false;
    const dx=(original.b.x-original.a.x)/length,dy=(original.b.y-original.a.y)/length;
    return [next.a,next.b].every(p=>Math.abs((p.x-original.a.x)*dy-(p.y-original.a.y)*dx)<1e-6);
  }
  function relatedBoundaryFragments(original, edge, replacement, point){
    if(!edge.edgeId)return replacement?[replacement]:[];
    if(!root.cadPolyline.is(replacement)||replacement.curveFit)return [];
    const oldEdges=root.cadPolyline.get(original).edges;
    const geometry=root.geometryQuery;
    const competing=oldEdges.some(other=>other.edgeId!==edge.edgeId&&sameBoundarySupport(edge,other)&&
      (edge.type==='cadArc'?geometry.onArc(other,point):geometry.projectNearest(other,point)?.distance<1e-6));
    const previousIds=new Set(oldEdges.map(other=>other.edgeId));
    return root.cadPolyline.get(replacement).edges.filter(fragment=>fragment.type===edge.type&&
      (fragment.edgeId===edge.edgeId||!competing&&!previousIds.has(fragment.edgeId)));
  }
  function joinedPointEdges(source){
    if(!source||source.curveFit)return [];
    return root.cadPolyline.is(source)?root.cadPolyline.get(source).edges:[source];
  }
  function fittedBoundaryPointMatches(original,anchor,point,edit,byId){
    const matches=[],refs=root.cadDimensionReferences;
    for(const [sourceId,draft] of edit.fittedDrafts||[]){
      const replacement=byId(sourceId);
      if(replacement?.curveFit?.kind!=='spline')continue;
      const edges=root.cadPolyline.get(replacement).edges,topology=refs.topology(replacement);
      const value=anchor.feature==='midpoint'?.5:anchor.value;
      const parameters=root.cadFittedOperations.boundaryPointParameters(original,draft,anchor.edgeId,value);
      for(const {index,t} of parameters){
        const edgeId=edges[index]?.edgeId;
        if(!edgeId)continue;
        const candidate={kind:anchor.kind,sourceId,feature:'parameter',value:t,edgeId,topology};
        if(distance(refs.resolve(candidate,byId)?.point,point)<1e-6)matches.push({candidate,index});
      }
    }
    if(matches.length===1)return matches[0].candidate;
    if(edit.refinedSpline&&matches.length===2){
      const [first,second]=matches;
      if(first.candidate.sourceId===second.candidate.sourceId&&first.index+1===second.index&&
         first.candidate.value>=1-1e-8&&second.candidate.value<=1e-8){
        // Refinement yields two representations of the same knot in one owner.
        const knot={...first.candidate,value:1};
        if(distance(refs.resolve(knot,byId)?.point,point)<1e-6)return knot;
      }
    }
    return null;
  }
  function reversedFittedSpan(before,after){
    if(before.type!==after?.type)return false;
    if(before.type==='cadBezier')return before.controls.length===after.controls.length&&
      before.controls.every((p,i)=>distance(p,after.controls[after.controls.length-1-i])<1e-6);
    if(before.type==='cadLine')return distance(before.a,after.b)<1e-6&&distance(before.b,after.a)<1e-6;
    if(before.type!=='cadArc'||!circleWitnessMatches(before,after)||Math.abs(before.sweep+after.sweep)>=1e-7)return false;
    const at=root.geometryQuery.pointAt;
    return distance(at(before,before.startAngle),at(after,after.startAngle+after.sweep))<1e-6&&
      distance(at(before,before.startAngle+before.sweep),at(after,after.startAngle))<1e-6;
  }
  function reversedFittedPoint(original,replacement,anchor,point,byId){
    const refs=root.cadDimensionReferences,P=root.cadPolyline;
    if(!original?.curveFit||replacement?.curveFit?.kind!==original.curveFit.kind||
       original.closed!==replacement.closed)return null;
    const before=P.get(original).edges,after=P.get(replacement).edges;
    const index=before.findIndex(edge=>edge.edgeId===anchor.edgeId);
    if(index<0||after.length!==before.length)return null;
    const edge=before[index];
    let matches;
    if(original.curveFit.kind==='spline'){
      // An implicit periodic spline reverses its traversal around a shifted seam.
      const n=before.length,shift=original.closed&&!original.curveFit.knots?original.curveFit.degree:0;
      matches=[after[(2*n-1-index-shift)%n]].filter(next=>reversedFittedSpan(edge,next));
    }else{
      const n=original.vertices.length,frame=(2*n-2-edge.frameIndex)%n;
      matches=after.filter(next=>next.frameIndex===frame&&reversedFittedSpan(edge,next));
    }
    if(matches.length!==1)return null;
    const next={...anchor,edgeId:matches[0].edgeId,topology:refs.topology(replacement)};
    if(next.feature==='parameter')next.value=1-anchor.value;
    return distance(refs.resolve(next,byId)?.point,point)<1e-6?next:null;
  }
  function arcFitBoundaryPoint(original,anchor,point,edit,byId){
    const P=root.cadPolyline,F=root.cadPolylineFit,refs=root.cadDimensionReferences;
    const edge=P.get(original).edges.find(e=>e.edgeId===anchor.edgeId);
    if(!edge)return null;
    const matches=[];
    for(const [sourceId,draft] of edit.fittedDrafts){
      const replacement=byId(sourceId);
      if(!P.is(replacement)||replacement.curveFit)continue;
      const edges=P.get(replacement).edges;
      const kind=anchor.feature==='midpoint'||anchor.feature==='parameter'?'nearest':anchor.feature;
      for(const index of F.arcBoundaryIndices(original,draft,anchor.edgeId)){
        const candidate=edges[index];
        if(!sameBoundarySupport(edge,candidate))continue;
        const reference=refs.capture(point,{objectId:sourceId,edgeId:candidate.edgeId,kind},byId);
        if(reference)matches.push({reference,index});
      }
    }
    if(matches.length===1)return matches[0].reference;
    if(edit.arcFitExactInsert&&matches.length===2){
      const [a,b]=matches;
      // An exact insertion may place the old witness on both adjacent pieces of its source edge.
      if(a.reference.sourceId===b.reference.sourceId&&a.index+1===b.index)return a.reference;
    }
    return null;
  }
  function joinedFittedPoint(original,anchor,point,edit,byId){
    const P=root.cadPolyline,refs=root.cadDimensionReferences,bezier=root.cadBezier;
    const edge=P.get(original).edges.find(e=>e.edgeId===anchor.edgeId);
    if(!edge)return null;
    const matches=[];
    for(const [sourceId,draft] of edit.fittedJoinDrafts){
      const replacement=byId(sourceId),witness=root.cadJoin.fittedJoinWitness(draft,anchor.sourceId,anchor.edgeId);
      if(!P.is(replacement)||!witness)continue;
      const nextEdge=P.get(replacement).edges[witness.index];
      if(!nextEdge)continue;
      let next;
      if(bezier.is(nextEdge)){
        if(!bezier.is(edge)&&edge.type!=='cadLine')continue;
        const sourceAt=t=>bezier.is(edge)?bezier.at(edge,t):{x:edge.a.x+(edge.b.x-edge.a.x)*t,y:edge.a.y+(edge.b.y-edge.a.y)*t};
        // Four distinct parameters determine the entire degree-at-most-three curve, including degree elevation.
        if(![0,1/3,2/3,1].every(t=>distance(sourceAt(witness.reversed?1-t:t),bezier.at(nextEdge,t))<1e-6))continue;
        next={...anchor,sourceId,edgeId:nextEdge.edgeId,topology:refs.topology(replacement)};
        if(next.feature==='parameter'){
          const oldReverse=anchor.direction?.[0]===edge.toVertexId;
          next.value=Boolean(oldReverse)!==witness.reversed?1-anchor.value:anchor.value;
          delete next.direction;
        }
      }else{
        const orientation=finiteEdgeDirection(edge,nextEdge);
        if(!orientation||(orientation<0)!==witness.reversed)continue;
        next={kind:'geometry96',sourceId,edgeId:nextEdge.edgeId,feature:anchor.feature};
        if(anchor.feature==='parameter'){
          const oldReverse=anchor.direction?.[0]===edge.toVertexId;
          next.value=Boolean(oldReverse)!==witness.reversed?1-anchor.value:anchor.value;
          next.direction=[nextEdge.fromVertexId,nextEdge.toVertexId];
        }else if(anchor.value!==undefined)next.value=anchor.value;
      }
      if(next&&distance(refs.resolve(next,byId)?.point,point)<1e-6)matches.push(next);
    }
    return matches.length===1?matches[0]:null;
  }
  function finiteEdgeDirection(before,edge){
    if(before.type!==edge.type||!sameBoundarySupport(before,edge))return 0;
    const point=(e,t)=>e.type==='cadLine'?
      {x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:
      root.geometryQuery.pointAt(e,e.startAngle+t*e.sweep);
    if(distance(point(before,.5),point(edge,.5))>=1e-6)return 0;
    const first=point(before,0),last=point(before,1),a=point(edge,0),b=point(edge,1);
    const forward=distance(first,a)<1e-6&&distance(last,b)<1e-6;
    const reverse=distance(first,b)<1e-6&&distance(last,a)<1e-6;
    return forward===reverse?0:forward?1:-1;
  }
  // Vertex and edge IDs are local to an input polyline. Both incident edges
  // distinguish repeated coordinates, including after reversal or ID collisions.
  function joinedVertexFeature(anchor,original,edit,point,byId){
    const P=root.cadPolyline;
    if(!edit?.retypePointSource||byId(anchor.sourceId)||!P.is(original)||original.curveFit||
       distance(resolve(anchor,()=>original)?.point,point)>=1e-6)return null;
    const incident=(edges,id)=>edges.filter(e=>e.fromVertexId===id||e.toVertexId===id);
    const previous=incident(P.get(original).edges,anchor.vertexId);
    if(!previous.length)return null;
    let match;
    for(const sourceId of new Set(edit.ids)){
      const poly=byId(sourceId);
      if(!P.is(poly)||poly.curveFit)continue;
      const edges=P.get(poly).edges;
      for(const vertex of poly.vertices){
        if(distance(vertex,point)>=1e-6)continue;
        const next=incident(edges,vertex.id);
        const matches=(old,edge)=>{
          const dir=finiteEdgeDirection(old,edge);
          const oldStarts=old.fromVertexId===anchor.vertexId,newStarts=edge.fromVertexId===vertex.id;
          return dir!==0&&(dir>0?oldStarts===newStarts:oldStarts!==newStarts);
        };
        if(!next.some((edge,i)=>matches(previous[0],edge)&&
           (previous.length===1||next.some((other,j)=>j!==i&&matches(previous[1],other)))))continue;
        if(match)return null;
        match={kind:'vertex',sourceId,vertexId:vertex.id};
      }
    }
    return match;
  }
  // A primitive absorbed by a polyline keeps its own finite segment. Comparing
  // the halfway point also distinguishes two arcs with the same endpoints.
  function joinedPrimitiveFeature(before,poly,anchor,feature,endpoint){
    if(poly.curveFit||!['cadLine','cadArc'].includes(before.type))return null;
    const line=before.type==='cadLine',ends=line?['a','b']:['start','end'];
    let match;
    for(const edge of root.cadPolyline.get(poly).edges){
      const directionSign=finiteEdgeDirection(before,edge);
      if(!directionSign)continue;
      if(match)return null;
      const base={kind:'geometry96',sourceId:poly.id,edgeId:edge.edgeId};
      if(endpoint){
        const oldEnd=anchor.kind==='point'?ends.indexOf(feature):anchor.value;
        const value=directionSign>0?oldEnd:1-oldEnd,direction=[edge.fromVertexId,edge.toVertexId];
        match=anchor.kind==='point'?{kind:'vertex',sourceId:poly.id,vertexId:direction[value]}:
          {...base,feature:'parameter',value,direction};
      }else match={...base,feature};
    }
    return match;
  }
  // Rebind only the same named feature on a known result of the edit. A joined
  // seam is no longer an endpoint, even though it lies on the resulting curve.
  function survivingBoundaryFeature(owner,slot,anchor,original,edit,byId){
    if(!original||anchor.edgeId||anchor.topology||!edit||
       !(edit.breakSource||edit.retypePointSource&&!byId(anchor.sourceId)))return null;
    const before=boundaryPointEdge(original);
    if(!before)return null;
    const legacy=anchor.kind==='point',parameter=anchor.kind==='geometry96'&&anchor.feature==='parameter';
    const feature=legacy?anchor.key:anchor.kind==='geometry96'?anchor.feature:null;
    const endpoint=['a','b','start','end'].includes(feature)||parameter&&(anchor.value===0||anchor.value===1);
    if(!endpoint&&(edit.breakSource||!['center','midpoint'].includes(feature)))return null;
    const point=resolve(anchor,()=>original)?.point;
    if(!point||distance(point,owner[slot])>=1e-6)return null;
    let match;
    for(const sourceId of new Set(edit.ids)){
      const output=byId(sourceId);
      if(edit.retypePointSource&&root.cadPolyline.is(output)){
        const candidate=joinedPrimitiveFeature(before,output,anchor,feature,endpoint);
        if(candidate&&distance(resolve(candidate,byId)?.point,point)<1e-6){
          if(match)return null;
          match=candidate;
        }
        continue;
      }
      const edge=boundaryPointEdge(output);
      if(!edge||!(sameBoundarySupport(before,edge)||root.cadJoin?.sameCircularEllipseSupport?.(before,edge)))continue;
      if(endpoint&&(edge.type==='cadCircle'||root.cadEllipse.is(edge)&&root.cadEllipse.full(edge)))continue;
      const ends=edge.type==='cadLine'?['a','b']:['start','end'];
      const values=endpoint?(legacy?ends:[0,1]):[feature];
      for(const value of values){
        const candidate=legacy?{kind:'point',sourceId,key:value}:
          {...anchor,sourceId,...(parameter?{value}:{})};
        if(distance(resolve(candidate,byId)?.point,point)>=1e-6)continue;
        if(match)return null;
        match=candidate;
      }
    }
    return match;
  }
  function retainBoundaryPoints(owner, touched, fragments, byId) {
    if(!fragments)return owner;
    const refs=root.cadDimensionReferences,released=[];
    let updated=owner;
    for(const [slot,anchor] of Object.entries(owner.association.anchors)){
      const edit=fragments.get(anchor.sourceId);
      const original=touched.get(anchor.sourceId)?.before;
      if((slot==='jogged'||slot==='radial'&&anchor.arcExtent&&owner.radialOptions99?.sourceArc)&&edit?.retypePointSource&&original&&
         owner.association.version===2&&witnessMatches(owner,slot,resolve(anchor,()=>original))){
        const before=boundaryPointEdge(original,anchor.edgeId);
        if(before?.type!=='cadArc')continue;
        const matches=[];
        for(const sourceId of new Set(edit.ids)){
          const replacement=byId(sourceId);
          if(!root.cadPolyline.is(replacement)||replacement.curveFit)continue;
          const edges=root.cadPolyline.get(replacement).edges;
          const draft=edit.fittedJoinDrafts?.get(sourceId);
          const lineage=draft&&anchor.edgeId&&root.cadJoin.fittedJoinWitness(draft,anchor.sourceId,anchor.edgeId);
          const candidates=lineage?[edges[lineage.index]]:edges;
          for(const edge of candidates){
            if(!edge||!finiteEdgeDirection(before,edge))continue;
            const next=slot==='jogged'?{kind:'jogged98',sourceId,edgeId:edge.edgeId}:
              {kind:'radial',sourceId,edgeId:edge.edgeId,arcExtent:true,direction:[edge.fromVertexId,edge.toVertexId]};
            if(resolve(next,byId))matches.push(next);
          }
        }
        if(matches.length===1){
          if(updated===owner)updated=clone(owner);
          updated.association.anchors[slot]=matches[0];
        }
        continue;
      }
      const surviving=anchor.kind==='vertex'?joinedVertexFeature(anchor,original,edit,owner[slot],byId):
        survivingBoundaryFeature(owner,slot,anchor,original,edit,byId);
      if(surviving){
        if(surviving.sourceId!==anchor.sourceId||surviving.key!==anchor.key||surviving.value!==anchor.value){
          if(updated===owner)updated=clone(owner);
          updated.association.anchors[slot]=surviving;
        }
        continue;
      }
      const circularJoin=(a,b)=>edit?.retypePointSource&&root.cadJoin?.sameCircularEllipseSupport?.(a,b);
      if(anchor.kind==='point'&&anchor.key==='center'&&edit?.retypePointSource){
        const matches=edit.ids.filter(id=>circularJoin(original,byId(id)));
        if(matches.length!==1)continue;
        const next={...anchor,sourceId:matches[0]};
        if(witnessMatches(owner,slot,resolve(next,byId))){
          if(updated===owner)updated=clone(owner);
          updated.association.anchors[slot]=next;
        }
        continue;
      }
      if(anchor.kind!=='geometry96')continue;
      if(anchor.edgeId&&edit?.fittedJoinDrafts&&witnessMatches(owner,slot,refs.resolve(anchor,()=>original))){
        // Some PEDIT paths supply a result without an ordered span map. Keep
        // the existing geometric checks for those paths.
        const mapped=[...edit.fittedJoinDrafts.values()].some(draft=>root.cadJoin.fittedJoinWitness(draft,anchor.sourceId,anchor.edgeId));
        if(mapped||anchor.topology){
          const match=joinedFittedPoint(original,anchor,owner[slot],edit,byId);
          if(!match){released.push(slot);continue;}
          if(updated===owner)updated=clone(owner);
          updated.association.anchors[slot]=match;
          continue;
        }
      }
      if(edit?.reverseFitted&&anchor.topology&&witnessMatches(owner,slot,refs.resolve(anchor,()=>original))){
        const match=reversedFittedPoint(original,byId(anchor.sourceId),anchor,owner[slot],byId);
        if(!match){released.push(slot);continue;}
        if(updated===owner)updated=clone(owner);
        updated.association.anchors[slot]=match;
        continue;
      }
      if(anchor.topology&&original?.curveFit?.kind==='arc'&&edit?.fittedDrafts&&
         (edit.preserveBoundaryPoints||edit.arcFitExactInsert)&&witnessMatches(owner,slot,refs.resolve(anchor,()=>original))){
        const match=arcFitBoundaryPoint(original,anchor,owner[slot],edit,byId);
        if(!match){released.push(slot);continue;}
        if(updated===owner)updated=clone(owner);
        updated.association.anchors[slot]=match;
        continue;
      }
      const conicCenter=anchor.feature==='center'&&edit?.ids.some(id=>circularJoin(original,byId(id)));
      const supportedFeature=['parameter','quadrant'].includes(anchor.feature)||conicCenter||edit?.fittedDrafts&&original?.curveFit?.kind==='spline'&&anchor.feature==='midpoint';
      if(!edit?.corner&&(!(edit?.preserveBoundaryPoints||edit?.retypePointSource)||!supportedFeature))continue;
      if(anchor.topology){
        if(!edit.preserveBoundaryPoints||original?.curveFit?.kind!=='spline'||
           !['parameter','midpoint'].includes(anchor.feature)||
           !witnessMatches(owner,slot,refs.resolve(anchor,()=>original)))continue;
        if(!edit.refinedSpline&&!original.closed&&(anchor.value===0||anchor.value===1)){
          const edges=root.cadPolyline.get(original).edges;
          if(anchor.edgeId===edges[anchor.value===0?0:edges.length-1]?.edgeId)continue;
        }
        const match=fittedBoundaryPointMatches(original,anchor,owner[slot],edit,byId);
        if(!match){released.push(slot);continue;}
        if(updated===owner)updated=clone(owner);
        updated.association.anchors[slot]=match;
        continue;
      }
      const oldEdge=boundaryPointEdge(original,anchor.edgeId);
      if(!oldEdge||!witnessMatches(owner,slot,refs.resolve(anchor,()=>original)))continue;
      // The fraction at the seam of a closed conic is a picked point with no terminal endpoint.
      const closedConic=oldEdge.type==='cadCircle'||root.cadEllipse.is(oldEdge)&&root.cadEllipse.full(oldEdge);
      if(!closedConic&&anchor.feature==='parameter'&&(anchor.value===0||anchor.value===1))continue;
      if(!edit.corner&&!edit.retypePointSource&&edit.ids.includes(anchor.sourceId)){
        const unchanged=boundaryPointEdge(byId(anchor.sourceId),anchor.edgeId);
        if(sameBoundarySupport(oldEdge,unchanged)&&witnessMatches(owner,slot,refs.resolve(anchor,byId)))continue;
      }

      const edgeId=edit.cornerEdges?edit.cornerEdges.get(anchor.edgeId??null):anchor.edgeId;
      const matches=[];
      if(!edit.cornerEdges||edgeId){
        for(const sourceId of edit.ids){
          const replacement=byId(sourceId);
          const candidates=edit.corner?[boundaryPointEdge(replacement,edgeId)]:edit.retypePointSource?joinedPointEdges(replacement):
            relatedBoundaryFragments(original,oldEdge,replacement,owner[slot]);
          for(const edge of candidates){
            const mixedCircularSupport=circularJoin(oldEdge,edge);
            if(!mixedCircularSupport&&!sameBoundarySupport(oldEdge,edge))continue;
            if(anchor.feature==='parameter'||anchor.feature==='quadrant'||conicCenter){
              // A picked interior point stays at its world coordinate on the surviving range.
              const kind=conicCenter?'center':anchor.feature==='parameter'||mixedCircularSupport?'nearest':'quadrant';
              const snap={objectId:sourceId,edgeId:edge.edgeId,kind};
              const rebased=refs.capture(owner[slot],snap,byId);
              if(rebased)matches.push(rebased);
            }else{
              // A corner midpoint follows the remaining edge. The other features keep their coordinates.
              const next={kind:anchor.kind,sourceId,feature:anchor.feature,
                ...(edge.edgeId?{edgeId:edge.edgeId}:{}),...(anchor.value===undefined?{}:{value:anchor.value})};
              const witness=refs.resolve(next,byId);
              if(witness&&(anchor.feature==='midpoint'||witnessMatches(owner,slot,witness)))matches.push(next);
            }
          }
        }
      }
      const stable=matches.filter(next=>next.sourceId===anchor.sourceId&&next.edgeId===anchor.edgeId);
      // A retained owner can preserve its original edge ID even when another edge overlaps it.
      // Absorbed owners need one geometric match because local edge IDs may collide.
      const chosen=matches.length===1?matches[0]:!edit.corner&&stable.length===1?stable[0]:null;
      if(!chosen){released.push(slot);continue;}
      if(updated===owner)updated=clone(owner);
      updated.association.anchors[slot]=chosen;
    }
    if(!released.length)return updated;
    return updated.association.version===2?root.cadDimensionPartial.release(updated,released):detached(owner);
  }
  function exactEdgePartition(whole,first,second){
    if(!whole||!first||!second||whole.type!==first.type||whole.type!==second.type||
      whole.fromVertexId!==first.fromVertexId||first.toVertexId!==second.fromVertexId||whole.toVertexId!==second.toVertexId)return false;
    if(whole.type==='cadArc')return circleWitnessMatches(whole,first)&&circleWitnessMatches(whole,second)&&
      Math.sign(first.sweep)===Math.sign(whole.sweep)&&Math.sign(second.sweep)===Math.sign(whole.sweep)&&
      Math.abs(first.sweep+second.sweep-whole.sweep)<1e-7;
    if(whole.type!=='cadLine')return false;
    const cut=root.geometryQuery.projectNearest(whole,first.b);
    return cut?.distance<1e-7&&distance(whole.a,first.a)<1e-7&&distance(whole.b,second.b)<1e-7&&distance(first.b,second.a)<1e-7;
  }
  function exactVertexReplacements(original,updated,edit){
    if(!root.cadPolyline.is(original)||!root.cadPolyline.is(updated)||original.curveFit||updated.curveFit)return null;
    const before=root.cadPolyline.get(original).edges,after=root.cadPolyline.get(updated).edges;
    if(edit.splitEdgeId){
      const whole=before.find(edge=>edge.edgeId===edit.splitEdgeId),index=after.findIndex(edge=>edge.edgeId===edit.splitEdgeId);
      if(index<0)return null;
      const first=after[index],second=after[(index+1)%after.length];
      return exactEdgePartition(whole,first,second)?new Map([[whole.edgeId,[first,second]]]):null;
    }
    const {retained,removed}=edit.merge;
    const first=before.find(edge=>edge.edgeId===retained),second=before.find(edge=>edge.edgeId===removed);
    const whole=after.find(edge=>edge.edgeId===retained);
    return exactEdgePartition(whole,first,second)?new Map([[retained,[whole]],[removed,[whole]]]):null;
  }
  function retainVertexEditPoints(owner, byId, vertexEdits){
    if(!vertexEdits.size||!['linear','aligned'].includes(owner.kind)||owner.association.version!==2)return owner;
    const refs=root.cadDimensionReferences;
    let result=owner;
    for(const [slot,anchor] of Object.entries(owner.association.anchors)){
      if(anchor.kind!=='geometry96'||anchor.topology)continue;
      const edit=vertexEdits.get(anchor.sourceId),edges=edit?.replacements.get(anchor.edgeId);
      if(!edges||!witnessMatches(owner,slot,refs.resolve(anchor,()=>edit.original)))continue;
      const kind=anchor.feature==='parameter'?'nearest':anchor.feature;
      const capture=(edge,feature)=>refs.capture(owner[slot],{objectId:anchor.sourceId,edgeId:edge.edgeId,kind:feature},byId);
      // At the shared endpoint or center, keep the surviving edge ID when possible.
      const next=edges.map(edge=>capture(edge,kind)||(kind==='midpoint'?capture(edge,'nearest'):null)).find(Boolean);
      if(!next)continue;
      if(result===owner)result=clone(owner);
      result.association.anchors[slot]=next;
    }
    return result;
  }
  function augment(objects, changes, {defer=()=>false,boundaryFragments}={}) {
    const touched = new Map(changes.map(c => [(c.before || c.after).id, c])), next = new Map(objects.map(o => [o.id, o]));
    const indexes=new Map(changes.map((c,i)=>[(c.before||c.after).id,i]));
    let positions=null;
    for (const c of changes) { if (c.before) next.delete(c.before.id); if (c.after) next.set(c.after.id, c.after); }
    const vertexEdits=new Map();
    for(const [id,edit] of boundaryFragments||[]){
      if(!edit.splitEdgeId&&!edit.merge)continue;
      const original=touched.get(id)?.before,replacements=exactVertexReplacements(original,next.get(id),edit);
      if(replacements)vertexEdits.set(id,{original,replacements});
    }
    const result = changes.slice();
    // Reparameterize only dimensions explicitly edited with their circle source.
    for(let i=0;i<result.length;i++){const c=result[i],o=c.after;if(o?.type!=='cadDimension'||o.association?.version!==2||!['linear','aligned'].includes(o.kind||'aligned')||!(o.linearOptions99?.circleSource||o.dxf?.raw))continue;const after=root.cadLinearPlacement.circleTransform(o,touched,id=>next.get(id));if(after!==o){const adjusted={...c,after};result[i]=adjusted;touched.set(o.id,adjusted);next.set(o.id,after);}}
    for (const o of next.values()) {
      if (root.cadAngularAssociation?.grouped(o)||o.type !== 'cadDimension' || (o.association?.status !== 'current'&&o.association?.version!==2) || defer(o) && !touched.has(o.id)) continue;
      const explicit = touched.get(o.id), sourceTouched = sourceIds(o).some(id=>touched.has(id));
      let after = o;
      if (explicit && !sourceTouched) {
        const byId = id => next.get(id);
        if (o.association.version===2) {
          const released = [];
          // A placement edit may keep the same imported geometry with rounded coordinates
          // or an equivalent angle. Use the same witness tolerance as native exchange.
          for (const [slot,anchor] of Object.entries(o.association.anchors)) {
            const value = resolve(anchor,byId);
            const matches = value && (slot==='radial'?circleWitnessMatches(o,value):witnessMatches(o,slot,value));
            if (value && !matches) released.push(slot);
          }
          const partial = root.cadDimensionPartial;
          after = partial.regenerate(released.length?partial.release(o,released):o,byId);
        } else {
          const proposed = regenerate(o,byId);
          const fields = Object.keys(o.association.anchors).flatMap(slot => slot==='arc'?['center','radius','startAngle','sweep']:slot==='radial'?['center','radius']:[slot]);
          if (fields.some(key => JSON.stringify(o[key]) !== JSON.stringify(proposed[key]))) after = detached(o);
        }
      } else if (sourceTouched) {
        const original=explicit?.before||o,sourceId=original.association?.anchors?.arc?.sourceId;
        const edit=boundaryFragments?.get(sourceId),oldSource=touched.get(sourceId)?.before;
        const preserved=edit&&oldSource&&retainArcBoundarySpan(original,oldSource,edit.ids.map(id=>next.get(id)).filter(Boolean),edit);
        const byId=id=>next.get(id);
        after=preserved||regenerate(explicit?o:retainVertexEditPoints(retainBoundaryPoints(o,touched,boundaryFragments,byId),byId,vertexEdits),byId);
        if(preserved&&explicit&&JSON.stringify(preserved)===JSON.stringify(o))after=o;
      }
      if (after === o) continue;
      if (explicit) result[indexes.get(o.id)] = { ...explicit, after };
      else {
        positions??=new Map(objects.map((owner,index)=>[owner.id,index]));
        result.push({ before: o, after, index: positions.get(o.id) });
      }
    }
    return root.cadAngularAssociation?root.cadAngularAssociation.augment(objects,result,{defer,boundaryFragments}):result;
  }
  function refreshDefinition(before,after){
    if(!after.some(o=>o.type==='cadDimension'&&o.association))return after;
    const old=new Map(before.map(o=>[o.id,o])),next=new Map(after.map(o=>[o.id,o])),changes=[];
    before.forEach((object,index)=>{
      const edited=next.get(object.id);
      if(JSON.stringify(object)!==JSON.stringify(edited))changes.push({before:object,after:edited||null,index});
    });
    after.forEach((object,index)=>{
      if(!old.has(object.id))changes.push({before:null,after:object,index});
    });
    if(!changes.length)return after;
    const refreshed=new Map(augment(before,changes).filter(change=>change.after).map(({after})=>[after.id,after]));
    return after.map(object=>refreshed.get(object.id)||object);
  }
  const dependencies=a=>a.kind==='angularPoint99'?root.cadAngularSource.pointDependencies(a):a.kind==='angular98'?root.cadAngularSource.dependencies(a):[a.sourceId],sourceIds=(o,{lost=false}={})=>[...new Set(Object.values({...o.association?.anchors,...(lost?o.association?.lost:{})}).flatMap(dependencies))];
  function associationInScope(object,available){
    const relation=object.association;
    if(!relation)return null;
    const included=anchor=>dependencies(anchor).every(id=>available.has(id));
    if(relation.version!==2)return Object.values(relation.anchors||{}).every(included)?relation:null;
    const keep=entries=>Object.entries(entries||{}).filter(([,anchor])=>included(anchor));
    const anchors=keep(relation.anchors),lost=keep(relation.lost);
    if(anchors.length===Object.keys(relation.anchors).length&&lost.length===Object.keys(relation.lost||{}).length)return relation;
    return root.cadDimensionPartial.relation(object,Object.fromEntries(anchors),Object.fromEntries(lost));
  }
  const nativeDxf=(()=>{
    const nativeCapability='cad.dimension.native-association.v1',nearestCapability='cad.dimension.native-nearest.v1',radialCapability='cad.dimension.native-radial.v1',arcCapability='cad.dimension.native-arc-length.v1',angularCapability='cad.dimension.native-angular-lines.v1',subedgeCapability='cad.dimension.native-subedge.v1',blockCapability='cad.dimension.native-block-scope.v1',key=v=>String(v??'').toUpperCase(),hex=v=>typeof v==='string'&&/^[0-9A-F]+$/i.test(v);
    const tau=2*Math.PI,turn=t=>(t%tau+tau)%tau,parameterTolerance=1e-8;
    function parameterFrame(source){
      if(source?.type==='cadCircle')return {start:0,sweep:tau,nativeStart:0,width:tau,full:true};
      let start,sweep,full=false;
      if(source?.type==='cadArc'){
        start=source.startAngle*Math.PI/180;
        sweep=source.sweep*Math.PI/180;
      }else if(source?.type==='cadEllipse'){
        ({startParam:start,sweepParam:sweep}=source);
        full=root.cadEllipse.full(source);
      }else return null;
      return {start,sweep,nativeStart:full?0:turn(start+Math.min(0,sweep)),width:full?tau:Math.abs(sweep),full};
    }
    function curveParameter(source,anchor){
      const frame=parameterFrame(source);
      if(!frame)return null;
      const {start,sweep,nativeStart,width,full}=frame;
      if(!full)return nativeStart+width*(sweep<0?1-anchor.value:anchor.value);
      return turn(start+sweep*anchor.value);
    }
    function nearestAnchor(source,parameter){
      const frame=parameterFrame(source);
      if(!frame||!Number.isFinite(parameter))return null;
      const {start,sweep,nativeStart,width}=frame;
      if(parameter<nativeStart-parameterTolerance||parameter>nativeStart+width+parameterTolerance)return null;
      let span=turn((parameter-start)*Math.sign(sweep));
      if(span>width){
        if(tau-span<=parameterTolerance)span=0;
        else if(span-width<=parameterTolerance)span=width;
        else return null;
      }
      return {kind:'geometry96',sourceId:source.id,feature:'parameter',value:Math.min(1,span/Math.abs(sweep))};
    }
    const get=(r,c,d=null)=>r.find(p=>p[0]===c)?.[1]??d;
    function one(r,c,d=undefined){const q=r.filter(p=>p[0]===c);if(q.length>1)throw Error('ambiguous-native-dimension-field');return q.length?q[0][1]:d;}
    function owner(r){let depth=0;for(const[c,v]of r){if(c===102)depth+=String(v).startsWith('{')?1:v==='}'?-1:0;else if(c===330&&!depth)return key(v);}return null;}
    function extension(r){let active=false;const ids=[];for(const[c,v]of r){if(c===102)active=v==='{ACAD_XDICTIONARY';else if(c===360&&active)ids.push(key(v));}if(ids.length>1)throw Error('ambiguous-native-dimension-dictionary');return ids[0]||null;}
    function index(records){const map=new Map();for(const r of records){const h=key(get(r,5));if(!h)continue;map.set(h,map.has(h)?null:r);}return map;}
    function dictionaryEntry(dict){const hits=[];for(let i=0;i<dict.length;i++)if(dict[i][0]===3&&key(dict[i][1])==='ACAD_DIMASSOC'){
      if(![350,360].includes(dict[i+1]?.[0]))throw Error('invalid-native-dimension-entry');hits.push({at:i,handle:key(dict[i+1][1])});
    }if(hits.length>1)throw Error('ambiguous-native-dimension-entry');return hits[0]||null;}
    function owned(map,dimension,dictHandle,assocHandle){
      const dict=map.get(key(dictHandle)),record=map.get(key(assocHandle)),at=record?.findIndex(p=>p[0]===100&&p[1]==='AcDbDimAssoc')??-1;
      if(!dict||get(dict,0)!=='DICTIONARY'||owner(dict)!==key(dimension)||!record||get(record,0)!=='DIMASSOC'||at<0
          ||owner(record.slice(0,at))!==key(dictHandle)||key(one(record.slice(at+1).filter(p=>p[0]!==1),330))!==key(dimension)
          ||dictionaryEntry(dict)?.handle!==key(assocHandle))throw Error('invalid-native-dimension-owner');
      return {dict,record,at};
    }
    const radialSlot=o=>o.kind==='joggedRadius'?'jogged':['radius','diameter'].includes(o.kind)?'radial':null;
    const arcSnapTypes=[13,1,3],angularSnapTypes=[13,1,13,1],unsetReferenceZ=2e50;
    const radians=degrees=>degrees*Math.PI/180,cycle=degrees=>(degrees%360+360)%360;
    const arcParameters=arc=>{
      const start=cycle(arc.startAngle+Math.min(arc.sweep,0));
      return [radians(start),radians(start+Math.abs(arc.sweep)),radians(start)];
    };
    function packet(record,at){
      const body=record.slice(at+1),numeric=(r,c,d)=>{
        const v=one(r,c,d);if(v===undefined||typeof v==='string'&&!v.trim()||!Number.isFinite(Number(v)))throw Error('invalid-native-dimension-number');return Number(v);
      };
      const flags=numeric(body,90),space=numeric(body,70,0),rotated=numeric(body,71,0);
      const starts=body.map((p,j)=>p[0]===1?j:-1).filter(j=>j>=0);
      const arc=starts.length===3&&flags===7,radial=starts.length===1&&flags===2;
      const angular=starts.length===4&&flags===15;
      if((!arc&&!angular&&![1,2,3].includes(flags))||space!==0||rotated!==0)throw Error('unsupported-native-dimension-reference-mode');
      if((!arc&&!radial&&![2,4].includes(starts.length))||starts.some(j=>body[j][1]!=='AcDbOsnapPointRef'))throw Error('unsupported-native-dimension-reference-layout');
      if(body.slice(0,starts[0]).some(p=>![330,90,70,71].includes(p[0])))throw Error('unmodeled-native-dimension-data');
      const blocks=starts.map((start,n)=>{
        const b=body.slice(start+1,starts[n+1]??body.length),type=numeric(b,72),active=radial||Boolean(flags&(1<<n));
        if(b.some(p=>![72,331,73,91,301,40,10,20,30,332,74,92,302,75].includes(p[0]))||new Set(b.map(p=>p[0])).size!==b.length)throw Error('unmodeled-native-dimension-reference-data');
        const marker=numeric(b,91,0),subedge=active&&!arc&&!radial&&!angular&&marker>0;
        if(numeric(b,73,0)!==(arc||radial||angular||subedge?2:0)||[74,92,75].some(c=>numeric(b,c,0)!==0)||
           (angular||subedge||radial?!Number.isSafeInteger(marker)||marker<0:marker!==0)||!['','0'].includes(key(one(b,301,'')))||!['','0'].includes(key(one(b,302,'')))||!['','0'].includes(key(one(b,332,''))))throw Error('unsupported-native-dimension-subentity');
        if(!active&&(type!==0||!['','0'].includes(key(one(b,331,'')))))throw Error('unmodeled-inactive-native-dimension-reference');
        if(active&&(!(angular?[1,13].includes(type):arc?type===arcSnapTypes[n]:subedge?[1,2,3,5,10,13].includes(type):[1,2,3,4,5,7,10].includes(type))||!hex(one(b,331))||key(one(b,331))==='0'))throw Error('unsupported-native-dimension-reference');
        const point={x:numeric(b,10),y:numeric(b,20)};
        const z=numeric(b,30,0),parameter=numeric(b,40,arc||angular||type===10?undefined:0);
        if(subedge?z!==0&&z!==unsetReferenceZ:z!==((angular||arc&&n<2)?unsetReferenceZ:0))throw Error('nonplanar-native-dimension-reference');
        if((arc||angular)&&(point.x!==0||point.y!==0))throw Error('unsupported-native-curve-reference-point');
        if(angular&&parameter!==(type===13?0:1))throw Error('unsupported-native-angular-parameter');
        // Radial native records have one active center subentity in bit 2.
        if(radial&&(type!==3||point.x!==0||point.y!==0||parameter!==0))throw Error('unsupported-native-radial-reference');
        return {active,type,handle:key(one(b,331,'')),point,parameter,marker,subedge,raw:[body[start],...b]};
      });
      if(angular&&[0,2].some(i=>blocks[i].handle!==blocks[i+1].handle||blocks[i].marker!==blocks[i+1].marker||blocks[i].parameter===blocks[i+1].parameter))
        throw Error('mismatched-native-angular-endpoint-pair');
      return {blocks,radial,arc,angular};
    }
    function provenanceFlags(managed,map){
      const flags={};
      for(const [dimension,dict,association] of managed){
        const q=owned(map,dimension,dict,association);
        const {blocks,radial,arc,angular}=packet(q.record,q.at);
        if(blocks.some(b=>b.active&&[4,7].includes(b.type)))flags.pointSources=true;
        if(blocks.some(b=>b.active&&b.type===10))flags.nearestSources=true;
        if(blocks.some(b=>b.subedge))flags.subedgeSources=true;
        if(radial)flags.radialSources=true;
        if(arc)flags.arcSources=true;
        if(angular)flags.angularSources=true;
      }
      return flags;
    }
    function blockSourcesRequired(definitions,archive){
      const slots=archive?.dimensionAssociations104?.managed;
      if(!slots?.length)return false;
      const handles=new Set(slots.map(([handle])=>key(handle)));
      return definitions.some(d=>d.objects.some(o=>
        (!o.dxf?.ownerId||o.dxf.ownerId===o.id)&&handles.has(key(get(o.dxf?.raw||o.rawGroups||[],5)))));
    }
    function projectProvenance(source,records){
      if(!source)return null;
      validateProvenance(source);
      const lookup=index(records);
      // A retained witness can carry a reactor to a dimension outside the
      // subset. The writer needs that packet's ownership to detach it safely.
      const managed=source.managed.filter(([, ,association])=>lookup.has(key(association))).map(row=>row.slice());
      return managed.length?{version:1,managed,...provenanceFlags(managed,lookup)}:null;
    }
    function validateProvenance(value,records=null){
      if(!value||value.version!==1||Object.keys(value).some(k=>!['version','managed','pointSources','nearestSources','radialSources','arcSources','angularSources','subedgeSources'].includes(k))||['pointSources','nearestSources','radialSources','arcSources','angularSources','subedgeSources'].some(k=>Object.hasOwn(value,k)&&value[k]!==true)||!Array.isArray(value.managed)||!value.managed.length||value.managed.length>100000
          ||value.managed.some(a=>!Array.isArray(a)||a.length!==3||a.some(h=>!hex(h))))throw Error('invalid-native-dimension-provenance');
      for(let i=0;i<3;i++)if(new Set(value.managed.map(a=>key(a[i]))).size!==value.managed.length)throw Error('ambiguous-native-dimension-provenance');
      if(records){
        const flags=provenanceFlags(value.managed,index(records));
        for(const kind of ['point','nearest','radial','arc','angular','subedge']){
          const field=kind+'Sources';
          if(Boolean(flags[field])!==Boolean(value[field]))throw Error('native-dimension-'+kind+'-source-provenance-mismatch');
        }
      }
      return value;
    }
    function rebaseUnitRecords(provenance,records,scopes){
      validateProvenance(provenance,records);
      const byHandle=new Map();
      const lookup=index(records),converted=new Map(),links=new Map();
      const fail=()=>{throw Error('dxf-unit-conversion-native-dimension-association');};
      for(const scope of scopes){
        const byId=new Map(scope.objects.map(object=>[object.id,object]));
        for(const object of scope.objects){
          const raw=object.dxf?.raw||object.rawGroups||[],handle=key(get(raw,5));
          if(handle)byHandle.set(handle,byHandle.has(handle)?null:{object,scope,byId});
        }
      }
      const nativeObject=(handle,scope)=>{
        const entry=byHandle.get(handle),object=entry?.object,raw=object?.dxf?.raw;
        if(!raw||object.dxf.ownerId&&object.dxf.ownerId!==object.id||
           scope&&entry.scope!==scope||!entry.scope.owner||owner(raw)!==key(entry.scope.owner)||
           Number(get(raw,67,0))!==0)fail();
        return entry;
      };
      for(const tuple of provenance.managed){
        const [dimension,dictionary,association]=tuple.map(key);
        const ownedRecords=owned(lookup,dimension,dictionary,association);
        const {dict,record,at}=ownedRecords,{object:entity,scope,byId}=nativeObject(dimension);
        const prefix=record.slice(0,at);
        const kind=entity.kind==='arcLength'?'ARC_DIMENSION':entity.kind==='joggedRadius'?'LARGE_RADIAL_DIMENSION':'DIMENSION';
        if(get(entity.dxf.raw,0)!==kind||extension(entity.dxf.raw)!==dictionary||
           prefix.map(([code])=>code).join(',')!=='0,5,102,330,102,330'||
           prefix[2][1]!=='{ACAD_REACTORS'||key(prefix[3][1])!==dimension||prefix[4][1]!=='}'||
           dict.map(([code])=>code).slice(0,7).join(',')!=='0,5,330,100,280,281,3'||
           dict.length!==8||get(dict,100)!=='AcDbDictionary')fail();
        const original=packet(record,at),refs=references(entity,id=>byId.get(id));
        if(!sameNativeSlots(original,refs,handle=>nativeObject(handle,scope).object)||
           !sameOriginalBinding(entity,entity))fail();
        const handles=new Set([dimension,...original.blocks.filter(ref=>ref.active).map(ref=>ref.handle)]);
        for(const handle of handles){
          if(!links.has(handle))links.set(handle,{reactors:new Set(),definition:scope.definition});
          links.get(handle).reactors.add(association);
        }
        links.get(dimension).dictionary=dictionary;
        converted.set(dictionary,dict);
        converted.set(association,record.map(([code,value],i)=>
          i>at&&(code===10||code===20)?[code,scope.scale(value)]:[code,value]));
      }
      return {records:converted,links};
    }
    function anchor(source,type,p,byId,parameter){
      if(!source||source.readonly||source.floorId||source.planRole||!['cadLine','cadArc','cadCircle','cadEllipse','cadPoint','cadInsert'].includes(source.type))return null;
      const base={sourceId:source.id},options=[];
      if(type===1){
        const keys=source.type==='cadLine'?['a','b']:source.type==='cadArc'||source.type==='cadEllipse'&&!root.cadEllipse.full(source)?['start','end']:[];
        for(const k of keys)options.push({...base,kind:'point',key:k});
      }else if(type===2)options.push({...base,kind:'geometry96',feature:'midpoint'});
      else if(type===3)options.push({...base,kind:'point',key:'center'});
      else if(type===5)for(let value=0;value<4;value++)options.push({...base,kind:'geometry96',feature:'quadrant',value});
      else if(type===4&&source.type==='cadPoint')options.push({...base,kind:'point',key:'point'});
      else if(type===7&&source.type==='cadInsert')options.push({...base,kind:'point',key:'insertion'});
      // Verify the stored parameter by evaluating the curve below. Recovering it
      // from rounded WCS coordinates is unstable on thin, distant ellipses.
      else if(type===10){const a=nearestAnchor(source,parameter);if(a)options.push(a);}
      const matches=options.filter(a=>{try{return distance(resolve(a,byId)?.point,p)<1e-6;}catch{return false;}});
      return matches.length===1?matches[0]:null;
    }
    // A whole SPLINE uses its knot parameter. Span indices are local editor IDs and never DXF markers.
    function splineSpans(source){
      if(source?.curveFit?.kind!=='spline'||source.readonly||source.floorId||source.planRole)return [];
      const {degree,knots}=source.curveFit;
      if(!knots||source.dxf?.raw&&get(source.dxf.raw,0)!=='SPLINE')return [];
      const edges=root.cadPolyline.get(source).edges,spans=[];
      for(let i=degree;i<source.vertices.length;i++){
        if(knots[i]===knots[i+1])continue;
        const edge=edges[spans.length];if(edge?.type!=='cadBezier')return [];
        spans.push({edge,from:knots[i],to:knots[i+1]});
      }
      return spans.length===edges.length?spans:[];
    }
    function splineAnchor(source,parameter,point,byId){
      if(!Number.isFinite(parameter))return null;
      const all=splineSpans(source);
      if(source.closed&&all.length&&(parameter===all[0].from||parameter===all.at(-1).to))return null;
      const spans=all.filter(s=>s.from<=parameter&&parameter<=s.to);
      if(spans.length!==1)return null;
      const {edge,from,to}=spans[0],value=(parameter-from)/(to-from);
      const a={kind:'geometry96',sourceId:source.id,feature:'parameter',value,edgeId:edge.edgeId,topology:root.cadDimensionReferences.topology(source)};
      return distance(resolve(a,byId)?.point,point)<1e-6?a:null;
    }
    function splineReference(source,a,point,byId){
      if(a.kind!=='geometry96'||!a.topology||!['parameter','midpoint'].includes(a.feature)||distance(resolve(a,byId)?.point,point)>=1e-6)return null;
      const span=splineSpans(source).find(s=>s.edge.edgeId===a.edgeId);if(!span)return null;
      const parameter=span.from+(span.to-span.from)*(a.feature==='midpoint'?.5:a.value);
      const recovered=splineAnchor(source,parameter,point,byId);
      return recovered?.edgeId===a.edgeId?{source,type:10,point,parameter}:null;
    }

    function linearSubedges(source){
      if(!source||source.readonly||source.floorId||source.planRole||!root.cadPolyline.is(source)||source.curveFit||root.cadPolylineWidth?.isAffine(source))return [];
      const raw=source.dxf?.raw||[];
      if(raw.length&&(get(raw,0)!=='LWPOLYLINE'||[38,210,220].some(c=>Number(get(raw,c,0))!==0)||Number(get(raw,230,1))!==1))return [];
      return root.cadPolyline.get(source).edges;
    }
    function linearSubedgeAnchor(source,block,point,byId){
      const edge=linearSubedges(source)[block.marker-1];
      if(!edge||!['cadLine','cadArc'].includes(edge.type))return null;
      const base={sourceId:source.id,kind:'geometry96',edgeId:edge.edgeId};
      const {type,parameter}=block,direction=[edge.fromVertexId,edge.toVertexId];
      let result;
      if(type===1||type===13)result={...base,feature:'parameter',value:type===1?1:0,direction};
      else if(type===2)result={...base,feature:'midpoint'};
      else if(type===3&&edge.type==='cadArc')result={...base,feature:'center'};
      else if(type===5&&edge.type==='cadArc'){
        result=root.cadDimensionReferences.capture(point,{objectId:source.id,edgeId:edge.edgeId,kind:'quadrant'},byId);
      }else if(type===10){
        let value=parameter;
        if(edge.type==='cadArc'){
          if(parameter< -tau||parameter>2*tau)return null;
          const width=Math.abs(radians(edge.sweep));
          let span=turn((parameter-radians(edge.startAngle))*Math.sign(edge.sweep));
          if(tau-span<=parameterTolerance)span=0;
          value=span/width;
        }
        if(value< -parameterTolerance||value>1+parameterTolerance)return null;
        result={...base,feature:'parameter',value:Math.max(0,Math.min(1,value)),direction};
      }
      return result&&distance(resolve(result,byId)?.point,point)<1e-6?result:null;
    }
    function linearSubedgeReference(source,a,point,byId){
      const edges=linearSubedges(source);
      if(!edges.length||distance(resolve(a,byId)?.point,point)>=1e-6)return null;
      let index,type,value;
      if(a.kind==='vertex'){
        const vertex=source.vertices.findIndex(v=>v.id===a.vertexId);
        if(vertex<0)return null;
        index=vertex===0?0:vertex-1;
        type=vertex===0?13:1;
        value=vertex===0?0:1;
      }else if(a.kind==='geometry96'&&a.edgeId&&!a.topology){
        index=edges.findIndex(edge=>edge.edgeId===a.edgeId);
        if(a.feature==='parameter'){
          const edge=edges[index];if(!edge)return null;
          value=a.direction?.[0]===edge.toVertexId?1-a.value:a.value;
          type=value===0?13:value===1?1:10;
        }else{type=({midpoint:2,center:3,quadrant:5})[a.feature];value=type===2?.5:0;}
      }else return null;
      const edge=edges[index];
      if(!type||!edge||!['cadLine','cadArc'].includes(edge.type)||edge.type==='cadLine'&&[3,5].includes(type))return null;
      const parameter=edge.type==='cadArc'&&type!==3?turn(Math.atan2(point.y-edge.center.y,point.x-edge.center.x)):value;
      const marker=index+1;
      const captured=linearSubedgeAnchor(source,{type,marker,parameter},point,byId);
      if(!captured)return null;
      return {source,type,marker,parameter,point:{x:0,y:0},z:type===1||type===13?unsetReferenceZ:0};
    }
    function radialOwner(o,source,marker=0,reading=false){
      const edge=marker&&linearSubedges(source)[marker-1];
      if(marker?edge?.type!=='cadArc':!['cadCircle','cadArc'].includes(source?.type))return null;
      const slot=radialSlot(o);
      const module=slot==='jogged'?root.cadJoggedRadius:root.cadRadialPlacement;
      const match=module?.source(source,null,edge?.edgeId);
      const anchor=match&&(edge?{kind:slot==='jogged'?'jogged98':'radial',sourceId:source.id,edgeId:edge.edgeId,
        ...(slot==='radial'?{arcExtent:true,direction:[edge.fromVertexId,edge.toVertexId]}:{})}:module.anchor(source));
      if(!anchor)return null;
      const ownedSpan=slot==='jogged'?o.sourceArc:o.radialOptions99?.sourceArc;
      let candidate=slot==='radial'&&match.sourceArc&&!ownedSpan?
        {...o,radialOptions99:{...o.radialOptions99,version:1,sourceArc:match.sourceArc}}:o;
      // LARGE_RADIAL_DIMENSION stores extension angles counterclockwise even
      // when the polyline describes the same finite circular edge clockwise.
      if(reading&&marker&&slot==='jogged'&&ownedSpan&&match.sourceArc&&
         finiteEdgeDirection({type:'cadArc',center:o.center,radius:o.radius,...ownedSpan},edge)===-1)
        candidate={...o,sourceArc:{...match.sourceArc}};
      if(Boolean(ownedSpan)&&!match.sourceArc||!witnessMatches(candidate,slot,match))return null;
      return {candidate,anchor};
    }
    function fullArcSource(o,source){
      if(source?.type!=='cadArc')return null;
      const arc=root.cadArcLength?.source(source);
      return arc&&witnessMatches(o,'arc',{arc})?arc:null;
    }
    function spanEdge(source,ordinal){
      if(!source||source.readonly||source.floorId||source.planRole||!root.cadPolyline.is(source)||
        source.curveFit||root.cadPolylineWidth?.isAffine(source))return null;
      const edge=root.cadPolyline.get(source).edges[ordinal-1];
      return edge?.type==='cadArc'?edge:null;
    }
    function partialDxfReference(o,byId){
      if(o.type!=='cadDimension'||o.kind!=='arcLength'||o.association?.status==='detached')return null;
      const a=o.association?.anchors.arc;
      const witness=a&&resolve(a,byId);
      if(!witnessMatches(o,'arc',witness))return null;
      const source=byId(a.sourceId);
      if(a.periodic){
        // Full DXF ELLIPSE writes a 0–2π sweep along its own major axis.
        const {arc}=witness,axis=Math.atan2(source.major.y,source.major.x)*180/Math.PI;
        const from=cycle(arc.startAngle+Math.min(0,arc.sweep)-axis)/360;
        return {source,ordinal:0,from,to:from+Math.abs(arc.sweep)/360,periodic:true};
      }
      let ordinal=0,from=a.from,to=a.to,reverse=false;
      if(a.edgeId){
        if(!root.cadPolyline.is(source))return null;
        ordinal=root.cadPolyline.get(source).edges.findIndex(edge=>edge.edgeId===a.edgeId)+1;
        const edge=spanEdge(source,ordinal);
        if(!edge)return null;
        reverse=Boolean(a.direction&&edge.fromVertexId!==a.direction[0]);
      }else{
        const arc=root.cadArcLength.circularArc(source);
        if(!arc||source.type==='cadArc'&&from===0&&to===1)return null;
        // DXF writes both conic types counterclockwise.
        reverse=arc.sweep<0;
      }
      if(reverse)[from,to]=[1-to,1-from];
      return {source,ordinal,from,to};
    }
    function arcSpanFromDxf(o,source,span){
      const edge=span.ordinal&&spanEdge(source,span.ordinal);
      if(span.ordinal?!edge:!root.cadArcLength.circularArc(source,Boolean(span.periodic))||source.type==='cadArc'&&span.from===0&&span.to===1)return null;
      // The stored span follows the DXF edge, while the native dimension retains its witness order.
      const reversed=Boolean(edge&&Math.sign(edge.sweep)!==Math.sign(o.sweep));
      const anchor={kind:'arc96',sourceId:source.id,from:reversed?1-span.to:span.from,to:reversed?1-span.from:span.to,
        ...(span.periodic?{periodic:true}:{})};
      if(edge){
        anchor.edgeId=edge.edgeId;
        anchor.direction=reversed?[edge.toVertexId,edge.fromVertexId]:[edge.fromVertexId,edge.toVertexId];
      }
      const arc=resolve(anchor,id=>id===source.id?source:null)?.arc;
      if(!arc||!circleWitnessMatches(o,arc))return null;
      const [a,b]=arcParameters(o),[first,last]=arcParameters(arc);
      if(!sameArcParameter(a,first)||Math.abs((b-a)-(last-first))>parameterTolerance)return null;
      const after={...o,...arc,association:root.cadDimensionPartial.relation({...o,...arc},{arc:anchor})};
      after.segments=root.cadAnnotation2.segments(after);
      validate(after);
      after.dxf={...o.dxf,signature:root.architecturalDxf.signature(after)};
      return after;
    }
    function lineSources(source){
      if(!source||source.readonly||source.floorId||source.planRole)return [];
      const type=get(source.dxf?.raw||[],0);
      if(source.type==='cadLine'&&!source.mode&&(!type||type==='LINE'))return [source];
      if(root.cadPolyline.is(source)&&!source.curveFit&&!root.cadPolylineWidth?.isAffine(source)&&(!type||type==='LWPOLYLINE'))
        return root.cadPolyline.get(source).edges;
      return [];
    }
    function sameLine(line,points){
      return line?.type==='cadLine'&&(
        distance(line.a,points[0])<1e-6&&distance(line.b,points[1])<1e-6||
        distance(line.b,points[0])<1e-6&&distance(line.a,points[1])<1e-6
      );
    }
    function angularImport(o,raw,blocks,witness,byId,f){
      const D=root.architecturalDxf,S=root.cadAngularSource;
      if(!S||o.angularPlacement98?.method!=='lines'||(Number(get(raw,70))&15)!==2||
         get(raw,53)!=null&&o.angularPlacement98.textAngle==null)return null;
      const points=[[13,14],[15,10]].map(codes=>codes.map(code=>D.point(raw,code,f)));
      const refs=[],ends=[];
      for(const i of [0,1]){
        const block=blocks[2*i],source=witness(block.handle),edges=lineSources(source);
        const index=block.marker-(source?.type==='cadLine'?0:1),edge=edges[index];
        if(!sameLine(edge,points[i]))return null;
        if(block.parameter===1&&distance(edge.b,points[i][0])>=1e-6)return null;
        const ray=i===0?o.ray1:o.ray2;
        const end=distance(edge.a,ray)<1e-6?0:distance(edge.b,ray)<1e-6?1:null;
        const ref=S.capture(source,edge.edgeId||null);
        if(end===null||!ref)return null;
        refs.push(ref);ends.push(end);
      }
      const [first,second]=refs;
      const anchor={kind:'angular98',method:'lines',sourceId:first.sourceId,first,second,end1:ends[0],end2:ends[1]};
      const value=S.value(anchor,byId);
      return value&&witnessMatches(o,'angularSource',value)?anchor:null;
    }
    function angularReferences(o,byId){
      const a=o.association?.anchors.angularSource,S=root.cadAngularSource;
      if(!S||a?.method!=='lines'||o.angularPlacement98?.method!=='lines')return null;
      const value=S.value(a,byId);
      if(!witnessMatches(o,'angularSource',value))return null;
      const result=[];
      for(const [i,ref] of [a.first,a.second].entries()){
        const source=byId(ref.sourceId),edges=lineSources(source);
        const index=ref.edgeId?edges.findIndex(e=>e.edgeId===ref.edgeId):source?.type==='cadLine'&&edges.length===1?0:-1;
        const line=edges[index];
        if(line?.type!=='cadLine')return null;
        const marker=source.type==='cadLine'?0:index+1;
        // A native two-line angle takes its first non-vertex definition point as the ray.
        // Order its two definition points and the corresponding endpoint snaps together.
        const v=value.vertex;
        const sameRay=(line.a.x-v.x)*(line.b.x-v.x)+(line.a.y-v.y)*(line.b.y-v.y)>0;
        const reverse=sameRay&&(i===0?a.end1:a.end2)===1&&distance(line.a,v)>1e-7;
        const definition=reverse?{a:line.b,b:line.a}:line;
        for(const n of reverse?[1,0]:[0,1])
          result.push({source,line:definition,marker,type:angularSnapTypes[n],point:{x:0,y:0},parameter:n,z:unsetReferenceZ});
      }
      return result;
    }
    function references(o,byId){
      if(o.type!=='cadDimension'||o.association?.status==='detached'||!o.association)return null;
      const slot=radialSlot(o);
      if(slot){
        const a=o.association.anchors[slot],source=a&&byId(a.sourceId);
        const marker=a?.edgeId?linearSubedges(source).findIndex(e=>e.edgeId===a.edgeId)+1:0;
        if(a?.edgeId&&!marker)return null;
        const match=radialOwner(o,source,marker);
        if(!match||match.candidate!==o||Object.keys(a).length!==Object.keys(match.anchor).length||
            Object.entries(match.anchor).some(([key,value])=>key==='direction'?
              !Array.isArray(a.direction)||!value.every(id=>a.direction.includes(id)):a[key]!==value))return null;
        return [{source,type:3,marker,point:{x:0,y:0},parameter:0}];
      }
      if(o.kind==='arcLength'){
        const a=o.association.anchors.arc;
        if(a?.kind!=='arc96'||a.edgeId||a.from!==0||a.to!==1)return null;
        const source=byId(a.sourceId),arc=fullArcSource(o,source);
        if(!arc)return null;
        return arcParameters(arc).map((parameter,i)=>({source,type:arcSnapTypes[i],point:{x:0,y:0},parameter,z:i<2?unsetReferenceZ:0}));
      }
      if(o.kind==='angular')return angularReferences(o,byId);
      if(!['linear','aligned'].includes(o.kind||'aligned'))return null;
      const result=[];
      for(const slot of ['p1','p2']){
        const a=o.association.anchors[slot],source=a&&byId(a.sourceId);let type;
        if(root.cadPolyline.is(source)){
          result.push(source.curveFit?.kind==='spline'?splineReference(source,a,o[slot],byId):linearSubedgeReference(source,a,o[slot],byId));
          continue;
        }
        if(a?.kind==='point')type=({center:3,midpoint:2,point:4,insertion:7})[a.key]??1;
        else if(a?.kind==='geometry96'&&!a.edgeId)type=({center:3,midpoint:2,quadrant:5})[a.feature]??(a.feature==='parameter'?([0,1].includes(a.value)&&source?.type!=='cadCircle'&&!(source?.type==='cadEllipse'&&root.cadEllipse.full(source))?1:['cadCircle','cadArc','cadEllipse'].includes(source?.type)?10:null):null);
        let value;try{value=a&&resolve(a,byId);}catch{}
        const point=o[slot],nearestParameter=type===10?curveParameter(source,a):null,captured=value?.point&&distance(value.point,point)<1e-6&&anchor(source,type,point,byId,nearestParameter);
        if(!captured){result.push(null);continue;}
        let parameter=0;
        if(type===10)parameter=nearestParameter;
        else if(source.type==='cadLine')parameter=captured.key==='b'?1:type===2?.5:0;
        else if(['cadArc','cadCircle'].includes(source.type))parameter=Math.atan2(point.y-source.center.y,point.x-source.center.x);
        else if(source.type==='cadEllipse')parameter=root.cadEllipse.parameter(source,point);
        result.push({source,type,point,parameter:Number.isFinite(parameter)?parameter:0});
      }
      return result.some(Boolean)?result:null;
    }
    function read(objects,records,f=1){return readScopes([{objects}],records,f);}
    function readScopes(scopes,records,f=1){
      if(!Number.isFinite(f)||f<=0)throw Error('invalid-native-dimension-unit-factor');
      const map=index(records),managed=[],warnings=[],counts=new Map();
      for(const {objects} of scopes)for(const o of objects){
        const h=key(get(o.dxf?.raw||o.rawGroups||[],5));
        if(h)counts.set(h,(counts.get(h)||0)+1);
      }
      for(const {objects,blockHeader} of scopes){
        const blockOwner=blockHeader&&owner(blockHeader),handles=new Map(),byId=new Map(objects.map(o=>[o.id,o]));
        for(const o of objects){
          const h=key(get(o.dxf?.raw||o.rawGroups||[],5));
          if(h&&counts.get(h)===1)handles.set(h,o);
        }
        for(let i=0;i<objects.length;i++){
          const o=objects[i],raw=o.dxf?.raw||[];
          const slot=radialSlot(o),arcOwner=o.kind==='arcLength',angularOwner=o.angularPlacement98?.method==='lines';
          if(o.type!=='cadDimension'||!slot&&!arcOwner&&!angularOwner&&!['linear','aligned'].includes(o.kind||'aligned')||Number(get(raw,67,0)))continue;
          try{
            const dh=extension(raw),dict=dh&&map.get(dh),entry=dict&&get(dict,0)==='DICTIONARY'?dictionaryEntry(dict):null;
            const span=arcOwner&&!entry&&root.cadArcLength.readDxfSpan(raw);
            if(!entry&&!span)continue;
            const h=key(one(raw,5));
            if(counts.get(h)!==1||blockHeader&&(!blockOwner||owner(raw)!==blockOwner))throw Error('foreign-native-dimension-owner-scope');
            if(span){
              const source=handles.get(span.target),sourceRaw=source?.dxf?.raw||[];
              const sameScope=owner(raw)&&owner(sourceRaw)===owner(raw)&&!Number(get(sourceRaw,67,0));
              const after=sameScope&&arcSpanFromDxf(o,source,span);
              if(!after)throw Error('stale-partial-arc-span');
              objects[i]=after;byId.set(o.id,after);continue;
            }
            const q=owned(map,h,dh,entry.handle),{blocks,radial,arc,angular}=packet(q.record,q.at);
            if(radial!==Boolean(slot)||arc!==arcOwner||angular!==angularOwner)throw Error('native-dimension-reference-kind-mismatch');
            const anchors={};
            let candidate=o;
            const witness=handle=>{
              const source=handles.get(handle);
              if(source&&(owner(source.dxf?.raw||[])!==owner(raw)||Number(get(source.dxf?.raw||[],67,0))))throw Error('foreign-native-dimension-source-scope');
              return source;
            };
            if(radial){
              const decoded=radialOwner(o,witness(blocks[0].handle),blocks[0].marker,true);
              if(!decoded)throw Error('stale-native-radial-witness');
              candidate=decoded.candidate;anchors[slot]=decoded.anchor;
            }else if(arc){
              const handle=blocks[0].handle,source=witness(handle),span=fullArcSource(o,source);
              if(!span||blocks.some(b=>b.handle!==handle))throw Error('stale-native-arc-witness');
              if(arcParameters(span).some((value,i)=>Math.abs(value-blocks[i].parameter)>1e-8))throw Error('stale-native-arc-parameter');
              anchors.arc=root.cadArcLength.anchor(source);
            }else if(angular){
              const a=angularImport(o,raw,blocks,witness,id=>byId.get(id),f);
              if(!a)throw Error('stale-native-angular-witness');
              anchors.angularSource=a;
            }else for(const[n,b]of blocks.entries()){
              if(!b.active)continue;
              const {type}=b,position=['p1','p2'][n],p={x:b.point.x*f,y:b.point.y*f};
              const unsetPoint=b.subedge&&p.x===0&&p.y===0;
              if(![p.x,p.y].every(Number.isFinite)||!unsetPoint&&distance(p,o[position])>=1e-6)throw Error('stale-native-dimension-witness');
              const source=witness(b.handle),lookup=id=>byId.get(id);
              const a=b.subedge?linearSubedgeAnchor(source,b,o[position],lookup):type===10&&source?.curveFit?.kind==='spline'?splineAnchor(source,b.parameter,p,lookup):anchor(source,type,p,lookup,b.parameter);
              if(!a)throw Error('unavailable-native-dimension-source');anchors[position]=a;
            }
            const after={...candidate,association:root.cadDimensionPartial.relation(candidate,anchors)};validate(after);
            after.dxf={...o.dxf,signature:root.architecturalDxf.signature(after)};objects[i]=after;byId.set(o.id,after);managed.push([h,dh,entry.handle]);
          }catch(error){warnings.push('Native DIMASSOC retained without activation: '+o.id+' '+error.message);}
        }
      }
      return {warnings,...(managed.length?{provenance:{version:1,managed,...provenanceFlags(managed,map)}}:{})};
    }
    function originalModel(o){
      try{return JSON.parse(o.dxf.signature);}catch{return null;}
    }
    function originalBlockObject(o,base){
      const saved=originalModel(o);
      if(!saved||saved.type!==o.type||o.dxf.ownerId&&o.dxf.ownerId!==o.id)return null;
      const original={...saved,id:o.id,dxf:o.dxf};
      const B=root.cadBlocks;
      try{
        const local=B.transformLeaf(original,B.matrix({x:-base.x,y:-base.y}),{approximate:true});
        return root.architecturalDxf.signature(local)===root.architecturalDxf.signature(o)?original:null;
      }catch{return null;}
    }
    function binding(o){
      const ref=a=>[a.sourceId,a.edgeId??null,a.type??null];
      return Object.entries(o?.association?.anchors||{}).sort(([a],[b])=>a.localeCompare(b)).map(([slot,a])=>[
        slot,a.kind,a.kind==='angular98'&&a.method==='lines'
          ?[ref(a.first),ref(a.second)]
          :[ref(a),a.key??null,a.feature??null,a.value??null,a.vertexId??null,a.from??null,a.to??null,a.direction??null],
      ]);
    }
    function sameBinding(a,b){return JSON.stringify(binding(a))===JSON.stringify(binding(b));}
    function sameOriginalBinding(original,after){
      const stored=originalModel(original);
      return Boolean(stored?.association&&sameBinding(stored,after));
    }
    function sameNativeSlots(original,refs,sourceFor,{rewriteMarkers=false}={}){
      function matchesMarker(block,ref){
        if(block.marker===(ref.marker||0))return true;
        if(!rewriteMarkers||!original.angular||!ref.line?.edgeId||block.marker<1||ref.marker<1)return false;
        const saved=originalModel(ref.source);
        if(!saved||!root.cadPolyline.is(saved))return false;
        const previous=saved.vertices?.[block.marker-1]?.outgoing;
        return previous?.id===ref.line.edgeId&&!previous.bulge;
      }
      return refs&&original.blocks.length>=refs.length&&original.blocks.every((ref,i)=>
        ref.active===Boolean(refs[i])&&(!ref.active||ref.type===refs[i].type&&sourceFor(ref.handle)===refs[i].source&&matchesMarker(ref,refs[i])));
    }
    function breaksBinding(changes,protection,byId){
      if(!protection)return false;
      const affected=protection.affected(changes.flatMap(c=>c.before?[c.before]:[]));
      if(!affected.length)return false;
      const changed=new Map(changes.map(c=>[(c.before||c.after).id,c.after]));
      const proposed=id=>changed.has(id)?changed.get(id):byId(id);
      return affected.some(o=>protection.matchesBinding(o,byId)&&!protection.matchesBinding(proposed(o.id),proposed));
    }
    function hasOpaqueBlockTransfer(archive,changes){
      const moved=new Set();
      for(const {before,after} of changes){
        if(!before||after||before.dxf?.ownerId&&before.dxf.ownerId!==before.id)continue;
        for(const [code,value] of before.dxf?.raw||before.rawGroups||[]){
          if(code===5&&hex(value)&&key(value)!=='0')moved.add(key(value));
        }
      }
      return moved.size>0&&root.architecturalDxf.hasOpaqueDimensionTarget(archive,moved);
    }
    function breaksBlockScope(archive,objects,definitions,definition,changes){
      if(hasOpaqueBlockTransfer(archive,changes))return true;
      if(!archive?.dimensionAssociations104?.managed?.length||!changes.some(c=>c.before?.dxf?.raw))return false;
      const protection=inactiveDetachment(archive,objects,definitions,{includeManaged:true,definitionReactors:true});
      const affected=protection?.affected(changes.flatMap(c=>c.before?[c.before]:[]));
      if(!affected?.length)return false;
      const previous=new Map(objects.map(o=>[o.id,o])),local=new Map(definition.objects.map(o=>[o.id,o]));
      const proposed=new Map(changes.map(c=>[(c.before||c.after).id,c.after]));
      const model=id=>proposed.has(id)?proposed.get(id):previous.get(id);
      return affected.some(dimension=>{
        if(!protection.matchesBinding(dimension,id=>previous.get(id)))return false;
        const lookup=local.has(dimension.id)?id=>local.get(id):model;
        return !protection.matchesBinding(lookup(dimension.id),lookup);
      });
    }
    const sameArcParameter=(a,b)=>Math.abs(turn(a-b+Math.PI)-Math.PI)<=parameterTolerance;
    function containsArcWitness(frame,first,last){
      const width=turn(last-first);
      if(!frame||width<=parameterTolerance||tau-width<=parameterTolerance)return false;
      const progress=turn(first-frame.nativeStart);
      return (tau-progress<=parameterTolerance?0:progress)+width<=frame.width+parameterTolerance;
    }
    function breaksOpaqueArcWitness(archive,objects,plan){
      const objectSection=archive?.sections?.find(section=>section.name==='OBJECTS');
      if(!objectSection)return false;
      const edits=new Map();
      for(const before of plan.before||[]){
        if(before.type!=='cadArc'||!before.dxf?.raw||before.dxf.ownerId&&before.dxf.ownerId!==before.id)continue;
        // In a split, only the first surviving piece keeps the original DXF handle.
        const after=plan.after.find(object=>object.id===before.id);
        if(after?.type!=='cadArc'||get(before.dxf.raw,0)!=='ARC')continue;
        const moved=distance(before.center,after.center)>1e-6||Math.abs(before.radius-after.radius)>1e-6;
        if(!moved&&before.startAngle===after.startAngle&&before.sweep===after.sweep)continue;
        const handle=key(get(before.dxf.raw,5));
        if(hex(handle)&&handle!=='0')edits.set(handle,{before,after,moved});
      }
      if(!edits.size)return false;
      const D=root.architecturalDxf,records=D.records(objectSection.pairs),byHandle=index(records);
      const managed=new Set((archive.dimensionAssociations104?.managed||[]).map(([, ,handle])=>key(handle)));
      for(const record of records){
        const handle=key(get(record,5));
        if(get(record,0)!=='DIMASSOC'||managed.has(handle))continue;
        if(!record.some(([code,value])=>code===331&&edits.has(key(value))))continue;
        const at=record.findIndex(([code,value])=>code===100&&value==='AcDbDimAssoc');
        if(at<0)continue;
        const dimHandle=key(get(record.slice(at+1),330)),dictHandle=owner(record.slice(0,at));
        const dimension=objects.find(object=>object.type==='cadDxfRecord'&&object.recordType==='ARC_DIMENSION'&&
          key(get(object.rawGroups||[],5))===dimHandle);
        if(!dimension)continue;
        let decoded;
        try{
          if(extension(dimension.rawGroups)!==dictHandle)continue;
          const q=owned(byHandle,dimHandle,dictHandle,handle);
          decoded=packet(q.record,q.at);
        }catch{continue;}
        if(!decoded.arc)continue;
        const [first,last,center]=decoded.blocks;
        const edit=edits.get(first.handle);
        if(!edit||first.handle!==last.handle||first.handle!==center.handle||
          owner(edit.before.dxf.raw)!==owner(dimension.rawGroups)||
          !sameArcParameter(center.parameter,first.parameter))continue;
        const from=parameterFrame(edit.before),to=parameterFrame(edit.after);
        if(!containsArcWitness(from,first.parameter,last.parameter))continue;
        if(edit.moved||!containsArcWitness(to,first.parameter,last.parameter))return true;
        // Retaining the coordinate is insufficient when the saved snap was an actual endpoint.
        if(sameArcParameter(first.parameter,from.nativeStart)&&!sameArcParameter(first.parameter,to.nativeStart)||
          sameArcParameter(last.parameter,from.nativeStart+from.width)&&!sameArcParameter(last.parameter,to.nativeStart+to.width))return true;
      }
      return false;
    }
    function gripBreaksBinding(plan,protection,byId,{boundaryFragments}={}){
      if(!protection||plan.copy)return false;
      const affected=protection.affected(plan.before);
      if(!affected.length)return false;
      const afterById=new Map(plan.after.map(o=>[o.id,o])),owners=new Map(plan.before.map(o=>[o.id,o]));
      for(const before of affected){
        owners.set(before.id,before);
        const after=afterById.get(before.id);
        for(const id of new Set([...sourceIds(before),...(after?sourceIds(after):[])])){
          const source=byId(id);
          if(source&&!owners.has(id))owners.set(id,source);
        }
      }
      // Apply the same attachment update to the grip owners and their known dependents.
      const positions=new Map([...owners.keys()].map((id,index)=>[id,index]));
      const changes=plan.before.map(before=>({before,after:afterById.get(before.id)||null,index:positions.get(before.id)}));
      return breaksBinding(augment([...owners.values()],changes,{boundaryFragments}),protection,byId);
    }
    function unchangedWitness(o){
      const saved=originalModel(o);
      if(saved?.type!==o.type)return false;
      const fields={
        cadLine:['a','b'],cadArc:['center','radius','startAngle','sweep'],cadCircle:['center','radius'],
        cadEllipse:['center','major','ratio','startParam','sweepParam'],
        cadPoint:['point'],cadInsert:['matrix','blockName'],
        cadPolyline:['vertices','closed','curveFit','affine'],
      }[o.type];
      return Boolean(fields?.every(field=>JSON.stringify(o[field])===JSON.stringify(saved[field])));
    }
    function unchangedPointBlock(o,saved,slot,block,ref,sourceFor,f){
      if(!saved||!block||block.active!==Boolean(ref)||distance(saved[slot],o[slot])>=1e-6)return false;
      const before=saved.association?.anchors?.[slot],after=o.association?.anchors?.[slot];
      if(JSON.stringify(before)!==JSON.stringify(after))return false;
      return !ref||block.type===ref.type&&sourceFor(block.handle)===ref.source&&unchangedWitness(ref.source)&&
        (block.subedge?block.marker===ref.marker:distance({x:block.point.x*f,y:block.point.y*f},o[slot])<1e-6);
    }
    function write(objects,records,{f=1,fresh,handle,provenance=null,protects=()=>false}={}){
      return writeScopes([{objects,managed:provenance?.managed||[]}],records,{
        f,fresh,handle:object=>handle(object),provenance,protects
      })[0];
    }
    function writeScopes(scopes,records,{f=1,fresh,handle,provenance=null,protects=()=>false}={}){
      if(!Number.isFinite(f)||f<=0)throw Error('invalid-native-dimension-unit-factor');
      if(provenance)validateProvenance(provenance,records);
      const map=index(records);
      return scopes.map(scope=>writeScope(scope.objects,records,map,scope.managed,
        {f,fresh,handle:object=>handle(object,scope),protects}));
    }
    function writeScope(objects,records,map,managed,{f,fresh,handle,protects}){
      const byId=new Map(objects.map(o=>[o.id,o])),originals=new Map(),extensions=new Map(),reactors=new Map(),angularLines=new Map(),preservedDimensions=new Set(),known=new Set(),warnings=[],exported=new Set();
      for(const o of objects){const r=o.dxf?.raw;if(!r||o.dxf.ownerId&&o.dxf.ownerId!==o.id)continue;const h=key(get(r,5));if(h)originals.set(h,originals.has(h)?null:o);}
      const retained=new Map();
      function removeEntry(q){const entry=dictionaryEntry(q.dict);q.dict.splice(entry.at,2);records.splice(records.indexOf(q.record),1);map.delete(key(get(q.record,5)));}
      for(const tuple of managed){
        const [h,dh,ah]=tuple.map(key),q=owned(map,h,dh,ah),o=originals.get(h);
        if(originals.has(h)&&!o)throw Error('ambiguous-native-dimension-owner');
        const refs=o&&references(o,id=>byId.get(id));
        if(protects(h)){
          if(!o)throw Error('native-dimension-deleted-owner-has-foreign-dictionary');
          const original=packet(q.record,q.at);
          if(!sameNativeSlots(original,refs,handle=>originals.get(handle),{rewriteMarkers:true})||!sameOriginalBinding(o,o)){
            const witnesses=original.blocks.filter(ref=>ref.active).map(ref=>originals.get(ref.handle));
            if(witnesses.some(source=>!source))throw Error('native-dimension-deleted-source-has-foreign-reference');
            if(witnesses.some(source=>!unchangedWitness(source)))throw Error('native-dimension-reference-protected');
            preservedDimensions.add(o.id);
            warnings.push('Externally referenced DIMASSOC and original dimension retained: '+o.id);
            continue;
          }
        }
        if(!refs){
          removeEntry(q);
          if(!o){if(q.dict.some(p=>p[0]===3||p[0]>=1000))throw Error('native-dimension-deleted-owner-has-foreign-dictionary');records.splice(records.indexOf(q.dict),1);map.delete(dh);}
        }else retained.set(o.id,{...q,handle:ah});
        known.add(ah);
      }
      const addReactor=(id,h)=>{if(!reactors.has(id))reactors.set(id,new Set());reactors.get(id).add(h);};
      for(const o of objects){
        const refs=references(o,id=>byId.get(id));if(!refs)continue;
        const dimensionHandle=handle(o),r=o.dxf?.raw||[],own=(!o.dxf?.ownerId||o.dxf.ownerId===o.id),dh=own&&extension(r);
        const old=retained.get(o.id);let dict=old?.dict;
        if(!dict&&dh){
          const h=key(dimensionHandle);
          dict=map.get(dh);
          if(!dict||get(dict,0)!=='DICTIONARY'||owner(dict)!==h)throw Error('invalid-native-dimension-dictionary-owner');
          const entry=dictionaryEntry(dict);
          if(entry){
            // Keep the native owner and its picture together with its original packet.
            if(o.kind==='angular'&&(Number(get(r,70))&15)===2&&originals.get(h)===o)preservedDimensions.add(o.id);
            warnings.push('Unmanaged native DIMASSOC retained; PPRJ reassociation not exported: '+o.id);
            continue;
          }
        }
        if(!records.some(r=>get(r,0)==='DICTIONARY'&&(!owner(r)||owner(r)==='0')))records.unshift([[0,'DICTIONARY'],[5,fresh()],[330,'0'],[100,'AcDbDictionary'],[280,0],[281,1]]);
        if(!dict){dict=[[0,'DICTIONARY'],[5,fresh()],[330,dimensionHandle],[100,'AcDbDictionary'],[280,1],[281,1]];records.push(dict);map.set(key(get(dict,5)),dict);}
        const radial=Boolean(radialSlot(o)),arc=o.kind==='arcLength',angular=o.kind==='angular';
        const oldPacket=old&&packet(old.record,old.at),pointSlots=['p1','p2'];
        const saved=!radial&&!arc&&!angular&&oldPacket?originalModel(o):null;
        const preservedSlots=saved?pointSlots.map((slot,i)=>
          unchangedPointBlock(o,saved,slot,oldPacket.blocks[i],refs[i],h=>originals.get(h),f)):[];
        const dictHandle=get(dict,5),associationHandle=old?.handle||fresh(),flags=radial?2:refs.reduce((n,r,i)=>n+(r?1<<i:0),0),body=[[100,'AcDbDimAssoc'],[330,dimensionHandle],[90,flags],[70,0],[71,0]];
        for(const [i,ref]of refs.entries()){
          const p=ref?.point||o[pointSlots[i]];
          // The two ordinary point references are independent. A change to one
          // should leave the other block's accepted native data as authored.
          if(preservedSlots[i])body.push(...oldPacket.blocks[i].raw);
          else body.push([1,'AcDbOsnapPointRef'],[72,ref?.type||0],[331,ref?handle(ref.source):'0'],[73,arc||radial||angular||ref?.marker?2:0],[91,ref?.marker||0],[40,ref?.parameter||0],[10,p.x/f],[20,p.y/f],[30,ref?.z||0],[332,'0'],[74,0],[92,0],[75,0]);
          if(ref)addReactor(ref.source.id,associationHandle);
        }
        const prefix=old?clone(old.record.slice(0,old.at)):[[0,'DIMASSOC'],[5,associationHandle],[102,'{ACAD_REACTORS'],[330,dimensionHandle],[102,'}'],[330,dictHandle]];
        const record=[...prefix,...body];
        if(old){
          const unchanged=arc||radial||angular
            ? oldPacket.arc===arc&&oldPacket.radial===radial&&oldPacket.angular===angular&&
              oldPacket.blocks.every((b,i)=>b.handle===key(handle(refs[i].source))&&b.marker===(refs[i].marker||0)&&Math.abs(b.parameter-refs[i].parameter)<1e-8)
            : preservedSlots.length===pointSlots.length&&preservedSlots.every(Boolean);
          if(!unchanged){
            records[records.indexOf(old.record)]=record;
            map.set(key(associationHandle),record);
          }
        }
        else{records.push(record);map.set(key(associationHandle),record);dict.push([3,'ACAD_DIMASSOC'],[360,associationHandle]);}
        extensions.set(o.id,dictHandle);if(angular)angularLines.set(o.id,[refs[0].line,refs[2].line]);addReactor(o.id,associationHandle);known.add(associationHandle);exported.add(o.id);
        if(refs.some((r,i)=>!r&&o.association.anchors[['p1','p2'][i]]))warnings.push('Unsupported native DIMASSOC point omitted; full relation remains in PPRJ: '+o.id);
      }
      return {extensions,reactors,angularLines,preservedDimensions,known,warnings,exported};
    }
    function inactiveDetachment(archive,objects,definitions,{includeManaged=false,definitionReactors=false,externalObjects=[]}={}){
      const section=archive?.sections?.find(s=>s.name==='OBJECTS');
      if(!section)return null;
      const D=root.architecturalDxf,records=D.records(section.pairs),map=index(records);
      const before=archive.dimensionAssociations104||null,managed=new Set((before?.managed||[]).map(row=>key(row[0])));
      const byId=new Map(),byPacket=new Map(),ownerCounts=new Map(),managedOwners=new Map(),ownerIds=new Map();
      function watch(h,dh,entry,q,p,flags){
        const candidate={flags,packet:p,tuple:[h,dh,entry.handle],dict:q.dict,record:q.record,pointer:entry.at+1,
          reactorOwners:new Set([h,...p.blocks.map(b=>b.handle)]),blocked:false};
        byPacket.set(entry.handle,candidate);
        return candidate;
      }
      if(includeManaged)for(const tuple of before?.managed||[]){
        const [h,dh,ah]=tuple.map(key),q=owned(map,h,dh,ah),entry=dictionaryEntry(q.dict);
        managedOwners.set(h,watch(h,dh,entry,q,packet(q.record,q.at),[]));
      }
      const writableScopes=definitionReactors?[objects,externalObjects,...definitions.map(d=>d.objects)]:[objects];
      const fragmentCopy=o=>root.cadPolyline.is(o)&&o.dxf?.ownerId&&o.dxf.ownerId!==o.id;
      for(const scope of writableScopes)for(const o of scope){
        if(fragmentCopy(o))continue;
        const h=key(get(o.dxf?.raw||o.rawGroups||[],5));
        if(h){
          ownerCounts.set(h,(ownerCounts.get(h)||0)+1);
          if(includeManaged&&scope===objects)ownerIds.set(h,o.id);
        }
      }
      for(const o of objects){
        if(o.type!=='cadDimension'||o.association||o.dxf?.ownerId&&o.dxf.ownerId!==o.id)continue;
        const raw=o.dxf?.raw||[],h=key(get(raw,5)),entity=get(raw,0),subtype=Number(get(raw,70))&15;
        if(managed.has(h)||ownerCounts.get(h)!==1||Number(get(raw,67,0)))continue;
        const kind=entity==='ARC_DIMENSION'&&o.kind==='arcLength'?'arc':
          entity==='LARGE_RADIAL_DIMENSION'&&o.kind==='joggedRadius'||
          entity==='DIMENSION'&&(o.kind==='radius'&&subtype===4||o.kind==='diameter'&&subtype===3)?'radial':
          entity==='DIMENSION'&&o.kind==='angular'&&subtype===2?'angular':
          entity==='DIMENSION'&&(o.kind==='linear'&&subtype===0||o.kind==='aligned'&&subtype===1)?'linear':null;
        if(!kind)continue;
        try{
          const dh=extension(raw),dict=map.get(dh),entry=dict&&dictionaryEntry(dict);
          if(!entry)continue;
          const q=owned(map,h,dh,entry.handle),p=packet(q.record,q.at);
          const packetKind=p.arc?'arc':p.radial?'radial':p.angular?'angular':'linear';
          if(packetKind!==kind)continue;
          const flags=kind==='linear'?[]:[kind+'Sources'];
          if(p.blocks.some(b=>b.active&&[4,7].includes(b.type)))flags.push('pointSources');
          if(p.blocks.some(b=>b.active&&b.type===10))flags.push('nearestSources');
          if(p.blocks.some(b=>b.subedge))flags.push('subedgeSources');
          byId.set(o.id,watch(h,dh,entry,q,p,flags));
        }catch{/* An unmodeled native record is kept unchanged. */}
      }
      if(!byPacket.size)return null;
      const inspect=(raw,ownerHandle)=>{
        const groups=[];
        for(const [i,[code,value]] of raw.entries()){
          if(code===102){
            if(String(value).startsWith('{'))groups.push(value);
            else if(value==='}')groups.pop();
          }
          if(code!==1005&&(code<320||code>369))continue;
          const candidate=byPacket.get(key(value));
          if(!candidate||candidate.record===raw||candidate.dict===raw&&candidate.pointer===i)continue;
          if(ownerHandle&&code===330&&groups.length===1&&groups[0]==='{ACAD_REACTORS'&&candidate.reactorOwners.has(ownerHandle))continue;
          candidate.blocked=true;
        }
      };
      for(const scope of writableScopes)for(const o of scope){
        const raw=o.dxf?.raw||o.rawGroups||[],h=key(get(raw,5));
        // Opaque entities bypass the writer's known-reactor cleanup.
        const writable=['cadDimension','cadLine','cadArc','cadCircle','cadEllipse','cadPoint','cadInsert'].includes(o.type)||root.cadPolyline.is(o);
        // The DXF writer removes inherited DIMASSOC reactors on copied geometry.
        // Other foreign pointers, including XDATA, must still protect their owners.
        const liveRaw=fragmentCopy(o)?D.withoutRetiredReactors(raw,new Set(byPacket.keys())):raw;
        inspect(liveRaw,writable&&ownerCounts.get(h)===1&&(!o.dxf?.ownerId||o.dxf.ownerId===o.id)?h:null);
        inspect(o.dxf?.leaderAnnotation107?.raw||[]);inspect(o.dxf?.leaderAnnotation107?.glyphRaw||[]);
      }
      for(const b of definitions){
        inspect(b.dxfHeader||[]);inspect(b.dxfEnd||[]);
        if(!definitionReactors)for(const o of b.objects){
          inspect(o.dxf?.raw||o.rawGroups||[]);
          inspect(o.dxf?.leaderAnnotation107?.raw||[]);inspect(o.dxf?.leaderAnnotation107?.glyphRaw||[]);
        }
      }
      for(const b of archive.preservedBlocks||[]){
        inspect(b.rawHeader||[]);inspect(b.rawEnd||[]);
        for(const raw of b.rawRecords||[])inspect(raw);
      }
      for(const s of archive.sections)if(s!==section)inspect(s.pairs);
      for(const raw of records)inspect(raw);
      const eligible=o=>Boolean(o&&byId.has(o.id)&&!byId.get(o.id).blocked);
      function register(added){
        if(!added.length)return null;
        const after={version:1,...before,managed:[...(before?.managed||[]),...added.map(c=>c.tuple)]};
        for(const {flags} of added)for(const flag of flags)after[flag]=true;
        validateProvenance(after,records);
        return {before,after};
      }
      const protectsHandle=h=>Boolean(managedOwners.get(key(h))?.blocked);
      const protects=o=>Boolean(o&&(!o.dxf?.ownerId||o.dxf.ownerId===o.id)&&protectsHandle(get(o.dxf?.raw||[],5)));
      const bySource=new Map();
      if(includeManaged)for(const o of objects){
        if(o.type!=='cadDimension'||!o.association||!protects(o))continue;
        for(const id of new Set([o.id,...sourceIds(o)])){
          if(!bySource.has(id))bySource.set(id,[]);
          bySource.get(id).push(o);
        }
      }
      return {
        eligible,protectsHandle,protects,
        affected(owners){return [...new Set(owners.flatMap(o=>bySource.get(o.id)||[]))];},
        matchesBinding(o,lookup){
          if(!o||!sameOriginalBinding(o,o))return false;
          const managed=managedOwners.get(key(get(o.dxf?.raw||[],5)));
          if(!managed)return false;
          return Boolean(sameNativeSlots(managed.packet,references(o,lookup),handle=>{
            const owner=ownerCounts.get(handle)===1?lookup(ownerIds.get(handle)):null;
            return owner&&(!owner.dxf?.ownerId||owner.dxf.ownerId===owner.id)&&key(get(owner.dxf?.raw||[],5))===handle?owner:null;
          },{rewriteMarkers:true}));
        },
        plan(changes){return register(changes.filter(c=>eligible(c.before)).map(c=>byId.get(c.before.id)));},
        reassociate(original,updated){
          if(!eligible(original)||original.id!==updated?.id||original.kind!==updated.kind)return null;
          const candidate=byId.get(original.id);
          const refs=references(updated,id=>objects.find(o=>o.id===id));
          if(!refs||refs.some((ref,i)=>!ref&&updated.association.anchors[['p1','p2'][i]]))return null;
          return register([candidate]);
        },
      };
    }
    function applyInactiveDetachment(archive,change,inverse=false){
      const before=inverse?change.after:change.before,after=inverse?change.before:change.after;
      if(!archive||JSON.stringify(archive.dimensionAssociations104||null)!==JSON.stringify(before))
        throw Error('stale-native-dimension-detachment');
      const result={...archive};
      if(after){
        const records=root.architecturalDxf.records(archive.sections.find(s=>s.name==='OBJECTS')?.pairs||[]);
        validateProvenance(after,records);
        result.dimensionAssociations104=after;
      }else delete result.dimensionAssociations104;
      return result;
    }
    function disposablePacketHeader(q,dimensionHandle){
      const header=q.record.slice(0,q.at),reactorsAt=header.findIndex(([code])=>code===102);
      if(reactorsAt>=0){
        const [start,target,end]=header.splice(reactorsAt,3);
        if(start[1]!=='{ACAD_REACTORS'||target?.[0]!==330||key(target[1])!==dimensionHandle||
          end?.[0]!==102||end[1]!=='}')return false;
      }
      return header.every(([code])=>[0,5,100,330].includes(code));
    }
    function planBlockDimensionRemoval(archive,removed,members){
      const before=archive?.dimensionAssociations104;
      if(!before)return null;
      const tuples=new Map(before.managed.map(row=>[key(row[0]),row]));
      const ownedDimensions=removed.map(({before:o})=>o).filter(o=>
        o.type==='cadDimension'&&(!o.dxf?.ownerId||o.dxf.ownerId===o.id)&&tuples.has(key(get(o.dxf?.raw||[],5))));
      if(!ownedDimensions.length)return null;
      const rawRecords=archive.sections.find(s=>s.name==='OBJECTS')?.pairs||[];
      const lookup=index(root.architecturalDxf.records(rawRecords)),packets=new Map(),reactors=new Map();
      for(const o of ownedDimensions){
        const raw=o.dxf.raw,h=key(get(raw,5)),[,dictionary,association]=tuples.get(h).map(key);
        const q=owned(lookup,h,dictionary,association);
        if(extension(raw)!==dictionary||!disposablePacketHeader(q,h))return {blocked:true};
        packets.set(association,dictionary);
        for(const {active,handle} of packet(q.record,q.at).blocks){
          if(!active)continue;
          if(!reactors.has(handle))reactors.set(handle,new Set());
          reactors.get(handle).add(association);
        }
      }
      const managed=before.managed.filter(([, ,association])=>!packets.has(key(association)));
      const next=managed.length?{version:1,managed,...provenanceFlags(managed,lookup)}:null;
      const updated=members.map(o=>{
        const raw=o.dxf?.raw;
        if(!raw||o.dxf.ownerId&&o.dxf.ownerId!==o.id)return o;
        const retired=reactors.get(key(get(raw,5)));
        if(!retired)return o;
        const kept=root.architecturalDxf.withoutRetiredReactors(raw,retired);
        return kept===raw?o:{...o,dxf:{...o.dxf,raw:kept}};
      });
      return {members:updated,packets,provenance:{before,after:next}};
    }
    // EXPLODE may remove a fully decoded native association, but never a dictionary
    // with other records. The writer removes this same validated ownership chain.
    function releasesGroup(dimension,group,archive){
      if(dimension.dxf?.ownerId&&dimension.dxf.ownerId!==dimension.id)return false;
      const h=key(get(dimension.dxf?.raw||[],5));
      const tuples=(archive?.dimensionAssociations104?.managed||[]).filter(row=>key(row[0])===h);
      if(!h||tuples.length!==1||group.length!==3)return false;
      const [,dh,ah]=tuples[0].map(key),[,entry]=group;
      const isDictionary=group[0][1]==='{ACAD_XDICTIONARY'&&entry[0]===360&&key(entry[1])===dh;
      const isReactor=group[0][1]==='{ACAD_REACTORS'&&entry[0]===330&&key(entry[1])===ah;
      if(!isDictionary&&!isReactor)return false;
      const raw=archive.sections.find(s=>s.name==='OBJECTS')?.pairs;
      if(!raw)return false;
      try{
        const {dict,record,at}=owned(index(root.architecturalDxf.records(raw)),h,dh,ah);
        packet(record,at);
        const links=dict.filter(([code])=>[3,350,360].includes(code));
        return links.length===2&&dict.every(([code])=>[0,5,100,330,280,281,3,350,360].includes(code))&&
          disposablePacketHeader({record,at},h);
      }catch{return false;}
    }
    return Object.freeze({capability:nativeCapability,nearestCapability,radialCapability,arcCapability,angularCapability,subedgeCapability,blockCapability,blockSourcesRequired,arcParameters,partialDxfReference,read,write,writeScopes,references,sameBinding,sameOriginalBinding,breaksBinding,breaksBlockScope,breaksOpaqueArcWitness,gripBreaksBinding,validateProvenance,rebaseUnitRecords,inactiveDetachment,applyInactiveDetachment,releasesGroup,projectProvenance,readScopes,originalBlockObject,planBlockDimensionRemoval});
  })();
  root.cadDimensionAssociation = Object.freeze({ capability, pointCapability, pointSourcesRequired, validate, capture, resolve, regenerate, augment, retainArcGrip, scaledArcDependents, ellipseQuadrantDependents, detached, restoreCopied, dependencies, sourceIds, refreshDefinition, associationInScope, nativeDxf });
})();

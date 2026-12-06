/* CAD definition/instance algebra. Persistent definitions belong to the document.
 * Expansion is derived, bounded and cached; no definition is copied into an instance. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 const is=o=>o?.type==='cadInsert',clone=o=>JSON.parse(JSON.stringify(o)),finite=Number.isFinite;
 // Depth counts enclosing references. The outermost definition is depth zero.
 const maxBlockDepth=32;
 const identity=()=>({a:1,b:0,c:0,d:1,tx:0,ty:0}),point=(m,p)=>({x:m.a*p.x+m.c*p.y+m.tx,y:m.b*p.x+m.d*p.y+m.ty});
 const unitFactors=[null,25.4,304.8,1609344,1,10,1000,1e6,.0000254,.0254,914.4,1e-7,1e-6,.001,100,10000,100000,1e12,149597870700000,9460730472580800000,30856775814913673000,1200000/3937,100000/3937,3600000/3937,6336000000/3937];
 const unitCode=n=>Number.isInteger(n)&&n>=0&&n<unitFactors.length;
 const coordinateUnitFactor=code=>unitCode(code)?(unitFactors[code]??1):undefined;
 function validateUnits(d){const u=d.insertionUnits95;if(u==null)return;if(u.version!==1||!unitCode(u.unitCode)||!finite(u.coordinateFactor)||u.coordinateFactor<=0||Object.keys(u).some(k=>!['version','unitCode','coordinateFactor'].includes(k)))throw Error('invalid-block-insertion-units');}
 function insertionFactor(d,{targetUnit=4,targetCoordinateFactor=1,sourceDefault=4,targetDefault=4}={}){validateUnits(d);if(!d.insertionUnits95)return 1;for(const n of [targetUnit,sourceDefault,targetDefault])if(!unitCode(n))throw Error('invalid-insertion-unit-code');if(!finite(targetCoordinateFactor)||targetCoordinateFactor<=0)throw Error('invalid-insertion-coordinate-factor');const u=d.insertionUnits95,source=u.unitCode||sourceDefault,target=targetUnit||targetDefault;if(!source||!target)return 1;const ratio=unitFactors[source]/unitFactors[target]*targetCoordinateFactor/u.coordinateFactor;if(!finite(ratio)||ratio<=0)throw Error('invalid-insertion-unit-scale');return ratio;}
 function insertionMatrix(d,p,rotation,sx,sy,options){const factor=insertionFactor(d,options),m=matrix(p,rotation,sx*factor,sy*factor);if(!matrixValid(m))throw Error('invalid-block-transform');return m;}
 function unitPreferences(storage=globalThis.localStorage){let values={sourceDefault:4,targetDefault:4};try{const q=JSON.parse(storage?.getItem('pieniplan-block-units-v1')||'null');for(const k of Object.keys(values))if(unitCode(q?.[k]))values[k]=q[k];}catch{}return{get:()=>({...values}),set(key,n){if(!Object.hasOwn(values,key)||!unitCode(n))throw Error('invalid-insertion-unit-code');values={...values,[key]:n};try{storage?.setItem('pieniplan-block-units-v1',JSON.stringify(values));}catch{}return true;}};}
 const mul=(a,b)=>({a:a.a*b.a+a.c*b.b,b:a.b*b.a+a.d*b.b,c:a.a*b.c+a.c*b.d,d:a.b*b.c+a.d*b.d,tx:a.a*b.tx+a.c*b.ty+a.tx,ty:a.b*b.tx+a.d*b.ty+a.ty});
 const matrixValid=m=>m&&[m.a,m.b,m.c,m.d,m.tx,m.ty].every(finite)&&finite(m.a*m.d-m.b*m.c)&&Math.abs(m.a*m.d-m.b*m.c)>1e-12;
 const matrix=(p={x:0,y:0},rotation=0,sx=1,sy=sx)=>{const a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return{a:c*sx,b:s*sx,c:-s*sy,d:c*sy,tx:p.x,ty:p.y};};
 const inverse=m=>{const det=m.a*m.d-m.b*m.c;if(Math.abs(det)<1e-12)throw Error('singular-block-transform');return{a:m.d/det,b:-m.b/det,c:-m.c/det,d:m.a/det,tx:(m.c*m.ty-m.d*m.tx)/det,ty:(m.b*m.tx-m.a*m.ty)/det};};
 const similarity=(m,tolerance=1e-8)=>{const x=Math.hypot(m.a,m.b),y=Math.hypot(m.c,m.d);return Math.abs(x-y)<tolerance*Math.max(x,y)&&Math.abs(m.a*m.c+m.b*m.d)<tolerance*x*y;};
 const nativeInsert=m=>matrixValid(m)&&Math.abs(m.a*m.c+m.b*m.d)<=1e-8*Math.abs(m.a*m.d-m.b*m.c);
 function factorNativeInsert(m){
  if(!matrixValid(m))throw Error('sheared-insert-cannot-export');
  const scale=Math.max(Math.abs(m.a),Math.abs(m.b),Math.abs(m.c),Math.abs(m.d));
  const a=m.a/scale,b=m.b/scale,c=m.c/scale,d=m.d/scale;
  // Rotate the input axes to diagonalize their Gram matrix.
  const angle=Math.atan2(2*(a*c+b*d),a*a+b*b-c*c-d*d)/2;
  const u=Math.cos(angle),v=Math.sin(angle),x=m.a*u+m.c*v,y=m.b*u+m.d*v;
  const sx=Math.hypot(x,y),sy=(m.a*m.d-m.b*m.c)/sx,degrees=180/Math.PI;
  const outer=matrix({x:m.tx,y:m.ty},Math.atan2(y,x)*degrees,sx,sy);
  const inner=matrix({x:0,y:0},-angle*degrees);
  const test=mul(outer,inner);
  if(!nativeInsert(outer)||!nativeInsert(inner)||
   Math.max(...['a','b','c','d'].map(k=>Math.abs(test[k]-m[k])))>scale*1e-12)
   throw Error('sheared-insert-cannot-export');
  return {outer,inner};
 }
 let defs=()=>[],layers=()=>null,source=null,layerSource=null,nativeFactor=()=>1,memberDefinitions=null,
  cache=new WeakMap(),localBounds=new WeakMap(),retained=new Map(),retainedCost=0,byName=new Map();
 const nativeRecords=new WeakMap();
 function configure(getDefs,getLayer,getLayerSource=()=>null,getNativeFactor=()=>1){root.cadBlockReferences?.clear();defs=getDefs;layers=getLayer;layerSource=getLayerSource;nativeFactor=getNativeFactor;source=null;cache=new WeakMap();localBounds=new WeakMap();retained=new Map();retainedCost=0;}
 function store(){const next=defs()||[];if(source!==next){root.cadBlockReferences?.clear();source=next;byName=new Map(next.map(d=>[d.name.toUpperCase(),d]));memberDefinitions=null;cache=new WeakMap();localBounds=new WeakMap();retained=new Map();retainedCost=0;}return byName;}
 function nativeRecord(o){
  if(o?.type!=='cadDxfRecord'||!['INSERT','ATTDEF'].includes(o.recordType)||!o.rawGroups?.length)return null;
  const f=nativeFactor(),raw=o.rawGroups,prior=nativeRecords.get(raw),dxf=root.architecturalDxf;
  if(prior?.factor===f)return prior.result;
  const result=o.recordType==='INSERT'?
   (dxf?.attributedInsert?.(raw,f)??dxf?.arrayInsert?.(raw,f)):dxf?.blockAttribute?.(raw,f,true);
  nativeRecords.set(raw,{factor:f,result});return result;
 }
 const nativeInsertion=o=>o?.recordType==='INSERT'?nativeRecord(o):null;
 function containingDefinition(o){
  store();
  if(!memberDefinitions){memberDefinitions=new WeakMap();for(const d of source)for(const child of d.objects)
   if(child.type==='cadDxfRecord'&&['INSERT','ATTDEF'].includes(child.recordType))memberDefinitions.set(child,d);}
  return memberDefinitions.get(o);
 }
 function sourceFrame(m,placement){
  // ATTRIB points use their container's coordinates. Definitions have normalized origins.
  const base=placement?.definition?.dxfBase;
  return base?mul(m,matrix({x:-base.x,y:-base.y})):m;
 }
 function* instanceFrames(frame,grid){
  if(!grid){yield frame;return;}
  // Native spacing follows the INSERT rotation, independently of its shape scale.
  for(const offset of root.architecturalDxf.arrayOffsets(grid))yield mul(frame,matrix(offset));
 }
 function recordPreview(o,options){
  if(!nativeRecord(o))return o.preview||[];
  try{return expand(o,options);}catch{return o.preview||[];}
 }
 function validate(definitions,objects=[]){if(!Array.isArray(definitions)||definitions.length>10000)throw Error('invalid-block-definitions');const map=new Map();
  for(const d of definitions){if(!d||typeof d.name!=='string'||!d.name.trim()||/[\x00-\x1f]/.test(d.name)||/[<>/\\":;?*=]/.test(d.name.replace(/^\*/,''))||(!d.dxfHeader&&/\|/.test(d.name))||map.has(d.name.toUpperCase())||!Array.isArray(d.objects)||d.objects.length>100000)throw Error('invalid-block-definition');map.set(d.name.toUpperCase(),d);const ids=new Set();for(const o of d.objects){if(!o.id||ids.has(o.id)||o.floorId||o.planRole)throw Error('invalid-block-member');ids.add(o.id);}}
  for(const d of definitions)validateUnits(d);
  const visiting=new Set(),done=new Set(),cost=new Map(),height=new Map();function visit(name,depth=0){name=String(name).toUpperCase();if(depth>maxBlockDepth||visiting.has(name))throw Error('cyclic-or-deep-block');if(done.has(name)){if(depth+height.get(name)>maxBlockDepth)throw Error('cyclic-or-deep-block');return cost.get(name);}const d=map.get(name);if(!d)throw Error('missing-block-definition:'+name);visiting.add(name);let total=0,h=0;for(const o of d.objects){if(is(o)){if(!matrixValid(o.matrix))throw Error('invalid-block-transform');total+=visit(o.blockName,depth+1);h=Math.max(h,1+height.get(String(o.blockName).toUpperCase()));}else total+=memberCost(o);if(total>100000)throw Error('block-expansion-budget');}visiting.delete(name);done.add(name);cost.set(name,total);height.set(name,h);return total;}
  for(const name of map.keys())visit(name);for(const o of objects)if(is(o)){if(!matrixValid(o.matrix))throw Error('invalid-block-transform');visit(o.blockName);}return definitions;
 }
 const memberCost=o=>Math.max(1,o.vertices?.length||o.points?.length||o.preview?.reduce((n,q)=>n+memberCost(q),0)||1);
 function originalDimensionPicture(o,definition){
  if(o.type!=='cadDimension'||!o.dxfPresentation)return null;
  const base=definition?.dxfBase;
  if(!base||(!base.x&&!base.y))return null;
  if(!o.association&&!root.architecturalDxf?.unlinkedNativeBlockDimension(o,definition.dxfHeader))return null;
  const original=root.cadDimensionAssociation?.nativeDxf.originalBlockObject(o,base);
  const picture=original&&root.cadDimensionStyles?.presentation(original);
  return picture?{...picture,matrix:mul(matrix({x:-base.x,y:-base.y}),picture.matrix)}:null;
 }
 function bounds(instance,leafBounds){store();const styleSource=layerSource(),fitContext=root.cadTextStyles?.fitLayoutContext?.();let cacheFor=localBounds.get(leafBounds);if(!cacheFor||cacheFor.styleSource!==styleSource||cacheFor.fitContext!==fitContext){cacheFor={styleSource,fitContext,map:new Map()};localBounds.set(leafBounds,cacheFor);}const merge=(a,b)=>!a?b:!b?a:{minx:Math.min(a.minx,b.minx),maxx:Math.max(a.maxx,b.maxx),miny:Math.min(a.miny,b.miny),maxy:Math.max(a.maxy,b.maxy)},transform=(b,m)=>{if(!b)return null;const pts=[{x:b.minx,y:b.miny},{x:b.maxx,y:b.miny},{x:b.maxx,y:b.maxy},{x:b.minx,y:b.maxy}].map(p=>point(m,p));return{minx:Math.min(...pts.map(p=>p.x)),maxx:Math.max(...pts.map(p=>p.x)),miny:Math.min(...pts.map(p=>p.y)),maxy:Math.max(...pts.map(p=>p.y))};};
  function local(name,path=[]){const key=name.toUpperCase();if(path.includes(key)||path.length>maxBlockDepth)throw Error('cyclic-or-deep-block');if(cacheFor.map.has(key))return cacheFor.map.get(key);const d=store().get(key);if(!d)throw Error('missing-block-definition:'+name);let b=null;for(const o of d.objects){const picture=originalDimensionPicture(o,d);
   b=merge(b,is(o)?transform(local(o.blockName,[...path,key]),o.matrix):leafBounds(o));
   if(picture)b=merge(b,transform(local(picture.blockName,[...path,key]),picture.matrix));}cacheFor.map.set(key,b);return b;}return transform(local(instance.blockName),instance.matrix);
 }
 function previewBudget(instance){
  let total=0;
  const parents=[];
  function add(cost,repeats){
   total+=cost*repeats;
   if(total>100000)throw Error('block-preview-geometry-budget');
  }
  function walk(name,m,repeats=1,insideNative=false){
   if(!matrixValid(m))throw Error('invalid-block-transform');
   const key=name.toUpperCase(),d=store().get(key);
   if(!d||parents.includes(key)||parents.length>maxBlockDepth){
    if(insideNative)return;
    throw Error(d?'cyclic-or-deep-block':'missing-block-definition');
   }
   parents.push(key);
   const uniform=similarity(m);
   for(const o of d.objects){
    if(is(o)){walk(o.blockName,mul(m,o.matrix),repeats,insideNative);continue;}
    const native=o.recordType==='INSERT'?nativeRecord(o):null;
    if(native){visitNative(native,sourceFrame(m,{definition:d}),repeats);continue;}
    if(o.type==='cadDimension'&&root.cadDimensionStyles){
     const picture=originalDimensionPicture(o,d)||root.cadDimensionStyles.presentation(o),scene=picture?[picture]:root.cadDimensionStyles.scene(o,{force:true});
     for(const q of scene||[]){if(is(q))walk(q.blockName,mul(m,q.matrix),repeats,insideNative);else add(memberCost(q),repeats);}
    }else if(!uniform&&root.cadPolyline?.is(o)){
     for(const v of o.vertices)add(v.outgoing?.bulge?Math.max(4,Math.ceil(Math.abs(4*Math.atan(v.outgoing.bulge))*180/Math.PI/3)):1,repeats);
    }else{
     const cost=!uniform&&(o.type==='cadCircle'||o.type==='cadArc')?120:
      memberCost(o)+(o.type==='cadLeader'&&!uniform&&String(o.text||'').trim()?1:0);
     add(cost,repeats);
    }
   }
   parents.pop();
  }
  function visitNative(native,frame,repeats){
   const {grid,matrix:placement,attributes,blockName}=native;
   if(grid){repeats*=grid.rows*grid.columns;add(1,repeats);}
   add(attributes.filter(attribute=>attribute.label).length,repeats);
   // A slot's translation never affects its geometry cost.
   walk(blockName,mul(frame,placement),repeats,true);
  }
  if(is(instance))walk(instance.blockName,instance.matrix);
  else{const native=nativeRecord(instance);if(native?.grid)visitNative(native,sourceFrame(identity(),{definition:containingDefinition(instance)}),1);}
  return total;
 }
 function appearance(o,parent={}){
  const name=(o.cadLayer||'0')==='0'?(parent.cadLayer||'0'):o.cadLayer,l=layers(name)||{};
  const pick=(key,fallback)=>{
   const value=o[key],mode=key==='linetype'&&typeof value==='string'?value.toUpperCase():value;
   if(mode==='BYBLOCK'||mode===-2)return parent[key]??fallback;
   if(mode==null||mode==='BYLAYER'||mode===-1)return l[key]??fallback;
   return value;
  };
  const byBlock=o.color==='BYBLOCK'||o.color===-2,byLayer=o.color==null||o.color==='BYLAYER'||o.color===-1,
    nativeColor=root.cadNativeColor?.resolved(o,l,parent),color=nativeColor?root.cadNativeColor.color(nativeColor):pick('color',null),
    adaptiveColor=nativeColor?nativeColor.kind==='aci'&&nativeColor.value===7:byBlock?Boolean(parent.adaptiveColor):
      root.cadNativeColor?root.cadNativeColor.adaptive(byLayer?l:o):byLayer?l.colorIndex===7&&l.color==='#111111':o.colorIndex===7&&o.color==='#111111';
  return{...(nativeColor?{colorSource100:nativeColor,...(nativeColor.kind==='aci'?{colorIndex:nativeColor.value}:{})}:{}),
    ...(root.cadTransparency?.required([o,l,parent])?{transparency98:root.cadTransparency.effective(o,l,parent)}:{}),
    cadLayer:name,color,adaptiveColor,linetype:pick('linetype','CONTINUOUS'),lineweight:pick('lineweight','DEFAULT')};
 }
 function transformLeaf(o,m,{approximate=false}={}){if(root.cadEllipse?.is(o))return root.cadEllipse.transform(o,m);if(is(o))return{...o,matrix:mul(m,o.matrix)};
  if(o.type==='cadText'&&(m.a*m.d-m.b*m.c<0||!similarity(m))){if(!approximate)throw Error('explode-nonuniform-geometry-not-supported');const h=Math.hypot(m.c,m.d),r=Math.atan2(m.b,m.a)*180/Math.PI;return{...o,point:point(m,o.point),height:o.height*h,width:(o.width||0)*Math.hypot(m.a,m.b),rotation:(o.rotation||0)+r,affine:{matrix:m,original:o},approximation:'affine-text'};}
  const polyline=root.cadPolyline?.is(o),width=polyline&&root.cadPolylineWidth?.has(o);
  if(similarity(m,width?32*Number.EPSILON:polyline?1e-10:undefined)){
   const result=root.cadTransformOperations.transform(o,m);
   if(result){
    const movedBasicGrid=root.cadHatchCurves?.is(o)&&o.patternSource93!=='dxf'&&
     (m.a!==1||m.b!==0||m.c!==0||m.d!==1||m.tx!==0||m.ty!==0);
    return (movedBasicGrid&&root.cadHatchPatterns?.transformStyle(o,m,result,{worldBasic:true}))||result;
   }
  }
  if(o.type==='cadPoint')return{...o,point:point(m,o.point)};
  if(o.type==='cadLine'||o.type==='cadRay'||o.type==='cadXline')return{...o,a:point(m,o.a),b:point(m,o.b)};
  if(!similarity(m)&&['cadCircle','cadArc'].includes(o.type)&&root.cadEllipse){const q={...o,type:'cadEllipse',major:{x:o.radius,y:0},ratio:1,startParam:(o.startAngle||0)*Math.PI/180,sweepParam:(o.type==='cadCircle'?360:o.sweep)*Math.PI/180};delete q.radius;delete q.startAngle;delete q.sweep;return root.cadEllipse.transform(q,m);}
  if(!approximate&&root.cadPolyline?.is(o)&&o.curveFit?.kind==='spline'&&!root.cadPolylineWidth.has(o)){
   // An affine map acts on spline controls exactly. A variable-width ribbon
   // cannot in general be encoded by scalar widths after this transform.
   const frame=root.cadPolylineFit.explicitSpline(o);
   const vertices=frame.vertices.map(v=>{
    const q={...v,...point(m,v)};
    if(v.tangent!=null){
     const angle=v.tangent*Math.PI/180,u=Math.cos(angle),w=Math.sin(angle);
     q.tangent=Math.atan2(m.b*u+m.d*w,m.a*u+m.c*w)*180/Math.PI;
    }
    return q;
   });
   return root.cadPolyline.validate({...frame,vertices});
  }
  // One unweighted circular span has an exact native elliptical image.
  // An imported packet or multi-edge path has additional identity to preserve.
  if(!approximate&&polyline&&!width&&!o.closed&&!o.curveFit&&!o.dxf&&!o.rawGroups&&
     o.vertices.length===2&&o.vertices[0].outgoing?.bulge){
   const arc=root.cadPolyline.get(o).edges[0];
   if(arc?.type==='cadArc'){
    const {vertices,closed,...style}=o;
    const result=root.cadEllipse.transform({...style,type:'cadEllipse',center:arc.center,
     major:{x:arc.radius,y:0},ratio:1,startParam:arc.startAngle*Math.PI/180,sweepParam:arc.sweep*Math.PI/180},m);
    if(result)return result;
   }
  }
  if(polyline&&(width||o.curveFit||o.vertices.some(v=>v.outgoing?.bulge))){
   if(width){
    const straight=root.cadPolylineWidth.transformStraight(o,m);
    if(straight)return straight;
   }
   if(!approximate)throw Error('explode-nonuniform-polyline-authority-not-supported');
   return{type:'cadAffinePolyline',id:o.id,original:o,matrix:m};
  }
  if(root.cadPolyline?.is(o)&&o.vertices.every(v=>!v.outgoing?.bulge))return{...o,vertices:o.vertices.map(v=>({...v,...point(m,v)}))};
  if(root.cadPolyline?.is(o)&&approximate){const points=[];for(const e of root.cadPolyline.get(o).edges){if(!points.length)points.push(point(m,e.type==='cadLine'?e.a:root.geometryQuery.pointAt(e,e.startAngle)));if(e.type==='cadLine')points.push(point(m,e.b));else{const n=Math.max(4,Math.ceil(Math.abs(e.sweep)/3));for(let i=1;i<=n;i++)points.push(point(m,root.geometryQuery.pointAt(e,e.startAngle+e.sweep*i/n)));if(points.length>100000)throw Error('block-preview-geometry-budget');}}if(o.closed&&points.length>1)points.pop();return{...o,vertices:points.map((p,i)=>({id:o.id+'-av'+i,...p,...(i<points.length-1||o.closed?{outgoing:{id:o.id+'-ae'+i,bulge:0}}:{})})),approximation:'nonuniform-polyline'};}
  if(root.cadHatchCurves?.is(o)){const q=root.cadHatchCurves.transform(o,m);return root.cadHatchPatterns?.transformStyle(o,m,q,{worldBasic:true})||q;}
  if(o.type==='cadHatch'){const q={...o,points:o.points.map(p=>point(m,p)),loops:o.loops?.map(loop=>loop.map(p=>point(m,p)))};if(o.dxf?.raw||o.hatchPatternTransform)q.hatchPatternTransform=mul(m,o.hatchPatternTransform||identity());return root.cadHatchPatterns?.transformStyle(o,m,q)||q;}
  if(o.type==='cadDxfRecord')return{...o,preview:(o.preview||[]).map(q=>transformLeaf(q,m,{approximate:true})),readonly:true};
  if(!approximate)throw Error('explode-nonuniform-geometry-not-supported');
  if(o.type==='cadCircle'||o.type==='cadArc'){const start=o.startAngle||0,sweep=o.type==='cadCircle'?360:o.sweep,n=Math.max(32,Math.ceil(Math.abs(sweep)/3)),points=Array.from({length:n+1},(_,i)=>point(m,{x:o.center.x+o.radius*Math.cos((start+sweep*i/n)*Math.PI/180),y:o.center.y+o.radius*Math.sin((start+sweep*i/n)*Math.PI/180)}));return{...o,type:'cadLeader',points,center:point(m,o.center),height:1,text:'',blockSnapPoints:[{...point(m,o.center),kind:'center'},...[0,.5,1].map(t=>({...point(m,{x:o.center.x+o.radius*Math.cos((start+sweep*t)*Math.PI/180),y:o.center.y+o.radius*Math.sin((start+sweep*t)*Math.PI/180)}),kind:t===.5?'midpoint':'endpoint'}))],approximation:'nonuniform-curve'};}
  if(o.type==='cadText'){const h=Math.hypot(m.c,m.d),r=Math.atan2(m.b,m.a)*180/Math.PI;return{...o,point:point(m,o.point),height:o.height*h,width:(o.width||0)*Math.hypot(m.a,m.b),rotation:(o.rotation||0)+r,affine:{matrix:m,original:o},approximation:'nonuniform-text'};}
  throw Error('unsupported-block-geometry:'+o.type);
 }
 function expand(instance,{approximate=true,oneLevel=false,associationSources=null,draftDefinition=null,
  draftDefinitions=null,liftAttributed=null,preserveAttributes=false,wrapInsert=null,paperScale=null}={}){
  store();const styleSource=layerSource(),fitContext=root.cadTextStyles?.fitLayoutContext?.();
  const sig=JSON.stringify([instance.matrix,instance.cadLayer,instance.color,instance.colorSource100,instance.colorIndex,instance.adaptiveColor,instance.linetype,instance.lineweight,instance.transparency98,instance.__dimensionTransparency98,instance.dxfInvisible,approximate,nativeFactor()]);
  const dimSource=root.cadDimensionStyles?.library?.(),known=cache.get(instance);
  const useDraft=Boolean(draftDefinition||draftDefinitions);
  if(paperScale==null&&!useDraft&&!oneLevel&&!associationSources&&known&&known.source===source&&known.styleSource===styleSource&&known.dimSource===dimSource&&known.fitContext===fitContext&&known.sig===sig)return known.items;
  if(instance.type==='cadDxfRecord'&&nativeRecord(instance)?.grid)previewBudget(instance);
  const out=[],seen=[];let attributeDepth=0,attributeVisits=0,attributeCost=0;
  function walk(o,m,parent,path,ancestors=[],invisible=false,forcedTransparency98,retainInsert=false,associationScope=null,placement=null){
   if(paperScale!=null&&root.cadPlotAnnotationScales?.visible(o,paperScale)===false)return;
   if(out.length>=100000)throw Error('block-expansion-budget');
   const props={...appearance(o,parent),...(forcedTransparency98!=null?{transparency98:forcedTransparency98}:{})};
   const referenceLayers=[...ancestors,props.cadLayer],hidden=invisible||(root.architecturalDxf?.isInvisible?.(o)??Boolean(o.dxfInvisible));
   const rawInsert=o.type==='cadDxfRecord'&&o.recordType==='INSERT';
   const decoded=approximate||preserveAttributes&&rawInsert?nativeRecord(o):null;
   const flattenArray=!retainInsert&&preserveAttributes&&rawInsert&&root.architecturalDxf.canFlattenArray(o.rawGroups,decoded);
   if((retainInsert||preserveAttributes)&&liftAttributed&&rawInsert&&!flattenArray){
    if(!placement?.definition)throw Error('block-content-readonly');
    out.push({...liftAttributed(o,sourceFrame(m,placement),props,hidden,
     {definition:placement.definition,matrix:m,appearance:parent,invisible,preserveNested:seen.length>1}),id:path});
    return;
   }
   const native=approximate||flattenArray?decoded:null;
   if(native&&o.recordType==='ATTDEF'){
    if(native.label&&placement?.definition&&!placement.tags?.has(native.tag))
     walk(native.label,sourceFrame(m,placement),parent,path,ancestors,hidden,forcedTransparency98);
    return;
   }
   const attributeInsert=native&&o.recordType==='INSERT'?native:null;
   if(is(o)||attributeInsert){
    const blockName=attributeInsert?.blockName??o.blockName,name=String(blockName).toUpperCase();
    const d=draftDefinitions?.get(name)??(draftDefinition?.name.toUpperCase()===name?draftDefinition:store().get(name));
    if(!d||seen.includes(name)||seen.length>maxBlockDepth){
     if(approximate&&(attributeInsert||attributeDepth))return;
     if(!d)throw Error('missing-block-definition:'+blockName);
     throw Error('cyclic-or-deep-block');
    }
    const frame=attributeInsert?sourceFrame(m,placement):m,combined=mul(frame,attributeInsert?.matrix??o.matrix);
    if(retainInsert){
     if(!nativeInsert(combined)){
      if(!wrapInsert)throw Error('sheared-insert-cannot-export');
      out.push({...wrapInsert(o,combined,props,hidden,placement.definition),id:path});
      return;
     }
    }else{
     seen.push(name);
     const tags=attributeInsert?new Set(attributeInsert.attributes.map(a=>a.tag)):null;
     if(attributeInsert)attributeDepth++;
     try{
      const grid=attributeInsert?.grid;
      let index=0;
      for(const frameAt of instanceFrames(frame,grid)){
       if(attributeInsert&&++attributeVisits>100000)throw Error('block-expansion-budget');
       const scope=associationSources?new Map():null;
       const pathAt=grid?path+'/cell-'+index++:path;
       const combinedAt=grid?mul(frameAt,attributeInsert.matrix):combined;
       if(grid&&!matrixValid(combinedAt))throw Error('invalid-block-transform');
       for(const child of d.objects)walk(child,combinedAt,props,pathAt+'/'+child.id,referenceLayers,hidden,
         forcedTransparency98,oneLevel&&seen.length===1,scope,{definition:d,tags});
       // Native ATTRIB already uses its container's coordinates, including the first placement.
       if(attributeInsert)attributeInsert.attributes.forEach(({label},i)=>{
        if(label)walk(label,frameAt,props,pathAt+'/attrib-'+i,referenceLayers,hidden,forcedTransparency98);
       });
      }
     }finally{seen.pop();if(attributeInsert)attributeDepth--;}
     return;
    }
   }else if(o.type==='cadDimension'&&root.cadDimensionStyles){
    const localScale=paperScale!=null&&similarity(m)?paperScale/Math.hypot(m.a,m.b):null;
    const styles=root.cadDimensionStyles;
    const picture=styles.sheetScaleActive(o,localScale)?null:originalDimensionPicture(o,placement?.definition)||styles.presentation(o);
    const scene=picture?[picture]:styles.scene(o,{force:true,paperScale:localScale});
    for(const child of scene||[])walk(child,m,props,path+'/'+child.id,referenceLayers,hidden,props.transparency98);
    return;
   }
   // Keep the editable owner in its definition. Only the display expansion splits
   // an affine leader into its exact path and an existing affine-text view.
   if(o.type==='cadLeader'&&!similarity(m)&&approximate&&root.cadLeaderAnnotation){
    const pathView={...o,text:'',width:0,height:(o.height||140)*Math.hypot(m.c,m.d),points:o.points.map(p=>point(m,p))};
    walk(pathView,identity(),props,path+'/leader-path',referenceLayers,hidden,forcedTransparency98);
    const label=root.cadLeaderAnnotation.scene(o).find(q=>q.type==='cadText');
    if(label)walk({...label,__leaderCaption107:true},m,props,path+'/leader-label',referenceLayers,hidden,forcedTransparency98);
    return;
   }
   if(attributeDepth&&(attributeCost+=memberCost(o))>100000)throw Error('block-expansion-budget');
   let leaf;
   if(approximate&&o.fitSpan){
    const fit=root.cadTextStyles.fittedAttribute(o);
    if(!fit)return;
    const world=mul(m,matrix(fit.anchor,o.rotation,fit.x,fit.y));
    const original=fit.original;
    leaf={...original,point:point(m,o.point),height:original.height*Math.hypot(world.c,world.d),
      rotation:Math.atan2(world.b,world.a)*180/Math.PI,affine:{matrix:world,original}};
   }else leaf=transformLeaf(o,m,{approximate});
   let q={...leaf,...props,id:path,blockOwnerId:instance.blockOwnerId||instance.id};
   if(props.colorSource100)q=root.cadNativeColor.assign(q,props.colorSource100);
   if(root.cadPolyline?.is(q))q.vertices=q.vertices.map(v=>({...v,id:path+'/'+v.id,...(v.outgoing?{outgoing:{...v.outgoing,id:path+'/'+v.outgoing.id}}:{})}));
   if((oneLevel||associationSources)&&hidden)q.dxfInvisible=true;
   if(q.type==='cadText'&&q.mtext)root.cadMtextRichLayout?.note(q,parent,m);
   root.cadBlockReferences?.note(q,referenceLayers,hidden);
   if(associationScope)associationSources.set(q,{source:o,scope:associationScope});
   out.push(q);
  }
  if(oneLevel||associationSources){
   walk(instance,identity(),{},instance.id,[],false,instance.__dimensionTransparency98);
   return out;
  }
  const placement=instance.type==='cadDxfRecord'?{definition:containingDefinition(instance)}:null;
  walk(instance,identity(),{},instance.id,[],false,instance.__dimensionTransparency98,false,null,placement);
  if(useDraft||paperScale!=null)return out;
  const cost=out.reduce((n,q)=>n+memberCost(q),0);if(retained.has(instance)){retainedCost-=retained.get(instance);retained.delete(instance);}if(cost<=200000){cache.set(instance,{source,styleSource,dimSource,fitContext,sig,items:out});retained.set(instance,cost);retainedCost+=cost;while(retainedCost>200000){const [owner,cost]=retained.entries().next().value;retained.delete(owner);cache.delete(owner);retainedCost-=cost;}}return out;
 }
 function previewDefinition(draft,objects=draft.objects){
  const instance={id:'__block-draft',type:'cadInsert',blockName:draft.name,matrix:identity()};
  return expand(instance,{draftDefinition:{...draft,objects}}).filter(o=>root.cadBlockReferences?.visible?.(o)??!o.dxfInvisible);
 }
 function definition(name,objects,base){if(String(name).startsWith('*'))throw Error('reserved-block-name');if(!base||!finite(base.x)||!finite(base.y))throw Error('invalid-block-base');const m=matrix({x:-base.x,y:-base.y});
  const available=new Set(objects.map(o=>o.id)),association=root.cadDimensionAssociation;
  const local=objects.map(o=>{
   if(o.floorId||o.planRole)throw Error('plan-object-cannot-be-blocked');
   const q=transformLeaf(clone(o),m);
   delete q.selected;
   delete q.array104;
   if(q.association&&association){
    const retained=association.associationInScope(q,available);
    if(retained)q.association=retained;else delete q.association;
   }
   return q;
  });
  return{name,base:{x:0,y:0},objects:root.cadHatchCurves?.keepTransformedLinks(objects,local)||local};
 }
 function explode(instance,uid,{oneLevel=false,liftAttributed=null,wrapInsert=null,preserveAttributes=false}={}){
  const seen=new Set();
  function check(name){
   const key=String(name).toUpperCase(),d=store().get(key);
   if(!d)throw Error('missing-block-definition');
   if(seen.has(key))return;
   seen.add(key);
   if(d.readonly||d.objects.some(o=>(o.readonly||o.type==='cadDxfRecord')&&
    !((oneLevel||preserveAttributes)&&liftAttributed&&o.type==='cadDxfRecord'&&o.recordType==='INSERT')))throw Error('block-content-readonly');
   if(!oneLevel)for(const o of d.objects)if(is(o))check(o.blockName);
  }
  check(instance.blockName);
  const associationSources=new WeakMap();
  const expanded=expand(instance,{approximate:false,oneLevel,associationSources,liftAttributed,wrapInsert,preserveAttributes});
  const members=expanded.map(o=>{
   const q=clone(o);q.id=uid(q.type);delete q.blockOwnerId;
   if(root.cadPolyline?.is(q))q.vertices=q.vertices.map(v=>({...v,id:uid('cadVertex'),...(v.outgoing?{outgoing:{...v.outgoing,id:uid('cadEdge')}}:{})}));
   const origin=associationSources.get(o);
   if(origin)origin.scope.set(origin.source.id,q);
   return q;
  });
  const H=root.cadHatchCurves;
  return members.map((o,i)=>{
   if(!H?.is(o))return o;
   const origin=associationSources.get(expanded[i]);
   return origin?H.keepTransformedHatchLinks(origin.source,o,origin.scope):o;
  });
 }
 root.cadBlocks=Object.freeze({capability:'cad.block.v1',unitCapability:'cad.block.units.v1',unitPreferences,unitCode,coordinateUnitFactor,validateUnits,insertionFactor,insertionMatrix,is,configure,validate,expand,previewDefinition,recordPreview,nativeInsertion,sourceFrame,instanceFrames,bounds,memberCost,previewBudget,appearance,definition,explode,matrix,matrixValid,inverse,multiply:mul,point,similarity,nativeInsert,factorNativeInsert,transformLeaf,get:name=>store().get(String(name).toUpperCase())||null});
})();

// Library import is a copy into another drawing. Never transplant a foreign handle.
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules, key=s=>String(s||'').toUpperCase();
 const geometry=new Set(['cadLine','cadCircle','cadArc','cadEllipse','cadPolyline','cadPoint']);
 const transferableFields=new Set(('id type layerId cadLayer colorIndex color linetype lineweight linetypeScale linetypeGeneration transparency opacity '+
  'a b center radius startAngle sweep endAngle major ratio startParam sweepParam vertices closed constantWidth curveFit plinegen point position source dxf').split(' '));
 function eligibleMember(o){
  return geometry.has(o.type)&&Object.keys(o).every(k=>transferableFields.has(k))&&(!o.source||['DXF','CAD'].includes(String(o.source).toUpperCase()))&&!o.readonly&&!o.association&&!o.floorId&&!o.planRole&&!o.array104&&
   !o.affine&&!o.sourceBoundaryIds&&!o.componentId&&!o.groupId&&(!o.cadLayer||o.cadLayer==='0')&&
   (!o.linetype||['BYLAYER','BYBLOCK','CONTINUOUS'].includes(key(o.linetype)));
 }
 function ordinaryInsert(o){
  return M.cadBlocks.is(o)&&Object.keys(o).every(k=>['type','id','cadLayer','layerId','blockName','matrix','color','colorIndex','linetype','lineweight','transparency','linetypeScale'].includes(k))&&
   (!o.cadLayer||o.cadLayer==='0')&&(!o.linetype||['BYLAYER','BYBLOCK','CONTINUOUS'].includes(key(o.linetype)));
 }
 function plainDefinition(d){
  return d&&Object.keys(d).every(k=>['name','objects','base','readonly','insertionUnits95'].includes(k))&&(!d.base||d.base.x===0&&d.base.y===0)&&!d.readonly&&!d.dxfHeader&&!d.dxfEnd&&!d.name.startsWith('*')&&
   d.objects.every(o=>(eligibleMember(o)||ordinaryInsert(o))&&!o.dxf&&!o.rawGroups);
 }
 function impact(state,name){
  const affected=new Set([key(name)]),parents=new Map(),B=M.cadBlocks,D=M.architecturalDxf;
  const reference=o=>B.is(o)?key(o.blockName):o.recordType==='INSERT'?key(D.insertBlockName(o.rawGroups)):null;
  for(const d of state.blockDefinitions)for(const o of d.objects){
   const n=reference(o);if(!n)continue;if(!parents.has(n))parents.set(n,[]);parents.get(n).push(d);
  }
  for(const n of affected)for(const d of parents.get(n)||[])affected.add(key(d.name));
  const roots=state.objects.filter(o=>affected.has(reference(o)));
  const opaque=state.blockDefinitions.some(d=>affected.has(key(d.name))&&(d.readonly||d.dxfHeader||d.objects.some(o=>o.type==='cadDxfRecord'&&affected.has(reference(o)))))||
   roots.some(o=>o.type==='cadDxfRecord'||o.dxf||o.readonly);
  return {placements:roots.length,parents:affected.size-1,protected:opaque};
 }
 function nativeSimple(o,owner){
  const D=M.architecturalDxf,r=o.dxf?.raw;
  const shapes={LINE:[10,20,30,11,21,31],POINT:[10,20,30],CIRCLE:[10,20,30,40],ARC:[10,20,30,40,50,51],ELLIPSE:[10,20,30,11,21,31,40,41,42],LWPOLYLINE:[90,70,43,10,20,40,41,42]};
  const type=r&&D.first(r,0),tags=shapes[type];
  if(!tags||!D.first(r,5)||!Object.keys(o.dxf).every(k=>['raw','ownerId','signature'].includes(k))||!eligibleMember(o)||String(D.first(r,330)).toUpperCase()!==owner)return false;
  const allowed=new Set([0,5,330,100,8,62,6,370,420,210,220,230,...tags]);
  return r.every(([c,v],i)=>allowed.has(c)&&(c!==0||i===0)&&(![30,31].includes(c)||Number(v)===0)&&
   (c!==100||['AcDbEntity','AcDbLine','AcDbPoint','AcDbCircle','AcDbArc','AcDbEllipse','AcDbPolyline'].includes(v))&&
   (c!==62||Number(v)>=0)&&(![210,220,230].includes(c)||Number(v)===(c===230?1:0))&&(c!==70||[0,1].includes(Number(v))))&&r.filter(([c])=>c===330).length===1;
 }
 function independent(def,doc,name){
  const D=M.architecturalDxf;
  if(!name.trim()||name.startsWith('*')||name.includes('|'))throw Error('invalid-block-definition');
  if(!plainDefinition(def)){
   const head=def.dxfHeader,end=def.dxfEnd;
   const simpleHeader=(r,valid)=>Array.isArray(r)&&r.every(([c])=>valid.includes(c));
   if(!head||!Object.keys(def).every(k=>['name','base','dxfBase','dxfHeader','dxfEnd','readonly','objects','insertionUnits95'].includes(k))||!simpleHeader(head,[0,5,330,100,8,2,70,10,20,30,3,1])||
      !simpleHeader(end,[0,5,330,100,8])||Number(D.first(head,70,0))!==0||Number(D.first(head,30,0))!==0||
      def.readonly||def.name.startsWith('*'))throw Error('block-transfer-ownership');
   const owner=key(D.first(head,330)),tables=D.records(doc.archive?.sections?.find(s=>s.name==='TABLES')?.pairs||[]);
   const table=tables.find(r=>D.first(r,0)==='BLOCK_RECORD'&&key(D.first(r,5))===owner);
   if(!owner||!D.first(head,5)||!D.first(end,5)||key(D.first(end,330))!==owner||!table||!simpleHeader(table,[0,5,330,100,2,340,70,280,281])||key(D.first(table,2))!==key(def.name)||
      !['0',''].includes(key(D.first(table,340)))||!def.objects.every(o=>nativeSimple(o,owner)))throw Error('block-transfer-ownership');
   const ids=new Set([owner,key(D.first(head,5)),key(D.first(end,5)),...def.objects.map(o=>key(D.first(o.dxf.raw,5)))]);
   const records=D.records(doc.archive?.sections?.find(s=>s.name==='OBJECTS')?.pairs||[]);
   if(records.some(r=>r.some(([c,v])=>(c>=330&&c<=369||c>=390&&c<=399||c===1005)&&ids.has(key(v))))||
      [...D.foreignDxfTargets(doc.objects||[],doc.blockDefinitions,doc.archive)].some(h=>ids.has(key(h))))throw Error('block-transfer-ownership');
  }
  const objects=def.objects.map(copyMember);
  const result={name:name.trim(),base:{x:0,y:0},objects,...(def.insertionUnits95?{insertionUnits95:structuredClone(def.insertionUnits95)}:{})};
  M.cadBlocks.validate([result]);return result;
 }
 function copyMember(o){
  const copy=structuredClone(o);
  delete copy.dxf;delete copy.source;copy.id='cadMember-'+crypto.randomUUID();
  for(const vertex of copy.vertices||[]){vertex.id='v-'+crypto.randomUUID();if(vertex.outgoing)vertex.outgoing.id='e-'+crypto.randomUUID();}
  return copy;
 }
 function importGraph(def,doc,target,existing){
  if(!target.trim()||target.startsWith('*')||target.includes('|'))throw Error('invalid-block-definition');
  const B=M.cadBlocks, sources=new Map(doc.blockDefinitions.map(d=>[key(d.name),d]));
  const occupied=new Set(existing.map(d=>key(d.name))),names=new Map(),copies=new Map();occupied.add(key(target));
  function visit(node,name){
   const sourceName=key(node.name);
   if(names.has(sourceName))return names.get(sourceName);
   names.set(sourceName,name);
   const children=node.objects.filter(B.is);
   if(!children.length){copies.set(sourceName,independent(node,doc,name));return name;}
   if(!plainDefinition(node))throw Error('block-transfer-ownership');
   const objects=node.objects.map(o=>{
    const copy=copyMember(o);if(!B.is(o))return copy;
    const child=sources.get(key(o.blockName));if(!child)throw Error('missing-block-definition');
    if(!names.has(key(child.name))){
     const base=target+'-'+child.name;let next=base,suffix=2;while(occupied.has(key(next)))next=base+'-'+suffix++;
     occupied.add(key(next));visit(child,next);
    }
    copy.blockName=names.get(key(child.name));return copy;
   });
   copies.set(sourceName,{...structuredClone(node),name,objects});return name;
  }
  visit(def,target);const next=copies.get(key(def.name)),dependencies=[...copies.values()].filter(d=>d!==next);
  B.validate([...dependencies,next]);return {next,dependencies};
 }
 function canReplace(state,existing,incoming){
  if(!existing||state.dxfArchive&&M.architecturalDxf.records(state.dxfArchive.sections?.find(s=>s.name==='TABLES')?.pairs||[]).some(r=>M.architecturalDxf.first(r,0)==='BLOCK_RECORD'&&key(M.architecturalDxf.first(r,2))===key(existing.name)))return false;
  const oldUnits=existing?.insertionUnits95,newUnits=incoming?.insertionUnits95;
  return plainDefinition(existing)&&!impact(state,existing.name).protected&&
   (oldUnits?.unitCode??0)===(newUnits?.unitCode??0)&&(oldUnits?.coordinateFactor??1)===(newUnits?.coordinateFactor??1);
 }
 M.cadBlockTransfer=Object.freeze({impact,independent,plainDefinition,canReplace,importGraph});
})();

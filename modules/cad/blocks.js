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
 // Source metadata is checked before any drawing-owned handle or name is allocated.
 function transferGraph(def,doc,target,state){
  const B=M.cadBlocks,D=M.architecturalDxf,resources=M.cadBlockResources.planner(doc,state,target);
  const fail=()=>{throw Error('block-transfer-ownership');};
  const fields=(obj,keys)=>Object.keys(obj).every(k=>keys.includes(k));
  const tags=(r,allowed)=>Array.isArray(r)&&r.every(([c])=>allowed.includes(c));
  const sources=new Map(),names=new Map(),copies=new Map(),visiting=new Set();
  const occupied=new Set(state.blockDefinitions.map(d=>key(d.name)));
  const tables=D.records(state.dxfArchive?.sections?.find(s=>s.name==='TABLES')?.pairs||[]);
  for(const r of tables)if(D.first(r,0)==='BLOCK_RECORD')occupied.add(key(D.first(r,2)));
  for(const d of state.dxfArchive?.preservedBlocks||[])occupied.add(key(d.name));
  if(!M.cadTextStyles.validName(target)||occupied.has(key(target))&&!state.blockDefinitions.some(d=>key(d.name)===key(target)))fail();
  occupied.add(key(target));
  for(const d of doc.blockDefinitions){if(sources.has(key(d.name)))fail();sources.set(key(d.name),d);}
  let foreign;
  function nativeDefinition(node){
   const h=node.dxfHeader,e=node.dxfEnd,owner=key(D.first(h,330));
   if(!fields(node,['name','base','objects','readonly','insertionUnits95','dxfBase','dxfHeader','dxfEnd'])||
      !tags(h,[0,5,330,100,8,2,70,10,20,30,3,1])||!tags(e,[0,5,330,100,8])||
      ![0,2].includes(+D.first(h,70,0))||+D.first(h,30,0)||D.first(h,1,'')||D.first(h,8,'0')!=='0'||D.first(e,8,'0')!=='0'||
      key(D.first(e,330))!==owner||!D.first(h,5)||!D.first(e,5))fail();
   const symbols=resources.sourceRecords.filter(r=>D.first(r,0)==='BLOCK_RECORD'&&key(D.first(r,5))===owner);
   if(!owner||symbols.length!==1||!tags(symbols[0],[0,5,330,100,2,340,70,280,281])||!['','0'].includes(key(D.first(symbols[0],340,'')))||key(D.first(symbols[0],2))!==key(node.name))fail();
   const ids=new Set([owner,key(D.first(h,5)),key(D.first(e,5))]);
   for(const o of node.objects)for(const [c,v] of o.dxf?.raw||o.rawGroups||[])if(c===5){if(ids.has(key(v)))fail();ids.add(key(v));}
   foreign??=new Set(D.foreignDxfTargets(doc.objects||[],doc.blockDefinitions,doc.archive));
   const records=D.records(doc.archive?.sections?.find(s=>s.name==='OBJECTS')?.pairs||[]);
   if([...foreign].some(v=>ids.has(key(v)))||records.some(r=>r.some(([c,v])=>(c>=320&&c<=369||c>=390&&c<=399||c===1005)&&ids.has(key(v)))))fail();
   return owner;
  }
  function visit(node,name){
   const k=key(node.name);
   if(visiting.has(k)||visiting.size>=32)fail();
   if(names.has(k))return names.get(k);
   if(node.readonly||node.name.startsWith('*')||node.name.includes('|')||node.base&&(node.base.x||node.base.y))fail();
   visiting.add(k);names.set(k,name);
   const owner=node.dxfHeader?nativeDefinition(node):null;
   if(!owner&&!fields(node,['name','base','objects','readonly','insertionUnits95']))fail();
   const frame=d=>{
    const units=d?.insertionUnits95;
    if(units&&units.coordinateFactor!==resources.original)fail();
    return units?resources.factor/resources.original:1;
   };
   const ownerScale=frame(node);
   let destOwner;
   function child(sourceName){
    const d=sources.get(key(sourceName));if(!d||visiting.has(key(sourceName)))fail();
    if(names.has(key(sourceName)))return names.get(key(sourceName));
    const base=(target+'-'+d.name).slice(0,238);let n=2,next=base;
    while(occupied.has(key(next)))next=base+'-'+n++;
    if(!M.cadTextStyles.validName(next))fail();occupied.add(key(next));return visit(d,next);
   }
   function packet(o){
    if(!owner||!['ATTDEF','INSERT'].includes(o.recordType)||
      !fields(o,['type','id','cadLayer','layerId','colorIndex','color','lineweight','linetype','readonly','recordType','rawGroups','reason','preview'])||o.preview?.length)fail();
    const rows=[];
    const base=node.dxfBase||{x:0,y:0};
    const recorded=D.point(node.dxfHeader,10,resources.original);
    if(recorded.x!==base.x||recorded.y!==base.y)fail();
    const targetDef=o.recordType==='INSERT'?sources.get(key(D.insertBlockName(o.rawGroups))):null;
    let converted;
    try{converted=D.transferAttributePacket(o.rawGroups,{original:resources.original,factor:resources.factor,ownerScale,childScale:frame(targetDef),base});}catch{fail();}
    for(const pair of converted){if(pair[0]===0)rows.push([]);if(!rows.length)fail();rows.at(-1).push(pair);}
    const head=rows[0],kind=D.first(head,0);
    if(kind!==o.recordType||key(D.first(head,330))!==owner)fail();
    const factor=resources.factor;
    if(kind==='ATTDEF'?(rows.length!==1||!D.blockAttribute(head,factor,true)):!D.attributedInsert(o.rawGroups,factor))fail();
    const hdr=[0,5,330,100,8,6,62,370,420,60],pt=[10,20,30,11,21,31,210,220,230];
    const text=[...hdr,...pt,1,2,3,7,39,40,41,50,51,70,71,72,73,74,280];
    const local=new Map();
    for(const r of rows){
     const t=D.first(r,0),h=key(D.first(r,5));
     const embedded=r.findIndex(p=>p[0]===101);
     const main=embedded<0?r:r.slice(0,embedded);
     if(embedded>=0&&r.slice(embedded+1).some(([c,v])=>[1,3].includes(c)&&String(v).includes('%<')))fail();
     if(!tags(main,t==='ATTDEF'||t==='ATTRIB'?text:t==='INSERT'?[...hdr,...pt,2,41,42,43,50,66,70,71]:t==='SEQEND'?hdr:[])||
        !h||local.has(h)||r.filter(p=>p[0]===330).length!==1||r.filter(p=>p[0]===5).length!==1||
        r.some(([c,v])=>c===100&&!['AcDbEntity','AcDbText','AcDbAttribute','AcDbAttributeDefinition','AcDbBlockReference','AcDbSequenceEnd'].includes(v))||
        r.some(([c,v])=>[1,3].includes(c)&&String(v).includes('%<')))fail();
     local.set(h,resources.handle());
    }
    const prior=state.blockDefinitions.find(d=>key(d.name)===key(name));
    destOwner??=prior?.dxfHeader&&replaceableNative(state,prior,node)?key(D.first(prior.dxfHeader,330)):resources.blockOwner(name,0,node.insertionUnits95?.unitCode);
    const raw=rows.flatMap(r=>{
     const type=D.first(r,0),body=r.map(([c,v])=>{
     if(c===5)return [c,local.get(key(v))];
     if(c===330){const n=key(v)===owner?destOwner:local.get(key(v));if(!n)fail();return [c,n];}
     if(c===8)return [c,resources.layer(v)];if(c===6)return [c,resources.ltype(v)];
     if(c===7)return [c,resources.style(v)];
     if(c===2&&D.first(r,0)==='INSERT')return [c,child(v)];return [c,v];
     });
     if(['ATTDEF','ATTRIB'].includes(type)&&!r.some(p=>p[0]===7)){
      const style=resources.style('Standard');
      if(key(style)!=='STANDARD'){const at=body.findIndex(p=>p[0]===100&&p[1]==='AcDbText');if(at<0)fail();body.splice(at+1,0,[7,style]);}
     }
     return body;
    });
    return {...structuredClone(o),id:'cadMember-'+crypto.randomUUID(),cadLayer:resources.layer(o.cadLayer),rawGroups:raw};
   }
   const objects=node.objects.map(o=>{
    if(o.type==='cadDxfRecord')return packet(o);
    const q={...o,cadLayer:'0',linetype:'BYLAYER'},raw=o.dxf?.raw;
    if(B.is(o)){
     delete q.dxf;delete q.source;
     if(!ordinaryInsert(q)||o.source&&!['DXF','CAD'].includes(key(o.source)))fail();
     if(raw&&(!owner||key(D.first(raw,330))!==owner||!tags(raw,[0,5,330,100,8,6,62,370,420,2,10,20,30,41,42,43,50])||
       D.first(raw,0)!=='INSERT'||+D.first(raw,30,0)||+D.first(raw,43,1)!==1||key(D.first(raw,2))!==key(o.blockName)))fail();
    }else if(o.type==='cadText'){
     if(!fields(o,['type','id','cadLayer','layerId','color','colorIndex','lineweight','linetype','linetypeScale','point','text','height','rotation','alignment','verticalAlignment','textStyle','mtext','width','textOverrides','lineSpacing','mirrored','leaderAnchor','source','dxf'])||
        o.text?.includes('%<')||o.mirrored||o.leaderAnchor)fail();
     if(raw&&(!owner||key(D.first(raw,330))!==owner||D.first(raw,0)!=='TEXT'||
       !tags(raw,[0,5,330,100,8,6,62,370,420,10,20,30,40,1,7,50,72,73,71])||
       [30,72,73,71].some(c=>+D.first(raw,c,0)!==0)||D.first(raw,1)!==o.text))fail();
    }else if(!eligibleMember(q)||raw&&(!owner||!nativeSimple(q,owner)))fail();
    if(o.dxf&&(!raw||!fields(o.dxf,['raw','ownerId','signature'])))fail();
    let obj=copyMember(o);
    if(ownerScale!==1)obj=B.transformLeaf(obj,B.matrix({x:0,y:0},0,ownerScale),{approximate:false});
    if(B.is(o)){
     const childScale=frame(sources.get(key(o.blockName)));
     if(childScale!==1)obj.matrix=B.multiply(obj.matrix,B.matrix({x:0,y:0},0,1/childScale));
    }
    if(o.cadLayer)obj.cadLayer=resources.layer(o.cadLayer);
    if(o.linetype)obj.linetype=resources.ltype(o.linetype);
    if(o.type==='cadText')obj.textStyle=resources.style(o.textStyle);
    if(B.is(o))obj.blockName=child(o.blockName);
    return obj;
   });
   const result={name,base:{x:0,y:0},objects};
   if(node.insertionUnits95)result.insertionUnits95={...node.insertionUnits95,coordinateFactor:resources.factor};
   if(destOwner){
    result.dxfBase={x:0,y:0};
    result.dxfHeader=[[0,'BLOCK'],[5,resources.handle()],[330,destOwner],[100,'AcDbEntity'],[8,'0'],[100,'AcDbBlockBegin'],[2,name],[70,D.first(node.dxfHeader,70,'0')],[10,'0'],[20,'0'],[30,'0'],[3,name],[1,'']];
    result.dxfEnd=[[0,'ENDBLK'],[5,resources.handle()],[330,destOwner],[100,'AcDbEntity'],[8,'0'],[100,'AcDbBlockEnd']];
   }
   const prior=state.blockDefinitions.find(d=>key(d.name)===key(name));
   if(prior?.dxfHeader){
    if(!replaceableNative(state,prior,result))fail();
    result.dxfHeader=structuredClone(prior.dxfHeader);result.dxfEnd=structuredClone(prior.dxfEnd);
    if(prior.dxfBase)result.dxfBase=structuredClone(prior.dxfBase);
    if(destOwner){const flags=result.dxfHeader.find(p=>p[0]===70);if(!flags)fail();flags[1]=D.first(node.dxfHeader,70,'0');}
   }
   visiting.delete(k);copies.set(k,result);return name;
  }
  visit(def,target);const next=copies.get(key(def.name)),dependencies=[...copies.values()].filter(d=>d!==next);
  B.validate([...dependencies,next]);return {next,dependencies,resources:resources.finish()};
 }

 // Prove that replacing native members cannot invalidate an external reference.
 // Keep the BLOCK_RECORD, BLOCK and ENDBLK of the destination throughout the edit.
 // Existing ATTRIB packets belong to their placements. Keep them byte-for-byte when
 // their tag definitions still describe the same attachment, alignment, and style.
 function attributeSchema(def){
  const D=M.architecturalDxf,map=new Map();
  for(const o of def?.objects||[]){
   if(o.recordType!=='ATTDEF')continue;
   const raw=o.rawGroups,tag=key(D.first(raw,2,''));
   if(!tag||map.has(tag)||!D.blockAttribute(raw,1,true))return null;
   const main=raw.findIndex(p=>p[0]===101);
   const shape=raw.filter(([code],index)=>![5,330].includes(code)&&
    !([1,3].includes(code)&&(main<0||index<main)));
   map.set(tag,JSON.stringify(shape));
  }
  return map;
 }
 function matchingAttributeSchema(a,b){
  const old=attributeSchema(a),next=attributeSchema(b);
  return old&&next&&old.size===next.size&&[...old].every(([tag,shape])=>next.get(tag)===shape);
 }

 function replaceableNative(state,def,incoming){
  if(!def?.dxfHeader||!def.dxfEnd||def.readonly||def.dxfBase&&(def.dxfBase.x||def.dxfBase.y)||
     !Object.keys(def).every(k=>['name','base','objects','insertionUnits95','readonly','dxfBase','dxfHeader','dxfEnd'].includes(k)))return false;
  const D=M.architecturalDxf,header=def.dxfHeader,owner=key(D.first(header,330));
  const basic=(r,codes)=>Array.isArray(r)&&r.every(([c])=>codes.includes(c));
  if(!basic(header,[0,2,3,1,5,330,100,8,70,10,20,30])||!basic(def.dxfEnd,[0,5,330,100,8])||
     D.first(header,8,'0')!=='0'||D.first(header,1,'')||![0,2].includes(+D.first(header,70,0))||!owner||key(D.first(def.dxfEnd,330))!==owner)return false;
  const section=n=>state.dxfArchive?.sections?.find(s=>s.name===n)?.pairs||[];
  const table=D.records(section('TABLES')).filter(r=>D.first(r,0)==='BLOCK_RECORD'&&key(D.first(r,2))===key(def.name));
  if(table.length!==1||key(D.first(table[0],5))!==owner||!basic(table[0],[0,5,330,100,2,340,70,280,281])||!['','0'].includes(key(D.first(table[0],340,''))))return false;
  const ids=new Set();
  for(const o of def.objects){
   let raw=o.dxf?.raw;
   if(o.recordType==='ATTDEF'){
    raw=o.rawGroups;
    if(!incoming||!matchingAttributeSchema(def,incoming)||key(D.first(raw,330))!==owner)return false;
    try{D.transferAttributePacket(raw,{original:1,factor:1,ownerScale:1,base:{x:0,y:0}});}catch{return false;}
   }else if(!raw||!nativeSimple({...o,cadLayer:'0',linetype:'BYLAYER'},owner))return false;
   const h=key(D.first(raw,5));if(!h)return false;if(ids.has(h))return false;ids.add(h);
  }
  const dependent=new Set([key(def.name)]);
  const all=[...state.objects,...state.blockDefinitions.flatMap(d=>d.objects)];
  for(const name of dependent){
   for(const o of all){
    if(o.recordType==='INSERT'&&key(D.insertBlockName(o.rawGroups))===name){
     if(name!==key(def.name)||!incoming||!matchingAttributeSchema(def,incoming))return false;
     const original=state.dxfArchive?.unitFactor||1,packet=D.attributedInsert(o.rawGroups,original),tags=attributeSchema(def);
     if(!packet?.attributes.length||packet.attributes.some(a=>!tags.has(key(a.tag)))||
        new Set(packet.attributes.map(a=>key(a.tag))).size!==packet.attributes.length)return false;
     try{D.transferAttributePacket(o.rawGroups,{original,factor:original,ownerScale:1,base:{x:0,y:0}});}catch{return false;}
    }
    if(!M.cadBlocks.is(o)||key(o.blockName)!==name)continue;
    const raw=o.dxf?.raw;
    if(o.readonly||raw&&(!basic(raw,[0,5,330,100,8,2,6,62,370,420,10,20,30,41,42,43,50])||D.first(raw,0)!=='INSERT'))return false;
   }
   for(const parent of state.blockDefinitions)if(parent.objects.some(o=>M.cadBlocks.is(o)&&key(o.blockName)===name))dependent.add(key(parent.name));
  }
  const ptr=c=>c>=320&&c<=369||c>=390&&c<=399||c===480||c===481||c===1005;
  const used=r=>r?.some(([c,v])=>ptr(c)&&ids.has(key(v)));
  if(all.some(o=>used(o.dxf?.raw)||used(o.rawGroups)))return false;
  for(const d of state.dxfArchive?.preservedBlocks||[]){
   if(used(d.rawHeader)||used(d.rawEnd)||d.rawRecords.some(r=>used(r)||D.first(r,0)==='INSERT'&&dependent.has(key(D.first(r,2)))))return false;
  }
  return !(state.dxfArchive?.sections||[]).some(s=>used(s.pairs));
 }

 function canReplace(state,existing,incoming){
  if(!existing)return false;
  const safeNative=replaceableNative(state,existing,incoming);
  if(!safeNative&&state.dxfArchive&&M.architecturalDxf.records(state.dxfArchive.sections?.find(s=>s.name==='TABLES')?.pairs||[]).some(r=>M.architecturalDxf.first(r,0)==='BLOCK_RECORD'&&key(M.architecturalDxf.first(r,2))===key(existing.name)))return false;
  const oldUnits=existing?.insertionUnits95,newUnits=incoming?.insertionUnits95;
  const authored=plainDefinition(existing)||!existing.dxfHeader&&!existing.readonly&&existing.objects.every(o=>{
   if(!Object.keys(existing).every(k=>['name','base','objects','readonly','insertionUnits95'].includes(k))||o.dxf||o.rawGroups||o.readonly)return false;
   const q={...o,cadLayer:'0',linetype:'BYLAYER'};
   return eligibleMember(q)||ordinaryInsert(q)||o.type==='cadText'&&!o.association&&!o.floorId&&!o.planRole;
  });
  return (safeNative||authored&&!impact(state,existing.name).protected)&&
   (oldUnits?.unitCode??0)===(newUnits?.unitCode??0)&&(oldUnits?.coordinateFactor??1)===(newUnits?.coordinateFactor??1);
 }
 M.cadBlockTransfer=Object.freeze({impact,independent,plainDefinition,canReplace,importGraph,transferGraph});
})();
// Cross-drawing symbol mapping. Build the entire dependency closure before publishing it.
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules, upper=s=>String(s).toUpperCase(), copy=value=>structuredClone(value);
 const fail=()=>{throw Error('block-transfer-ownership');};
 const allowed=(pairs,codes)=>pairs.every(([code])=>codes.includes(code));
 const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
 const byName=(list,name)=>list.find(item=>upper(item.name)===upper(name));
 function nextName(name,occupied,prefix){
  if(!M.cadTextStyles.validName(name))fail();
  if(!occupied.has(upper(name)))return name;
  const base=(prefix+'-'+name).slice(0,240);let candidate=base,i=2;
  while(occupied.has(upper(candidate)))candidate=base+'-'+i++;
  return candidate;
 }
 function planner(doc,state,prefix){
  const D=M.architecturalDxf,B=M.cadBlocks,first=D.first;
  const archive=state.dxfArchive||null,source=doc.archive;
  const srcFactor=source?.unitFactor||1,factor=archive?.unitFactor||B.coordinateUnitFactor(state.toolSettings?.cadDrawingUnits??4);
  const section=a=>a?.sections?.find(s=>s.name==='TABLES');
  const records=a=>D.records(section(a)?.pairs||[]);
  const srcRecords=records(source),destRecords=records(archive);
  const table=(records,type,name)=>{const matches=records.filter(r=>first(r,0)===type&&upper(first(r,2,''))===upper(name));if(matches.length>1)fail();return matches[0];};
  const pending=new Map(),occupiedHandles=new Set();
  let serial=1,scanned=false;
  function handle(){
   if(!scanned){
    // Reserve incoming pointers as well as live handles, including orphan pointers in opaque data.
    const visit=v=>{
     if(!v||typeof v!=='object')return;
     if(Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])){
      const [c,h]=v;if(c===5||c===105||c>=320&&c<=369||c>=390&&c<=399||c===480||c===481||c===1005)occupiedHandles.add(upper(h));
     }else for(const child of Object.values(v))visit(child);
    };
    for(const value of [archive,state.blockDefinitions,state.objects,state.textStyles,[...state.cadLayerDefinitions.values()]])visit(value);
    scanned=true;
   }
   let name;do{name=(serial++).toString(16).toUpperCase();}while(occupiedHandles.has(name));
   occupiedHandles.add(name);return name;
  }
  function addRecord(type,name,subclass,body){
   const row=[[0,type],[5,handle()],[330,'0'],[100,'AcDbSymbolTableRecord'],[100,subclass],[2,name],...body].map(([c,v])=>[c,String(v)]);
   if(!pending.has(type))pending.set(type,[]);pending.get(type).push(row);return row;
  }
  function updatedArchive(){
   if(!pending.size)return null;
   const base=archive||D.parse(['0','SECTION','2','HEADER','9','$ACADVER','1','AC1027','9','$INSUNITS','70',String(state.toolSettings?.cadDrawingUnits??4),'0','ENDSEC','0','EOF'].join('\n')).archive;
   const oldTable=section(base);let pairs=(oldTable?.pairs||[]).slice();
   for(const [type,rows] of pending){
    const starts=[];pairs.forEach(([c,v],i)=>{if(c===0&&v==='TABLE'&&pairs[i+1]?.[0]===2&&pairs[i+1][1]===type)starts.push(i);});
    if(starts.length>1)fail();
    const start=starts[0]??pairs.length;
    const end=start===pairs.length?start:pairs.findIndex(([c,v],i)=>i>start&&c===0&&v==='ENDTAB');
    if(end<0)fail();
    const old=D.records(pairs.slice(start,end));
    const head=old.length?copy(old[0]):[[0,'TABLE'],[2,type],[5,handle()],[330,'0'],[100,'AcDbSymbolTable'],[70,'0']];
    const owner=first(head,5);if(!owner)fail();
    const count=head.find(p=>p[0]===70);if(!count)fail();
    count[1]=String(old.length?old.length-1+rows.length:rows.length);
    for(const row of rows)row.find(p=>p[0]===330)[1]=owner;
    pairs=pairs.slice(0,start).concat(head,old.slice(1).flat(),rows.flat(),[[0,'ENDTAB']],pairs.slice(end+1));
   }
   return {before:oldTable?.pairs||null,after:pairs,emptyArchive:archive?null:base};
  }
  const addedLayers=[],addedStyles=[],mappedLayers=new Map(),mappedStyles=new Map(),mappedTypes=new Map();
  const layers=[...state.cadLayerDefinitions.values()],styles=state.textStyles||[];
  const layerNames=new Set([...layers.map(l=>upper(l.name)),...Array.from(state.cadLayerVisibility?.keys()||[],upper)]);
  const styleNames=new Set(styles.map(s=>upper(s.name)));
  const typeNames=new Set(['BYLAYER','BYBLOCK','CONTINUOUS','CENTER','DASHED','DOTTED',...destRecords.filter(r=>first(r,0)==='LTYPE').map(r=>upper(first(r,2)))]);
  const nativeCodes=[0,2,5,330,100,70];
  // A reference can use an implicit resource even if no table row exists yet.
  for(const o of [...state.objects,...state.blockDefinitions.flatMap(d=>d.objects)]){
   if(o.cadLayer)layerNames.add(upper(o.cadLayer));if(o.linetype)typeNames.add(upper(o.linetype));if(o.textStyle)styleNames.add(upper(o.textStyle));
   for(const [code,value] of o.rawGroups||o.dxf?.raw||[]){
    if(code===6)typeNames.add(upper(value));if(code===7)styleNames.add(upper(value));if(code===8)layerNames.add(upper(value));
   }
  }
  for(const d of state.dimensionStyles||[])if(d.textStyle)styleNames.add(upper(d.textStyle));
  function ltype(name){
   const k=upper(name||'BYLAYER');if(k==='BYLAYER'||k==='BYBLOCK')return k;
   if(mappedTypes.has(k))return mappedTypes.get(k);
   const raw=table(srcRecords,'LTYPE',k),dest=table(destRecords,'LTYPE',k);
   if(!raw&&!['CONTINUOUS','CENTER','DASHED','DOTTED'].includes(k))fail();
   const plain=r=>allowed(r,[...nativeCodes,3,72,73,40,49,74])&&+first(r,70,0)===0&&+first(r,72,65)===65&&r.filter(p=>p[0]===74).every(p=>+p[1]===0)&&+first(r,73,0)===r.filter(p=>p[0]===49).length;
   if(raw&&!plain(raw))fail();
   const pattern=(r,scale)=>r.filter(p=>p[0]===49).map(p=>Number(p[1])*scale);
   const builtin=M.cadStroke.patterns(null).get(k)||[];
   const src=raw?pattern(raw,srcFactor):builtin;
   if(!src.every(Number.isFinite)||src.length>128)fail();
   if(raw&&Math.abs(+first(raw,40,0)*srcFactor-src.reduce((n,v)=>n+Math.abs(v),0))>1e-7)fail();
   const match=dest?plain(dest)&&same(src,pattern(dest,factor)):typeNames.has(k)&&same(src,builtin)&&(!src.length||factor===1);
   let result;
   if(match)result=dest?first(dest,2):k;
   else{
    result=nextName(name,typeNames,prefix);typeNames.add(upper(result));
    addRecord('LTYPE',result,'AcDbLinetypeTableRecord',[[70,0],[3,raw?first(raw,3,name):name],[72,65],[73,src.length],[40,src.reduce((n,v)=>n+Math.abs(v),0)/factor],...src.flatMap(v=>[[49,v/factor],[74,0]])]);
   }
   if(src.length&&(doc.linetypeScale??1)!==(state.toolSettings?.cadLinetypeScale93??1))fail();
   mappedTypes.set(k,result);return result;
  }
  const objectsOf=arch=>D.records(arch?.sections?.find(s=>s.name==='OBJECTS')?.pairs||[]);
  function namedResource(rows,group,h){
   const byHandle=handle=>{const matches=rows.filter(r=>upper(first(r,5,''))===upper(handle));return matches.length===1?matches[0]:null;};
   const row=byHandle(h);if(!row||first(row,0)!==(group===347?'MATERIAL':'ACDBPLACEHOLDER'))return null;
   const owner=first(row,330),dict=byHandle(owner),root=dict&&byHandle(first(dict,330));
   if(!root||first(root,0)!=='DICTIONARY'||first(root,330,'0')!=='0')return null;
   function dictionaryKey(d,id){
    const matches=d.filter(([c,v],i)=>c===3&&[350,360].includes(d[i+1]?.[0])&&upper(d[i+1][1])===upper(id));
    return matches.length===1?matches[0][1]:null;
   }
   const dictionary=dictionaryKey(root,owner),name=dictionaryKey(dict,h);
   if(!name||upper(dictionary)!==(group===347?'ACAD_MATERIAL':'ACAD_PLOTSTYLENAME'))return null;
   if(row.some(([c,v])=>c===330&&upper(v)!==upper(owner)||c>=320&&c<=369&&c!==330||c>=390&&c<=399||c===480||c===481||c>=1000))return null;
   return [dictionary,name,row.filter(([c])=>c!==5&&c!==330)];
  }
  function destinationPointer(group,h){
   if(h==='0')return h;
   const symbol=namedResource(objectsOf(source),group,h);if(!symbol)fail();
   const rows=objectsOf(archive),matches=rows.filter(r=>first(r,0)===(group===347?'MATERIAL':'ACDBPLACEHOLDER')&&same(namedResource(rows,group,first(r,5,'')),symbol));
   if(matches.length!==1)fail();return first(matches[0],5);
  }
  function layer(name){
   if(!name||name==='0')return '0';
   const k=upper(name);if(mappedLayers.has(k))return mappedLayers.get(k);
   const sourceLayers=doc.layerDefinitions||[];
   const original=byName(sourceLayers,name);if(!original||original.locked||original.frozen)fail();
   const {dxf,...fields}=original;
   if(!Object.keys(fields).every(n=>['name','color','colorIndex','linetype','lineweight','locked','printable','visible','frozen','transparency98'].includes(n)))fail();
   const raw=dxf?.raw;
   if(raw&&(!allowed(raw,[...nativeCodes,6,62,370,420,290,440,347,390])||(+first(raw,70,0)&~5)))fail();
   const pointers=new Map();for(const [c,h] of raw||[])if(c===347||c===390){if(pointers.has(c))fail();pointers.set(c,destinationPointer(c,h));}
   const visible=new Map(doc.layerVisibility||[]).get(original.name)??(original.visible!==false);
   const normalized={...M.cadLayers.defaults(original.name),...copy(fields),linetype:ltype(fields.linetype||'CONTINUOUS')};
   const prior=byName(layers,name);
   function comparable(l){return ['color','colorIndex','linetype','lineweight','locked','printable','frozen','transparency98'].map(k=>k==='linetype'?upper(l[k]||'CONTINUOUS'):l[k]??null);}
   if(prior&&!prior.dxf&&!pointers.size&&same(comparable(prior),comparable(normalized))&&(state.cadLayerVisibility?.get(prior.name)!==false)===visible){
    mappedLayers.set(k,prior.name);return prior.name;
   }
   normalized.name=nextName(original.name,layerNames,prefix);layerNames.add(upper(normalized.name));
   if(raw){
    // Preserve indexed colour and native plotting/material semantics under a destination-owned handle.
    const symbol=destRecords.find(r=>first(r,0)==='TABLE'&&first(r,2)==='LAYER');
    if(pointers.size&&!symbol)fail();
    const id=handle(),owner=first(symbol||[],5,'0');
    normalized.dxf={raw:raw.map(([c,v])=>[c,pointers.get(c)??(c===5?id:c===330?owner:c===2?normalized.name:c===6?normalized.linetype:v)])};
   }
   addedLayers.push({definition:normalized,visible});mappedLayers.set(k,normalized.name);return normalized.name;
  }
  function style(name){
   name=name||'Standard';const k=upper(name);if(mappedStyles.has(k))return mappedStyles.get(k);
   const original=byName(doc.textStyles||[],name),prior=byName(styles,name);
   if(!original){if(k==='STANDARD'&&!prior)return 'Standard';if(k!=='STANDARD')fail();}
   const input=original||M.cadTextStyles.defaults('Standard'),{dxf,...fields}=input;
   if(!Object.keys(fields).every(k=>['name','height','widthFactor','oblique','font','managed'].includes(k)))fail();
   const raw=dxf?.raw;
   if(raw&&(!allowed(raw,[...nativeCodes,40,41,50,71,42,3,4])||+first(raw,70,0)||+first(raw,71,0)||first(raw,4,'')))fail();
   if(!input.managed&&!raw)fail();
   const prop=s=>[s.font,s.height,s.widthFactor,s.oblique,s.managed];
   const symbolBody=r=>r.filter(([c])=>c!==5&&c!==330);
   const identicalNative=raw&&prior?.dxf?.raw&&srcFactor===factor&&same(symbolBody(raw),symbolBody(prior.dxf.raw));
   if(prior&&(!prior.dxf||identicalNative)&&same(prop(input),prop(prior))){mappedStyles.set(k,prior.name);return prior.name;}
   // An implicit Standard is already in use even in a drawing with an empty style table.
   styleNames.add('STANDARD');
   const result=nextName(input.name,styleNames,prefix);styleNames.add(upper(result));
   const created={...copy(fields),name:result};M.cadTextStyles.validate([created]);
   if(!created.managed){
    const body=[[70,0],[40,created.height/factor],[41,created.widthFactor],[50,created.oblique],[71,0],[42,Number(first(raw,42,0))*srcFactor/factor],[3,created.font],[4,'']];
    created.dxf={raw:addRecord('STYLE',result,'AcDbTextStyleTableRecord',body)};
   }
   addedStyles.push(created);mappedStyles.set(k,result);return result;
  }
  function blockOwner(name,flags,unit){
   if(table(destRecords,'BLOCK_RECORD',name))fail();
   const row=addRecord('BLOCK_RECORD',name,'AcDbBlockTableRecord',[[70,unit||0],[280,1],[281,0]]);
   return first(row,5);
  }
  function finish(){
   const tables=updatedArchive();
   return addedLayers.length||addedStyles.length||tables?{layers:addedLayers,styles:addedStyles,tables}:null;
  }
  return {layer,ltype,style,handle,blockOwner,finish,original:srcFactor,factor,sameUnits:srcFactor===factor,sourceRecords:srcRecords};
 }
 function archiveAfter(archive,t,inverse){
  if(!t)return archive;
  const old=archive?.sections?.find(s=>s.name==='TABLES'),expected=inverse?t.after:t.before;
  if(!same(old?.pairs||null,expected))throw Error('stale-library-change');
  if(inverse&&t.emptyArchive){
   const rest={...archive,sections:archive.sections.filter(s=>s.name!=='TABLES')};
   if(!same(rest,t.emptyArchive))throw Error('stale-library-change');
   return null;
  }
  const base=archive||t.emptyArchive,next=inverse?t.before:t.after;
  const sections=(base.sections||[]).filter(s=>s.name!=='TABLES'||next).map(s=>s.name==='TABLES'?{...s,pairs:next}:s);
  if(!old&&next)sections.push({name:'TABLES',pairs:next});
  return {...base,sections};
 }
 function apply(state,change,inverse=false){
  if(!change)return;
  const layers=state.cadLayerDefinitions,visibility=state.cadLayerVisibility,styles=state.textStyles;
  for(const {definition:d,visible} of change.layers){
   if(inverse?!same(layers.get(d.name),d)||visibility.get(d.name)!==visible:layers.has(d.name)||visibility.has(d.name))throw Error('stale-library-change');
  }
  for(const d of change.styles){const old=byName(styles,d.name);if(inverse?!same(old,d):old)throw Error('stale-library-change');}
  const archive=archiveAfter(state.dxfArchive,change.tables,inverse);
  for(const {definition:d,visible} of change.layers){
   if(inverse){layers.delete(d.name);visibility.delete(d.name);}else{layers.set(d.name,copy(d));visibility.set(d.name,visible);}
  }
  const removed=new Set(change.styles.map(d=>upper(d.name)));
  if(change.styles.length)state.textStyles=inverse?styles.filter(d=>!removed.has(upper(d.name))):styles.concat(copy(change.styles));
  state.dxfArchive=archive;
 }
 M.cadBlockResources=Object.freeze({planner,apply});
})();

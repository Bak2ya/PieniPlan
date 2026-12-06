/* Semantic DXF writer, with archived tables/classes/objects and opaque records retained.
 * Original handles are reused only for their original owner; copies get fresh handles. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},D=()=>root.architecturalDxf,clone=v=>JSON.parse(JSON.stringify(v)),rad=v=>v*Math.PI/180;
 const archivedHandle=value=>String(value??'').trim().toUpperCase();
 function ownerPair(record){
  let depth=0;
  for(const pair of record){
   const [code,value]=pair;
   if(code===102){if(String(value).startsWith('{'))depth++;else if(value==='}')depth--;}
   if(code===330&&!depth)return pair;
  }
  return null;
 }
 const ownerOf=record=>ownerPair(record)?.[1]??null;
 function reconcileArchivedObjects(sections,{header,tables,blocks,entities,extraEntities},warnings){
  const section=sections.find(item=>item.name==='OBJECTS');
  if(!section?.pairs.length)return;
  const codec=D(), objectRecords=codec.records(section.pairs),byHandle=new Map();
  const archivedOwner=record=>archivedHandle(ownerOf(record));
  for(const record of objectRecords){const key=archivedHandle(codec.first(record,5));if(key)byHandle.set(key,record);}
  const dictionaryEntry=(record,key)=>record.findIndex(([code,value],i)=>code===3&&value===key&&[350,360].includes(record[i+1]?.[0]));
  const named=objectRecords.find(record=>codec.first(record,0)==='DICTIONARY'&&archivedOwner(record)==='0');
  const groupEntry=named?dictionaryEntry(named,'ACAD_GROUP'):-1;
  const ownerKey=groupEntry>=0?archivedHandle(named[groupEntry+1][1]):'';
  const groupDictionary=byHandle.get(ownerKey);
  const emittedEntities=new Set();
  for(const stream of [blocks,entities,extraEntities])for(const [code,value] of stream)if(code===5)emittedEntities.add(archivedHandle(value));
  const emptyGroups=new Map();
  let changedGroups=false;
  if(groupDictionary&&codec.first(groupDictionary,0)==='DICTIONARY'&&archivedOwner(groupDictionary)===archivedHandle(codec.first(named,5))){
   for(let i=1;i<groupDictionary.length;i++){
    const [code,value]=groupDictionary[i];
    if((code!==350&&code!==360)||groupDictionary[i-1][0]!==3)continue;
    const key=archivedHandle(value),group=byHandle.get(key);
    if(!group||codec.first(group,0)!=='GROUP'||archivedOwner(group)!==ownerKey)continue;
    const subclass=group.findIndex(([tag,name])=>tag===100&&name==='AcDbGroup');
    if(subclass<0)continue;
    const body=group.slice(subclass+1);
    if(body.some(([tag])=>tag===102||tag===100))continue;
    const members=body.filter(([tag])=>tag===340);
    const remaining=body.filter(([tag,handle])=>tag!==340||emittedEntities.has(archivedHandle(handle)));
    if(remaining.length===body.length)continue;
    changedGroups=true;
    group.length=subclass+1;
    for(const pair of remaining)group.push(pair);
    if(!remaining.some(([tag])=>tag===340)&&members.length){
     const basicBody=remaining.every(([tag])=>[300,70,71].includes(tag));
     const basicHeader=group.slice(0,subclass).every(([tag,v])=>[0,5].includes(tag)||tag===330&&archivedHandle(v)===ownerKey||tag===102&&['{ACAD_REACTORS','}'].includes(v));
     if(basicBody&&basicHeader){
      if(!emptyGroups.has(key))emptyGroups.set(key,{record:group,entries:[]});
      emptyGroups.get(key).entries.push(i);
     }else warnings.push('DXF group retained without members because it contains extra data: '+key);
    }
   }
  }
  const dropped=new Set(), registrationPairs=new Set();
  if(emptyGroups.size){
   const linked=new Set(), groupRegistrations=new Set([...emptyGroups.values()].flatMap(group=>group.entries));
   for(const stream of [header,tables,blocks,entities,extraEntities,...sections.filter(item=>!['HEADER','TABLES','OBJECTS'].includes(item.name)).map(item=>item.pairs),...objectRecords]){
    for(let i=0;i<stream.length;i++){
     if(stream===groupDictionary&&groupRegistrations.has(i))continue;
     const [code,value]=stream[i],key=archivedHandle(value);
     if((code>=320&&code<=369||code===1005)&&emptyGroups.has(key))linked.add(key);
    }
   }
   for(const [key,item] of emptyGroups){
    if(linked.has(key)){warnings.push('DXF group retained without members because another record references it: '+key);continue;}
    dropped.add(item.record);
    for(const i of item.entries){registrationPairs.add(i);registrationPairs.add(i-1);}
   }
  }
  const emittedHandles=new Set([...emittedEntities,...byHandle.keys()]);
  for(const stream of [tables,...sections.filter(item=>!['HEADER','TABLES','OBJECTS'].includes(item.name)).map(item=>item.pairs)]){
   for(const [code,value] of stream)if(code===5||code===105)emittedHandles.add(archivedHandle(value));
  }
  const orphanDictionaries=[];
  for(const record of objectRecords){
   if(codec.first(record,0)!=='DICTIONARY')continue;
   const owner=archivedOwner(record);
   if(owner&&owner!=='0'&&!emittedHandles.has(owner))orphanDictionaries.push(archivedHandle(codec.first(record,5)));
  }
  if(orphanDictionaries.length){
   const listed=orphanDictionaries.slice(0,12).join(', ');
   warnings.push('DXF extension dictionaries retained with missing owners ('+orphanDictionaries.length+'): '+listed);
  }
  if(changedGroups){
   const start=section.pairs.findIndex(([code])=>code===0);
   section.pairs=section.pairs.slice(0,start).concat(objectRecords.filter(record=>!dropped.has(record)).flatMap(record=>
    record===groupDictionary?record.filter((_,i)=>!registrationPairs.has(i)):record));
  }
 }
 function replaceHeaderVariable(header,name,group,value){
  for(let index=header.length-1;index>=0;index--){
   if(header[index][0]!==9||header[index][1]!==name)continue;
   let end=index+1;
   while(end<header.length&&header[end][0]!==9)end++;
   header.splice(index,end-index);
  }
  header.push([9,name],[group,value]);
 }
 function synchronizeCurrentTextStyle(header,styles,requested){
  if(requested==null)return;
  const name=D().currentTextStyleName(styles,requested);
  if(!name)throw Error('invalid-current-text-style');
  const existing=D().currentTextStyleHeader(header);
  if(existing!=null&&D().currentTextStyleName(styles,existing)===name)return;
  if(name.toUpperCase()==='STANDARD'&&!header.some(([code,value])=>code===9&&value==='$TEXTSTYLE'))return;
  replaceHeaderVariable(header,'$TEXTSTYLE',7,name);
 }
 function write({objects=[],blockDefinitions=[],layerDefinitions=[],dimensionStyles=[],textStyles=[],currentTextStyle=undefined,cadLengthPrecision=undefined,cadAnglePrecision=undefined,cadAngleUnits=undefined,cadAngleBase=undefined,cadAngleDirection=undefined,cadDrawingUnits=undefined,archive=null,linetypeScale=null,currentLinetypeScale=undefined,polylineGeneration=undefined,polylineWidth=null,currentLayer=null,ucs=undefined,isoplane=undefined,dimassoc=undefined,dimdli=undefined,appearanceDefaults=undefined,insertionBase=undefined,dimensionCurrent=undefined,extraEntities=[]}={}){
  root.cadBlocks.validate(blockDefinitions,objects);root.cadPrimaryUnits?.validateDocument([...objects,...blockDefinitions.flatMap(d=>d.objects)],dimensionStyles);const frame=D().drawingUnitExportFrame({cadDrawingUnits,archive,objects,blockDefinitions,layerDefinitions,textStyles,dimensionStyles});
  ({objects,archive,blockDefinitions,layerDefinitions,textStyles,dimensionStyles}=frame);
  const f=frame.factor,sections=clone(archive?.sections||[]),warnings=[],handles=new Set(),reserved=new Set(),owners=new Map(),definitions=blockDefinitions.slice(),get=(r,c,d=null)=>D().first(r,c,d),num=(r,c,d=0)=>D().num(r,c,d);let seed=1;
  const usesSheetScale=[...objects,...definitions.flatMap(d=>d.objects)].some(o=>o.paperDimensionScale120===true);
  if(usesSheetScale)
   warnings.push('Other CAD editors use the model dimension style size. The sheet-scale dimension option is carried as PieniPlan DXF application data.');
  function writeAnnotationModes(o,record){
   root.cadTextStyles?.writePaperTextDxf?.(o,record);
   root.cadDimensionStyles?.writeSheetScaleDxf?.(o,record);
   root.cadPlotAnnotationScales?.writeDxf(o,record);
   return record;
  }
  if(objects.some(o=>o.array104))warnings.push('Editable arrays are exported as individual DXF entities. Array parameters remain in PPRJ.');
  if(root.cadTextStyles?.paperTextRequired([...objects,...definitions.flatMap(d=>d.objects)]))
   warnings.push('Other CAD editors use model text size. The paper text height is carried as PieniPlan DXF application data.');
  const leaderStyles107=new Set(['STANDARD',...dimensionStyles.map(s=>String(s.name).toUpperCase()),...D().records(sections.find(s=>s.name==='TABLES')?.pairs||[]).filter(r=>get(r,0)==='DIMSTYLE').map(r=>String(get(r,2)).toUpperCase())]);
  for(const o of [...objects,...blockDefinitions.flatMap(d=>d.objects)])if(o.type==='cadLeader'&&!leaderStyles107.has(String(o.styleName||'Standard').toUpperCase()))throw Error('missing-leader-dimension-style');
  // Definitions can retain a numeric source-unit frame distinct from drawing units.
  // Rebase local coordinates and right-compensate every reference, including nested
  // instances. Existing world geometry is invariant; raw owners are not migrated.
  const unitRebase95=new Map(definitions.map(d=>[d.name.toUpperCase(),d.insertionUnits95?f/d.insertionUnits95.coordinateFactor:1]));
  function referenceUnits95(o){if(!root.cadBlocks.is(o))return o;const k=unitRebase95.get(o.blockName.toUpperCase())||1;return k===1?o:{...o,matrix:root.cadBlocks.multiply(o.matrix,root.cadBlocks.matrix({x:0,y:0},0,1/k))};}
  objects=objects.map(referenceUnits95);
  for(let i=0;i<definitions.length;i++){const d=definitions[i],k=unitRebase95.get(d.name.toUpperCase());if(k!==1&&d.objects.some(o=>o.type==='cadDxfRecord'&&!frame.nativeUnitPackets?.has(o.rawGroups)))throw Error('block-unit-rebase-opaque-content');definitions[i]={...d,...(d.dxfBase&&k!==1?{dxfBase:{x:d.dxfBase.x*k,y:d.dxfBase.y*k}}:{}),objects:d.objects.map(o=>{const q=referenceUnits95(k===1?o:root.cadBlocks.transformLeaf(o,root.cadBlocks.matrix({x:0,y:0},0,k),{approximate:false}));if(k!==1&&o.type==='cadHatch'){if(o.sourceBoundaryIds)q.sourceBoundaryIds=o.sourceBoundaryIds.slice();if(o.boundarySourceGroups95)q.boundarySourceGroups95=o.boundarySourceGroups95.map(ids=>ids.slice());if(o.boundaryFace120)q.boundaryFace120=clone(o.boundaryFace120);q.sourceBoundaryId=o.sourceBoundaryId;}return q;}),...(d.insertionUnits95?{insertionUnits95:{...d.insertionUnits95,coordinateFactor:f}}:{})};}
  const openName='PP_DIM_OPEN_ARROW';if([...dimensionStyles,...objects.map(o=>o.styleOverrides),...definitions.flatMap(d=>d.objects.map(o=>o.styleOverrides))].some(d=>d?.arrow==='open'&&!d.arrowBlock)&&!definitions.some(d=>d.name.toUpperCase()===openName)){definitions.push({name:openName,base:{x:0,y:0},objects:[{id:'open-a',type:'cadLine',a:{x:0,y:0},b:{x:-f,y:.22*f},cadLayer:'0',color:'BYBLOCK'},{id:'open-b',type:'cadLine',a:{x:0,y:0},b:{x:-f,y:-.22*f},cadLayer:'0',color:'BYBLOCK'}]});}
  const reserve=data=>{for(const[c,v]of data||[])if(c===5||c===105){const n=parseInt(v,16);if(Number.isFinite(n)){handles.add(String(v).toUpperCase());seed=Math.max(seed,n+1);}}};for(const s of sections)reserve(s.pairs);for(const d of definitions){reserve(d.dxfHeader);reserve(d.dxfEnd);for(const o of d.objects)reserve(o.dxf?.raw||o.rawGroups);}for(const s of [...textStyles,...dimensionStyles,...layerDefinitions])reserve(s.dxf?.raw);for(const o of objects)reserve(o.dxf?.raw||o.rawGroups);for(const b of archive?.preservedBlocks||[]){reserve(b.rawHeader);reserve(b.rawEnd);for(const r of b.rawRecords)reserve(r);}
  const fresh=()=>{while(handles.has(seed.toString(16).toUpperCase()))seed++;const h=(seed++).toString(16).toUpperCase();handles.add(h);return h;},handle=(o,r)=>{const original=get(r||[],5);if(original&&(!o.dxf?.ownerId||o.dxf.ownerId===o.id)&&!reserved.has(original.toUpperCase())){reserved.add(original.toUpperCase());return original;}return fresh();};
  const xy=(p,code=10)=>[[code,p.x/f],[code+10,p.y/f],[code+20,0]],tablePairs=(type,name,body,h=fresh())=>[[0,type],[type==='DIMSTYLE'?105:5,h],[330,'0'],[100,'AcDbSymbolTableRecord'],[100,{LAYER:'AcDbLayerTableRecord',LTYPE:'AcDbLinetypeTableRecord',STYLE:'AcDbTextStyleTableRecord',DIMSTYLE:'AcDbDimStyleTableRecord',BLOCK_RECORD:'AcDbBlockTableRecord',APPID:'AcDbRegAppTableRecord'}[type]],[2,name],...body];
  const props=o=>{const r=o.dxf?.raw||[],out=[[8,o.cadLayer||'0']],color=typeof o.color==='string'&&/^#[0-9a-f]{3}$/i.test(o.color)?'#'+[...o.color.slice(1)].map(v=>v+v).join(''):o.color;const nativeColor=root.cadNativeColor?.pairs(o);if(nativeColor)out.push(...nativeColor);else if(color===D().properties(r).color&&r.length){if(get(r,62)!=null)out.push([62,get(r,62)]);if(get(r,420)!=null)out.push([420,get(r,420)]);}else if(color==='BYBLOCK')out.push([62,0]);else if(color==null||color==='BYLAYER')out.push([62,256]);else if(/^#[0-9a-f]{6}$/i.test(color))out.push([62,7],[420,parseInt(color.slice(1),16)]);else if(typeof color==='number')out.push([62,color]);out.push([6,o.linetype||'BYLAYER'],[370,o.lineweight==='DEFAULT'?-3:o.lineweight==='BYBLOCK'?-2:typeof o.lineweight==='number'?Math.round(o.lineweight*100):-1]);if(o.linetypeScale!=null)out.push([48,o.linetypeScale]);else if(get(r,48)!=null)out.push([48,get(r,48)]);const transparency=root.cadTransparency?.entityPairs(o);if(transparency)out.push(...transparency);else if(get(r,440)!=null)out.push([440,get(r,440)]);const visibility=D().visibilityPair(r);if(visibility||o.dxfInvisible)out.push([60,D().isInvisible(o)?1:0]);return out;};
  let geometryObjects=null,geometrySection=null;
  function attachGeometry(o,raw,key,data,entityHandle,externalOnly=false){const text=data.filter(p=>p[0]===1000).map(p=>p[1]).join(''),oldBytes=raw.filter(p=>p[0]>=1000).reduce((n,p)=>n+root.cadPolylineFit.byteLength(p[1])+8,0);if(!externalOnly&&root.cadPolylineFit.byteLength(text)<=3000&&oldBytes<10000)return{data,extension:[]};
   if(!geometryObjects){geometrySection=sections.find(s=>s.name==='OBJECTS');if(!geometrySection){geometrySection={name:'OBJECTS',pairs:[]};sections.push(geometrySection);}geometryObjects=D().records(geometrySection.pairs);if(!geometryObjects.length)geometryObjects.push([[0,'DICTIONARY'],[5,fresh()],[330,'0'],[100,'AcDbDictionary'],[280,0],[281,1]]);}
   let oldDict=null,inDict=false;for(const p of raw){if(p[0]===0&&p[1]==='VERTEX')break;if(p[0]===102)inDict=p[1]==='{ACAD_XDICTIONARY';else if(inDict&&p[0]===360)oldDict=String(p[1]).toUpperCase();}
   const reused=oldDict&&(!o.dxf?.ownerId||o.dxf.ownerId===o.id);if(oldDict&&!reused)warnings.push('Copied entity foreign extension entries remain on source; geometry metadata receives new ownership: '+o.id);let dict=reused?geometryObjects.find(r=>String(get(r,5)).toUpperCase()===oldDict):null;
   if(reused&&(!dict||get(dict,0)!=='DICTIONARY'||String(ownerOf(dict)).toUpperCase()!==String(entityHandle).toUpperCase()))throw Error('geometry-extension-dictionary-owner-mismatch');
   if(!dict){dict=[[0,'DICTIONARY'],[5,fresh()],[330,entityHandle],[100,'AcDbDictionary'],[280,1],[281,1]];geometryObjects.push(dict);}
   const dictHandle=get(dict,5),at=dict.findIndex(p=>p[0]===3&&p[1]===key),oldRecord=at>=0&&[350,360].includes(dict[at+1]?.[0])?dict[at+1][1]:null;let index=oldRecord?geometryObjects.findIndex(r=>String(get(r,5)).toUpperCase()===String(oldRecord).toUpperCase()):-1;
   if(oldRecord&&(index<0||get(geometryObjects[index],0)!=='XRECORD'||String(ownerOf(geometryObjects[index])).toUpperCase()!==String(dictHandle).toUpperCase()))throw Error('geometry-xrecord-owner-mismatch');
   const recordHandle=oldRecord||fresh(),record=[[0,'XRECORD'],[5,recordHandle],[330,dictHandle],[100,'AcDbXrecord'],[280,1],...root.cadPolylineFit.chunks(text).map(s=>[1,s])];if(index>=0)geometryObjects[index]=record;else{geometryObjects.push(record);dict.push([3,key],[350,recordHandle]);}geometrySection.pairs=geometryObjects.flat();return{data:[],extension:[[102,'{ACAD_XDICTIONARY'],[360,dictHandle],[102,'}']]};
  }
  function extra(raw,omit){let braces=0;return(raw||[]).filter(([c,v])=>{if(c===102){if(String(v).startsWith('{'))braces++;else if(v==='}')braces--;return true;}return braces>0||c>=1000||!omit.has(c)&&![0,5,100,330,8,6,62,420,370,48,440].includes(c);});}
  function patternFamilyPairs(o,r,index){if(root.cadHatchPatterns)return root.cadHatchPatterns.transformPairs(o,r,index,f);const tail=r.findIndex(([code],i)=>i>index&&(code===47||code===450));return legacyPatternFamilyPairs(o,tail<0?r:r.slice(0,tail),index);}
  function hatchSeedPairs(o,raw,solid,style){
   const sameBoundary=get(raw,0)==='HATCH'&&num(raw,230,1)===1&&num(raw,70)===Number(solid)&&
    num(raw,75)===style&&root.cadHatchCurves?.nativeMatches(o,raw,f);
   if(!sameBoundary)return solid?[]:[[98,0]];
   const seedAt=raw.findIndex(([code])=>code===98),count=seedAt<0?NaN:Number(raw[seedAt][1]);
   const points=Number.isInteger(count)&&count>=0&&count<=3000?raw.slice(seedAt+1,seedAt+1+count*2):[];
   const valid=points.length===count*2&&points.every(([code,value],i)=>code===(i%2?20:10)&&
    String(value).trim()&&Number.isFinite(Number(value)));
   const pixel=get(raw,47),result=[];
   if(pixel!=null&&String(pixel).trim()&&Number.isFinite(Number(pixel))&&Number(pixel)>=0)result.push([47,pixel]);
   if(valid)result.push([98,count],...points);
   else if(!solid)result.push([98,0]);
   return result;
  }
  function legacyPatternFamilyPairs(o,r,index){const oldAngle=num(r,52,0),oldScale=num(r,41,1)||1,base=o.hatchPatternTransform||root.cadBlocks.matrix(),v={x:Math.cos(rad(oldAngle)),y:Math.sin(rad(oldAngle))},a=Math.atan2(base.b*v.x+base.d*v.y,base.a*v.x+base.c*v.y)*180/Math.PI,scale=Math.hypot(base.a,base.b)||1,delta=(o.angle??oldAngle)-a,ratio=(o.patternScale??oldScale)/(oldScale*scale),m=root.cadBlocks.multiply(root.cadBlocks.matrix({x:0,y:0},delta,ratio),base),data=clone(r.slice(index,(()=>{const end=r.findIndex((p,i)=>i>index&&(p[0]===98||p[0]>=1000||p[0]===0));return end<0?r.length:end;})()).filter(p=>p[0]!==10&&p[0]!==20));m.tx=base.tx;m.ty=base.ty;let dashScale=1;
   for(let i=0;i<data.length;i++){const [c,value]=data[i];if(c===53){const angle=rad(Number(value)),x=m.a*Math.cos(angle)+m.c*Math.sin(angle),y=m.b*Math.cos(angle)+m.d*Math.sin(angle);dashScale=Math.hypot(x,y);data[i][1]=Math.atan2(y,x)*180/Math.PI;}else if(c===43||c===45){const code=c===43?44:46,j=data.findIndex((p,k)=>k>i&&p[0]===code);if(j<0)continue;const x=Number(value)*f,y=Number(data[j][1])*f;data[i][1]=(m.a*x+m.c*y+(c===43?m.tx:0))/f;data[j][1]=(m.b*x+m.d*y+(c===43?m.ty:0))/f;}else if(c===49)data[i][1]=Number(value)*dashScale;}return data;
  }
  function clearedOverrides(raw){const out=[];let app=null;for(let i=0;i<raw.length;i++){const p=raw[i];if(p[0]===1001)app=p[1];if(app==='ACAD'&&p[0]===1000&&p[1]==='DSTYLE'&&raw[i+1]?.[0]===1002&&raw[i+1][1]==='{'){i++;let depth=1;while(depth&&++i<raw.length){if(raw[i][0]===1002)depth+=raw[i][1]==='{'?1:raw[i][1]==='}'?-1:0;}continue;}out.push(p);}return out.filter((p,i)=>p[0]!==1001||out[i+1]?.[0]>=1000&&out[i+1]?.[0]!==1001);}
  function dimensionExtras96(o,raw,owner){const angular98=o.kind==='angular'&&(o.angularPlacement98||root.cadDimensionStyles?.style(o)?.angular98);if(o.type!=='cadDimension'||o.styleOverrides===undefined&&!o.dimText96&&o.arcSymbol==null&&o.jogAngle98==null&&!angular98)return raw;const override=o.styleOverrides||{},vars=new Map(),old=[];let acad=false,inStyle=false;for(let i=0;i<raw.length;i++){const[c,v]=raw[i];if(c===1001)acad=v==='ACAD';if(acad&&c===1000&&v==='DSTYLE'){inStyle=true;continue;}if(inStyle&&c===1002&&v==='}'){inStyle=false;continue;}if(inStyle&&c===1070&&raw[i+1]){const value=raw[++i];old.push([[1070,Number(v)],value]);}}
   if(o.styleOverrides!==null)for(const pair of old)vars.set(pair[0][1],pair);
   const put=(code,type,value)=>vars.set(code,[[1070,code],[type,value]]),numeric={baselineSpacing98:43,overallScale:40,arrowSize:41,extensionOffset:42,extensionBeyond:44,textHeight:140,textGap:147,precision:271};for(const[k,code]of Object.entries(numeric))if(override[k]!=null)put(code,code===271?1070:1040,override[k]/([41,42,43,44,140,147].includes(code)?f:1));
   if(override.primaryUnits100)for(const[code,value]of root.cadPrimaryUnits.dxfPairs(override.primaryUnits100,{sparse:true}))put(code,1070,value);if(override.angular98)for(const[code,value]of root.cadDimensionAngular.dxfPairs(override.angular98,{sparse:true}))put(code,1070,value);if(override.jogAngle98!=null||o.jogAngle98!=null)put(50,1040,(override.jogAngle98??o.jogAngle98)*Math.PI/180);if(override.fit98)for(const[code,value]of root.cadDimensionFit.dxfPairs(override.fit98,{sparse:true}))put(code,1070,value);if(override.notation96)for(const[code,value]of root.cadDimensionNotation.dxfPairs(override.notation96,{sparse:true}))put(code,[45,47,48,146,143,148].includes(code)?1040:code===4?1000:1070,value);if(override.lengthFactor!=null||override.units!=null)put(144,1040,(override.lengthFactor??root.cadDimensionStyles.style(o)?.lengthFactor??1)*f/(root.cadDimensionStyles.unitFactor(root.cadDimensionStyles.style(o)?.units||'mm')||1));if(override.textPosition!=null)put(77,1070,override.textPosition==='center'?0:1);if(override.textOrientation!=null){put(73,1070,override.textOrientation==='horizontal'?1:0);put(74,1070,override.textOrientation==='horizontal'?1:0);}if(override.format!=null||override.units!=null||override.primaryUnits100!=null||override.notation96?.alternatePlacement!=null){const style=root.cadDimensionStyles.style(o)||override;put(3,1000,root.cadDimensionNotation.nativePost(style));}
   if(angular98)put(3,1000,root.cadDimensionStyles.style(o)?.format||'<>');
   // Native group 53 is an offset from the style default. Write a horizontal
   // default on this dimension so the absolute PieniPlan angle stays exact.
   if(nativeAngularLines104.has(scopedKey95(o,owner))&&o.angularPlacement98?.textAngle!=null){
    put(73,1070,1);put(74,1070,1);
   }
   for(const[k,code]of [['dimensionColor',176],['extensionColor',177],['textColor',178]])if(override[k]!=null){let index=override[k]==='BYBLOCK'?0:override[k]==='BYLAYER'?256:override[k+'Index'];if(index==null)for(let i=1;i<=255;i++)if(String(D().aci(i)).toLowerCase()===String(override[k]).toLowerCase()){index=i;break;}if(Number.isInteger(index)&&index>=0&&index<=256)put(code,1070,index);else{vars.delete(code);warnings.push('True-color DIM override retained in vector presentation; native ACI override unavailable: '+o.id+' '+k);}}
   for(const[k,code]of [['arrowBlock',342],['arrowBlock1',343],['arrowBlock2',344]])if(override[k]){const h=owners.get(String(override[k]).toUpperCase());if(!h)throw Error('missing-dimension-arrow-block');put(code,1005,h);}
   if(override.arrow){const style=root.cadDimensionStyles.style(o)||{},size=override.arrowSize??style.arrowSize??250;put(142,1040,override.arrow==='tick'?size/f:0);if(override.arrow==='none')put(41,1040,0);else if(override.arrow==='closed')put(342,1005,'0');else if(override.arrow==='open'){const h=owners.get(openName.toUpperCase());if(!h)throw Error('missing-dimension-arrow-block');put(342,1005,h);}}
   if(override.textStyle){const h=styleHandles96.get(String(override.textStyle).toUpperCase());if(!h)throw Error('missing-dimension-text-style');put(340,1005,h);}if(o.kind==='arcLength'&&o.arcSymbol!=null)put(90,1070,o.arcSymbol);if(o.dimText96)put(279,1070,root.cadDimensionStyles.style(o)?.fit98?.textMovement??(o.dimText96.leader?1:2));else if(num(raw,70)&128&&!Object.hasOwn(override.fit98||{},'textMovement'))vars.delete(279);
   const data=clearedOverrides(raw);if(!vars.size)return data;const add=[[1000,'DSTYLE'],[1002,'{'],...[...vars.values()].flat(),[1002,'}']],at=data.findIndex(p=>p[0]===1001&&p[1]==='ACAD');if(at<0)data.push([1001,'ACAD'],...add);else{let end=at+1;while(end<data.length&&data[end][0]>=1000&&data[end][0]!==1001)end++;data.splice(end,0,...add);}return data;
  }
  function safeExtras(o,raw,omit,replaceExtension,owner){const visibility=D().visibilityPair(raw);let our=false;raw=raw.filter(p=>{if(p===visibility)return false;if(p[0]===1001)our=['PIENIPLAN_FIT','PIENIPLAN_HATCH',...(o.type==='cadLeader'&&root.cadLeaderAnnotation?[root.cadLeaderAnnotation.tag]:[]),...(o.radialDirection105?[root.cadRadialPlacement.homeTag]:[]),...(o.kind==='joggedRadius'?['ACAD_DSTYLE_DIMRADIAL_EXTENSION']:[])].includes(p[1]);else if(p[0]<1000)our=false;return!our;});let data=dimensionExtras96(o,raw,owner);if(replaceExtension||o.dxf?.ownerId&&o.dxf.ownerId!==o.id){const clean=[];let depth=0;for(const p of data){if(p[0]===102&&String(p[1]).startsWith('{ACAD_XDICTIONARY')){depth=1;if(!replaceExtension)warnings.push('Copied entity extension dictionary detached: '+o.id);continue;}if(depth){if(p[0]===102)depth+=String(p[1]).startsWith('{')?1:p[1]==='}'?-1:0;continue;}clean.push(p);}data=clean;}const extras=extra(data,omit);if(o.kind==='joggedRadius'){const a=o.sourceArc,start=a?(a.startAngle+(a.sweep<0?a.sweep:0))*Math.PI/180:0,end=a?(a.startAngle+(a.sweep>0?a.sweep:0))*Math.PI/180:0;extras.push([1001,'ACAD_DSTYLE_DIMRADIAL_EXTENSION'],[1070,387],[1070,1],[1070,388],[1040,start],[1070,390],[1040,end]);}return extras;}
  const entityHandles95=new Map(),sourceReactors95=new Map(),hatchLinks95=new Map(),knownHatches95=new Set(archive?.hatchHandles95||[]),leaderAnnotations107=new Map(),captionIds107=new Set([...objects,...definitions.flatMap(d=>d.objects)].map(o=>o.id));let captionSequence107=0;
  for(const o of [...objects,...definitions.flatMap(d=>d.objects)])if(o.dxf?.leaderAnnotation107){reserve(o.dxf.leaderAnnotation107.raw);reserve(o.dxf.leaderAnnotation107.glyphRaw);}
  const dimensionExtensions104=new Map(),nativeExported104=new Set(),nativeAngularLines104=new Map(),preservedDimensions104=new Set();
  const partialArcSpans=new Map(),writtenArcSpans=new Set();
  let originalDimensionReactors;
  const scopedKey95=(o,owner)=>owner+'\u0000'+o.id;
  function entityHandle95(o,owner){const key=scopedKey95(o,owner);if(!entityHandles95.has(key))entityHandles95.set(key,handle(o,o.dxf?.raw||o.rawGroups||[]));return entityHandles95.get(key);}
  function prepareAssociations95(scope,owner){
   const B=root.cadHatchBoundaries,H=root.cadHatchCurves,byId=new Map(scope.map(o=>[o.id,o]));
   for(const hatch of scope){
    if(hatch.type!=='cadHatch')continue;
    const original=get(hatch.dxf?.raw||[],5);
    if(original)knownHatches95.add(String(original).toUpperCase());
    const groups=B?.groups(hatch)||hatch.sourceBoundaryIds?.map(id=>[id]);
    if(!H?.is(hatch)||!groups)continue;
    const actual=H.loops(hatch),references=groups.map(ids=>ids.map(id=>byId.get(id)));
    const valid=references.every((refs,i)=>{
     if(refs.some(q=>!q||q.id===hatch.id))return false;
     if(!B)return true;
     const boundary=B.fromEdges(actual[i],'compare'),walk=hatch.boundaryFace120?.[i];
     if(!boundary)return false;
     if(walk)return Boolean(B.resolvePartial(refs,boundary.id,{expected:boundary,walk,includeExteriors:i>0}));
     const current=B.assemble(refs,boundary.id);
     return current&&B.equivalent(current,boundary);
    });
    if(!valid){warnings.push('Stale or unavailable HATCH boundary links omitted from native DXF: '+hatch.id);continue;}
    hatchLinks95.set(scopedKey95(hatch,owner),references.map(refs=>refs.map(o=>entityHandle95(o,owner))));
    const hatchHandle=entityHandle95(hatch,owner);
    for(const ids of groups)for(const id of ids){
     const key=owner+'\u0000'+id;
     if(!sourceReactors95.has(key))sourceReactors95.set(key,new Set());
     sourceReactors95.get(key).add(hatchHandle);
    }
   }
  }
  function entity(o,owner){
    const L=root.cadLeaderAnnotation;let annotation=[],captionBlock=null;if(o.type==='cadLeader'&&o.text&&!L)throw Error('leader-annotation-module-required');
    if(o.type==='cadLeader'&&L&&o.text){L.validate(o);if(get(o.dxf?.raw||[],340)&&!o.dxf?.leaderAnnotation107)throw Error('foreign-leader-annotation-edit-unsupported');let id;do{id='__owned_caption107_'+(++captionSequence107);}while(captionIds107.has(id));captionIds107.add(id);const mirror=L.mirrored(o),text=L.textObject(o,id,{native:true,local:mirror});
      if(mirror){let name,n=0;do{name='*PPLDR'+(++n);}while(owners.has(name.toUpperCase())||definitions.some(d=>d.name.toUpperCase()===name.toUpperCase())||(archive?.preservedBlocks||[]).some(d=>d.name.toUpperCase()===name.toUpperCase()));const blockOwner=fresh();owners.set(name.toUpperCase(),blockOwner);const glyph=entity(text,blockOwner),at=glyph.findIndex(p=>p[0]===100&&p[1]==='AcDbMText');glyph.splice(at+1,0,[73,2],[44,L.nativeLineSpacing(o)]);definitions.push({name,base:{x:0,y:0},objects:[{id:id+'/glyph',type:'cadDxfRecord',rawGroups:glyph}]});captionBlock={name,glyph};const p=o.points.at(-1),profile=o.dxf?.leaderAnnotation107,insert={...text,id:id+'/insert',type:'cadInsert',blockName:name,matrix:{a:o.textOverrides?.backwards?-1:1,b:0,c:0,d:o.textOverrides?.upsideDown?-1:1,tx:p.x,ty:p.y}};delete insert.dxf;if(profile?.version===2)insert.dxf={raw:clone(profile.raw),ownerId:!o.dxf.ownerId||o.dxf.ownerId===o.id?insert.id:'__original-leader-insert'};annotation=entity(insert,owner);
      }else{if(o.dxf?.leaderAnnotation107?.version===2&&o.dxf.leaderAnnotation107.raw.some(p=>p[0]>=1000||p[0]===102))throw Error('leader-block-caption-transition-metadata-unsupported');annotation=entity(text,owner);const at=annotation.findIndex(p=>p[0]===100&&p[1]==='AcDbMText');annotation.splice(at+1,0,[73,2],[44,L.nativeLineSpacing(o)]);}
      leaderAnnotations107.set(scopedKey95(o,owner),{handle:get(annotation,5),block:mirror});}
    let data=rawEntity95(o,owner);if(o.type==='cadDxfRecord')return data;
    if(o.type==='cadDimension'&&o.kind==='arcLength'){
      const key=scopedKey95(o,owner),span=partialArcSpans.get(key),A=root.cadArcLength;
      data=A.writeDxfSpan(data,span);
      const emitted=span&&A.readDxfSpan(data);
      if(emitted&&emitted.target===span.target&&emitted.ordinal===span.ordinal&&Boolean(emitted.periodic)===Boolean(span.periodic)&&
        Math.abs(emitted.from-span.from)<=1e-12&&Math.abs(emitted.to-span.to)<=1e-12)writtenArcSpans.add(key);
    }
    if(o.dxf?.ownerId&&o.dxf.ownerId!==o.id&&data.some(([code,value])=>code===102&&value==='{ACAD_REACTORS')){
      originalDimensionReactors??=D().dimensionPacketHandles(D().records(archive?.sections?.find(section=>section.name==='OBJECTS')?.pairs||[]));
      data=D().withoutRetiredReactors(data,originalDimensionReactors);
    }
    const wanted=sourceReactors95.get(scopedKey95(o,owner))||new Set(),out=[],dict=dimensionExtensions104.get(scopedKey95(o,owner));
    let inReactors=false,reactors=[],extensionDepth=0,headerPassed=false,mainEntity=true;
    const retainedExtension=[];
    for(const [index,p] of data.entries()){
      if(index>0&&p[0]===0)mainEntity=false;
      if(p[0]===100)headerPassed=true;
      if(!extensionDepth&&p[0]===102&&p[1]==='{ACAD_XDICTIONARY'&&(dict||mainEntity&&headerPassed)){
        extensionDepth=1;
        if(!dict)retainedExtension.push(p);
        continue;
      }
      if(extensionDepth){
        if(!dict)retainedExtension.push(p);
        if(p[0]===102)extensionDepth+=String(p[1]).startsWith('{')?1:p[1]==='}'?-1:0;
        continue;
      }
      if(p[0]===102&&p[1]==='{ACAD_REACTORS'){inReactors=true;continue;}
      if(inReactors){if(p[0]===102&&p[1]==='}'){inReactors=false;continue;}if(p[0]!==330||!knownHatches95.has(String(p[1]).toUpperCase()))reactors.push(p);continue;}
      out.push(p);
    }
    const existing=new Set(reactors.filter(p=>p[0]===330).map(p=>String(p[1]).toUpperCase()));
    for(const h of wanted)if(!existing.has(String(h).toUpperCase()))reactors.push([330,h]);
    if(reactors.length)out.splice(2,0,[102,'{ACAD_REACTORS'],...reactors,[102,'}']);
    if(dict)out.splice(2,0,[102,'{ACAD_XDICTIONARY'],[360,dict],[102,'}']);
    // A regenerated body can carry a retained application group in its extras.
    // The native dictionary link belongs in the entity header, before subclasses.
    else if(retainedExtension.length)out.splice(2,0,...retainedExtension);
    if(annotation.length){const packed=attachGeometry(o,o.dxf?.raw||[],L.tag,L.data(o,out,annotation,f,captionBlock),entityHandle95(o,owner),Boolean(o.dxf?.raw?.some(p=>p[0]===102&&String(p[1]).startsWith('{ACAD_XDICTIONARY'))));if(packed.extension.length){let depth=0;const clean=out.filter(p=>{if(p[0]===102&&String(p[1]).startsWith('{ACAD_XDICTIONARY')){depth=1;return false;}if(depth){if(p[0]===102)depth+=String(p[1]).startsWith('{')?1:p[1]==='}'?-1:0;return false;}return true;});out.splice(0,out.length,...clean);out.splice(2,0,...packed.extension);}out.push(...packed.data,...annotation);}
    return out;
  }
  function prepareNativeDimensions104(scopes){
    const N=root.cadDimensionAssociation?.nativeDxf,provenance=archive?.dimensionAssociations104;
    if(!N)return;
    const byHandle=new Map(),prepared=[];
    for(const scope of scopes)for(const o of scope.objects){
      const h=String(get(o.dxf?.raw||[],5,'')).toUpperCase();
      if(h&&(!o.dxf.ownerId||o.dxf.ownerId===o.id))byHandle.set(h,byHandle.has(h)?null:scope);
    }
    for(const row of provenance?.managed||[]){
      const h=row[0].toUpperCase();
      if(byHandle.has(h)&&!byHandle.get(h))throw Error('ambiguous-native-dimension-owner');
      // Packets whose owners were removed are still checked and cleaned.
      (byHandle.get(h)||scopes[0]).managed.push(row);
    }
    for(const scope of scopes){
      const byId=new Map(scope.objects.map(o=>[o.id,o]));
      if(scope.managed.length||scope.objects.some(o=>N.references(o,id=>byId.get(id))))prepared.push(scope);
    }
    if(!prepared.length)return;
    geometrySection=geometrySection||sections.find(s=>s.name==='OBJECTS');
    if(!geometrySection){geometrySection={name:'OBJECTS',pairs:[]};sections.push(geometrySection);}
    geometryObjects=geometryObjects||D().records(geometrySection.pairs);
    let protection;
    const protects=h=>{
      if(protection===undefined)protection=N.inactiveDetachment(archive,objects,definitions,{includeManaged:true,definitionReactors:true});
      return Boolean(protection?.protectsHandle(h));
    };
    const results=N.writeScopes(prepared,geometryObjects,{
      f,fresh,handle:(object,scope)=>entityHandle95(object,scope.owner),provenance,protects
    });
    for(const [i,result] of results.entries()){
      const prefix=prepared[i].owner+'\u0000';
      for(const h of result.known)knownHatches95.add(String(h).toUpperCase());
      for(const [id,values] of result.reactors){
        const k=prefix+id;
        if(!sourceReactors95.has(k))sourceReactors95.set(k,new Set());
        for(const h of values)sourceReactors95.get(k).add(h);
      }
      for(const [id,h] of result.extensions)dimensionExtensions104.set(prefix+id,h);
      for(const [id,lines] of result.angularLines)nativeAngularLines104.set(prefix+id,lines);
      for(const id of result.exported)nativeExported104.add(prefix+id);
      for(const id of result.preservedDimensions)preservedDimensions104.add(prefix+id);
      warnings.push(...result.warnings);
    }
    geometrySection.pairs=geometryObjects.flat();
  }
  // Keep native runs and unmodeled layout tags when only supported scalar
  // layout/header properties change. This does not interpret or render runs.
  function mtextUnmodeled101(original,r){const text=r.filter(p=>p[0]===3).map(p=>String(p[1])).join('')+String(get(r,1,'')),literal=String(original.text||'').replace(/\\/g,'\\\\').replace(/[{}]/g,v=>'\\'+v).replace(/\r?\n/g,'\\P'),unicode=text.replace(/(\\*)\\U\+([0-9a-f]{4})/gi,(all,slashes,hex)=>slashes.length%2?all:slashes+String.fromCharCode(parseInt(hex,16))),wrapper=text.match(/^\{\\W([0-9.e+-]+);\\Q([0-9.e+-]+);([\s\S]*)\}$/),known=text===literal||unicode===literal||wrapper&&Number(wrapper[1])===original.textOverrides?.widthFactor&&Number(wrapper[2])===original.textOverrides?.oblique&&wrapper[3]===literal;
   const start=r.findIndex(p=>p[0]===100&&p[1]==='AcDbMText'),supported=new Set([1,3,7,10,20,30,11,21,31,40,41,42,43,50,71,210,220,230,999]);if(original.lineSpacing!=null&&root.cadTextStyles.nativeLineSpacingMatches(original,r)){supported.add(44);supported.add(73);}return!known||r.slice(start+1).some(([code])=>code<1000&&!supported.has(code))||num(r,30)!==0||num(r,31)!==0||num(r,210)!==0||num(r,220)!==0||num(r,230,1)!==1;
  }
  function mtextLayout101(o,r,owner){
   if(o.type!=='cadText'||get(r,0)!=='MTEXT'||!o.dxf?.signature)return null;let original;try{original=JSON.parse(o.dxf.signature);}catch{return null;}
   if(original?.type!=='cadText'||!original.mtext)return null;
   const norm=(q,k)=>k==='rotation'||k==='verticalAlignment'?q[k]??0:q[k];
   if(['mtext','affine'].some(k=>JSON.stringify(norm(original,k))!==JSON.stringify(norm(o,k))))return null;
   const extension=(pairs,start)=>pairs.findIndex(([code],i)=>i>start&&(code===101||code===1001));
   const start=r.findIndex(p=>p[0]===100&&p[1]==='AcDbMText'),end=extension(r,start),stop=end<0?r.length:end;
   if(start<0)throw Error('native-mtext-layout-provenance');
   const at=code=>r.findIndex((p,i)=>i>start&&i<stop&&p[0]===code),heightAt=at(40),sourceHeight=heightAt<0?NaN:Number(r[heightAt][1]),sourceFactor=original.height/sourceHeight;
   const unmodeled=mtextUnmodeled101(original,r),copied=o.dxf.ownerId!==o.id,owned=r.some(([code,value])=>code===102&&/ACAD_XDICTIONARY|ACAD_REACTORS/.test(String(value))||code===1005)||r.filter(p=>[1,3].includes(p[0])).map(p=>String(p[1])).join('').includes('%<');
   if(!Number.isFinite(sourceFactor)||sourceFactor<=0||Math.abs(sourceFactor-f)>1e-9*Math.max(1,Math.abs(f))){if(unmodeled)throw Error('native-mtext-layout-unit-frame');return null;}
   if(!get(r,5)||copied&&owned){if(unmodeled)throw Error('native-mtext-layout-source-ownership');return null;}
   const textChanged=o.text!==original.text,appearanceChanged=JSON.stringify(o.textOverrides??null)!==JSON.stringify(original.textOverrides??null),heightChanged=o.height!==original.height,rotationChanged=(o.rotation??0)!==(original.rotation??0);
   const columnLayout=root.cadTextStyles.nativeColumns(o)||r.some(([code,value])=>code===1000&&value==='ACAD_MTEXT_COLUMNS_BEGIN');
   if((textChanged||appearanceChanged||heightChanged||rotationChanged)&&columnLayout)throw Error('native-mtext-column-scalar-unsupported');
   if((appearanceChanged||heightChanged||rotationChanged)&&([30,31,210,220].some(code=>num(r,code)!==0)||num(r,230,1)!==1))throw Error('native-mtext-scalar-plane-unsupported');
   if(!Number.isFinite(o.height)||o.height<=0||!Number.isFinite(o.rotation??0))throw Error('native-mtext-layout-value');
   const width=o.width??0,alignment=o.alignment||'left',widthChanged=width!==(original.width??0),alignmentChanged=alignment!==(original.alignment||'left'),styleChanged=(o.textStyle||'Standard')!==(original.textStyle||'Standard'),vertical=o.verticalAlignment??0,verticalChanged=vertical!==(original.verticalAlignment??0);
   if(!Number.isFinite(width)||width<0||![0,1,2].includes(vertical)||!['left','center','right'].includes(alignment))throw Error('native-mtext-layout-value');
   if(widthChanged&&columnLayout)throw Error('native-mtext-column-resize-unsupported');
   const attach=Number(get(r,71,1));if(!Number.isInteger(attach)||attach<1||attach>9)throw Error('native-mtext-layout-attachment');
   let q=clone(r);const set=(code,value)=>{const begin=q.findIndex(p=>p[0]===100&&p[1]==='AcDbMText'),last=extension(q,begin),i=q.findIndex((p,i)=>i>begin&&(last<0||i<last)&&p[0]===code);if(i>=0)q[i][1]=value;else q.splice(begin+1,0,[code,value]);};
   if(heightChanged)set(40,o.height/f);if(rotationChanged){const angle=(o.rotation??0)*Math.PI/180;set(50,o.rotation??0);if(at(11)>=0){set(11,Math.cos(angle));set(21,Math.sin(angle));if(at(31)>=0)set(31,0);}}
   if(textChanged||appearanceChanged||heightChanged||widthChanged){let body=false,extended=false,depth=0;q=q.filter(([code,value])=>{if(code===100)body=value==='AcDbMText';if(code===1001)extended=true;if(code===102){depth+=String(value).startsWith('{')?1:value==='}'?-1:0;return true;}return!body||extended||depth>0||![42,43].includes(code);});}
   if(!o.point||!Number.isFinite(o.point.x)||!Number.isFinite(o.point.y))throw Error('native-mtext-layout-point');
   const moved=JSON.stringify(original.point)!==JSON.stringify(o.point),reattached=alignmentChanged||verticalChanged;
   const targetAttachment=({left:1,center:2,right:3}[alignment])+3*vertical;
   if(r[end]?.[0]===101&&(moved||reattached)){
    if(r[end][1]!=='Embedded Object'||r.slice(end+1).some(([code])=>code===101))throw Error('native-mtext-column-layout');
    const finish=q.findIndex(([code],index)=>index>end&&code===1001),embedded=q.slice(end+1,finish<0?q.length:finish);
    const field=code=>{
     const fields=embedded.filter(pair=>pair[0]===code);
     if(fields.length!==1||!String(fields[0][1]).trim()||!Number.isFinite(Number(fields[0][1])))throw Error('native-mtext-column-layout');
     return fields[0];
    };
    if(moved){
     const x=field(11),y=field(21);
     x[1]=Number(x[1])+o.point.x/f-num(r.slice(start+1,stop),10);
     y[1]=Number(y[1])+o.point.y/f-num(r.slice(start+1,stop),20);
     if(!Number.isFinite(x[1])||!Number.isFinite(y[1]))throw Error('native-mtext-column-layout');
    }
    if(reattached)field(70)[1]=targetAttachment;
   }
   if(moved){set(10,o.point.x/f);set(20,o.point.y/f);}
   if(widthChanged)set(41,width/f);if(reattached)set(71,targetAttachment);if(styleChanged)set(7,o.textStyle||'Standard');if(o.lineSpacing!=null&&!root.cadTextStyles.nativeLineSpacingMatches(o,r)){set(44,root.cadTextStyles.nativeLineSpacing(o));set(73,2);}else if(original.lineSpacing!=null&&o.lineSpacing==null)throw Error('native-mtext-line-spacing-removal-unsupported');
   if(textChanged||appearanceChanged){root.cadTextStyles.nativeLineSpacingPairs(o);const native=r.filter(p=>p[0]===3).map(p=>String(p[1])).join('')+String(get(r,1,''));let changed=textChanged?root.cadTextStyles.rewriteMtextContent(native,String(original.text||''),String(o.text||'')):native;if(appearanceChanged)changed=root.cadTextStyles.rewriteMtextAppearance(changed,original,o);const content=root.cadTextStyles.mtextDxfPairs(changed);let body=false,extended=false,depth=0,inserted=false;const next=[];for(const pair of q){const[code,value]=pair;if(code===100)body=value==='AcDbMText';if(code===1001)extended=true;if(code===102)depth+=String(value).startsWith('{')?1:value==='}'?-1:0;if(body&&!extended&&!depth&&[1,3].includes(code)){if(!inserted){next.push(...content);inserted=true;}}else next.push(pair);}if(!inserted)throw Error('native-mtext-content-provenance');q=next;}
   const previousProps=props({...original,dxf:o.dxf}),currentProps=props(o);
   if(JSON.stringify(previousProps)!==JSON.stringify(currentProps)){const begin=q.findIndex(p=>p[0]===100&&p[1]==='AcDbEntity'),next=q.findIndex((p,i)=>i>begin&&p[0]===100),last=next<0?q.length:next;if(begin<0||last>q.findIndex(p=>p[0]===100&&p[1]==='AcDbMText'))throw Error('native-mtext-layout-header');const codes=new Set([...previousProps,...currentProps].map(p=>p[0]));let depth=0;const keep=q.slice(begin+1,last).filter(([code,value])=>{if(code===102){depth+=String(value).startsWith('{')?1:value==='}'?-1:0;return true;}return depth>0||!codes.has(code);});q.splice(begin+1,last-begin-1,...keep,...currentProps);}
   const actual=entityHandle95(o,owner);if(!copied&&String(actual).toUpperCase()!==String(get(r,5)).toUpperCase())throw Error('native-mtext-layout-handle-conflict');if(copied)q.find(p=>p[0]===5)[1]=actual;
   let depth=0,found=false;for(const p of q){if(p[0]===102)depth+=String(p[1]).startsWith('{')?1:p[1]==='}'?-1:0;if(p[0]===330&&!depth){p[1]=owner;found=true;break;}}if(!found)q.splice(q.findIndex(p=>p[0]===5)+1,0,[330,owner]);return q;
  }
  let sourceGeometryRecords112=null;
  function ownedHatchGeometry112(raw){
   const H=root.cadHatchCurves,inline=H.fromDxf(raw,f);if(inline)return inline;
   let dictHandle=null,inside=false;for(const pair of raw){if(pair[0]===102)inside=pair[1]==='{ACAD_XDICTIONARY';else if(inside&&pair[0]===360)dictHandle=String(pair[1]).toUpperCase();}
   if(!dictHandle)return null;
   sourceGeometryRecords112||=new Map(D().records((archive?.sections||[]).find(s=>s.name==='OBJECTS')?.pairs||[]).filter(r=>get(r,5)).map(r=>[String(get(r,5)).toUpperCase(),r]));
   const dict=sourceGeometryRecords112.get(dictHandle),owner=String(get(raw,5)).toUpperCase();
   if(!dict||get(dict,0)!=='DICTIONARY'||String(ownerOf(dict)).toUpperCase()!==owner)return null;
   const at=dict.findIndex(pair=>pair[0]===3&&pair[1]==='PIENIPLAN_HATCH'),link=dict[at+1];
   if(at<0||![350,360].includes(link?.[0]))return null;
   const record=sourceGeometryRecords112.get(String(link[1]).toUpperCase());
   if(!record||get(record,0)!=='XRECORD'||String(ownerOf(record)).toUpperCase()!==dictHandle)return null;
   return H.fromDxf(raw,f,record.filter(pair=>pair[0]===1).map(pair=>pair[1]).join(''));
  }
  let nativePolylineHandleOwners,foreignTargets;
  function editedNativePolyline(o,subrecords){
   if(o.dxf.ownerId!==o.id)return null;
   const original=subrecords.map(record=>get(record,5)).filter(Boolean).map(id=>String(id).toUpperCase());
   if(!original.length)return null;
   foreignTargets??=new Set(D().foreignDxfTargets(objects,definitions,archive));
   const linked=original.filter(id=>foreignTargets.has(id));
   if(!linked.length)return null;
   const source=D().nativePolylineIdentity(o,f);
   if(!source)throw Error('boundary-dxf-reference-protected');
   const retained=D().nativePolylineRetainedHandles(source,o);
   if(linked.some(id=>!retained.has(id)))throw Error('boundary-dxf-reference-protected');
   if(!nativePolylineHandleOwners){
    nativePolylineHandleOwners=new Map();
    for(const entity of [...objects,...definitions.flatMap(d=>d.objects)]){
     if(entity.dxf?.ownerId&&entity.dxf.ownerId!==entity.id)continue;
     for(const [code,value] of entity.dxf?.raw||entity.rawGroups||[]){
      if(code!==5&&code!==105)continue;
      const id=String(value).toUpperCase();
      nativePolylineHandleOwners.set(id,nativePolylineHandleOwners.has(id)?null:entity);
     }
    }
   }
   if([...retained].some(id=>nativePolylineHandleOwners.get(id)!==o))throw Error('ambiguous-native-polyline-handle');
   return source;
  }
  function rawEntity95(o,owner){if(o.type==='cadDxfRecord'){const r=clone(o.rawGroups);if(!r.length)throw Error('empty-preserved-dxf-record');return r;}
   let constructionType;
   if(o.type==='cadRay'||o.type==='cadLine'&&o.mode==='ray')constructionType='RAY';
   else if(o.type==='cadXline'||o.type==='cadLine'&&o.mode==='line')constructionType='XLINE';
   const r=o.dxf?.raw||[],preservedDimensions=preservedDimensions104.has(scopedKey95(o,owner));
   const convertedUnchanged=frame.nativeUnitRecords?.get(r);
   let unchanged=preservedDimensions||(convertedUnchanged??(o.dxf?.signature===D().signature(o)&&(!o.dxf.ownerId||o.dxf.ownerId===o.id)&&!o.radialDirection105?.home&&!(o.type==='cadLeader'&&(o.text||o.dxf?.leaderAnnotation107))));
   let onlyLeaderArrow=false;
   if(o.type==='cadLeader'&&Object.hasOwn(o,'leaderArrow')){
    const L=root.cadLeaderAnnotation;
    L.validateArrow(o);
    if(get(r,0)==='LEADER'&&!o.text&&!o.dxf.leaderAnnotation107&&(!o.dxf.ownerId||o.dxf.ownerId===o.id)&&(o.dxf.unitFactor??archive?.unitFactor??1)===f){
     const original={...o};delete original.leaderArrow;
     onlyLeaderArrow=o.dxf.signature===D().signature(original);
     if(onlyLeaderArrow)unchanged=true;
    }
   }
   if(unchanged&&constructionType&&get(r,0)!==constructionType)unchanged=false;
   const mirroredHatch=o.type==='cadHatch'&&num(r,230,1)===-1;
   if(unchanged&&mirroredHatch&&o.dxf?.unitFactor!==f)unchanged=false;
   if(unchanged&&!mirroredHatch&&root.cadHatchCurves?.is(o)&&ownedHatchGeometry112(r)&&!root.cadHatchCurves.nativeMatches(o,r,f)){unchanged=false;warnings.push('Legacy PieniPlan HATCH boundary angles regenerated from preserved canonical geometry: '+o.id);}
   if(unchanged&&!preservedDimensions&&o.type==='cadDimension'){const picture=D().dimensionPictureName(r)?.toUpperCase(),available=picture&&[...definitions,...(archive?.preservedBlocks||[])].some(d=>String(d.name).toUpperCase()===picture);if(!available){const kind=o.kind||'aligned',g=root.cadAnnotation2.geometry(o),edge=['radius','diameter'].includes(kind)?D().point(r,15,f):null,supported=g&&(['linear','aligned','ordinate','arcLength','joggedRadius'].includes(kind)||kind==='angular'&&o.angularPlacement98||edge&&Math.hypot(g.edge.x-edge.x,g.edge.y-edge.y)<=1e-7*Math.max(1,o.radius));if(!supported)throw Error('missing-unmodeled-dimension-presentation');unchanged=false;warnings.push('Missing source dimension picture regenerated from modeled geometry: '+o.id);}}
   if(unchanged&&o.type==='cadText'&&o.mtext&&o.lineSpacing!=null&&get(r,0)==='MTEXT'&&!root.cadTextStyles.nativeLineSpacingMatches(o,r))unchanged=false;
   const links=o.type==='cadHatch'?hatchLinks95.get(scopedKey95(o,owner)):null;
   let unchangedHatchLinks=false;
   if(unchanged&&links){
    const native=root.cadHatchBoundaries.nativePaths(r,f);
    unchangedHatchLinks=num(r,71)===1&&native?.length===links.length&&
     (mirroredHatch||root.cadHatchCurves.nativeMatches(o,r,f))&&native.every((path,i)=>
      path.handles.length===links[i].length&&path.handles.every((handle,j)=>handle===String(links[i][j]).toUpperCase()));
   }
   if(unchanged&&r.length&&get(r,5)&&(o.type!=='cadHatch'||!links&&num(r,71)!==1||unchangedHatchLinks)){const q=clone(r),old=ownerOf(q);if(onlyLeaderArrow)root.cadLeaderAnnotation.writeRawArrow(q,o.leaderArrow);if(old&&old!==owner){let depth=0;for(const p of q){if(p[0]===102)depth+=String(p[1]).startsWith('{')?1:p[1]==='}'?-1:0;if(p[0]===330&&!depth){p[1]=owner;break;}}}return writeAnnotationModes(o,q);}
   if(o.type==='cadLeader'&&get(r,340)&&!o.dxf?.leaderAnnotation107)throw Error('foreign-leader-annotation-edit-unsupported');
   if(o.type==='cadDimension'&&['linear','aligned'].includes(o.kind||'aligned')&&root.cadDimensionOblique.unmodeledNative(o))throw Error('unmodeled-native-dimension-oblique');
   const retainedMtext=mtextLayout101(o,r,owner);if(retainedMtext)return retainedMtext;
   let nativePolyline=null;
   if(root.cadPolyline.is(o)&&get(r,0)==='POLYLINE'){
    const start=r.findIndex(([code],index)=>index>0&&code===0),subrecords=start<0?[]:D().records(r.slice(start));
    if(subrecords.some(record=>get(record,0)==='VERTEX'&&record.some(([code])=>code>=1000||code===102)))
     throw Error('edited-polyline-vertex-metadata-not-representable');
    nativePolyline=editedNativePolyline(o,subrecords);
   }
   let emittedHandle=null,geometryExtension=[];const ownHandle=()=>emittedHandle||(emittedHandle=entityHandle95(o,owner));let type,sub,body=[],omit=new Set([66,75,94,95,96,10,20,30,11,21,31,12,22,32,13,23,33,14,24,34,15,25,35,16,26,36,40,41,42,43,44,45,46,50,51,70,71,72,73,74,90,91,92,93,97,1,2,3,7,210,220,230]);if(root.cadNativeColor?.required([o]))omit.add(430);
   if(constructionType){
    type=constructionType;sub=type==='XLINE'?'AcDbXline':'AcDbRay';
    const dx=o.b.x-o.a.x,dy=o.b.y-o.a.y,len=Math.hypot(dx,dy);
    if(!Number.isFinite(len)||len<=0)throw Error('invalid-construction-direction');
    body=[...xy(o.a),[11,dx/len],[21,dy/len],[31,0]];
   }
   else if(o.type==='cadLine'){type='LINE';sub='AcDbLine';body=[...xy(o.a),...xy(o.b,11)];}
   else if(o.type==='cadPoint'){type='POINT';sub='AcDbPoint';body=xy(o.point);}
   else if(o.type==='cadEllipse'){root.cadEllipse.validate(o);type='ELLIPSE';sub='AcDbEllipse';const a=o.sweepParam<0?o.startParam+o.sweepParam:o.startParam,s=Math.abs(o.sweepParam),t=(a%(Math.PI*2)+Math.PI*2)%(Math.PI*2);body=[...xy(o.center),...xy(o.major,11),[40,o.ratio],[41,root.cadEllipse.full(o)?0:t],[42,root.cadEllipse.full(o)?Math.PI*2:t+s]];}
   else if(o.type==='cadCircle'||o.type==='cadArc'){type=o.type==='cadCircle'?'CIRCLE':'ARC';sub='AcDbCircle';body=[...xy(o.center),[40,o.radius/f]];if(type==='ARC'){const a=o.sweep<0?o.startAngle+o.sweep:o.startAngle,b=o.sweep<0?o.startAngle:o.startAngle+o.sweep;body.push([100,'AcDbArc'],[50,(a%360+360)%360],[51,(b%360+360)%360]);}}
   else if(root.cadPolylineFit?.has(o)&&o.curveFit.knots){const body=[[70,8|(o.closed?1:0)],[71,o.curveFit.degree],[72,o.curveFit.knots.length],[73,o.vertices.length],[74,0],[42,1e-10],[43,1e-10],[44,1e-10],...o.curveFit.knots.map(n=>[40,n]),...o.vertices.flatMap(v=>xy(v)),[210,0],[220,0],[230,1]],packed=attachGeometry(o,r,'PIENIPLAN_FIT',root.cadPolylineFit.dxfData(o,f,body),ownHandle()),start=r.findIndex((p,i)=>i>0&&p[0]===0),head=start<0?r:r.slice(0,start);if(root.cadPolylineWidth?.has(o))warnings.push('SPLINE control frame exported exactly; ribbon widths retained in PieniPlan geometry metadata because native SPLINE has no width property.');return[[0,'SPLINE'],[5,ownHandle()],...packed.extension,[330,owner],[100,'AcDbEntity'],...props(o),[100,'AcDbSpline'],...body,...safeExtras(o,head,omit,packed.extension.length>0,owner),...packed.data];}
   else if(root.cadPolylineFit?.has(o)){const body=[[66,1],[70,(o.closed?1:0)|(o.linetypeGeneration?128:0)|(o.curveFit.kind==='arc'?2:4)],[75,o.curveFit.kind==='spline'?(o.curveFit.degree===3?6:5):0],...xy({x:0,y:0})],record=(p,flags,w={})=>[[0,'VERTEX'],[5,fresh()],[330,owner],[100,'AcDbEntity'],...props(o),[100,'AcDbVertex'],[100,'AcDb2dVertex'],...xy(p),[40,(w.startWidth||0)/f],[41,(w.endWidth||0)/f],[42,w.bulge||0],[70,flags]];for(const v of o.vertices)body.push(...record(v,o.curveFit.kind==='spline'?16:0,v.outgoing));const es=root.cadPolyline.get(o).edges;for(const e of es){const n=e.type==='cadBezier'?16:1;for(let i=0;i<n;i++){const t=i/n,p=e.type==='cadBezier'?root.cadBezier.at(e,t):e.type==='cadLine'?{x:e.a.x+(e.b.x-e.a.x)*t,y:e.a.y+(e.b.y-e.a.y)*t}:root.geometryQuery.pointAt(e,e.startAngle+e.sweep*t);body.push(...record(p,o.curveFit.kind==='spline'?8:1,{startWidth:(e.startWidth||0)+((e.endWidth||0)-(e.startWidth||0))*t,endWidth:(e.startWidth||0)+((e.endWidth||0)-(e.startWidth||0))*(i+1)/n,bulge:e.type==='cadArc'?Math.tan(e.sweep*Math.PI/720):0}));}}if(!o.closed){const e=es.at(-1),p=e.type==='cadBezier'?root.cadBezier.at(e,1):e.type==='cadLine'?e.b:root.geometryQuery.pointAt(e,e.startAngle+e.sweep);body.push(...record(p,o.curveFit.kind==='spline'?8:1));}body.push([0,'SEQEND'],[5,fresh()],[330,owner],[100,'AcDbEntity'],[8,o.cadLayer||'0']);const head=body.slice(0,body.findIndex(p=>p[0]===0)),tail=body.slice(head.length),packed=attachGeometry(o,r,'PIENIPLAN_FIT',root.cadPolylineFit.dxfData(o,f,body),ownHandle()),data=packed.data;warnings.push('Fitted POLYLINE: exact PieniPlan frame retained in geometry metadata (XDATA or extension-dictionary XRECORD); native generated vertices are derived display data. External PEDIT parity requires validation.');return[[0,'POLYLINE'],[5,ownHandle()],...packed.extension,[330,owner],[100,'AcDbEntity'],...props(o),[100,'AcDb2dPolyline'],...head,...safeExtras(o,r.slice(0,(()=>{const i=r.findIndex((p,j)=>j>0&&p[0]===0);return i<0?r.length:i;})()),omit,packed.extension.length>0,owner),...data,...tail];}
   else if(nativePolyline){type='POLYLINE';sub='AcDb2dPolyline';body=[[66,1],...xy({x:0,y:0}),[70,(o.closed?1:0)|(o.linetypeGeneration?128:0)]];}
   else if(root.cadPolyline.is(o)){type='LWPOLYLINE';sub='AcDbPolyline';body=[[90,o.vertices.length],[70,(o.closed?1:0)|(o.linetypeGeneration?128:0)]];for(const v of o.vertices)body.push([10,v.x/f],[20,v.y/f],[40,(v.outgoing?.startWidth||0)/f],[41,(v.outgoing?.endWidth||0)/f],[42,v.outgoing?.bulge||0]);}
   else if(o.type==='cadInsert'){type='INSERT';sub='AcDbBlockReference';const m=o.matrix,sx=Math.hypot(m.a,m.b),sy=(m.a*m.d-m.b*m.c)/sx;if(Math.abs(m.a*m.c+m.b*m.d)>1e-8*sx*Math.abs(sy))throw Error('sheared-insert-cannot-export');body=[[2,o.blockName],...xy({x:m.tx,y:m.ty}),[41,sx],[42,sy],[43,1],[50,Math.atan2(m.b,m.a)*180/Math.PI]];}
   else if(o.type==='cadText'){const m=o.mtext||String(o.text).includes('\n');type=m?'MTEXT':'TEXT';sub=m?'AcDbMText':'AcDbText';const textBase=o.__leaderCaption107?root.cadLeaderAnnotation.nativeText(String(o.text)):m?root.cadTextStyles.escapeMtextContent(o.text):String(o.text);const face=root.cadTextStyles.appearance(o),text=m&&o.textOverrides?'{\\W'+face.widthFactor+';\\Q'+face.oblique+';'+textBase+'}':textBase;body=[...xy(o.point),[40,(o.height||180)/f],...(m?root.cadTextStyles.mtextDxfPairs(text):[[1,text]]),[50,o.rotation||0],[7,o.textStyle||'Standard']];if(m)body.push([41,(o.width||0)/f],[71,({left:1,center:2,right:3}[o.alignment]||1)+3*(o.verticalAlignment||0)],...(!o.__leaderCaption107?root.cadTextStyles.nativeLineSpacingPairs(o):[]));else{const style=textStyles.find(s=>s.managed&&s.name.toUpperCase()===String(o.textStyle||'Standard').toUpperCase()),resetStyle=o.textOverrides===null?textStyles.find(s=>s.name.toUpperCase()===String(o.textStyle||'Standard').toUpperCase()):null;body.push([41,o.textOverrides===null?(resetStyle?.widthFactor||1):o.textOverrides?.widthFactor??style?.widthFactor??get(r,41,1)],[51,o.textOverrides===null?(resetStyle?.oblique||0):o.textOverrides?.oblique??style?.oblique??get(r,51,0)],[71,Object.hasOwn(o,'textOverrides')?((o.textOverrides?.backwards?2:0)|(o.textOverrides?.upsideDown?4:0)):get(r,71,0)],[72,{left:0,center:1,right:2}[o.alignment]||0],...xy(o.point,11),[100,'AcDbText'],[73,o.verticalAlignment||0]);}}
   else if(o.type==='cadHatch'&&['SOLID','TRACE'].includes(get(r,0))&&!root.cadHatchCurves.is(o)&&!o.loops?.length&&o.pattern==='SOLID'&&(o.opacity??1)===1&&[3,4].includes(o.points?.length)){type=get(r,0);sub='AcDbTrace';const p=o.points;body=[...xy(p[0]),...xy(p[1],11),...xy(p.length===3?p[2]:p[3],12),...xy(p[2],13)];}
   else if(o.type==='cadHatch'){for(const c of [47,52,53,75,76,77,78,79,98,49])omit.add(c);type='HATCH';sub='AcDbHatch';const links=hatchLinks95.get(scopedKey95(o,owner))||[],pattern=o.pattern||'ANSI31',loops=root.cadHatchCurves?.is(o)?o.boundaryCurves:o.loops?.length?o.loops:[o.points],solid=pattern==='SOLID',islands=root.cadHatchCurves?.nativeIslandPolicy(o);body=[...xy({x:0,y:0}),[210,0],[220,0],[230,1],[2,pattern],[70,solid?1:0],[71,links.length?1:0],[91,loops.length]];if(root.cadHatchCurves?.is(o))body.push(...root.cadHatchCurves.dxfPaths(o,f,links,islands?.flags));else for(const [i,loop]of loops.entries()){body.push([92,(islands?.flags[i]??(i===0?1:0))|2],[72,0],[73,1],[93,loop.length]);for(const p of loop)body.push([10,p.x/f],[20,p.y/f]);body.push([97,0]);}const nativeHatchType=num(r,76,1),preserveMirroredType=mirroredHatch&&o.patternSource93!=='basic'&&pattern===get(r,2)&&[0,1,2].includes(nativeHatchType);body.push([75,islands?.style??0],[76,preserveMirroredType?nativeHatchType:1]);if(!solid){const patternRaw=o.hatchDefinition94?root.cadHatchPatterns.sourcePairs(o):r,index=patternRaw.findIndex(p=>p[0]===78);if(o.patternSource93!=='basic'&&index>=0&&get(patternRaw,2)===pattern){body.push([52,o.angle??num(patternRaw,52,45)],[41,o.patternScale||num(patternRaw,41,1)],[77,num(patternRaw,77)],...patternFamilyPairs(o,patternRaw,index));}else{const spacing=(o.spacingWorld||160)*(root.cadHatchCurves?.is(o)?(o.patternScale||1):1)/f,angles=pattern==='CROSS'?[o.angle??45,(o.angle??45)+90]:[o.angle??45];body.push([52,o.angle??45],[41,o.patternScale||1],[77,0],[78,angles.length]);for(const angle of angles)body.push([53,angle],[43,0],[44,0],[45,-Math.sin(rad(angle))*spacing],[46,Math.cos(rad(angle))*spacing],[79,0]);}}body.push(...hatchSeedPairs(o,r,solid,islands?.style??0));if(root.cadHatchCurves?.is(o)){const packed=attachGeometry(o,r,'PIENIPLAN_HATCH',root.cadHatchCurves.dxfData(o,f,body),ownHandle());body.push(...packed.data);geometryExtension=packed.extension;}}
   else if(o.type==='cadLeader'){const annotation=leaderAnnotations107.get(scopedKey95(o,owner));omit.add(340);type='LEADER';sub='AcDbLeader';body=[[3,o.styleName||'Standard'],[71,root.cadLeaderAnnotation?.arrowVisible(o)===false?0:1],[72,0],[73,annotation?(annotation.block?2:0):3],[74,0],[75,0],[76,o.points.length],[40,(o.height||140)/f],[41,annotation?(o.width||1200)/f:0],...(annotation?[[340,annotation.handle]]:[])];for(const p of o.points)body.push(...xy(p));}
   else if(o.type==='cadDimension'){if(['linear','aligned'].includes(o.kind||'aligned')){omit.add(52);if(Object.hasOwn(o,'oblique104'))root.cadDimensionOblique.validateOwner(o);}type='DIMENSION';sub='AcDbDimension';const g=root.cadDimensionStyles?.geometry?.(o)||root.cadAnnotation2.geometry(o);if(!g)throw Error('invalid-dimension');const kind=o.kind||'aligned',nativeLines=nativeAngularLines104.get(scopedKey95(o,owner)),dimtype={linear:0,aligned:1,angular:nativeLines?2:5,radius:4,diameter:3,ordinate:6,joggedRadius:9,arcLength:Number(String(archive?.version||'AC1021').slice(2))>=1032?8:5}[kind];let n=1,name;do{name='*PPD'+n++;}while(definitions.some(d=>d.name.toUpperCase()===name.toUpperCase()));const dimStyle=root.cadDimensionStyles?.style?.(o),height=dimStyle?dimStyle.textHeight*(dimStyle.overallScale||1):250,label=root.cadDimensionStyles?.label?.(o)||String(g.len??g.value??'');definitions.push({name,base:{x:0,y:0},objects:root.cadDimensionStyles?.scene?.(o,{force:true})||[...g.segments.map((seg,i)=>({id:o.id+'-dimline-'+i,type:'cadLine',cadLayer:'0',color:'BYBLOCK',a:seg.a,b:seg.b})),{id:o.id+'-dimtext',type:'cadText',cadLayer:'0',color:'BYBLOCK',point:g.labelPoint,text:label,height,alignment:'center',rotation:0}]});body=[[2,name],[3,o.styleName||'Standard'],[70,dimtype+32+(kind==='ordinate'&&o.ordinateAxis==='x'?64:0)+(o.dimText96||o.radialDirection105&&!o.radialDirection105.home||kind==='joggedRadius'||o.angularPlacement98&&o.labelPoint?128:0)],...xy(g.labelPoint,11),[1,o.textOverride??'<>']];
    if(kind==='angular')body.push([42,g.value*Math.PI/180]);
    else if(kind!=='joggedRadius'&&kind!=='arcLength')body.push([42,(g.len??g.value)/f]);
    if(['radius','diameter'].includes(kind)&&(o.radialOptions99||o.radialDirection105)){omit.add(53);if(o.radialOptions99?.textAngle!=null)body.push([53,o.radialOptions99.textAngle]);}if(['linear','aligned'].includes(kind)){omit.add(53);if(o.oblique104)body.push([52,o.oblique104.angle]);}if(['linear','aligned'].includes(kind)&&(o.dimText96?.rotation??o.linearOptions99?.textAngle)!=null){body.push([53,o.dimText96?.rotation??o.linearOptions99.textAngle]);omit.add(53);}if(kind==='joggedRadius'){type='LARGE_RADIAL_DIMENSION';omit.add(53);body.push(...xy(o.center),[42,o.radius/f],...(o.textAngle!=null?[[53,o.textAngle]]:[]),[100,'AcDbRadialDimensionLarge'],...xy(o.centerOverride,13),...xy(g.jogPoint,14),...xy(o.chordPoint,15),[40,0]);}else if(kind==='arcLength'){
     type='ARC_DIMENSION';
     for(const code of [17,27,37,53,280])omit.add(code);
     const version=get(r,280);
     if(version!=null)body.unshift([280,version]);
     const c=root.cadArcLength,mid=o.startAngle+o.sweep/2;
     const linked=nativeExported104.has(scopedKey95(o,owner)),reverse=linked&&o.sweep<0;
     const [start,end]=linked?root.cadDimensionAssociation.nativeDxf.arcParameters(o):[];
     const angle=Math.atan2(o.arcPoint.y-o.center.y,o.arcPoint.x-o.center.x)*180/Math.PI;
     const advance=(((angle-o.startAngle)*Math.sign(o.sweep))%360+360)%360;
     const placement=linked&&advance<=Math.abs(o.sweep)?o.arcPoint:c.at(o.center,g.radius,mid);
     body.push(...xy(placement),[42,g.value/f],...(o.textAngle!=null?[[53,o.textAngle]]:[]),
       [100,'AcDbArcDimension'],...xy(reverse?g.sourceEnd:g.sourceStart,13),
       ...xy(reverse?g.sourceStart:g.sourceEnd,14),...xy(o.center,15),
       ...(linked?[[40,start],[41,end%(Math.PI*2)]]:[]),[70,0],[71,o.leader?1:0],
       ...(g.leader?[...xy(g.leader.a,16),...xy(g.leader.b,17)]:[]));
    }else if(kind==='ordinate'){omit.add(53);body.push(...xy(o.datum),[51,-o.ordinateAngle],...(o.textAngle!=null?[[53,o.textAngle-o.ordinateAngle-(o.ordinateAxis==='x'?90:180)]]:[]),[100,'AcDbOrdinateDimension'],...xy(o.feature,13),...xy(o.leaderEnd,14));}else if(kind==='aligned'||kind==='linear')body.push(...xy(g.d2),[100,'AcDbAlignedDimension'],...xy(o.p1,13),...xy(o.p2,14),...(kind==='linear'?[[50,o.dimensionAngle],[100,'AcDbRotatedDimension']]:[]));else if(kind==='radius'||kind==='diameter')body.push(...xy(kind==='radius'?o.center:{x:2*o.center.x-g.edge.x,y:2*o.center.y-g.edge.y}),[100,kind==='radius'?'AcDbRadialDimension':'AcDbDiametricDimension'],...xy(g.edge,15),[40,0]);else if(nativeLines){const [first,second]=nativeLines;omit.add(53);body.push(...xy(second.b),...(o.angularPlacement98.textAngle!=null?[[53,o.angularPlacement98.textAngle]]:[]),[100,'AcDb2LineAngularDimension'],...xy(first.a,13),...xy(first.b,14),...xy(second.a,15),...xy(g.arcPoint,16));}else if(o.angularPlacement98){const n=root.cadAngularPlacement.nativeThreePoint(o);if(!n)throw Error('invalid-angular-placement');omit.add(53);body.push(...xy(n.arcPoint),...(n.textAngle!=null?[[53,n.textAngle]]:[]),[100,'AcDb3PointAngularDimension'],...xy(n.ray1,13),...xy(n.ray2,14),...xy(n.vertex,15));}else body.push(...xy(g.start),[100,'AcDb3PointAngularDimension'],...xy(o.ray1,13),...xy(o.ray2,14),...xy(o.vertex,15));}
   else throw Error('unsupported-native-dxf-export:'+o.type);
   const emittedRecord=[[0,type],[5,ownHandle()],...geometryExtension,[330,owner],[100,'AcDbEntity'],...props(o),[100,sub],...body,...safeExtras(o,root.cadPolyline.is(o)?r.slice(0,(()=>{const i=r.findIndex((p,j)=>j>0&&p[0]===0);return i<0?r.length:i;})()):r,omit,geometryExtension.length>0,owner)];
   if(nativePolyline){
    const layer=o.cadLayer||'0';
    for(const vertex of o.vertices){
     const edge=vertex.outgoing||{};
     emittedRecord.push([0,'VERTEX'],[5,nativePolyline.vertices.get(vertex.id)||fresh()],[330,owner],
       [100,'AcDbEntity'],[8,layer],[100,'AcDbVertex'],[100,'AcDb2dVertex'],...xy(vertex),
       [40,(edge.startWidth||0)/f],[41,(edge.endWidth||0)/f],[42,edge.bulge||0],[70,0]);
    }
    emittedRecord.push([0,'SEQEND'],[5,nativePolyline.seqend],[330,ownHandle()],[100,'AcDbEntity'],[8,layer]);
   }
   if(o.radialDirection105?.home)emittedRecord.push(...root.cadRadialPlacement.homeDxf(o,emittedRecord,f));return writeAnnotationModes(o,emittedRecord);
  }
  // Entity serialization may allocate dimension presentation definitions. Stage it before tables.
  let tables=sections.find(s=>s.name==='TABLES')?.pairs||[],tableRecords=D().records(tables);for(const r of tableRecords)if(get(r,0)==='BLOCK_RECORD')owners.set(String(get(r,2)).toUpperCase(),get(r,5));
  const modelName=[...owners.keys()].find(n=>n==='*MODEL_SPACE')||'*MODEL_SPACE',paperName='*PAPER_SPACE';for(const name of [modelName,paperName,...definitions.map(d=>d.name),...(archive?.preservedBlocks||[]).map(d=>d.name)])if(!owners.has(name.toUpperCase()))owners.set(name.toUpperCase(),fresh());
  const styleHandles96=new Map(),textStyleNames96=new Set(['Standard',...textStyles.map(s=>s.name),...dimensionStyles.map(s=>s.textStyle||'Standard'),...[...objects,...definitions.flatMap(d=>d.objects)].flatMap(o=>[o.textStyle,o.styleOverrides?.textStyle].filter(Boolean))]);for(const name of textStyleNames96){const style=textStyles.find(s=>s.name.toUpperCase()===name.toUpperCase()),old=style?.dxf?.raw||tableRecords.find(r=>get(r,0)==='STYLE'&&String(get(r,2)).toUpperCase()===name.toUpperCase())||[];styleHandles96.set(name.toUpperCase(),get(old,5)||fresh());}
  const modelOwner=owners.get(modelName),blockFrames=new Map(),nativeScopes=[{objects,owner:modelOwner,managed:[]}];
  const native=root.cadDimensionAssociation?.nativeDxf;
  const managedDimensionHandles=new Set((archive?.dimensionAssociations104?.managed||[]).map(([h])=>h.toUpperCase()));
  prepareAssociations95(objects,modelOwner);
  for(const d of definitions){
    const owner=owners.get(d.name.toUpperCase());
    prepareAssociations95(d.objects,owner);
    const members=d.objects;
    if(!native||!members.some(o=>o.type==='cadDimension'&&(o.association||managedDimensionHandles.has(String(get(o.dxf?.raw||[],5,'')).toUpperCase()))))continue;
    const base=d.dxfBase||{x:0,y:0},matrix=root.cadBlocks.matrix(base),shift=base.x||base.y;
    const physical=members.map(o=>native.originalBlockObject(o,base)||
      (shift?root.cadBlocks.transformLeaf(o,matrix,{approximate:false}):o));
    blockFrames.set(d,physical);
    nativeScopes.push({objects:physical,owner,managed:[]});
  }
  prepareNativeDimensions104(nativeScopes);
  if(native?.partialDxfReference)for(const scope of nativeScopes){
    const byId=new Map(scope.objects.map(object=>[object.id,object]));
    for(const object of scope.objects){
      const ref=native.partialDxfReference(object,id=>byId.get(id));
      if(!ref)continue;
      const {source,ordinal,from,to,periodic}=ref;
      partialArcSpans.set(scopedKey95(object,scope.owner),{
        target:String(entityHandle95(source,scope.owner)).toUpperCase(),ordinal,from,to,periodic
      });
    }
  }
  const entityData=objects.flatMap(o=>entity(o,modelOwner));
  for(const d of definitions)if(!owners.has(d.name.toUpperCase()))owners.set(d.name.toUpperCase(),fresh());
  // Nested newly generated dimensions can add definitions while walking this array.
  const blocks=[],preservedNames=new Set((archive?.preservedBlocks||[]).map(block=>block.name.toUpperCase()));
  for(const name of [modelName,paperName])if(!preservedNames.has(name))
   blocks.push([0,'BLOCK'],[5,fresh()],[330,owners.get(name)],[100,'AcDbEntity'],[8,'0'],[100,'AcDbBlockBegin'],[2,name],[70,0],...xy({x:0,y:0}),[3,name],[1,''],[0,'ENDBLK'],[5,fresh()],[330,owners.get(name)],[100,'AcDbEntity'],[8,'0'],[100,'AcDbBlockEnd']);
  for(const d of definitions){
   const key=d.name.toUpperCase();
   if(!owners.has(key))owners.set(key,fresh());
   const owner=owners.get(key),base=d.dxfBase||{x:0,y:0},header=d.dxfHeader,memberFrame=blockFrames.get(d);
   blocks.push([0,'BLOCK'],[5,header?get(header,5)||fresh():fresh()],[330,owner],[100,'AcDbEntity'],
    [8,get(header||[],8,'0')],[100,'AcDbBlockBegin'],[2,d.name],[70,num(header||[],70)],
    [10,base.x/f],[20,base.y/f],[30,0],[3,d.name],[1,get(header||[],1,'')]);
   for(const object of memberFrame||d.objects){
    let physical=object;
    if(!memberFrame){
     // Import normalizes block members even at a zero base. Retain the native picture
     // only when the complete normalized original still matches this dimension.
     const original=!frame.nativeUnitRecords&&D().unlinkedNativeBlockDimension(object,owner)
      ?native?.originalBlockObject(object,base):null;
     if(original)physical=original;
     else if(base.x||base.y)physical=root.cadBlocks.transformLeaf(object,root.cadBlocks.matrix(base),{approximate:false});
    }
    blocks.push(...entity(physical,owner));
   }
   blocks.push([0,'ENDBLK'],[5,d.dxfEnd?get(d.dxfEnd,5)||fresh():fresh()],[330,owner],[100,'AcDbEntity'],
    [8,get(d.dxfEnd||[],8,'0')],[100,'AcDbBlockEnd']);
  }
  const unsupportedDimension=(o,owner)=>{
    if(!o.association)return false;
    const key=scopedKey95(o,owner);
    return !nativeExported104.has(key)&&!preservedDimensions104.has(key)&&!writtenArcSpans.has(key);
  };
  if(objects.some(o=>unsupportedDimension(o,modelOwner))||definitions.some(d=>d.objects.some(o=>unsupportedDimension(o,owners.get(d.name.toUpperCase())))))
    warnings.push('Unsupported dimension associations remain in PPRJ; their current measured geometry is exported without new native DIMASSOC links.');
  for(const b of archive?.preservedBlocks||[]){
   blocks.push(...clone(b.rawHeader),...b.rawRecords.flatMap(clone),...(b.rawEnd?clone(b.rawEnd):[[0,'ENDBLK']]));
   if(!/^\*PAPER_SPACE\d*$/i.test(b.name))warnings.push('Preserved unavailable block: '+b.name);
  }
  function updateTable(type,entries,{replace=()=>false}={}){let start=tables.findIndex((p,i)=>p[0]===0&&p[1]==='TABLE'&&tables[i+1]?.[0]===2&&tables[i+1][1]===type),end=start<0?-1:tables.findIndex((p,i)=>i>start&&p[0]===0&&p[1]==='ENDTAB');const existing=start<0?[]:D().records(tables.slice(start,end)),keep=existing.filter(r=>get(r,0)!=='TABLE'&&!replace(r)&&!(type==='STYLE'&&root.cadTextStyles?.packagedFace(get(r,3))&&!num(r,70)&&!num(r,71))&&!entries.has(String(get(r,2)).toUpperCase()));const body=[...keep,...entries.values()];const tableHandle=existing[0]?get(existing[0],5)||fresh():fresh();for(const r of body){const owner=ownerPair(r);if(owner)owner[1]=tableHandle;}const head=existing[0]?clone(existing[0]):[[0,'TABLE'],[2,type],[5,tableHandle],[330,'0'],[100,'AcDbSymbolTable'],...(type==='DIMSTYLE'?[[100,'AcDbDimStyleTable']]:[])];const count=head.find(p=>p[0]===70);if(count)count[1]=body.length;else head.push([70,body.length]);const data=[...head,...body.flat(),[0,'ENDTAB']];if(start<0)tables.push(...data);else tables.splice(start,end-start+1,...data);}
  function layerRecord(l,raw){
   const transparency=root.cadTransparency,name=l.name;
   const color=/^#[0-9a-f]{6}$/i.test(l.color||'')?parseInt(l.color.slice(1),16):null;
   const weight=typeof l.lineweight==='number'?Math.round(l.lineweight*100):-3;
   if(!raw.length)return tablePairs('LAYER',name,[[70,(l.frozen?1:0)|(l.locked?4:0)],
     [62,l.visible===false?-7:7],...(color!=null?[[420,color]]:[]),[6,l.linetype||'CONTINUOUS'],
     [370,weight],[290,l.printable===false?0:1],...(transparency?.layerData(l)||[])]);
   if(l.dxf?.signature===D().signature(l))return clone(raw);

   // Keep the original symbol and its opaque metadata in place. Only update
   // modeled top-level fields, leaving reactor and extension references intact.
   const record=clone(raw),fields=new Map();
   let depth=0,bodyEnd=record.length;
   for(const [i,pair] of record.entries()){
    const [code,value]=pair;
    if(code===102){if(String(value).startsWith('{'))depth++;else if(value==='}')depth--;continue;}
    if(depth)continue;
    if(code>=1000){bodyEnd=i;break;}
    if(!fields.has(code))fields.set(code,pair);
   }
   const native=code=>fields.get(code)?.[1];
   function set(code,value,fallback){
    const pair=fields.get(code);
    if(String(pair?.[1]??fallback)===String(value))return;
    if(pair)pair[1]=value;
    else record.splice(bodyEnd++,0,[code,value]);
   }
   function remove(code){
    const pair=fields.get(code);
    if(pair){record.splice(record.indexOf(pair),1);bodyEnd--;}
   }
   set(2,name);
   const oldFlags=Number(native(70)??0);
   let flags=oldFlags;
   // Thaw may omit the frozen field after loading a previously frozen layer.
   if(Object.hasOwn(l,'frozen')||l.dxf?.raw)flags=(flags&~1)|(l.frozen?1:0);
   if(Object.hasOwn(l,'locked'))flags=(flags&~4)|(l.locked?4:0);
   set(70,flags,0);
   if(Object.hasOwn(l,'linetype'))set(6,l.linetype||'CONTINUOUS','CONTINUOUS');
   if(Object.hasOwn(l,'lineweight'))set(370,weight,weight<0?-3:undefined);
   if(Object.hasOwn(l,'printable'))set(290,l.printable===false?0:1,1);

   const indexed=Number(native(62)??7),on=l.visible??indexed>=0;
   const priorColor=D().properties([...fields.values()]).color;
   const colorChanged=Object.hasOwn(l,'color')&&String(l.color).toLowerCase()!==String(priorColor).toLowerCase();
   set(62,(on?1:-1)*(colorChanged&&color==null?7:Math.abs(indexed)),7);
   if(colorChanged){
    remove(430);
    if(color==null)remove(420);
    else set(420,color);
   }
   if(transparency&&Object.hasOwn(l,'transparency98')&&l.transparency98!==transparency.fromLayer(raw).transparency98){
    const [app,value]=transparency.layerData(l);
    const start=record.findIndex(([code,v])=>code===1001&&v==='AcCmTransparency');
    if(start<0){if(app)record.push(app,value);}
    else{
     const next=record.findIndex(([code],i)=>i>start&&(code===1001||code<1000)),end=next<0?record.length:next;
     const index=record.findIndex(([code],i)=>i>start&&i<end&&code===1071);
     if(index>=0)record.splice(index,1,...(value?[value]:[]));
     else if(value)record.splice(start+1,0,value);
     if(!value&&(index>=0?end-1:end)===start+1)record.splice(start,1);
    }
   }
   return record;
  }
  const layerMap=new Map(layerDefinitions.map(l=>[l.name.toUpperCase(),l]));
  for(const o of [...objects,...definitions.flatMap(d=>d.objects)]){
   const name=o.cadLayer||'0',key=name.toUpperCase();
   if(!layerMap.has(key))layerMap.set(key,{name});
  }
  if(!layerMap.has('0'))layerMap.set('0',{name:'0'});
  const layers=new Map(),layerHandles=new Set();
  for(const [key,l] of layerMap){
   const raw=l.dxf?.raw||tableRecords.find(r=>get(r,0)==='LAYER'&&String(get(r,2)).toUpperCase()===key)||[];
   const record=layerRecord(l,raw),handle=archivedHandle(get(record,5));
   if(handle&&layerHandles.has(handle))throw Error('duplicate-layer-record-handle');
   if(handle)layerHandles.add(handle);
   layers.set(key,record);
  }
  updateTable('LAYER',layers,{replace:r=>layerHandles.has(archivedHandle(get(r,5)))});
  // Existing registrations can be referenced by native handles. Create only missing APPIDs.
  const registeredApps=new Set(tableRecords.filter(r=>get(r,0)==='APPID').map(r=>String(get(r,2)).toUpperCase()));
  function registerXdataApplication(name){
   const key=name.toUpperCase();
   if(registeredApps.has(key))return;
   updateTable('APPID',new Map([[key,tablePairs('APPID',name,[[70,0]])]]));
   registeredApps.add(key);
  }
  if([...layerMap.values()].some(l=>l.transparency98!=null))registerXdataApplication('AcCmTransparency');
  const ltypes=new Map(),ltNames=new Set(['CONTINUOUS',...layerMap.values()].map(l=>typeof l==='string'?l:l.linetype||'CONTINUOUS'));for(const o of [...objects,...definitions.flatMap(d=>d.objects)])if(o.linetype&&!['BYLAYER','BYBLOCK'].includes(o.linetype))ltNames.add(o.linetype);for(const name of ltNames)if(!tableRecords.some(r=>get(r,0)==='LTYPE'&&String(get(r,2)).toUpperCase()===name.toUpperCase())){const pattern=name==='DASHED'?[12,-6]:name==='CENTER'?[24,-6,2,-6]:name==='DOTTED'?[0,-4]:[];ltypes.set(name.toUpperCase(),tablePairs('LTYPE',name,[[70,0],[3,name],[72,65],[73,pattern.length],[40,pattern.reduce((n,v)=>n+Math.abs(v),0)],...pattern.flatMap(v=>[[49,v],[74,0]])]));}updateTable('LTYPE',ltypes);
  const styles=new Map();for(const s of textStyles){if(!s.managed){if(s.dxf?.raw?.length)styles.set(s.name.toUpperCase(),clone(s.dxf.raw));continue;}root.cadTextStyles.validate([s]);const old=s.dxf?.raw||tableRecords.find(r=>get(r,0)==='STYLE'&&String(get(r,2)).toUpperCase()===s.name.toUpperCase())||[];styles.set(s.name.toUpperCase(),tablePairs('STYLE',s.name,[[70,0],[40,s.height/f],[41,s.widthFactor],[50,s.oblique],[71,0],[42,2.5],[3,s.font],[4,'']],styleHandles96.get(s.name.toUpperCase())||get(old,5)||fresh()));}for(const name of new Set(['Standard',...objects.filter(o=>o.type==='cadText').map(o=>o.textStyle||'Standard'),...definitions.flatMap(d=>d.objects).filter(o=>o.type==='cadText').map(o=>o.textStyle||'Standard')]))if(!styles.has(name.toUpperCase())&&!tableRecords.some(r=>get(r,0)==='STYLE'&&String(get(r,2)).toUpperCase()===name.toUpperCase()))styles.set(name.toUpperCase(),tablePairs('STYLE',name,[[70,0],[40,0],[41,1],[50,0],[71,0],[42,2.5],[3,'txt'],[4,'']],styleHandles96.get(name.toUpperCase())||fresh()));updateTable('STYLE',styles);if([...objects,...definitions.flatMap(d=>d.objects)].some(o=>root.cadHatchCurves?.is(o)))registerXdataApplication('PIENIPLAN_HATCH');if([...objects,...definitions.flatMap(d=>d.objects)].some(o=>root.cadPolylineFit?.has(o)))registerXdataApplication('PIENIPLAN_FIT');
  // A recorded explicit named-font edit owns340. Unrelated edits preserve an
  // unresolved source pointer; fallback display fonts never rewrite it on read.
  function originalDimensionStyle(d){
   try{return JSON.parse(d.dxf?.signature||'null');}catch{return null;}
  }
  function dimensionTextStyleReference(d,r){const previous=get(r,340),current=styleHandles96.get(String(d.textStyle||'Standard').toUpperCase())||'0';if(!previous)return current;const original=originalDimensionStyle(d);return original&&String(original.textStyle||'Standard').toUpperCase()!==String(d.textStyle||'Standard').toUpperCase()?current:previous;}
  function dimensionStyleTableRecord(record){
   // Native readers bind reactors and extension dictionaries before the symbol owner.
   const header=[],body=[];let depth=0;
   for(const pair of record){
    const [code,value]=pair;
    if(!depth&&code===102&&['{ACAD_REACTORS','{ACAD_XDICTIONARY'].includes(value)){
     depth=1;header.push(pair);continue;
    }
    if(depth){
     header.push(pair);
     if(code===102)depth+=String(value).startsWith('{')?1:value==='}'?-1:0;
    }else body.push(pair);
   }
   if(header.length)body.splice(2,0,...header);
   return body;
  }
  const dims=new Map(),dimList=dimensionStyles.length?dimensionStyles:[{name:'Standard',textHeight:250,arrowSize:250,overallScale:1,precision:1}];for(const d of dimList){const r=d.dxf?.raw||tableRecords.find(r=>get(r,0)==='DIMSTYLE'&&get(r,2)===d.name)||[];if(d.dxf?.signature===D().signature(d)){dims.set(d.name.toUpperCase(),clone(r));continue;}const original=originalDimensionStyle(d);dims.set(d.name.toUpperCase(),dimensionStyleTableRecord(tablePairs('DIMSTYLE',d.name,[[70,0],[3,root.cadDimensionNotation?root.cadDimensionNotation.nativePost(d):(d.format||'<>')+(d.showUnit&&d.units!=='ft-in'?' '+d.units:'')],[40,d.overallScale||1],[41,d.arrow==='none'?0:(d.arrowSize??250)/f],[42,(d.extensionOffset??60)/f],[44,(d.extensionBeyond??120)/f],[140,(d.textHeight||250)/f],[147,(d.textGap??60)/f],[144,(d.lengthFactor||1)*f/(root.cadDimensionStyles?.unitFactor?.(d.units)||1)],[142,d.arrow==='tick'?(d.arrowSize||0)/f:0],[77,d.textPosition==='center'?0:1],[73,d.textOrientation==='horizontal'?1:0],[74,d.textOrientation==='horizontal'?1:0],[271,d.precision??1],[277,d.primaryUnits100?.format??(d.units==='ft-in'?3:2)],...(d.primaryUnits100?[[276,d.primaryUnits100.fraction??0]]:[]),...(d.notation96?root.cadDimensionNotation.dxfPairs(d.notation96):[]),...(d.fit98?root.cadDimensionFit.dxfPairs(d.fit98):[]),...(d.angular98?root.cadDimensionAngular.dxfPairs(d.angular98):[]),...(d.baselineSpacing98!=null?[[43,d.baselineSpacing98/f]]:[]),...(d.jogAngle98!=null?[[50,d.jogAngle98]]:[]),...[[342,d.arrowBlock|| (d.arrow==='open'?openName:null)],[343,d.arrowBlock1],[344,d.arrowBlock2]].filter(([,name])=>name&&owners.has(name.toUpperCase())).map(([c,name])=>[c,owners.get(name.toUpperCase())]),[173,d.arrowBlock1||d.arrowBlock2?1:0],[340,dimensionTextStyleReference(d,r)],...extra(r,new Set([105,2,3,70,340,40,41,42,44,140,147,144,142,77,73,74,271,277,342,343,344,173,...(d.primaryUnits100||original?.primaryUnits100?[276]:[]),...(d.baselineSpacing98!=null?[43]:[]),...(d.jogAngle98!=null||original?.jogAngle98!=null?[50]:[]),...(d.fit98||original?.fit98?[289,174,175,172,279,288]:[]),...(d.angular98||original?.angular98?[275,179,79]:[]),...(d.notation96?[45,78,278,47,48,272,146,284,283,71,72,170,143,273,171,148,285,274,286,4]:[])]))],get(r,105)||fresh())));}updateTable('DIMSTYLE',dims);
  if(root.cadLeaderAnnotation&&[...objects,...definitions.flatMap(d=>d.objects)].some(o=>o.type==='cadLeader'&&o.text))registerXdataApplication(root.cadLeaderAnnotation.tag);
  if([...objects,...definitions.flatMap(d=>d.objects)].some(o=>Object.hasOwn(o,'paperTextHeight120')))
   registerXdataApplication(root.cadTextStyles.paperTextTag);
  if(usesSheetScale)registerXdataApplication(root.cadDimensionStyles.sheetScaleTag);
  if(root.cadPlotAnnotationScales&&[...objects,...definitions.flatMap(d=>d.objects)].some(o=>Object.hasOwn(o,root.cadPlotAnnotationScales.key))){
   registerXdataApplication(root.cadPlotAnnotationScales.tag);
   warnings.push('PieniPlan print-scale visibility is carried as DXF application data. Other CAD editors may show all annotations.');
  }
  if([...objects,...definitions.flatMap(d=>d.objects)].some(o=>o.radialDirection105?.home))registerXdataApplication(root.cadRadialPlacement.homeTag);
  const blockRecords=new Map();for(const [name,h]of owners){let r=tableRecords.find(r=>get(r,0)==='BLOCK_RECORD'&&String(get(r,2)).toUpperCase()===name);const d=definitions.find(d=>d.name.toUpperCase()===name);if(d?.insertionUnits95){r=clone(r||tablePairs('BLOCK_RECORD',name,[[280,1],[281,0]],h));const pair=r.find(p=>p[0]===70);if(pair)pair[1]=d.insertionUnits95.unitCode;else r.push([70,d.insertionUnits95.unitCode]);}blockRecords.set(name,r||tablePairs('BLOCK_RECORD',name,[[70,0],[280,1],[281,0]],h));}updateTable('BLOCK_RECORD',blockRecords);
  let header=sections.find(s=>s.name==='HEADER')?.pairs||[];const variable=(name,code,value)=>{const start=header.findIndex(p=>p[0]===9&&p[1]===name);if(start<0)header.push([9,name],[code,value]);else{let end=start+1;while(end<header.length&&header[end][0]!==9)end++;header.splice(start,end-start,[9,name],[code,value]);}};if(dimensionCurrent!==undefined){const preserveFraction=root.cadDimensionCurrent?.opaqueFraction(archive)&&!Object.hasOwn(dimensionCurrent?.overrides?.values.primaryUnits100||{},'fraction'),names=new Set(['$DIMSTYLE','$DIMAUNIT','$DIMADEC','$DIMAZIN','$DIMDEC','$DIMFRAC','$DIMJOGANG','$DIMATFIT','$DIMTMOVE','$DIMTIX','$DIMSOXD','$DIMTOFL','$DIMUPT']);if(preserveFraction)names.delete('$DIMFRAC');for(let i=header.length-1;i>=0;i--)if(header[i][0]===9&&names.has(header[i][1])){let end=i+1;while(end<header.length&&header[end][0]!==9)end++;header.splice(i,end-i);}if(dimensionCurrent!==null){if(!root.cadDimensionCurrent)throw Error('current-dimension-codec-required');for(const[name,code,value]of root.cadDimensionCurrent.headers(dimensionStyles,dimensionCurrent.styleName,dimensionCurrent.overrides??null,{unitFactor:f}))if((!preserveFraction||name!=='$DIMFRAC')&&(!root.cadDimensionCurrent.managedVariable(name.slice(1))||root.cadDimensionCurrent.hasValue(dimensionCurrent.overrides,name.slice(1))||!header.some(p=>p[0]===9&&p[1]===name)))variable(name,code,value);}}if(ucs!==undefined){if(!root.cadUcsDxf)throw Error('ucs-codec-required');const q=root.cadUcsDxf.write(ucs,{header,records:tableRecords,f,fresh,preserveCurrent:Boolean(archive?.ucsOpaqueCurrent96&&(!ucs||ucs.current.angle===0&&ucs.current.origin.x===0&&ucs.current.origin.y===0&&ucs.current.handedness===1))});updateTable('UCS',q.entries,{replace:q.replace});}if(dimassoc!==undefined){if(!Number.isInteger(dimassoc)||dimassoc<0||dimassoc>2)throw Error('invalid-dimassoc');variable('$DIMASSOC',280,dimassoc);if(!root.dxfDimensionVariable)throw Error('drawing-variable-codec-required');geometrySection=geometrySection||sections.find(s=>s.name==='OBJECTS');if(!geometrySection){geometrySection={name:'OBJECTS',pairs:[]};sections.push(geometrySection);}geometryObjects=geometryObjects||D().records(geometrySection.pairs);root.dxfDimensionVariable.write(geometryObjects,dimassoc,fresh);geometrySection.pairs=geometryObjects.flat();}if(appearanceDefaults!==undefined){const C=root.cadCreationAppearance,V=root.dxfAppearanceVariables;if(!C||!V)throw Error('appearance-variable-codec-required');C.validate(appearanceDefaults);geometrySection=geometrySection||sections.find(s=>s.name==='OBJECTS');if(!geometrySection){geometrySection={name:'OBJECTS',pairs:[]};sections.push(geometrySection);}geometryObjects=geometryObjects||D().records(geometrySection.pairs);for(const name of C.ids)if(Object.hasOwn(appearanceDefaults,C.slot(name)))V.write(geometryObjects,name,appearanceDefaults[C.slot(name)],fresh);geometrySection.pairs=geometryObjects.flat();}if(isoplane!==undefined){if(!['off','left','top','right'].includes(isoplane))throw Error('invalid-isoplane');variable('$SNAPSTYL',70,isoplane==='off'?0:1);if(isoplane!=='off')variable('$SNAPISOPAIR',70,['left','top','right'].indexOf(isoplane));}if(insertionBase!==undefined){if(!Number.isFinite(insertionBase?.x)||!Number.isFinite(insertionBase?.y))throw Error('invalid-block-base');const i=header.findIndex(p=>p[0]===9&&p[1]==='$INSBASE');let end=i+1;if(i>=0){while(end<header.length&&header[end][0]!==9)end++;header.splice(i,end-i);}header.push([9,'$INSBASE'],[10,insertionBase.x/f],[20,insertionBase.y/f],[30,0]);}variable('$ACADVER',1,archive&&Number(String(archive.version).slice(2))>=1021?archive.version:'AC1021');if(cadDrawingUnits!==undefined)replaceHeaderVariable(header,'$INSUNITS',70,frame.unit);else variable('$INSUNITS',70,frame.unit);if(polylineWidth!=null){if(!Number.isFinite(polylineWidth)||polylineWidth<0||polylineWidth>1e7)throw Error('invalid-polyline-default-width');variable('$PLINEWID',40,polylineWidth/f);}if(currentLayer)variable('$CLAYER',8,currentLayer);if(linetypeScale!=null){if(!Number.isFinite(linetypeScale)||linetypeScale<=0)throw Error('invalid-linetype-scale');variable('$LTSCALE',40,linetypeScale);}if(polylineGeneration!==undefined){if(![0,1].includes(polylineGeneration))throw Error('invalid-polyline-generation');for(let i=header.length-1;i>=0;i--)if(header[i][0]===9&&header[i][1]==='$PLINEGEN'){let end=i+1;while(end<header.length&&header[end][0]!==9)end++;header.splice(i,end-i);}variable('$PLINEGEN',70,polylineGeneration);}if(currentLinetypeScale!==undefined){if(!Number.isFinite(currentLinetypeScale)||currentLinetypeScale<=0||currentLinetypeScale>1e9)throw Error('invalid-current-linetype-scale');for(let i=header.length-1;i>=0;i--)if(header[i][0]===9&&header[i][1]==='$CELTSCALE'){let end=i+1;while(end<header.length&&header[end][0]!==9)end++;header.splice(i,end-i);}variable('$CELTSCALE',40,currentLinetypeScale);}if(dimdli!==undefined){root.cadDimensionChains.validateSpacing(dimdli);variable('$DIMDLI',40,dimdli/f);}variable('$DWGCODEPAGE',3,'UTF-8');variable('$HANDSEED',5,seed.toString(16).toUpperCase());
  // Native custom dimension classes are required even when the drawing began without CLASSES.
  const classPairs=clone(sections.find(s=>s.name==='CLASSES')?.pairs||[]),classRecords=D().records(classPairs),nativeCounts=new Map();for(const data of [entityData,blocks,extraEntities])for(const[c,v]of data)if(c===0&&['ARC_DIMENSION','LARGE_RADIAL_DIMENSION'].includes(v))nativeCounts.set(v,(nativeCounts.get(v)||0)+1);
  const nativeObjectCount104=D().records((geometrySection||sections.find(s=>s.name==='OBJECTS'))?.pairs||[]).filter(r=>get(r,0)==='DIMASSOC').length;if(nativeObjectCount104||classRecords.some(r=>get(r,0)==='CLASS'&&get(r,1)==='DIMASSOC'))nativeCounts.set('DIMASSOC',nativeObjectCount104);
  for(const[name,count]of nativeCounts){let r=classRecords.find(r=>get(r,0)==='CLASS'&&get(r,1)===name);if(!r){r=[[0,'CLASS'],[1,name],[2,name==='DIMASSOC'?'AcDbDimAssoc':name==='ARC_DIMENSION'?'AcDbArcDimension':'AcDbRadialDimensionLarge'],[3,name==='DIMASSOC'?'AcDbDimAssoc':'ObjectDBX Classes'],[90,name==='DIMASSOC'?0:1025],[91,count],[280,0],[281,name==='DIMASSOC'?0:1]];classRecords.push(r);}else{const n=r.find(p=>p[0]===91);if(n)n[1]=count;else r.push([91,count]);}}
  if(nativeCounts.has('LARGE_RADIAL_DIMENSION'))registerXdataApplication('ACAD_DSTYLE_DIMRADIAL_EXTENSION');
  if(writtenArcSpans.size)registerXdataApplication(root.cadArcLength.dxfSpanTag);
  variable('$HANDSEED',5,seed.toString(16).toUpperCase());
  synchronizeCurrentTextStyle(header,textStyles,currentTextStyle);
  if(cadAngleBase!==undefined){
   if(!root.cadUnits?.isAngleBase(cadAngleBase))throw Error('invalid-angle-base');
   if(D().angleBaseHeader(header)!==cadAngleBase)replaceHeaderVariable(header,'$ANGBASE',50,cadAngleBase);
  }
  if(cadAngleDirection!==undefined){
   if(!root.cadUnits?.isAngleDirection(cadAngleDirection))throw Error('invalid-angle-direction');
   if(D().angleDirectionHeader(header)!==cadAngleDirection)replaceHeaderVariable(header,'$ANGDIR',70,cadAngleDirection);
  }
  if(cadAngleUnits!==undefined){
   if(!root.cadUnits?.isAngleUnits(cadAngleUnits))throw Error('invalid-angle-format');
   if(D().angleUnitsHeader(header)!==cadAngleUnits)replaceHeaderVariable(header,'$AUNITS',70,cadAngleUnits);
  }
  if(cadAnglePrecision!==undefined){
   if(!root.cadUnits?.isAnglePrecision(cadAnglePrecision))throw Error('invalid-angle-precision');
   if(D().anglePrecisionHeader(header)!==cadAnglePrecision)replaceHeaderVariable(header,'$AUPREC',70,cadAnglePrecision);
  }
  if(cadLengthPrecision!==undefined){
   if(!root.cadUnits?.isLengthPrecision(cadLengthPrecision))throw Error('invalid-length-precision');
   if(D().lengthPrecisionHeader(header)!==cadLengthPrecision)replaceHeaderVariable(header,'$LUPREC',70,cadLengthPrecision);
  }
  reconcileArchivedObjects(sections,{header,tables,blocks,entities:entityData,extraEntities},warnings);
  frame.validateLinetypeStyles?.(tables);
  const nativeOutput=frame.validateUcsLinks||frame.validateMtextColumns?D().records([...entityData,...blocks,...extraEntities]):null;
  frame.validateUcsLinks?.(tables,header,sections.find(section=>section.name==='OBJECTS')?.pairs||[],nativeOutput);
  frame.validateMtextColumns?.(nativeOutput);
  const output=[{name:'HEADER',pairs:header},...(classRecords.length?[{name:'CLASSES',pairs:classRecords.flat()}]:[]),{name:'TABLES',pairs:tables},{name:'BLOCKS',pairs:blocks},{name:'ENTITIES',pairs:[...entityData,...extraEntities]},...sections.filter(s=>!['HEADER','CLASSES','TABLES'].includes(s.name))],flat=output.flatMap(s=>[[0,'SECTION'],[2,s.name],...s.pairs,[0,'ENDSEC']]);flat.push([0,'EOF']);return{text:flat.map(([c,v])=>String(c)+'\n'+String(v)).join('\n')+'\n',warnings,entityCount:objects.length,definitionCount:definitions.length};
 }
 root.architecturalDxfWriter=Object.freeze({write});
})();

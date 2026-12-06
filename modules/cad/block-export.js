/* Isolated DXF drawing subsets. Source owners and common WCS coordinates never change. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=v=>JSON.parse(JSON.stringify(v)),key=v=>String(v||'').toUpperCase();
 function subset(document,{ids=null,blockName=null,base={x:0,y:0}}={}){
  if(!Number.isFinite(base?.x)||!Number.isFinite(base?.y))throw Error('invalid-block-base');
  const D=root.architecturalDxf,get=(r,c)=>D.first(r||[],c),defs=new Map((document.blockDefinitions||[]).map(d=>[key(d.name),d])),preserved=new Map((document.archive?.preservedBlocks||[]).map(d=>[key(d.name||get(d.rawHeader,2)),d])),usedRaw=new Set(),used=new Set(),styles=new Set(['STANDARD']),texts=new Set(['STANDARD']),layers=new Set(['0']),types=new Set(['CONTINUOUS','BYLAYER','BYBLOCK']),apps=new Set();
  let objects;if(blockName){const d=defs.get(key(blockName));if(!d)throw Error('missing-block-definition');objects=[{id:'__wblock_root96',type:'cadInsert',blockName:d.name,matrix:root.cadBlocks.matrix(),cadLayer:'0'}];}
  else{const wanted=ids==null?null:new Set(ids);objects=(document.objects||[]).filter(o=>!wanted||wanted.has(o.id));if(wanted&&objects.length!==wanted.size)throw Error('stale-block-export-selection');}
  if(!objects.length)throw Error('empty-block-export');objects=clone(objects);
  function scanRaw(raw,object){
   for(const [c,v]of D.fieldsOutsideAppData(raw)){if(c===1001)apps.add(key(v));if(c===7)texts.add(key(v));if(c===8)layers.add(key(v));if(c===6)types.add(key(v));}
   const type=get(raw,0),name=type==='INSERT'?D.insertBlockName(raw):D.dimensionPictureName(raw);
   if(!name)return;
   // The writer regenerates edited extended dimensions and can repair a missing modeled picture.
   // A preserved record has no substitute for the source block.
   if(type!=='DIMENSION'&&object?.type==='cadDimension'){
    const native=object.dxf;
    if(native?.ownerId&&native.ownerId!==object.id||native?.signature!==D.signature(object)||
      (!defs.has(key(name))&&!preserved.has(key(name))))return;
   }
   visit(name);
  }
  function scan(scope){for(const o of scope){layers.add(key(o.cadLayer||'0'));types.add(key(o.linetype||'BYLAYER'));if(o.textStyle)texts.add(key(o.textStyle));if(o.styleName)styles.add(key(o.styleName));const raw=o.dxf?.raw||o.rawGroups||[];scanRaw(raw,o);for(const name of [o.blockName,o.presentationBlock])if(name)visit(name);}}
  function visit(name){const k=key(name);if(used.has(k)||usedRaw.has(k))return;const d=defs.get(k);if(!d){const raw=preserved.get(k);if(!raw)throw Error('missing-block-definition');usedRaw.add(k);for(const r of raw.rawRecords||[])scanRaw(r);return;}used.add(k);scan(d.objects);}
  scan(objects);let changed=true;while(changed){changed=false;for(const d of document.dimensionStyles||[])if(styles.has(key(d.name))){if(d.textStyle)texts.add(key(d.textStyle));for(const name of [d.arrowBlock,d.arrowBlock1,d.arrowBlock2])if(name&&!used.has(key(name))&&!usedRaw.has(key(name))){visit(name);changed=true;}}}
  const definitions=clone([...used].map(k=>defs.get(k))),all=[...objects,...definitions.flatMap(d=>d.objects)];
  // Rebind only within the exported owner scope. Independent linear witnesses
  // can stay attached when the other source is outside the selection.
  for(const scope of [objects,...definitions.map(d=>d.objects)]){
   const available=new Set(scope.map(o=>o.id)),association=root.cadDimensionAssociation;
   for(const o of scope){
    if(o.association){
     let retained=o.association;
     if(association)retained=association.associationInScope(o,available);
     // Some headless exports load the block codec without the editing engine.
     else if(retained.version===2&&['linear','aligned'].includes(o.kind||'aligned')&&root.cadDimensionPartial){
      const local=entries=>Object.entries(entries||{}).filter(([,anchor])=>available.has(anchor.sourceId));
      const anchors=local(retained.anchors),lost=local(retained.lost);
      if(anchors.length!==Object.keys(retained.anchors).length||lost.length!==Object.keys(retained.lost||{}).length)
       retained=root.cadDimensionPartial.relation(o,Object.fromEntries(anchors),Object.fromEntries(lost));
     }else{
      const sources=Object.values(retained.anchors||{}).flatMap(anchor=>{
       const source=anchor.kind==='angularPoint99'?anchor.source:anchor;
       return source.kind==='angular98'?[source.first.sourceId,...(source.second?[source.second.sourceId]:[])]:[source.sourceId];
      });
      if(sources.some(id=>!available.has(id)))retained=null;
     }
     if(retained)o.association=retained;else delete o.association;
    }
    const links=o.boundarySourceGroups95?.flat()||o.sourceBoundaryIds;
    if(links?.some(id=>!available.has(id))){
     delete o.boundarySourceGroups95;
     delete o.sourceBoundaryIds;
     delete o.sourceBoundaryId;
     delete o.boundaryFace120;
    }
   }
  }
  const dimensionStyles=clone((document.dimensionStyles||[]).filter(d=>styles.has(key(d.name)))),textStyles=clone((document.textStyles||[]).filter(d=>texts.has(key(d.name)))),layerDefinitions=clone((document.layerDefinitions||[]).filter(d=>layers.has(key(d.name))));
  for(const l of layerDefinitions)if(l.linetype)types.add(key(l.linetype));
  const rawDefinitions=clone([...usedRaw].map(k=>preserved.get(k))),source=document.archive,sections=[];
  const objectRecords=D.records(source?.sections?.find(s=>s.name==='OBJECTS')?.pairs||[]);
  const originalDimensionReactors=D.dimensionPacketHandles(objectRecords);
  for(const o of all){
   if(o.dxf?.ownerId&&o.dxf.ownerId!==o.id&&o.dxf.raw){
    o.dxf.raw=D.withoutRetiredReactors(o.dxf.raw,originalDimensionReactors);
   }
  }
  const seeds=[...all.map(o=>o.dxf?.raw||o.rawGroups||[]),...definitions.flatMap(d=>[d.dxfHeader||[],d.dxfEnd||[]]),...rawDefinitions.flatMap(d=>[d.rawHeader||[],d.rawEnd||[],...(d.rawRecords||[])]),...dimensionStyles.map(d=>d.dxf?.raw||[]),...textStyles.map(d=>d.dxf?.raw||[])];
  for(const section of source?.sections||[]){if(section.name==='CLASSES'){sections.push(clone(section));continue;}if(section.name!=='TABLES')continue;const out=[];let table=null;for(const r of D.records(section.pairs)){const type=get(r,0);if(type==='TABLE'){table=get(r,2);out.push(clone(r));continue;}if(type==='ENDTAB'){out.push(clone(r));table=null;continue;}const name=key(get(r,2)),keep=table==='LAYER'?layers.has(name):table==='LTYPE'?types.has(name):table==='STYLE'?texts.has(name):table==='DIMSTYLE'?styles.has(name):table==='APPID'?apps.has(name):table==='BLOCK_RECORD'?used.has(name)||usedRaw.has(name)||name==='*MODEL_SPACE':false;if(keep){out.push(clone(r));seeds.push(r);}}sections.push({name:'TABLES',pairs:out.flat()});}
  const objectMap=new Map(objectRecords.map(r=>[key(get(r,5)),r])),needed=new Set(),expanded=new Set(),queue=[];
  const dictionary=r=>['DICTIONARY','ACDBDICTIONARYWDFLT'].includes(get(r,0));
  function owner(r){let depth=0;for(const [c,v] of r){if(c===100)break;if(c===102)depth+=String(v).startsWith('{')?1:v==='}'?-1:0;else if(c===330&&!depth)return key(v);}return '';}
  function retain(handle,follow){const r=objectMap.get(handle);if(!r)return;
   if(!needed.has(handle)){needed.add(handle);queue.push({r,follow:false});}
   if(follow&&!expanded.has(handle)){expanded.add(handle);queue.push({r,follow:true});}
  }
  function refs(r){let depth=0,xrecordData=false;for(const [c,v] of r){
   if(c===102)depth+=String(v).startsWith('{')?1:v==='}'?-1:0;
   if(c===100&&!depth)xrecordData=v==='AcDbXrecord';
   if(c>=331&&c<=369||c>=390&&c<=399||c===1005||c===330&&(depth>0||xrecordData))retain(key(v),true);
  }}
  // Resource links need their owning dictionary chain. An ancestor retained
  // solely for ownership contributes no unrelated siblings to the subset.
  seeds.forEach(refs);
  for(let i=0;i<queue.length;i++){
   const {r,follow}=queue[i];
   if(follow)refs(r);
   else{
    retain(owner(r),false);
    if(get(r,0)==='ACDBDICTIONARYWDFLT')retain(key(get(r,340)),true);
   }
  }
  const namedRoot=objectRecords.find(r=>get(r,0)==='DICTIONARY'&&owner(r)==='0');
  if(needed.size&&namedRoot)needed.add(key(get(namedRoot,5)));
  const ordered=objectRecords.filter(r=>r!==namedRoot&&needed.has(key(get(r,5))));
  if(needed.size&&namedRoot)ordered.unshift(namedRoot);
  const retained=ordered.map(r=>{
   if(!dictionary(r))return r;
   const filtered=[];
   for(let i=0;i<r.length;i++){
    const pair=r[i],pointer=r[i+1];
    if(pair[0]===3&&[350,360].includes(pointer?.[0])){
     if(needed.has(key(pointer[1])))filtered.push(pair,pointer);
     i++;continue;
    }
    filtered.push(pair);
   }
   return filtered;
  });
  if(retained.length)sections.push({name:'OBJECTS',pairs:clone(retained.flat())});
  const archive={version:source?.version||'AC1021',unitCode:source?.unitCode??4,unitFactor:source?.unitFactor||1,sections,preservedBlocks:rawDefinitions,hatchHandles95:source?.hatchHandles95||[]};
  const dimensionProvenance=root.cadDimensionAssociation?.nativeDxf.projectProvenance(source?.dimensionAssociations104,retained);
  if(dimensionProvenance)archive.dimensionAssociations104=dimensionProvenance;
  const selected=new Set(objects.map(o=>o.id));
  const omitted=[...(document.objects||[]).filter(o=>!selected.has(o.id)),
   ...[...defs].filter(([name])=>!used.has(name)).flatMap(([,definition])=>definition.objects)];
  const omittedRaw=[...preserved].filter(([name])=>!usedRaw.has(name)).flatMap(([,definition])=>definition.rawRecords||[]);
  const emittedObjects=new Set(all.flatMap(o=>(o.dxf?.ownerId&&o.dxf.ownerId!==o.id?[]:o.dxf?.raw||o.rawGroups||[])
   .filter(([c])=>c===5).map(([,value])=>key(value))));
  const omittedHandles=new Set([...omitted.filter(o=>!o.dxf?.ownerId||o.dxf.ownerId===o.id).map(o=>o.dxf?.raw||o.rawGroups||[]),...omittedRaw]
   .flatMap(raw=>raw.filter(([c])=>c===5).map(([,value])=>key(value))).filter(handle=>!emittedObjects.has(handle)));
  if(omittedHandles.size){
   for(const handle of D.foreignDxfTargets(objects,definitions,archive)){
    if(omittedHandles.has(handle))throw Error('wblock-dxf-reference-outside-selection');
   }
   // The writer can detach managed DIMASSOC links. Opaque packets must keep
   // their dimension owner and reference targets with the selected drawing.
   const managed=new Set((dimensionProvenance?.managed||[]).map(([, ,handle])=>key(handle)));
   for(const record of retained){
    if(get(record,0)!=='DIMASSOC'||managed.has(key(get(record,5))))continue;
    for(const [code,value] of D.fieldsOutsideAppData(record)){
     if([330,331,332].includes(code)&&omittedHandles.has(key(value)))
      throw Error('wblock-dxf-reference-outside-selection');
    }
   }
  }
  root.cadBlocks.validate(definitions,objects);
  return{objects,blockDefinitions:definitions,dimensionStyles,textStyles,layerDefinitions,archive,cadDrawingUnits:document.cadDrawingUnits,currentLayer:'0',dimassoc:document.dimassoc??2,ucs:null,isoplane:'off',insertionBase:clone(base),linetypeScale:document.linetypeScale??1,polylineWidth:document.polylineWidth??0};
 }
 root.cadBlockExport=Object.freeze({subset});
})();

/* DIMASSOC controls future creation only; explicit explosion uses the existing
 * native vector presentation, never a raster or screen-space tessellation. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},capability='cad.dimension.creation.v1',clone=o=>JSON.parse(JSON.stringify(o));
 function validate(value){if(!Number.isInteger(value)||value<0||value>2)throw Error('invalid-dimassoc');return value;}
 function mode(settings){return validate(settings?.cadDimassoc96??2);}
 function explode(o,uid){if(o?.type!=='cadDimension'||o.readonly)throw Error('select-dimensions');const picture=M.cadDimensionStyles.presentation(o),scene=picture?[picture]:M.cadDimensionStyles.scene(o,{force:true});if(!scene?.length)throw Error('invalid-dimension');const items=scene.flatMap(q=>M.cadBlocks.is(q)?M.cadBlocks.explode(q,uid):[clone(q)]);if(items.length>100000||items.some(q=>q.readonly||!['cadLine','cadArc','cadCircle','cadEllipse','cadPolyline','cadText','cadHatch','cadPoint'].includes(q.type)))throw Error('dimension-presentation-not-explodable');
  return items.map(o=>{const q=clone(o);q.id=uid(q.type);for(const k of ['blockOwnerId','association','dxf','dxfPresentation','dimText96'])delete q[k];if(q.type==='cadHatch'){delete q.sourceBoundaryIds;delete q.boundarySourceGroups95;delete q.boundaryFace120;}if(M.cadPolyline.is(q))q.vertices=q.vertices.map(v=>({...v,id:uid('cadVertex'),...(v.outgoing?{outgoing:{...v.outgoing,id:uid('cadEdge')}}:{})}));return q;});
 }
 function prepare(o,value){validate(value);const q=clone(o);if(value!==2)delete q.association;return q;}
 const overrideFields=new Map([[3,'format'],[40,'overallScale'],[41,'arrowSize'],[42,'extensionOffset'],[43,'baselineSpacing98'],
  [44,'extensionBeyond'],[50,'jogAngle98'],[73,'textOrientation'],[74,'textOrientation'],[77,'textPosition'],[140,'textHeight'],
  [142,'arrowSize'],[144,'lengthFactor'],[147,'textGap'],[176,'dimensionColor'],[177,'extensionColor'],[178,'textColor'],
  [271,'precision'],[340,'textStyle'],[342,'arrowBlock'],[343,'arrowBlock1'],[344,'arrowBlock2']]);
 function releasesDxfGroup(o,group,archive){
  if(o.type!=='cadDimension')return false;
  if(group[0][0]===102)return M.cadDimensionAssociation.nativeDxf.releasesGroup(o,group,archive);
  const overrides=o.styleOverrides;
  if(!overrides||group[0][1]!=='ACAD'||group[1]?.[0]!==1000||group[1][1]!=='DSTYLE'||
     group[2]?.[0]!==1002||group[2][1]!=='{'||group.at(-1)[0]!==1002||group.at(-1)[1]!=='}'||group.length<6||group.length%2)return false;
  const modeled=new Set([...overrideFields].filter(([,key])=>overrides[key]!=null).map(([code])=>code));
  for(const [value,codec] of [[overrides.primaryUnits100,M.cadPrimaryUnits],[overrides.notation96,M.cadDimensionNotation],
    [overrides.angular98,M.cadDimensionAngular],[overrides.fit98,M.cadDimensionFit]]){
   if(value)for(const [code] of codec.dxfPairs(value,{sparse:true}))modeled.add(code);
  }
  const seen=new Set();
  for(let i=3;i<group.length-1;i+=2){
   const [tag,variable]=group[i],code=Number(variable),valueTag=group[i+1][0];
   if(tag!==1070||seen.has(code)||!modeled.has(code)||![1000,1005,1040,1070].includes(valueTag))return false;
   seen.add(code);
  }
  return true;
 }
 M.cadDimensionCreation=Object.freeze({capability,validate,mode,prepare,explode,releasesDxfGroup});
})();

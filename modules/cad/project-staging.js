/* Validation only: preserves PPRJ/legacy/Plan meanings; no live-state mutation. */
(() => {
  'use strict';
  const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
  const supportedTypes=new Set(['cadEllipse','cadDxfRecord','cadPoint','cadInsert','cadXline','cadRay','cadLine','cadCircle','cadArc','cadText','cadPolyline','cadDimension','cadHatch','cadLeader','line','wall','door','window','dimension','space','stair','component']);
  function validate(raw){
    const bad=why=>{throw new Error('invalid-project:'+why);};
    if(raw?.format!=='PieniPlan'||!raw.drawing||typeof raw.drawing!=='object'||Array.isArray(raw.drawing))bad('drawing');
    if(raw.schemaVersion!=null&&(!Number.isInteger(raw.schemaVersion)||raw.schemaVersion<1||raw.schemaVersion>9||raw.schemaVersion>=8&&raw.drawing?.drawingModel?.version!==2||raw.schemaVersion===9&&!raw.drawing?.drawingModel?.backgrounds))bad('unsupported-schema');
    const caps=raw.requiredCapabilities??[],allowedCaps=new Set(['plan.landing.v1','plan.spatial.v1','plan.stair.label-size.v1','plan.stair.direction.v1','plan.history.application.v1','plan.door.face.v1','plan.door.shutter.v1','cad.stroke.defaults.v1','plan.backgrounds.v1','plan.versions.v1','cad.dimension.current-sizes.v1','cad.dimension.current-notation.v1','cad.dimension.current-overrides.v1','cad.dimension.primary-units.v1','cad.color-source.v1','cad.layerFilter.appearance.v1','cad.dimension.radial-options.v1','cad.dimension.radial-direction.v1','cad.dimension.linear-options.v1','cad.dimension.arc-reference.v1',root.cadArcLength?.ellipseReferenceCapability,'cad.dimension.angular-placement.v1','cad.dimension.angular-format.v1','sheet.plot-transparency.v1','cad.transparency.defaults.v1','cad.dimension.jogged.v1','cad.transparency.v1','cad.dimension.chain-settings.v1','cad.dimension.fit.v1','cad.dimension.notation.v1','cad.dimension.arclength.v1','cad.dimension.ordinate.v1','cad.dimension.partial.v1','cad.dimension.creation.v1',root.cadDimensionReferences?.capability,'cad.dimension.text.v1','cad.ucs.v1','cad.hatch.groups.v1','cad.block.units.v1','cad.hatch.definition.v1','cad.polyline.knots.v1','plan.components.v2','plan.door.mechanism.v1','cad.layer.freeze.v1','cad.hatch.pattern.v1','cad.layerFilter.tree.v1','cad.stroke.v1','cad.polyline.closed2.v1',root.planDrawings?.capability,root.planNature?.capability,root.cadPolyline?.capability,root.cadPolylineFit?.capability,root.cadHatchCurves?.capability,root.cadHatchCurves?.multiSplineCapability,root.cadDimensionAssociation?.capability,root.cadPolylineWidth?.capability,root.cadEllipse?.capability,root.cadTextStyles?.capability,root.cadTextStyles?.faceCapability,root.cadTextStyles?.overrideCapability,root.cadTextStyles?.paperTextCapability,root.cadDimensionStyles?.sheetScaleCapability,root.cadPlotAnnotationScales?.capability,'cad.annotation.v1','cad.annotation.v2','reference.pdf.v1','cad.block.v1','cad.construction.v1','cad.dxf.roundtrip.v1','cad.dimstyle.v1','sheet.architectural.v1','building.structure.v1','plan.recognition.review.v1','plan.architecture.v1'].filter(Boolean));
    if (root.planVersionPackage) allowedCaps.add(root.planVersionPackage.subsetCapability);
    if (raw.drawing.drawingModel?.exchangeSubset && !caps.includes(root.planVersionPackage?.subsetCapability)) bad('exchange-subset-capability');
    if(root.cadUnits?.drawingUnitsCapability)allowedCaps.add(root.cadUnits.drawingUnitsCapability);
    if(root.cadUnits?.angleFrameCapability)allowedCaps.add(root.cadUnits.angleFrameCapability);
    if(root.cadUnits?.angleUnitsCapability)allowedCaps.add(root.cadUnits.angleUnitsCapability);
    if(root.cadUnits?.anglePrecisionCapability)allowedCaps.add(root.cadUnits.anglePrecisionCapability);
    if(root.cadUnits?.lengthPrecisionCapability)allowedCaps.add(root.cadUnits.lengthPrecisionCapability);
    if(root.rasterRecognition?.capability)allowedCaps.add(root.rasterRecognition.capability);
    if(root.cadHatchBoundaries?.partialCapability)allowedCaps.add(root.cadHatchBoundaries.partialCapability);
    if(root.cadTransformOperations?.arrayCapability)allowedCaps.add(root.cadTransformOperations.arrayCapability);
    if(root.cadTransformOperations?.arrayReplacementCapability)allowedCaps.add(root.cadTransformOperations.arrayReplacementCapability);
    if(root.cadDimensionAssociation?.nativeDxf)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.capability);
    if(root.cadDimensionAssociation?.nativeDxf?.blockCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.blockCapability);
    if(root.cadDimensionAssociation?.nativeDxf?.nearestCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.nearestCapability);
    if(root.cadDimensionAssociation?.nativeDxf?.radialCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.radialCapability);
    if(root.cadDimensionAssociation?.nativeDxf?.arcCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.arcCapability);
    if(root.cadDimensionAssociation?.nativeDxf?.angularCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.angularCapability);
    if(root.cadDimensionAssociation?.nativeDxf?.subedgeCapability)allowedCaps.add(root.cadDimensionAssociation.nativeDxf.subedgeCapability);
    if(root.cadDimensionAssociation?.pointCapability)allowedCaps.add(root.cadDimensionAssociation.pointCapability);
    if(root.cadDimensionOblique)allowedCaps.add(root.cadDimensionOblique.capability);
    if(root.cadLeaderAnnotation){allowedCaps.add(root.cadLeaderAnnotation.capability);allowedCaps.add(root.cadLeaderAnnotation.blockCapability);allowedCaps.add(root.cadLeaderAnnotation.arrowCapability);}
    if(!Array.isArray(caps)||caps.some(c=>!allowedCaps.has(c)))bad('unsupported-capability');
    const d=raw.drawing;
    if(root.planArchitecture?.required(d)||caps.includes('plan.architecture.v1')){
      if(!root.planArchitecture||!caps.includes(root.planArchitecture.capability))bad('architecture-capability');
      root.planArchitecture.validate(d);
    }
    if(Object.hasOwn(d.toolSettings||{},'cadDrawingUnits')){
      if(!root.cadUnits||!caps.includes(root.cadUnits.drawingUnitsCapability))bad('drawing-units-capability-required');
      if(!root.cadBlocks.unitCode(d.toolSettings.cadDrawingUnits))bad('drawing-units-value');
    }
    for(const [key,validate] of [['cadAngleBase','isAngleBase'],['cadAngleDirection','isAngleDirection']]){
      if(!Object.hasOwn(d.toolSettings||{},key))continue;
      if(!root.cadUnits||!caps.includes(root.cadUnits.angleFrameCapability))bad('angle-frame-capability-required');
      if(!root.cadUnits[validate](d.toolSettings[key]))bad('angle-frame-value');
    }
    if(Object.hasOwn(d.toolSettings||{},'cadAngleUnits')){
      if(!root.cadUnits||!caps.includes(root.cadUnits.angleUnitsCapability))bad('angle-format-capability-required');
      if(!root.cadUnits.isAngleUnits(d.toolSettings.cadAngleUnits))bad('angle-format-value');
    }
    if(Object.hasOwn(d.toolSettings||{},'cadAnglePrecision')){
      if(!root.cadUnits||!caps.includes(root.cadUnits.anglePrecisionCapability))bad('angle-precision-capability-required');
      if(!root.cadUnits.isAnglePrecision(d.toolSettings.cadAnglePrecision))bad('angle-precision-value');
    }
    if(Object.hasOwn(d.toolSettings||{},'cadLengthPrecision')){
      if(!root.cadUnits||!caps.includes(root.cadUnits.lengthPrecisionCapability))bad('length-precision-capability-required');
      if(!root.cadUnits.isLengthPrecision(d.toolSettings.cadLengthPrecision))bad('length-precision-value');
    }
    root.cadTransparency?.validateDocument(d,caps);if(Object.hasOwn(d.toolSettings||{},'cadCeltscale102')){if(!caps.includes('cad.stroke.defaults.v1')||!root.cadStroke)bad('current-stroke-capability-required');if(!root.cadStroke.positive(d.toolSettings.cadCeltscale102))bad('current-stroke-value');}if(d.toolSettings?.cadDimassoc96!=null){if(!caps.includes('cad.dimension.creation.v1'))bad('dimassoc-capability-required');if(!Number.isInteger(d.toolSettings.cadDimassoc96)||d.toolSettings.cadDimassoc96<0||d.toolSettings.cadDimassoc96>2)bad('dimassoc-setting');}if(d.toolSettings?.cadIsodraft96!=null&&!['left','top','right'].includes(d.toolSettings.cadIsodraft96))bad('isoplane-setting');if(d.toolSettings?.cadUcs96!=null){if(!caps.includes('cad.ucs.v1')||!root.cadUcs)bad('ucs-capability-required');try{root.cadUcs.validate(d.toolSettings.cadUcs96);}catch{bad('ucs-profile');}}if(d.toolSettings?.cadPlinewid95!=null&&(!Number.isFinite(d.toolSettings.cadPlinewid95)||d.toolSettings.cadPlinewid95<0||d.toolSettings.cadPlinewid95>1e7))bad('plinewid-setting');if(root.cadPolylineFit?.requiresKnots([...(d.objects||[]),...(d.blockDefinitions||[]).flatMap(b=>b.objects||[])])&&!caps.includes('cad.polyline.knots.v1'))bad('polyline-knots-capability-required');if(((d.cadLayerDefinitions||[]).some(l=>l.frozen===true)||(d.toolSettings?.cadLayerFilters92||[]).some(f=>(f.rows||[]).some(r=>r.frozen!=null)))&&!caps.includes('cad.layer.freeze.v1'))bad('layer-freeze-capability');for(const l of d.cadLayerDefinitions||[])if(l.frozen!=null&&typeof l.frozen!=='boolean')bad('layer-freeze-value');if(d.toolSettings?.cadLayerFilters92){if(root.cadPropertyWorkflows?.requiresFilterAppearance(d.toolSettings.cadLayerFilters92)&&!caps.includes('cad.layerFilter.appearance.v1'))bad('layer-filter-appearance-capability');root.cadPropertyWorkflows?.validateFilters(d.toolSettings.cadLayerFilters92);if(d.toolSettings.cadLayerFilters92.some(f=>f.parentId)&&!caps.includes('cad.layerFilter.tree.v1'))bad('layer-filter-tree-capability');}if(d.toolSettings?.cadLinetypeScale93!=null&&(!root.cadStroke?.positive(d.toolSettings.cadLinetypeScale93)||!caps.includes('cad.stroke.v1')))bad('stroke-scale-capability');if(d.toolSettings?.cadPlinegen93!=null&&![0,1].includes(d.toolSettings.cadPlinegen93))bad('plinegen-setting');root.planNature?.validateStyles(d.toolSettings?.planObjectStyles);if(Object.keys(d.toolSettings?.planObjectStyles||{}).length&&!caps.includes(root.planNature?.capability))bad('plan-style-capability');const vertexIds=new Set(),edgeIds=new Set(),annotationV2=(raw.schemaVersion??1)>=7&&caps.includes('cad.annotation.v2');
    for(const key of ['objects','references','drawingRegions','floors','sheets','cadLayerDefinitions','cadLayerVisibility','cadRegionLayerVisibility','planLayerVisibility','recognitionHistory','blockDefinitions','dimensionStyles','textStyles'])if(d[key]!=null&&!Array.isArray(d[key]))bad(key);
    if(d.drawingModel?.version===2){if(Object.hasOwn(d.drawingModel,'applicationHistory102')&&!caps.includes('plan.history.application.v1'))bad('application-history-capability');if(![8,9].includes(raw.schemaVersion)||!caps.includes('plan.versions.v1')||!root.planVersions)bad('plan-versions-capability');root.planVersions.validate({buildings:d.buildings||[],floors:d.floors||[],objects:d.objects||[],references:d.references||[],drawingModel:d.drawingModel});if(d.drawingModel.backgrounds&&(raw.schemaVersion!==9||!caps.includes('plan.backgrounds.v1')||!root.planBackgrounds))bad('background-capability');}else if(d.drawingModel!=null){if(!caps.includes(root.planDrawings?.capability)||!root.planDrawings)bad('drawing-model-capability');root.planDrawings.validate({buildings:d.buildings||[],floors:d.floors||[],objects:d.objects||[],drawingModel:d.drawingModel});}else if((d.floors||[]).some(f=>f.baseDrawingId))bad('drawing-model-required');
    for(const o of d.objects||[])if(Object.hasOwn(o,'label106')){if(!caps.includes('plan.stair.label-size.v1')||!root.planStair)bad('stair-label-capability');root.planStair.validate(o);}
    for(const o of d.objects||[])if(Object.hasOwn(o,'direction102')){if(!caps.includes('plan.stair.direction.v1')||!root.planStair)bad('stair-direction-capability');root.planStair.validate(o);}
    for(const o of d.objects||[])if(Object.hasOwn(o,'slideFace')&&(!caps.includes('plan.door.face.v1')||o.type!=='door'||!['slidingSingle','slidingDouble','bypass'].includes(o.doorType)||![1,-1].includes(o.slideFace)))bad('invalid-door-face');
    for(const o of d.objects||[])if(o.type==='door'&&o.doorType==='shutter'){if(!caps.includes('plan.door.shutter.v1'))bad('shutter-capability-required');if(o.fireProtection!=null&&o.fireProtection!=='fireShutter')bad('shutter-fire-performance');}
    for(const o of d.objects||[])if(Object.hasOwn(o,'recognitionReference110')){if(!root.rasterRecognition||!caps.includes(root.rasterRecognition.capability))bad('reference-recognition-capability');root.rasterRecognition.validateOwner(o);}
    for(const h of d.recognitionHistory||[])if(h.referenceScan110){if(!root.rasterRecognition||!caps.includes(root.rasterRecognition.capability))bad('reference-recognition-history-capability');root.rasterRecognition.validateProfile(h.referenceScan110);}
    for(const o of d.objects||[])if(o.recognitionExactBaseline!=null&&(!(caps.includes('plan.recognition.review.v1')||o.recognitionReference110&&caps.includes('plan.recognition.reference.v1'))||typeof o.recognitionExactBaseline!=='string'||o.recognitionExactBaseline.length>100000))bad('recognition-review-capability');
    for(const o of d.objects||[])if(o&&Object.hasOwn(o,'colorSource100')){if(!caps.includes('cad.color-source.v1')||!root.cadNativeColor)bad('native-color-capability-required');root.cadNativeColor.validateOwner(o);}
    const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
    for(const key of ['objects','references','drawingRegions','floors','sheets']){
      const ids=new Set();for(const o of d[key]||[]){if(!o||typeof o!=='object'||Array.isArray(o))bad(key+'-record');if(o.id){if(ids.has(o.id))bad('duplicate-'+key+'-id');ids.add(o.id);}}
    }
    if(d.buildings!=null&&!Array.isArray(d.buildings))bad('buildings');for(const b of d.buildings||[])if(b.structuralReferences!=null){if(b.structuralReferences?.length&&!caps.includes('building.structure.v1'))bad('structure-capability-required');try{root.structuralAlignment.validateReferences(b.structuralReferences);for(const r of b.structuralReferences)for(const binding of r.bindings){const floor=(d.floors||[]).find(f=>f.id===binding.floorId);if(floor&&floor.buildingId!==b.id)bad('common-reference-building');}}catch{bad('common-structure-reference');}}
    if((d.floors||[]).some(f=>Object.hasOwn(f,'spatial'))||(d.objects||[]).some(o=>Object.hasOwn(o,'stairLink')||Object.hasOwn(o,'architecturalRole'))||caps.includes('plan.spatial.v1')){
      if(!root.planSpatial)bad('missing-spatial-module');root.planSpatial.validate(d,caps);
    }
    for(const f of d.floors||[])if(f.viewAlignment!=null&&(!root.floorAlignment?.valid(f.viewAlignment)||f.viewAlignment.referenceFloorId&&!((d.floors||[]).some(r=>r.id===f.viewAlignment.referenceFloorId&&r.id!==f.id&&r.buildingId===f.buildingId))))bad('floor-view-alignment');
    for(const sheet of d.sheets||[]){if(Object.hasOwn(sheet,'plotTransparency98')){if(!caps.includes('sheet.plot-transparency.v1'))bad('plot-transparency-capability-required');if(typeof sheet.plotTransparency98!=='boolean')bad('plot-transparency');}if(sheet.titleBlock||sheet.drawingNumber!=null||sheet.revision!=null){if(!caps.includes('sheet.architectural.v1'))bad('sheet-capability-required');root.architecturalSheet.validate(sheet,d.blockDefinitions||[]);}if(sheet.range!=null){try{if(!root.sheetLayout)bad('sheet-layout-unavailable');root.sheetLayout.layout(sheet.range,sheet);}catch{bad('sheet-layout');}}}
    if(d.textStyles?.length){if(!caps.includes(root.cadTextStyles?.capability))bad('text-style-capability-required');root.cadTextStyles.validate(d.textStyles);if(root.cadTextStyles.facesRequired(d.textStyles)&&!caps.includes(root.cadTextStyles.faceCapability))bad('text-face-capability-required');}
    if(Object.hasOwn(d.toolSettings||{},'cadTransparencyDefaults98')){if(!caps.includes('cad.transparency.defaults.v1'))bad('creation-appearance-capability-required');root.cadCreationAppearance.validate(d.toolSettings.cadTransparencyDefaults98);}
    const definitions=d.blockDefinitions||[],styles=d.dimensionStyles||[];if(d.toolSettings?.cadDimensionOverrides100!=null){if(!caps.includes('cad.dimension.current-overrides.v1')||!root.cadDimensionCurrent)bad('current-dimension-capability-required');if(root.cadDimensionCurrent.sizeRequired(d.toolSettings.cadDimensionOverrides100)&&!caps.includes(root.cadDimensionCurrent.sizeCapability))bad('current-dimension-size-capability-required');if(root.cadDimensionCurrent.notationRequired(d.toolSettings.cadDimensionOverrides100)&&!caps.includes(root.cadDimensionCurrent.notationCapability))bad('current-dimension-notation-capability-required');root.cadDimensionCurrent.validate(d.toolSettings.cadDimensionOverrides100,styles,d.toolSettings.dimensionStyleName);}root.cadPrimaryUnits?.validateDocument([...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])],styles,caps);const angularOwners98=[...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])];if(root.cadDimensionOblique?.required(angularOwners98)){if(!caps.includes(root.cadDimensionOblique.capability))bad('dimension-oblique-capability-required');for(const o of angularOwners98)if(Object.hasOwn(o,'oblique104')){root.cadDimensionOblique.validateOwner(o);const g=root.cadAnnotation2.geometry(o);if(!g||!g.segments?.length||g.segments.some(e=>![e.a?.x,e.a?.y,e.b?.x,e.b?.y].every(Number.isFinite)))bad('dimension-oblique-geometry');}}if(root.cadRadialPlacement?.directionRequired(angularOwners98)){if(!caps.includes(root.cadRadialPlacement.directionCapability))bad('radial-direction-capability-required');for(const o of angularOwners98)if(Object.hasOwn(o,'radialDirection105'))root.cadRadialPlacement.validateDirection(o);}if(root.cadRadialPlacement?.required(angularOwners98)&&!caps.includes('cad.dimension.radial-options.v1'))bad('radial-options-capability-required');for(const o of angularOwners98)if(Object.hasOwn(o,'radialOptions99')){if(!root.cadRadialPlacement)bad('radial-options-codec-required');root.cadRadialPlacement.validateOwner(o);}if(angularOwners98.some(o=>Object.hasOwn(o,'linearOptions99'))){if(!caps.includes('cad.dimension.linear-options.v1')||!root.cadLinearPlacement)bad('linear-options-capability-required');for(const o of angularOwners98)if(Object.hasOwn(o,'linearOptions99'))root.cadLinearPlacement.validateOwner(o);}if(root.cadArcLength?.referenceRequired(angularOwners98)&&!caps.includes('cad.dimension.arc-reference.v1'))bad('arc-reference-capability-required');if(root.cadArcLength?.ellipseReferenceRequired(d.objects||[],definitions)&&!caps.includes(root.cadArcLength.ellipseReferenceCapability))bad('circular-ellipse-reference-capability-required');if(angularOwners98.some(o=>Object.hasOwn(o,'angularPlacement98'))){if(!caps.includes('cad.dimension.angular-placement.v1')||!root.cadAngularPlacement)bad('angular-placement-capability-required');for(const o of angularOwners98)if(Object.hasOwn(o,'angularPlacement98'))root.cadAngularPlacement.validateOwner(o);}if(root.cadDimensionAngular?.required([...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])],styles)&&!caps.includes('cad.dimension.angular-format.v1'))bad('angular-format-capability-required');for(const o of [...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])])if(o.styleOverrides?.angular98)root.cadDimensionAngular.validate(o.styleOverrides.angular98);if(root.cadJoggedRadius?.required([...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])],styles)&&!caps.includes('cad.dimension.jogged.v1'))bad('jogged-dimension-capability-required');for(const o of [...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])])if(o.styleOverrides?.jogAngle98!=null)root.cadJoggedRadius.validateAngle(o.styleOverrides.jogAngle98);if(root.cadDimensionChains?.required([...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])],styles,d.toolSettings||{})&&!caps.includes('cad.dimension.chain-settings.v1'))bad('dimension-chain-settings-capability-required');if(d.toolSettings?.cadDimdli98!=null)root.cadDimensionChains.validateSpacing(d.toolSettings.cadDimdli98);for(const o of [...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])])if(o.styleOverrides?.baselineSpacing98!=null)root.cadDimensionChains.validateSpacing(o.styleOverrides.baselineSpacing98);if(root.cadDimensionFit?.required([...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])],styles)&&!caps.includes('cad.dimension.fit.v1'))bad('dimension-fit-capability-required');for(const o of [...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])])if(o.styleOverrides?.fit98)root.cadDimensionFit.validate(o.styleOverrides.fit98);if(root.cadDimensionNotation?.required(d.objects||[],styles)&&!caps.includes('cad.dimension.notation.v1'))bad('dimension-notation-capability-required');for(const o of d.objects||[])if(o.styleOverrides?.notation96)root.cadDimensionNotation.validate(o.styleOverrides.notation96);
    for(const o of [...(d.objects||[]),...definitions.flatMap(b=>b.objects||[])])if(o.dxf?.leaderAnnotation107!=null){if(!root.cadLeaderAnnotation||!caps.includes(root.cadLeaderAnnotation.capability))bad('leader-annotation-capability-required');if(o.dxf.leaderAnnotation107.version===2&&!caps.includes(root.cadLeaderAnnotation.blockCapability))bad('leader-block-caption-capability-required');root.cadLeaderAnnotation.validate(o);}
    for(const o of angularOwners98)if(Object.hasOwn(o,'leaderArrow')){if(!root.cadLeaderAnnotation||!caps.includes(root.cadLeaderAnnotation.arrowCapability))bad('leader-arrow-capability-required');root.cadLeaderAnnotation.validateArrow(o);}
    for(const o of angularOwners98)if(Object.hasOwn(o,'paperTextHeight120')||Object.hasOwn(o.dxf||{},'paperText120')){if(!root.cadTextStyles||!caps.includes(root.cadTextStyles.paperTextCapability))bad('paper-text-capability-required');root.cadTextStyles.validatePaperText(o);}
    for(const o of angularOwners98)if(Object.hasOwn(o,'paperDimensionScale120')||Object.hasOwn(o.dxf||{},'sheetScale120')){if(!root.cadDimensionStyles||!caps.includes(root.cadDimensionStyles.sheetScaleCapability))bad('dimension-sheet-scale-capability-required');root.cadDimensionStyles.validateSheetScale(o);}
    for(const o of angularOwners98)if(Object.hasOwn(o,'paperVisibilityScales120')||Object.hasOwn(o.dxf||{},'paperVisibility120')){
      if(!root.cadPlotAnnotationScales||!caps.includes(root.cadPlotAnnotationScales.capability))bad('annotation-plot-scales-capability-required');
      root.cadPlotAnnotationScales.validate(o);
    }
    if(definitions.some(q=>q.insertionUnits95)&&!caps.includes('cad.block.units.v1'))bad('block-units-capability-required');
    if(styles.length){if(!caps.includes('cad.dimstyle.v1'))bad('dimstyle-capability-required');root.cadDimensionStyles.validate(styles);}
    if(d.dxfArchive!=null){if(!caps.includes('cad.dxf.roundtrip.v1')||typeof d.dxfArchive!=='object'||!Array.isArray(d.dxfArchive.sections)||!Number.isFinite(d.dxfArchive.unitFactor)||d.dxfArchive.unitFactor<=0)bad('dxf-archive');
      if(Object.hasOwn(d.dxfArchive,'dimensionAssociations104')){const N=root.cadDimensionAssociation?.nativeDxf;if(!N||!caps.includes(N.capability))bad('native-dimension-capability-required');N.validateProvenance(d.dxfArchive.dimensionAssociations104,root.architecturalDxf.records(d.dxfArchive.sections.find(s=>s.name==='OBJECTS')?.pairs||[]));}
    }
    if(root.cadDimensionAssociation?.pointSourcesRequired([...(d.objects||[]),...definitions.flatMap(b=>b.objects)],d.dxfArchive)&&!caps.includes(root.cadDimensionAssociation.pointCapability))bad('dimension-point-source-capability-required');
    const nativeDimension=root.cadDimensionAssociation?.nativeDxf;
    if(nativeDimension?.blockSourcesRequired(definitions,d.dxfArchive)&&!caps.includes(nativeDimension.blockCapability))bad('native-block-dimension-capability-required');
    if(d.dxfArchive?.dimensionAssociations104?.nearestSources&&!caps.includes(root.cadDimensionAssociation.nativeDxf.nearestCapability))bad('native-dimension-nearest-capability-required');
    if(d.dxfArchive?.dimensionAssociations104?.radialSources&&!caps.includes(root.cadDimensionAssociation.nativeDxf.radialCapability))bad('native-dimension-radial-capability-required');
    if(d.dxfArchive?.dimensionAssociations104?.arcSources&&!caps.includes(root.cadDimensionAssociation.nativeDxf.arcCapability))bad('native-dimension-arc-capability-required');
    if(d.dxfArchive?.dimensionAssociations104?.angularSources&&!caps.includes(root.cadDimensionAssociation.nativeDxf.angularCapability))bad('native-dimension-angular-capability-required');
    if(d.dxfArchive?.dimensionAssociations104?.subedgeSources&&!caps.includes(root.cadDimensionAssociation.nativeDxf.subedgeCapability))bad('native-dimension-subedge-capability-required');

    if(!raw.__blockMembers&&(definitions.length||(d.objects||[]).some(o=>o.type==='cadInsert'))){if(!caps.includes('cad.block.v1'))bad('block-capability-required');root.cadBlocks.validate(definitions,d.objects||[]);}
    if(!raw.__blockMembers)for(const definition of definitions)validate({...raw,schemaVersion:raw.schemaVersion>=8?7:raw.schemaVersion,drawing:{objects:definition.objects,blockDefinitions:definitions,dimensionStyles:styles},__blockMembers:true});
    const arrayGroups=new Map();
    for(const o of d.objects||[]){
      if(Object.hasOwn(o,'array104')){
        const T=root.cadTransformOperations;
        if(!T?.arrayCapability||!caps.includes(T.arrayCapability)||raw.__blockMembers)bad('array-capability-required');
        const member=T.validateArrayMember(o),recipe=JSON.stringify(member.recipe),slot=member.slot+'\u0000'+member.sourceId;
        if((member.replacement||member.recipe.sources)&&!caps.includes(T.arrayReplacementCapability))bad('array-replacement-capability-required');
        if(!arrayGroups.has(member.id))arrayGroups.set(member.id,{recipe,slots:new Set(),matrices:new Map()});
        const group=arrayGroups.get(member.id);
        const matrix=JSON.stringify(member.matrix),known=group.matrices.get(member.slot);
        if(group.recipe!==recipe||group.slots.has(slot)||group.slots.size>=T.arrayLimit||known&&known!==matrix)bad('array-membership-conflict');
        group.slots.add(slot);
        group.matrices.set(member.slot,matrix);
      }
      if(o.doorModel93){if(!caps.includes('plan.door.mechanism.v1')||!root.doorMechanisms)bad('door-mechanism-capability');root.doorMechanisms.validate(o);if(!Number.isFinite(o.width)||o.width<=0||!Number.isFinite(o.t)||o.t<0||o.t>1||typeof o.wallId!=='string')bad('door-mechanism-placement');const wall=(d.objects||[]).find(w=>w.id===o.wallId);if(wall&&(wall.geometry==='arc'||wall.center||!wall.a||!wall.b||o.width>Math.hypot(wall.b.x-wall.a.x,wall.b.y-wall.a.y)))bad('door-mechanism-host');}
      if(['folding','pocketDouble','bypass'].includes(o.doorType)&&!o.doorModel93)bad('door-mechanism-required');
      if(o.assetVersion===2&&!o.componentDefinition)bad('component-definition-required');
      if(o.componentDefinition){if(!caps.includes('plan.components.v2')||!root.componentLibrary||o.type!=='component'||o.assetId!==o.componentDefinition.id||o.assetVersion!==2)bad('component-definition-capability');root.componentLibrary.validateDefinition(o.componentDefinition);}
      if((o.boundarySourceGroups95||o.boundaryCurves?.some(q=>q.type==='cadBoundaryLoop'))&&!caps.includes('cad.hatch.groups.v1'))bad('hatch-groups-capability-required');
      if(Object.hasOwn(o,'boundaryFace120')){
        if(o.type!=='cadHatch'||!caps.includes(root.cadHatchBoundaries?.partialCapability))bad('hatch-face-capability-required');
        if(!root.cadHatchCurves.is(o))bad('invalid-hatch-face-references');
      }
      if(o.hatchDefinition94!=null){if(o.type!=='cadHatch'||!caps.includes('cad.hatch.definition.v1'))bad('hatch-definition-capability');root.cadHatchPatterns.sourcePairs(o);}
      if(o.patternSource93!=null){if(o.patternSource93==='dxf'&&!caps.includes('cad.hatch.pattern.v1'))bad('hatch-pattern-capability');if(!root.cadHatchPatterns)bad('hatch-pattern-engine');root.cadHatchPatterns.validate(o,{budget:false});}
      if(Object.hasOwn(o,'linetypeScale')||Object.hasOwn(o,'linetypeGeneration')){if(!caps.includes('cad.stroke.v1')||!root.cadStroke)bad('stroke-capability-required');root.cadStroke.validate(o);}
      if(o.planGeometry||o.planNature){if(!caps.includes(root.planNature?.capability)||!root.planNature)bad('plan-nature-capability');root.planNature.validateObject(o);}
      if(raw.__blockMembers&&(!o.type.startsWith('cad')||o.planRole||o.floorId))bad('non-cad-block-member');
      if(o.type==='cadEllipse'){if(!caps.includes(root.cadEllipse?.capability))bad('ellipse-capability-required');root.cadEllipse.validate(o);}
      if(o.type==='cadPoint'&&(!caps.includes('cad.dxf.roundtrip.v1')||!point(o.point)))bad('cad-point');
      if(o.type==='cadDxfRecord'){if(!caps.includes('cad.dxf.roundtrip.v1')||o.readonly!==true||typeof o.recordType!=='string'||!Array.isArray(o.rawGroups)||!o.rawGroups.length||!o.rawGroups.every(p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<=1071&&typeof p[1]==='string')||!Array.isArray(o.preview))bad('preserved-dxf-record');for(const q of o.preview)if(!q.type?.startsWith('cad')||q.type==='cadInsert'||q.type==='cadDxfRecord')bad('preserved-preview-type');validate({...raw,drawing:{objects:o.preview,dimensionStyles:styles},__blockMembers:true});}
      if(o.type==='cadInsert'&&!root.cadBlocks.matrixValid(o.matrix))bad('block-transform');
      if(['cadXline','cadRay'].includes(o.type)&&(!caps.includes('cad.construction.v1')||!point(o.a)||!point(o.b)||Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y)<1e-9||o.mode!==(o.type==='cadXline'?'line':'ray')))bad('construction-line');
      if(!supportedTypes.has(o.type))bad('unsupported-object-type:'+String(o.type));
      if(o.type==='cadPolyline'){
        if((raw.schemaVersion??1)<5||!caps.includes(root.cadPolyline?.capability))bad('polyline-capability-required');
        root.cadPolyline.validate(o);if(o.closed&&o.vertices.length===2&&!caps.includes('cad.polyline.closed2.v1'))bad('closed2-capability-required');if(o.curveFit){if(o.curveFit.knots&&!caps.includes('cad.polyline.knots.v1'))bad('polyline-knots-capability-required');if(!caps.includes(root.cadPolylineFit?.capability))bad('polyline-fit-capability-required');root.cadPolyline.get(o);}if(o.vertices.some(v=>v.outgoing&&(Object.hasOwn(v.outgoing,'startWidth')||Object.hasOwn(v.outgoing,'endWidth')))&&!caps.includes(root.cadPolylineWidth?.capability))bad('polyline-width-capability-required');
        for(const v of o.vertices){if(vertexIds.has(v.id))bad('duplicate-vertex-id');vertexIds.add(v.id);if(v.outgoing){if(edgeIds.has(v.outgoing.id))bad('duplicate-edge-id');edgeIds.add(v.outgoing.id);}}
      }
      for(const key of ['constraints','attachments'])if(o[key]!=null&&(typeof o[key]!=='object'||Array.isArray(o[key])))bad(key);
      for(const k of ['a','b','center','point','p1','p2','seed','labelPoint','vertex','ray1','ray2','leaderAnchor'])if(o[k]!=null&&!point(o[k]))bad('point');
      if(o.polygon!=null&&(!Array.isArray(o.polygon)||!o.polygon.every(point)))bad('polygon');
      if(['cadLine','line','wall'].includes(o.type)&&(!point(o.a)||!point(o.b)))bad('line');
      if(['cadCircle','cadArc'].includes(o.type)&&(!point(o.center)||!Number.isFinite(o.radius)||o.radius<=0))bad('circle');
      if(o.type==='cadArc'&&(!Number.isFinite(o.startAngle)||!Number.isFinite(o.sweep)))bad('arc');
      if(o.type==='cadText'){if(o.textOverrides){if(!caps.includes(root.cadTextStyles?.overrideCapability))bad('text-override-capability-required');root.cadTextStyles.validateOverrides(o);}if(o.alignment!=null&&!['left','center','right'].includes(o.alignment))bad('text-alignment');if(!point(o.point)||typeof o.text!=='string')bad('text');if(o.width!=null&&(!Number.isFinite(o.width)||o.width<0))bad('text-width');if((o.mtext===true||o.text.includes('\n'))&&!annotationV2)bad('annotation-v2-capability-required');}
      if(o.association){if(o.association.version===2&&!caps.includes('cad.dimension.partial.v1'))bad('dimension-partial-capability-required');if(!caps.includes(root.cadDimensionAssociation?.capability))bad('dimension-association-capability-required');if(Object.values({...o.association.anchors,...o.association.lost}).some(a=>a?.kind==='geometry96')&&!caps.includes(root.cadDimensionReferences?.capability))bad('dimension-subedge-capability-required');root.cadDimensionAssociation.validate(o);}
      if(o.dimText96){if(!caps.includes('cad.dimension.text.v1')||!root.cadDimensionText)bad('dimension-text-capability-required');root.cadDimensionText.validate(o);}
      if(o.type==='cadDimension'){
        const kind=o.kind||'aligned';
        if(kind==='aligned'||kind==='linear'){if(kind==='linear'&&(!caps.includes('cad.dimstyle.v1')||!Number.isFinite(o.dimensionAngle)))bad('cad-linear-dimension');if(!point(o.p1)||!point(o.p2)||!Number.isFinite(o.offset))bad('cad-dimension');}
        else if(kind==='radius'||kind==='diameter'){if(!annotationV2)bad('annotation-v2-capability-required');if(!point(o.center)||!Number.isFinite(o.radius)||o.radius<=0||!point(o.labelPoint))bad('cad-radial-dimension');}
        else if(kind==='joggedRadius'){if(!caps.includes('cad.dimension.jogged.v1')||!root.cadJoggedRadius)bad('jogged-dimension-capability-required');root.cadJoggedRadius.validate(o);if(!root.cadJoggedRadius.geometry(o))bad('invalid-jogged-dimension');}
        else if(kind==='arcLength'){if(!caps.includes('cad.dimension.arclength.v1')||!root.cadArcLength)bad('arclength-capability-required');root.cadArcLength.validate(o);if(!root.cadArcLength.geometry(o))bad('invalid-arc-length-dimension');}
        else if(kind==='ordinate'){if(!caps.includes('cad.dimension.ordinate.v1')||!root.cadOrdinate)bad('ordinate-capability-required');root.cadOrdinate.validate(o);if(!root.cadOrdinate.geometry(o))bad('invalid-ordinate-dimension');}
        else if(kind==='angular'){if(!annotationV2)bad('annotation-v2-capability-required');if(!point(o.vertex)||!point(o.ray1)||!point(o.ray2)||!Number.isFinite(o.radius)||o.radius<=0)bad('cad-angular-dimension');}
        else bad('cad-dimension-kind');
        if(o.styleName!=null&&(!caps.includes('cad.dimstyle.v1')||typeof o.styleName!=='string'||!styles.some(d=>d.name.toUpperCase()===o.styleName.toUpperCase())))bad('dimension-style-reference');
        if(!Array.isArray(o.segments)||!o.segments.every(seg=>point(seg?.a)&&point(seg?.b)))bad('cad-dimension-segments');
      }
      if(o.type==='cadHatch'&&o.boundaryCurves){if(!caps.includes(root.cadHatchCurves?.capability))bad('hatch-curve-capability-required');if(root.cadHatchCurves.multipleSplines(o)&&!caps.includes(root.cadHatchCurves.multiSplineCapability))bad('hatch-multispline-capability-required');root.cadHatchCurves.validate(o);if(root.cadPolyline.requiresClosed2([o])&&!caps.includes('cad.polyline.closed2.v1'))bad('closed2-capability-required');}
      else if(o.type==='cadHatch'){if(o.hatchPatternTransform&&!root.cadBlocks.matrixValid(o.hatchPatternTransform))bad('hatch-pattern-transform');if(!Array.isArray(o.points)||o.points.length<3||!o.points.every(point))bad('cad-hatch');if(o.angle!=null&&!Number.isFinite(o.angle))bad('cad-hatch-angle');if(o.loops!=null&&(!Array.isArray(o.loops)||!o.loops.length||!o.loops.every(l=>Array.isArray(l)&&l.length>=3&&l.every(point))))bad('hatch-loops');}
      if(o.type==='cadLeader'){if(!annotationV2)bad('annotation-v2-capability-required');if(!Array.isArray(o.points)||o.points.length<2||!o.points.every(point)||typeof o.text!=='string')bad('cad-leader');if(o.height!=null&&(!Number.isFinite(o.height)||o.height<=0))bad('cad-leader-height');if(o.width!=null&&(!Number.isFinite(o.width)||o.width<0))bad('cad-leader-width');}
      if(o.type==='stair'&&o.upDirection!=null){if(![1,-1].includes(o.upDirection)||!Number.isInteger(o.treadCount)||o.treadCount<2||o.treadCount>256||!o.polygon||o.polygon.length!==4||!root.planStair?.frame(o))bad('stair-properties');}
      if(o.type==='component'){
        if(!point(o.point)||typeof o.assetId!=='string'||!o.assetId.trim())bad('component');
        for(const k of ['rotation','scaleX','scaleY'])if(o[k]!=null&&!Number.isFinite(o[k]))bad('component-transform');
      }
    }
    for(const r of d.references||[]){
      if(!['image','dxf','pdf','linkedCadRegion'].includes(r.type))bad('reference-type');
      if(r.origin!=null&&!point(r.origin))bad('reference-origin');
      if(r.scale!=null&&(!Number.isFinite(r.scale)||r.scale<=0))bad('reference-scale');
      if(r.clip!=null&&(!Number.isFinite(r.clip.minx)||!Number.isFinite(r.clip.miny)||!Number.isFinite(r.clip.maxx)||!Number.isFinite(r.clip.maxy)||r.clip.minx>=r.clip.maxx||r.clip.miny>=r.clip.maxy))bad('reference-clip');
      if(r.type==='dxf'&&r.entities!=null&&!Array.isArray(r.entities))bad('reference-entities');
      if(r.type==='pdf'){if((raw.schemaVersion??1)<7||!caps.includes('reference.pdf.v1'))bad('pdf-reference-capability-required');if(typeof r.dataUrl!=='string'||!r.dataUrl.startsWith('data:application/pdf'))bad('reference-pdf');if(!Number.isFinite(r.width)||r.width<=0||!Number.isFinite(r.height)||r.height<=0)bad('reference-pdf-size');}
    }
    for(const key of ['cadLayerVisibility','cadRegionLayerVisibility','planLayerVisibility'])for(const pair of d[key]||[])if(!Array.isArray(pair)||pair.length!==2)bad(key);
    if(d.camera&&(!Number.isFinite(d.camera.cx)||!Number.isFinite(d.camera.cy)||!Number.isFinite(d.camera.zoom)||d.camera.zoom<=0))bad('camera');
    return raw;
  }
  root.projectStaging=Object.freeze({validate});
})();

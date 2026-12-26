/* Plan PPKG2 authoring exchange. No FacilityManager operational data or claim of
 * an already compatible external consumer. Legacy PPKG1 has a separate codec. */
(() => {
  'use strict';
  const M = globalThis.PieniPlanModules = globalThis.PieniPlanModules || {}, clone = v => JSON.parse(JSON.stringify(v));
  const fail = code => { throw Error('plan-version-package:' + code); };
  const schema = 2, format = 'PieniPlanPlanPackage';
  const subsetCapability = 'plan.versions.subset.v1';
  const capabilities = ['plan.landing.v1','plan.spatial.v1','plan.architecture.v1', 'plan.recognition.review.v1', 'plan.recognition.reference.v1', 'plan.stair.label-size.v1', 'plan.stair.direction.v1', 'plan.history.application.v1', 'plan.door.face.v1','plan.door.shutter.v1', 'plan.versions.v1', 'plan.nature-style.v1', 'plan.components.v2', 'plan.door.mechanism.v1', 'cad.annotation.v2'];
  function revision(pkg) {
    return M.planDrawings.hash({
      packageId: pkg.packageId, buildings: pkg.buildings, drawingModel: pkg.drawingModel,
      planObjectStyles: pkg.planObjectStyles || {},
      ...(pkg.requiredCapabilities?.includes(subsetCapability) ? { scope: pkg.scope } : {})
    });
  }
  function includedDrawings(model, floors, requested) {
    const byId = new Map(model.versions.map(v => [v.drawingId, v]));
    const alignments = new Map(floors.map(f => [f.id, f.viewAlignment?.referenceFloorId]));
    const included = new Set(requested);
    for (const id of included) {
      const version = byId.get(id);
      if (!version) fail('scope-drawing');
      if (version.sourceDrawingId) included.add(version.sourceDrawingId);
      const reference = alignments.get(id);
      if (reference) included.add(reference);
    }
    return included;
  }
  function scopedModel(model, included, buildings) {
    const picked = clone({
      ...model, backgrounds: undefined, legacy: undefined,
      versions: model.versions.filter(v => included.has(v.drawingId)),
      records: Object.fromEntries(Object.entries(model.records).filter(([id]) => included.has(id))),
      lineage: model.lineage.filter(link => included.has(link.drawingId)),
      spaceRegistry: Object.fromEntries(Object.entries(model.spaceRegistry).flatMap(([id, entry]) => {
        const instances = Object.entries(entry.instances).filter(([, instance]) => included.has(instance.drawingId));
        return instances.length ? [[id, { ...entry, instances: Object.fromEntries(instances) }]] : [];
      })),
      ...(model.applicationHistory102 ? {
        applicationHistory102: model.applicationHistory102.filter(entry => included.has(entry.drawingId))
      } : {})
    });
    const levels = new Set(picked.versions.map(v => v.levelId));
    for(const b of buildings) for(const f of b.drawings) for(const o of f.objects) if(o.stairLink){
      levels.add(o.stairLink.fromLevelId);levels.add(o.stairLink.toLevelId);
    }
    for(const b of buildings)for(const f of b.drawings)for(const hole of f.spatial?.openings||[])levels.add(hole.toLevelId);
    picked.levels = picked.levels.filter(level => levels.has(level.id));
    return picked;
  }
  function resolveScope(state, { kind = 'full', buildingId, drawingId, drawingIds } = {}) {
    const ids = state.floors.filter(f => kind === 'full'
      || kind === 'building' && f.buildingId === buildingId
      || kind === 'drawing' && f.id === drawingId
      || kind === 'selected' && drawingIds?.includes(f.id)).map(f => f.id);
    if (!ids.length || kind === 'selected' && (new Set(drawingIds).size !== drawingIds.length || ids.length !== drawingIds.length)) fail('scope-selection');
    const isFull = kind === 'full' && !state.drawingModel.exchangeSubset;
    return {
      included: includedDrawings(state.drawingModel, state.floors, ids),
      scope: isFull ? { kind: 'full', completePackage: true, authoritativeDeletion: false } : {
        kind: 'partial', completePackage: false, authoritativeDeletion: false,
        selection: kind === 'full' ? 'selected' : kind, requestedDrawingIds: ids,
        ...(kind === 'building' ? { buildingId } : {})
      }
    };
  }
  function validateScope(pkg, floors) {
    const { scope, drawingModel, requiredCapabilities } = pkg;
    if (scope?.authoritativeDeletion !== false) fail('scope');
    const partial = scope.kind === 'partial';
    if (partial !== requiredCapabilities.includes(subsetCapability) || partial !== (drawingModel.exchangeSubset === true)) fail('scope-capability');
    if (!partial) {
      if (scope.kind !== 'full' || scope.completePackage !== true) fail('scope');
      return;
    }
    const { selection, requestedDrawingIds, buildingId } = scope;
    if (scope.completePackage !== false || !['building', 'drawing', 'selected'].includes(selection)
      || !Array.isArray(requestedDrawingIds) || !requestedDrawingIds.length || new Set(requestedDrawingIds).size !== requestedDrawingIds.length
      || selection === 'drawing' && requestedDrawingIds.length !== 1
      || Object.keys(scope).some(key => !['kind','completePackage','authoritativeDeletion','selection','requestedDrawingIds','buildingId'].includes(key))) fail('scope-selection');
    if (selection === 'building') {
      if (pkg.buildings.length !== 1 || pkg.buildings[0].id !== buildingId
        || pkg.buildings[0].drawings.length !== requestedDrawingIds.length) fail('scope-building');
    } else if (Object.hasOwn(scope, 'buildingId')) fail('scope-building');
    if (includedDrawings(drawingModel, floors, requestedDrawingIds).size !== drawingModel.versions.length) fail('scope-dependencies');
  }
  function toState(pkg) {
    const buildings = [], floors = [], objects = [];
    for (const b of pkg.buildings) {
      buildings.push({ id: b.id, name: b.name, order: b.order, ...(b.architecture?{architecture:clone(b.architecture)}:{}) });
      for (const f of b.drawings) { const { objects: owned, ...floor } = f; floors.push({ ...clone(floor), buildingId: b.id }); objects.push(...owned.map(o => ({ ...clone(o), floorId: f.id }))); }
    }
    return { projectId: pkg.packageId, buildings, floors, objects, drawingModel: clone(pkg.drawingModel), activeFloorId: pkg.activeDrawingId || floors.find(f => pkg.drawingModel.versions.find(v => v.drawingId === f.id)?.current)?.id || floors[0]?.id || null };
  }
  function validate(pkg) {
    if (pkg?.format !== format || pkg.schemaVersion !== schema || typeof pkg.packageId !== 'string' || !pkg.packageId || !Array.isArray(pkg.buildings) || !pkg.buildings.length) fail('format');
    if (Object.keys(pkg).some(k => !['format', 'fileType', 'schemaVersion', 'requiredCapabilities', 'packageId', 'packageRevision', 'createdAt', 'app', 'buildings', 'drawingModel', 'scope', 'omissions', 'planObjectStyles', 'activeDrawingId'].includes(k))) fail('field');
    if (!Array.isArray(pkg.requiredCapabilities) || !pkg.requiredCapabilities.includes('plan.versions.v1') || pkg.requiredCapabilities.some(c => c !== subsetCapability && !capabilities.includes(c))) fail('capability');
    if (Object.hasOwn(pkg.drawingModel || {}, 'applicationHistory102') && !pkg.requiredCapabilities.includes('plan.history.application.v1')) fail('application-history-capability');
    if (pkg.drawingModel?.version !== 2 || pkg.drawingModel.packageId !== pkg.packageId) fail('scope');
    for (const b of pkg.buildings) {
      if (!Array.isArray(b.drawings) || Object.keys(b).some(k => !['id', 'name', 'order', 'drawings', 'architecture'].includes(k))) fail('building');
      for (const f of b.drawings) {
        if (!Array.isArray(f.objects)) fail('objects');
        for (const o of f.objects) { if (!M.planPackageExchange.isPlan(o)) fail('non-plan-owner'); if(Object.hasOwn(o,'recognitionReference110')){if(!M.rasterRecognition||!pkg.requiredCapabilities.includes(M.rasterRecognition.capability))fail('reference-recognition-capability');M.rasterRecognition.validateOwner(o);} if (Object.hasOwn(o, 'label106')) { if (!pkg.requiredCapabilities.includes('plan.stair.label-size.v1') || !M.planStair) fail('stair-label-capability'); M.planStair.validate(o); } if (Object.hasOwn(o, 'direction102')) { if (!pkg.requiredCapabilities.includes('plan.stair.direction.v1') || !M.planStair) fail('stair-direction-capability'); M.planStair.validate(o); } if(Object.hasOwn(o,'slideFace')&&(!pkg.requiredCapabilities?.includes('plan.door.face.v1')||o.type!=='door'||!['slidingSingle','slidingDouble','bypass'].includes(o.doorType)||![1,-1].includes(o.slideFace)))fail('invalid-door-face');
          if (o.type === 'door' && o.doorType === 'shutter' && (!pkg.requiredCapabilities.includes('plan.door.shutter.v1') || o.fireProtection != null && o.fireProtection !== 'fireShutter')) fail('shutter-capability-required'); if (M.planDrawings.canonical(o) !== M.planDrawings.canonical(M.planDrawings.projectElement(o,{includeExactRecognition:pkg.requiredCapabilities.includes('plan.recognition.review.v1')}))) fail('non-authoring-object-field'); }
      }
    }
    if (typeof pkg.createdAt !== 'string' || !Number.isFinite(Date.parse(pkg.createdAt))) fail('timestamp');
    const state = toState(pkg);
    if(state.floors.some(f=>Object.hasOwn(f,'spatial'))||state.objects.some(o=>Object.hasOwn(o,'stairLink')||Object.hasOwn(o,'architecturalRole'))||pkg.requiredCapabilities.includes('plan.spatial.v1')){
      if(!M.planSpatial)fail('spatial-module');M.planSpatial.validate(state,pkg.requiredCapabilities);
    }
    if(M.planArchitecture?.required(state)||pkg.requiredCapabilities.includes('plan.architecture.v1')){
      if(!M.planArchitecture||!pkg.requiredCapabilities.includes(M.planArchitecture.capability))fail('architecture-capability');
      M.planArchitecture.validate(state);
    }
    M.planVersions.validate(state); if (!state.floors.some(f => f.id === state.activeFloorId)) fail('active-drawing');
    validateScope(pkg, state.floors);
    if (M.projectStaging) M.projectStaging.validate({ format: 'PieniPlan', schemaVersion: 8, requiredCapabilities: [...new Set([...pkg.requiredCapabilities, M.cadPolyline?.capability, M.cadPolylineWidth?.capability, M.cadPolylineFit?.capability].filter(Boolean))], drawing: { ...state, toolSettings: { planObjectStyles: pkg.planObjectStyles || {} } } });
    if (pkg.packageRevision !== revision(pkg)) fail('revision');
    return pkg;
  }
  function make(s, { app = {}, styles = {}, now = new Date().toISOString(), ...selection } = {}) {
    M.planVersions.validate(s);
    const { included, scope } = resolveScope(s, selection);
    const partial = scope.kind === 'partial';
    const buildings = s.buildings.filter(b => !partial || s.floors.some(f => f.buildingId === b.id && included.has(f.id))).map(b => ({ id: b.id, name: b.name, order: b.order || 0, ...(b.architecture?{architecture:clone(b.architecture)}:{}), drawings: s.floors.filter(f => f.buildingId === b.id && included.has(f.id)).map(f => ({
      id: f.id, name: f.name, order: f.order || 0, ...(f.architecture?{architecture:clone(f.architecture)}:{}),...(f.architectureBase?{architectureBase:clone(f.architectureBase)}:{}), ...(f.spatial?{spatial:clone(f.spatial)}:{}), ...(f.viewAlignment ? { viewAlignment: clone(f.viewAlignment) } : {}),
      objects: M.planVersions.objects(s, f.id).map(o => M.planDrawings.projectElement(o,{includeExactRecognition:true}))
    })) }));
    const drawingModel = partial ? scopedModel(s.drawingModel, included, buildings) : clone({ ...s.drawingModel, backgrounds: undefined });
    if (partial) drawingModel.exchangeSubset = true;
    // Original authoring reference/RAW archives remain in PPRJ. Public Plan
    // exchange contains the actual semantic geometry and version relationships.
    delete drawingModel.legacy;
    for (const v of drawingModel.versions) {
      const owned = buildings.flatMap(b => b.drawings).find(f => f.id === v.drawingId).objects;
      const state = { ...s, objects: [...s.objects.filter(o => o.floorId !== v.drawingId), ...owned] };
      // Opaque native data cannot silently be removed from a sealed content hash.
      if (M.planVersions.content(state, v) !== s.drawingModel.records[v.drawingId].fingerprint) fail('opaque-plan-owner-requires-project');
    }
    const selectedObjects = partial ? s.objects.filter(o => included.has(o.floorId)) : s.objects;
    const requiredCapabilities = [...(M.planSpatial?.hasLanding(selectedObjects)?['plan.landing.v1']:[]),'plan.versions.v1', ...(buildings.some(b=>b.drawings.some(f=>f.spatial||f.objects.some(o=>o.stairLink||o.architecturalRole)))?['plan.spatial.v1']:[]), ...(partial ? [subsetCapability] : []),
      ...(M.planArchitecture?.required({ buildings, floors: s.floors.filter(f => included.has(f.id)), objects: selectedObjects }) ? [M.planArchitecture.capability] : []),
      ...(selectedObjects.some(o=>Object.hasOwn(o,'recognitionExactBaseline'))?['plan.recognition.review.v1']:[]),
      ...(M.rasterRecognition?.required(selectedObjects)?[M.rasterRecognition.capability]:[]),
      ...(selectedObjects.some(o => Object.hasOwn(o, 'label106')) ? ['plan.stair.label-size.v1'] : []),
      ...(selectedObjects.some(o => Object.hasOwn(o, 'direction102')) ? ['plan.stair.direction.v1'] : []),
      ...(M.planVersions.historyRequired(s) ? [M.planVersions.historyCapability] : []),
      ...(selectedObjects.some(o=>Object.hasOwn(o,'slideFace')) ? ['plan.door.face.v1'] : []),
      ...(selectedObjects.some(o => o.type === 'door' && o.doorType === 'shutter') ? ['plan.door.shutter.v1'] : []),
      ...(selectedObjects.some(o => o.planNature || o.planGeometry) || Object.keys(styles).length ? ['plan.nature-style.v1'] : []),
      ...(selectedObjects.some(o => o.componentDefinition) ? ['plan.components.v2'] : []),
      ...(selectedObjects.some(o => o.doorModel93) ? ['plan.door.mechanism.v1'] : []), 'cad.annotation.v2'];
    const activeDrawingId = scope.requestedDrawingIds && !scope.requestedDrawingIds.includes(s.activeFloorId) ? scope.requestedDrawingIds[0] : s.activeFloorId;
    const pkg = { format, fileType: 'pieniplan-plan-package', schemaVersion: schema, requiredCapabilities, packageId: drawingModel.packageId,
      createdAt: now, app: clone(app), buildings, drawingModel, scope, activeDrawingId: activeDrawingId || drawingModel.versions[0]?.drawingId || null,
      omissions: ['Original CAD RAW/reference archives are retained in PPRJ, not included in Plan exchange.', 'FacilityManager operational data is outside PieniPlan.'],
      planObjectStyles: M.planDrawings.cleanTechnical(styles) };
    if (drawingModel.versions.length !== buildings.reduce((n, b) => n + b.drawings.length, 0)) fail('drawing-coverage');
    pkg.packageRevision = revision(pkg); return validate(pkg);
  }
  function append(state, pkg) {
    validate(pkg);
    M.planVersions.validate(state);
    const existing = state.drawingModel, incoming = toState(pkg), model = incoming.drawingModel;
    if (existing.packageId === model.packageId) fail('import-requires-independent-opening');
    const retainedIds = new Set([
      ...state.buildings, ...state.floors, ...existing.levels, ...state.objects
    ].map(item => item.id));
    for (const entry of Object.values(existing.spaceRegistry)) for (const id of Object.keys(entry.instances)) retainedIds.add(id);
    const incomingIds = [
      ...incoming.buildings, ...incoming.floors, ...model.levels, ...incoming.objects
    ].map(item => item.id);
    for (const entry of Object.values(model.spaceRegistry)) incomingIds.push(...Object.keys(entry.instances));
    if (incomingIds.some(id => retainedIds.has(id))
      || Object.keys(model.spaceRegistry).some(id => Object.hasOwn(existing.spaceRegistry, id))) fail('import-id-conflict');
    const localStyles = state.toolSettings?.planObjectStyles || {};
    if (Object.keys(pkg.planObjectStyles || {}).length
      && M.planDrawings.canonical(localStyles) !== M.planDrawings.canonical(pkg.planObjectStyles)) fail('import-style-conflict');
    const drawingModel = {
      ...existing, levels: [...existing.levels, ...model.levels], versions: [...existing.versions, ...model.versions],
      records: { ...existing.records, ...model.records }, lineage: [...existing.lineage, ...model.lineage],
      spaceRegistry: { ...existing.spaceRegistry, ...model.spaceRegistry }
    };
    if (existing.applicationHistory102 || model.applicationHistory102) {
      drawingModel.applicationHistory102 = [...existing.applicationHistory102 || [], ...model.applicationHistory102 || []];
    }
    if (model.exchangeSubset) drawingModel.exchangeSubset = true;
    const next = {
      ...state, buildings: [...state.buildings, ...incoming.buildings],
      floors: [...state.floors, ...incoming.floors], objects: [...state.objects, ...incoming.objects], drawingModel
    };
    if (existing.backgrounds) {
      next.drawingModel = M.planBackgrounds.copyModel(drawingModel);
      for (const v of model.versions) {
        M.planBackgrounds.addEmpty(next,v.drawingId);
        const binding=M.planBackgrounds.binding(next,v.drawingId);
        if (v.sealedFingerprint) binding.sealedFingerprint=M.planBackgrounds.fingerprint(next,binding);
      }
    }
    return M.planVersions.validate(next);
  }
  M.planVersionPackage = Object.freeze({ schema, format, subsetCapability, revision, validate, make, toState, resolveScope, append });
})();

(() => {
  'use strict';
  const M=globalThis.PieniPlanModules ||= {};
  const point=p=>({x:p.x,y:p.y});
  // Recognition's baseline also protects authored style and height. For exchange
  // only a change to geometric witnesses changes the source of the axis.
  function wallOrigins(o){
    const initial=o.axisProvenance?.origin || (o.recognizedFromCad?'legacy':'user');
    const fallback={axisOrigin:initial,thicknessOrigin:o.axisProvenance?'face-spacing':o.recognizedFromCad?'unknown':'user'};
    if(!o.recognitionExactBaseline)return o.recognitionDetached?{axisOrigin:'user',thicknessOrigin:'unknown'}:fallback;
    try{
      const vals=new Map(JSON.parse(o.recognitionExactBaseline));
      const matches=k=>vals.has(k)&&JSON.stringify(vals.get(k))===JSON.stringify(o[k]??null);
      const moved=['a','b','center','radius','startAngle','sweep','geometry'].some(k=>!matches(k));
      return {axisOrigin:moved?'user':fallback.axisOrigin,thicknessOrigin:matches('thickness')?fallback.thicknessOrigin:'user'};
    }catch{return {axisOrigin:'legacy',thicknessOrigin:'unknown'};}
  }
  function make(state,floorId,app){
    const floor=state.floors.find(f=>f.id===floorId),building=state.buildings.find(b=>b.id===floor?.buildingId);
    if(!floor||!building||!state.projectId)throw Error('missing-facmap-floor');
    const objects=state.objects.filter(o=>o.floorId===floorId),api=M.planArchitecture;
    const elements=[],spaces=[],bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
    function include(p){if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))throw Error('invalid-coordinate');bounds.minX=Math.min(bounds.minX,p.x);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxY=Math.max(bounds.maxY,p.y);}
    for(const o of objects){
      if(o.type==='space'){
        if(!o.spaceUuid||o.invalid||!o.polygon?.length)throw Error('resolve-space-before-exchange');
        o.polygon.forEach(include);spaces.push({id:o.spaceUuid,name:o.name||'',spaceType:o.spaceType||'room',areaM2:o.managedAreaM2??o.manualAreaM2??o.areaM2,geometry:o.polygon.map(point)});continue;
      }
      const section=api.section(o,building,floor);if(!section)continue;
      const e={id:o.id,kind:api.kind(o),bottom:section.bottom,height:section.height};
      if(e.kind==='wall'){
        e.a=point(o.a);e.b=point(o.b);e.thickness=o.thickness;e.material=o.architecture?.material||'solid';Object.assign(e,wallOrigins(o));include(e.a);include(e.b);
        if(o.geometry==='arc'){e.arc={center:point(o.center),radius:o.radius,startAngle:o.startAngle,sweep:o.sweep};include({x:o.center.x-o.radius,y:o.center.y-o.radius});include({x:o.center.x+o.radius,y:o.center.y+o.radius});}
      }else if(e.kind==='column'){
        const contour=M.planNature.contour([o]);if(contour.kind==='circle'){e.center=point(contour.center);e.radius=contour.radius;include({x:e.center.x-e.radius,y:e.center.y-e.radius});include({x:e.center.x+e.radius,y:e.center.y+e.radius});}
        else{e.polygon=contour.points.map(point);e.polygon.forEach(include);}
      }else{
        Object.assign(e,{wallId:o.wallId,t:o.t,width:o.width});
        if(o.type==='door')for(const key of ['doorType','hinge','swing','swingSide','slideDirection','firstLeafRatio'])if(o[key]!=null)e[key]=o[key];
      }
      elements.push(e);
    }
    if(!Number.isFinite(bounds.minX))throw Error('empty-facmap-floor');
    const margin=1000,originX=bounds.minX-margin,originY=bounds.maxY+margin,scale=1000/(Math.max(bounds.maxX-bounds.minX,bounds.maxY-bounds.minY)+margin*2);
    for(const s of spaces)s.geometry=s.geometry.map(p=>[(p.x-originX)*scale,(originY-p.y)*scale]);
    const architecture={version:1,units:'mm',projectId:state.projectId,buildingId:building.id,floorId,levelId:floor.levelId||floor.id,transform:{originX,originY,scale},elevation:api.resolve('elevation',building,floor),floorHeight:api.resolve('floorHeight',building,floor),elements};
    globalThis.PieniFacmapArchitecture.validate(architecture,spaces);
    return {format:'FACMAP-ARCH',version:'0.2.0',createdAt:new Date().toISOString(),sourceApp:{name:'PieniPlan',version:app.version},map:{id:JSON.stringify([state.projectId,building.id,floor.levelId||floor.id]),revision:M.planDrawings.hash({architecture,spaces}),building:{code:building.id,name:building.name},floor:{label:floor.name,name:floor.name},canvas:{width:(bounds.maxX-bounds.minX+2*margin)*scale,height:(bounds.maxY-bounds.minY+2*margin)*scale},spaces,architecture}};
  }
  M.planFacmap=Object.freeze({make,wallOrigins});
})();

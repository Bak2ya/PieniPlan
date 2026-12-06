/* This validator is shared with the FacilityManager FACMAP reader. */
(() => {
  'use strict';
  const fail=()=>{throw Error('invalid-facmap-architecture');};
  const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12;
  const ident=v=>typeof v==='string'&&v.length>0&&v.length<=512;
  const obj=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
  const pt=p=>obj(p,['x','y'])&&finite(p.x)&&finite(p.y);
  const dimension=(v,positive=false)=>obj(v,['value','source'])&&finite(v.value)&&(!positive||v.value>0)&&['program','building','floor','object'].includes(v.source);
  function validate(a,spaces){
    if(!obj(a,['version','units','projectId','buildingId','floorId','levelId','transform','elevation','floorHeight','elements'])||a.version!==1||a.units!=='mm'||![a.projectId,a.buildingId,a.floorId,a.levelId].every(ident))fail();
    if(!obj(a.transform,['originX','originY','scale'])||!finite(a.transform.originX)||!finite(a.transform.originY)||!finite(a.transform.scale)||a.transform.scale<=0||!dimension(a.floorHeight,true)||!(dimension(a.elevation)||a.elevation?.value===null&&a.elevation?.source==='unknown'&&obj(a.elevation,['value','source'])))fail();
    if(!Array.isArray(a.elements)||a.elements.length>200000||!Array.isArray(spaces)||new Set(spaces.map(s=>s.id)).size!==spaces.length)fail();
    const ids=new Map();
    for(const e of a.elements){
      if(!e||!ident(e.id)||ids.has(e.id)||!dimension(e.height,true)||!dimension(e.bottom))fail();
      ids.set(e.id,e);
      const common=['id','kind','height','bottom'];
      if(e.kind==='wall'){
        if(!obj(e,[...common,'a','b','arc','thickness','material','axisOrigin','thicknessOrigin'])||!pt(e.a)||!pt(e.b)||!finite(e.thickness)||e.thickness<=0||!['face-spacing','user','unknown'].includes(e.thicknessOrigin)||!['solid','glass'].includes(e.material)||!['user','legacy','paired-faces','source-supported','partial-support'].includes(e.axisOrigin))fail();
        if(e.arc&&(!obj(e.arc,['center','radius','startAngle','sweep'])||!pt(e.arc.center)||!finite(e.arc.radius)||e.arc.radius<=0||!finite(e.arc.sweep)||!finite(e.arc.startAngle)))fail();
      }else if(e.kind==='door'||e.kind==='window'){
        if(!obj(e,[...common,'wallId','t','width','doorType','hinge','swing','swingSide','slideDirection','firstLeafRatio'])||!ident(e.wallId)||!finite(e.t)||e.t<0||e.t>1||!finite(e.width)||e.width<=0)fail();
        if(e.doorType!=null&&!ident(e.doorType)||e.hinge!=null&&!['start','end'].includes(e.hinge)||(e.firstLeafRatio!=null&&(!finite(e.firstLeafRatio)||e.firstLeafRatio<.1||e.firstLeafRatio>.9))||[e.swing,e.swingSide,e.slideDirection].some(v=>v!=null&&v!==1&&v!==-1))fail();
      }else if(e.kind==='column'){
        if(e.radius!=null){
          if(!obj(e,[...common,'center','radius'])||!pt(e.center)||!finite(e.radius)||e.radius<=0)fail();
        }else if(!obj(e,[...common,'polygon'])||!Array.isArray(e.polygon)||e.polygon.length<3||e.polygon.length>4096||!e.polygon.every(pt))fail();
      }else fail();
    }
    for(const e of a.elements)if(e.kind==='door'||e.kind==='window'){
      const host=ids.get(e.wallId);
      if(host?.kind!=='wall'||e.bottom.value<host.bottom.value-1e-6||e.bottom.value+e.height.value>host.bottom.value+host.height.value+1e-6)fail();
    }
    return a;
  }
  globalThis.PieniFacmapArchitecture=Object.freeze({validate});
})();

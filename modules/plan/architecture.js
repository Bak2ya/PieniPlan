/* Plan architectural dimensions, in model millimetres above the local floor datum. */
(() => {
  'use strict';
  const M=globalThis.PieniPlanModules ||= {};
  const capability='plan.architecture.v1';
  const initial=Object.freeze({floorHeight:3300,wallHeight:2700,doorHeight:2100,doorBase:0,windowBase:900,windowHeight:1200,wallBase:0,columnBase:0});
  const isColumn=o=>o?.planGeometry===true && o.planNature==='column';
  const kind=o=>isColumn(o)?'column':o?.type;
  const keysFor={wall:['wallBase','wallHeight'],door:['doorBase','doorHeight'],window:['windowBase','windowHeight'],column:['columnBase','columnHeight']};
  function wallOrigins(wall){
    const initial=wall.axisProvenance?.origin || (wall.recognizedFromCad?'legacy':'user');
    const fallback={axisOrigin:initial,thicknessOrigin:wall.axisProvenance?'face-spacing':wall.recognizedFromCad?'unknown':'user'};
    if(!wall.recognitionExactBaseline)return wall.recognitionDetached?{axisOrigin:'user',thicknessOrigin:'unknown'}:fallback;
    try{
      const witnesses=new Map(JSON.parse(wall.recognitionExactBaseline));
      const matches=key=>witnesses.has(key)&&JSON.stringify(witnesses.get(key))===JSON.stringify(wall[key]??null);
      const moved=['a','b','center','radius','startAngle','sweep','geometry'].some(key=>!matches(key));
      return {axisOrigin:moved?'user':fallback.axisOrigin,thicknessOrigin:matches('thickness')?fallback.thicknessOrigin:'user'};
    }catch{return {axisOrigin:'legacy',thicknessOrigin:'unknown'};}
  }
  function resolve(key,b,f,o){
    for(const [source,owner] of [['object',o],['floor',f],['building',f&&Object.hasOwn(f,'architectureBase')?{architecture:f.architectureBase}:b]]){
      if(owner?.architecture?.[key]!=null)return {value:owner.architecture[key],source};
    }
    if(key==='columnHeight')return resolve('wallHeight',b,f);
    if(key==='elevation')return {value:null,source:'unknown'};
    return {value:initial[key],source:'program'};
  }
  function section(o,b,f){
    const keys=keysFor[kind(o)];
    if(!keys)return null;
    const bottom=resolve(keys[0],b,f,o),height=resolve(keys[1],b,f,o);
    return {bottom,height,top:bottom.value+height.value};
  }
  const options=Object.keys(initial).concat('columnHeight');
  function validateOwner(owner,role){
    const data=owner.architecture;
    if(data===undefined)return;
    if(!data||Array.isArray(data)||typeof data!=='object')throw Error('architecture-invalid-record');
    const keys=role==='building'?options:role==='floor'?[...options,'elevation']:keysFor[kind(owner)]||[];
    for(const [key,v] of Object.entries(data)){
      if(key==='material'&&role==='object'&&owner.type==='wall'&&['solid','glass'].includes(v))continue;
      if(!keys.includes(key)||!Number.isFinite(v)||Math.abs(v)>1e7||(key!=='elevation'&&(key.endsWith('Base')?v<0:v<=0)))throw Error('architecture-invalid-'+key);
    }
  }
  function required(s){return [s.buildings,s.floors,s.objects].some(a=>a?.some(o=>o.architecture!==undefined||o.axisProvenance!==undefined||o.architectureBase!==undefined));}
  function validate(s){
    const buildings=new Map((s.buildings||[]).map(b=>[b.id,b])),floors=new Map((s.floors||[]).map(f=>[f.id,f])),walls=new Map();
    for(const b of buildings.values())validateOwner(b,'building');
    for(const f of floors.values()){
      validateOwner(f,'floor');if(Object.hasOwn(f,'architectureBase'))validateOwner({architecture:f.architectureBase},'building');
    }
    for(const o of s.objects||[]){
      validateOwner(o,'object');
      if(o.axisProvenance!==undefined){
        const p=o.axisProvenance;
        if(o.type!=='wall'||!p||!['paired-faces','source-supported','partial-support'].includes(p.origin)||!Number.isFinite(p.supportLength)||p.supportLength<0||Object.keys(p).some(k=>!['origin','supportLength','referenceIds','gridIds'].includes(k))||[p.referenceIds,p.gridIds].some(a=>!Array.isArray(a)||a.some(id=>typeof id!=='string'||!id||id.length>512)))throw Error('architecture-invalid-axis');
      }
      if(o.type==='wall')walls.set(o.id,o);
    }
    for(const o of s.objects||[]){
      if(!['door','window'].includes(o.type))continue;
      const wall=walls.get(o.wallId),floor=floors.get(o.floorId),building=buildings.get(floor?.buildingId);
      if(![o,wall,floor,building].some(v=>v?.architecture))continue;
      if(!wall||wall.floorId!==o.floorId)throw Error('architecture-missing-host');
      const hole=section(o,building,floor),host=section(wall,building,floor);
      if(hole.bottom.value<host.bottom.value-1e-6||hole.top>host.top+1e-6)throw Error('architecture-opening-outside-host');
    }
    return true;
  }
  // Integrate the union of occupied sections within a simple room polygon. Between
  // adjacent vertex/intersection abscissae every active interval end is affine.
  function occupiedFloorArea(room,footprints){
    if(room.length<3)throw Error('invalid-room');
    const first=room[0],edges=[],cuts=new Set();
    for(const [group,ring] of [room,...footprints].entries()){
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length],x=a.x-first.x,y=a.y-first.y,u=b.x-first.x,v=b.y-first.y;
        if(![x,y,u,v].every(Number.isFinite))throw Error('invalid-section');
        cuts.add(x);if(x===u)continue;
        edges.push({group,x,y,lo:Math.min(x,u),hi:Math.max(x,u),slope:(v-y)/(u-x)});
      }
    }
    if(edges.length>2000)throw Error('area-budget');
    edges.sort((a,b)=>a.lo-b.lo);
    const at=(e,x)=>e.y+(x-e.x)*e.slope;
    for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length&&edges[j].lo<edges[i].hi;j++){
      const a=edges[i],b=edges[j],lo=b.lo,hi=Math.min(a.hi,b.hi);
      if(a.group===b.group||a.slope===b.slope)continue;
      const cross=lo+(at(b,lo)-at(a,lo))/(a.slope-b.slope);
      if(cross>lo&&cross<hi)cuts.add(cross);
    }
    if(cuts.size>10000)throw Error('area-budget');
    const xs=[...cuts].sort((a,b)=>a-b);let occupied=0,gross=0;
    for(let i=1;i<xs.length;i++){
      const dx=xs[i]-xs[i-1],x=xs[i-1]+dx/2,groups=new Map();
      for(const e of edges)if(x>e.lo&&x<e.hi){if(!groups.has(e.group))groups.set(e.group,[]);groups.get(e.group).push(at(e,x));}
      const events=[];
      for(const [group,ys] of groups){
        ys.sort((a,b)=>a-b);if(ys.length%2)throw Error('ambiguous-section');
        ys.forEach((y,n)=>events.push({y,group,sign:n%2?-1:1}));
      }
      events.sort((a,b)=>a.y-b.y);let inRoom=0,count=0,previous=0;
      for(const ev of events){
        if(inRoom){gross+=(ev.y-previous)*dx;if(count)occupied+=(ev.y-previous)*dx;}
        if(ev.group===0)inRoom+=ev.sign;else count+=ev.sign;previous=ev.y;
      }
    }
    return {gross,occupied,usable:gross-occupied};
  }

  M.planArchitecture=Object.freeze({occupiedFloorArea,capability,initial,options,keysFor,kind,section,resolve,validate,required,wallOrigins});
})();

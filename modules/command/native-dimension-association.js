/* Reassociation publishes each accepted point, but owns one narrow Undo group.
 * Esc only clears the prompt; accepted points remain, as native DIMREASSOCIATE. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},ids=['DIMREASSOCIATE','DIMDISASSOCIATE','DIMREGEN'];
 function keyword(id,phase,text,view){
  if(id!=='DIMREASSOCIATE')return false;
  if(phase==='keepArc')return ['B','BACK'].includes(text);
  if(phase==='anchor'&&view?.slot==='arc')return ['K','KEEP'].includes(text);
  return phase==='select'&&['D','DISASSOCIATED'].includes(text)||
    phase==='anchor'&&view?.sourceOption!==false&&['S','SELECT'].includes(text);
 }
 function install(registry,p){for(const id of ids)registry.register({id,aliases:[],available:c=>c.mode==='cad',transactional:false,historyOwner:'cad-change-set',create(){
  const B=M.cadDimensionManagement,d={phase:'select',ids:[],index:0,slotIndex:0,token:p.token(),mark:null,marker:null,sourceOption:false},pending=new Set();let filtered=0;
  const inactive=id==='DIMDISASSOCIATE'?p.inactiveDetachment?.(true):null;
  const valid=n=>{const o=p.byId(n);return Boolean(B.slots(o).length&&p.allowed(n)&&(id!=='DIMDISASSOCIATE'||!inactive?.protects?.(o)&&(o.association||inactive?.eligible(o))));},show=()=>p.prompt(id,d),done=()=>({ok:true,commit:true}),live=()=>p.current(d.token),obj=()=>p.byId(d.ids[d.index]);
  function add(ns,remove=false){for(const n of ns){if(remove)pending.delete(n);else if(valid(n))pending.add(n);else filtered++;}p.select([...pending]);show();return{ok:true};}
  function marker(){const o=obj(),slot=B.slots(o)[d.slotIndex];d.dimensionId=o?.id;d.slot=slot;d.marker=o&&(slot==='angularSource'?o.ray1:slot==='jogged'?o.chordPoint:slot==='radial'?o.center:slot==='arc'?M.cadArcLength.at(o.center,o.radius,o.startAngle):o[slot]);d.boxed=o&&B.linked(o,slot,p.byId);d.sourceOption=Boolean(o&&(slot==='p1'||slot==='vertex'));p.preview(null);show();}
  function advance(skipAll=false){if(skipAll||++d.slotIndex>=B.slots(obj()).length){d.index++;d.slotIndex=0;}if(d.index>=d.ids.length)return done();d.phase='anchor';marker();return{ok:true};}
  let reassociationProtection;
  function checkReassociation(after){
   const before=obj();
   if(!after||after===before||!before?.dxf?.raw)return after;
   if(reassociationProtection===undefined)reassociationProtection=p.inactiveDetachment?.(true)||null;
   if(!reassociationProtection?.protects?.(before))return after;
   const N=M.cadDimensionAssociation.nativeDxf;
   if(!N.sameOriginalBinding(before,after))throw Error('native-dimension-reference-protected');
   return N.sameBinding(before,after)?before:after;
  }
  function publish(after){
   const before=obj();if(!before||!p.allowed(before.id))throw Error('target-not-modifiable');if(after===before)return;
   const archiveChange=id==='DIMREASSOCIATE'&&!before.association&&before.dxf?.raw&&after.association
    ?p.inactiveDetachment?.()?.reassociate?.(before,after):null;
   const result=p.commit(id,[{before,after,index:p.index(before.id)}],d.mark,archiveChange);
   d.mark=result.mark;d.token=p.token();return result;
  }
  function start(){d.ids=[...pending].filter(valid);if(!d.ids.length)return{ok:false,code:'selection-required'};if(id==='DIMDISASSOCIATE')return done();d.phase='anchor';marker();return{ok:true};}
  function pickSource(point,accepts){
   const dimension=obj(),hit=p.pick(point);
   if(!hit||hit.id!==dimension?.id||!p.picks||!accepts)return hit;
   // During source selection the dimension itself cannot be a witness.
   return p.picks(point).find(owner=>owner.id!==dimension.id&&p.inspect(owner.id)&&accepts(owner))||null;
  }
  function angularPick(point){
   const method=obj().angularPlacement98.method;
   return pickSource(point,owner=>M.cadAngularPlacement.source(owner,point)?.method===method);
  }
  function referencePick(point){
   if(d.slot==='arc')return pickSource(point,owner=>M.cadArcLength.reassociationAnchor(owner,point,obj()));
   if(d.slot==='radial')return pickSource(point,owner=>M.cadRadialPlacement.anchor(owner,point));
   if(d.slot==='jogged')return pickSource(point,owner=>M.cadJoggedRadius.anchor(owner,point));
   if(d.phase==='source'&&['linear','aligned'].includes(obj()?.kind||'aligned'))return pickSource(point,B.linearSourceType);
   return p.pick(point);
  }
  function actions(){
   if(id!=='DIMREASSOCIATE')return [];
   if(d.phase==='select')return [{id:'DISASSOCIATED',labelKey:'cad96.dimLink.disassociated'}];
   if(d.phase==='keepArc')return [{id:'BACK',labelKey:'cad96.dimLink.keepArcBack'}];
   if(d.phase==='anchor'&&d.slot==='arc')return [{id:'KEEP',labelKey:'cad96.dimLink.keepArc'}];
   if(d.phase==='anchor'&&d.sourceOption)return [{id:'SELECT',labelKey:'cad96.dimLink.source'}];
   return [];
  }
  function target(e,preview=false){if(d.slot==='angularSource'){if(e.type!=='point')throw Error('selection-required');const owner=angularPick(e.point);if(!owner||!p.inspect(owner.id))throw Error('unsupported-geometry');if(obj().angularPlacement98.method==='lines'){const M0=M.cadAngularPlacement,S=M.cadAngularSource,hit=M0.source(owner,e.point),ref=hit?.method==='lines'&&S.capture(owner,hit.edgeId||null);if(!ref)throw Error('unsupported-geometry');if(!d.firstAngular){if(preview)return null;d.firstAngular={reference:ref,id:owner.id,signature:JSON.stringify(owner)};d.phase='angularSecond';p.preview(null);show();return null;}if(!p.inspect(d.firstAngular.id)||JSON.stringify(p.byId(d.firstAngular.id))!==d.firstAngular.signature)throw Error('stale-context');return B.pairSource(obj(),d.firstAngular.reference,ref,p.byId);}return B.source(obj(),owner,e.point,p.byId);}if(d.phase==='source'||d.slot==='radial'||d.slot==='arc'||d.slot==='jogged'){if(e.type!=='point')throw Error('selection-required');const source=referencePick(e.point);if(!source||!p.inspect(source.id))throw Error('unsupported-geometry');return B.source(obj(),source,e.point,p.byId,{keepArcInterval:d.phase==='keepArc'});}
   const point=e.type==='point'?(e.typed?{...e.point}:p.resolve(e.point,d.marker)):e.type==='text'?p.parse(e.text,{base:d.marker,direction:d.marker&&d.pointer?{x:d.pointer.x-d.marker.x,y:d.pointer.y-d.marker.y}:null})?.point:null;if(!point)throw Error('invalid-coordinate');const anchor=e.type==='point'&&!e.typed?p.capture(point):null;return B.edit(obj(),d.slot,point,anchor,p.byId);
  }
  if(id==='DIMREGEN')return{immediate:true,commit(){const changes=[];let skipped=0;for(const o of p.candidates()){if(o.type!=='cadDimension'||(o.association?.status!=='current'&&o.association?.version!==2))continue;if(!p.allowed(o.id)){skipped++;continue;}const after=M.cadDimensionAssociation.regenerate(o,p.byId);if(JSON.stringify(o)!==JSON.stringify(after))changes.push({before:o,after,index:p.index(o.id)});}if(changes.length)p.commit(id,changes,null);p.report(id,changes.length,skipped);return true;},cancel:p.clear,finalize:p.clear};
  add(p.selected());if(pending.size)start();
  return{view:()=>d,describe:()=>({phase:d.phase,pointBase:id==='DIMREASSOCIATE'&&d.phase==='anchor'&&d.slot!=='radial'&&d.slot!=='arc'&&d.slot!=='jogged'&&d.slot!=='angularSource'?d.marker:undefined,count:pending.size,input:['point','coordinate','selection','keyword'],actions:actions()}),
   preview(e){if(!live())return{ok:false,code:'stale-context'};if(!['anchor','source','angularSecond','keepArc'].includes(d.phase))return{ok:true};if(e.point||e.pointer)d.pointer=e.point||e.pointer;try{const after=checkReassociation(target({...e,type:e.type||'point'},true));const before=obj();p.preview(after?{after:[after],removed:after===before?[]:[before]}:null);}catch{p.preview(null);}return{ok:true};},
   input(e){if(!live())return{ok:false,code:'stale-context'};const text=String(e.type==='keyword'?e.value:e.text||'').trim().toUpperCase();
    if(d.phase==='select'){
     if(e.type==='selection')return add(e.ids,e.remove);if(e.type==='object')return add([e.objectId],e.remove);if(e.type==='point')return add([p.pick(e.point)?.id],Boolean(e.shift));
     if(id==='DIMREASSOCIATE'&&['D','DISASSOCIATED'].includes(text))return add(p.candidates().filter(o=>B.slots(o).length&&B.slots(o).some(s=>!B.linked(o,s,p.byId))).map(o=>o.id));
     if(e.type==='enter')return start();return{ok:false,code:'selection-required'};
    }
    if(e.type==='enter'){delete d.firstAngular;return advance();}
    if(d.phase==='anchor'&&d.slot==='arc'&&keyword(id,d.phase,text,d)){d.phase='keepArc';p.preview(null);show();return{ok:true};}
    if(d.phase==='keepArc'&&keyword(id,d.phase,text,d)){d.phase='anchor';p.preview(null);show();return{ok:true};}
    if(d.phase==='anchor'&&d.sourceOption&&['S','SELECT'].includes(text)){d.phase='source';p.preview(null);show();return{ok:true};}
    try{const after=checkReassociation(target(e));if(!after)return{ok:true};publish(after);delete d.firstAngular;return advance(d.phase==='source'&&['linear','aligned'].includes(after.kind||'aligned'));}catch(error){return{ok:false,code:error.message};}
   },commit(){if(!live())throw Error('stale-context');if(id==='DIMDISASSOCIATE'){const changes=d.ids.filter(valid).map(n=>({before:p.byId(n),after:B.disassociate(p.byId(n)),index:p.index(n)}));if(changes.length)p.commit(id,changes,null,inactive?.plan(changes));p.report(id,changes.length,filtered);}else p.report(id,d.ids.length,filtered);return true;},cancel:p.clear,finalize:p.clear,
   get immediate(){return id==='DIMDISASSOCIATE'&&d.ids.length>0;}
  };
 }});}
 M.nativeDimensionAssociation=Object.freeze({ids,keyword,install});
})();

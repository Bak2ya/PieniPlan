/* Detached native CAD editing, repeat and command-owned Undo. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},ops=root.cadLinearOperations;
 const definitions=[['O','OFFSET'],['F','FILLET'],['CH','CHAMFER'],['BR','BREAK'],['J','JOIN']];
 const keys=['T','THROUGH','D','DISTANCE','R','RADIUS','M','MULTIPLE','U','UNDO','F','FIRST','TRIM','NOTRIM','N','NO','Y','YES','L','LAYER','E','ERASE','S','SOURCE','C','CURRENT','A','ANGLE','P','POLYLINE','METHOD','CLOSE','EXIT'];
 function createJoin(port){
  const join=root.cadJoin;
  const draft={phase:'source',token:port.token(),source:null,targets:new Map(),history:[],plan:null};
  const eligible=o=>join.canJoin(o)&&port.allowed(o.id);
  const blocked=plan=>join.dropsDxfOwnership(plan,port.joinOwnership?.());
  const prompt=()=>port.prompt('J',draft.phase,draft);
  function show(plan){
   draft.plan=plan;
   port.preview(blocked(plan)?null:plan);
  }
  function reset(){
   draft.phase='source';draft.source=null;draft.targets.clear();
   port.source(null);show(null);prompt();
  }
  function selectSource(source){
   draft.source=source;draft.phase='second';
   port.source(source.id);
  }
  function stage(owners,remove=false){
   if(!draft.source){
    if(remove)return {ok:false,code:'selection-required'};
    const first=owners.find(eligible);
    if(!first)return {ok:false,code:'unsupported-geometry'};
    selectSource(first);
    if(owners.length===1){prompt();return {ok:true};}
   }
   draft.phase='joinTargets';
   for(const o of owners){
    if(!o||o.id===draft.source.id)continue;
    if(remove)draft.targets.delete(o.id);
    else if(eligible(o))draft.targets.set(o.id,o);
   }
   show(join.batch(draft.source,draft.targets.values()));
   prompt();
   return {ok:true};
  }
  function stageMultiple(owners,remove=false){
   draft.phase='joinMultiple';
   for(const owner of owners){
    if(remove)draft.targets.delete(owner.id);
    else if(eligible(owner))draft.targets.set(owner.id,owner);
   }
   show(join.multiple(draft.targets.values()));
   prompt();
   return {ok:true};
  }
  function apply(plan){
   if(!plan)return {ok:false,code:'no-valid-result'};
   if(!plan.before.every(eligible))return {ok:false,code:'target-not-modifiable'};
   if(blocked(plan)){port.preview(null);return {ok:false,code:'join-dxf-owner-protected'};}
   if(!port.commit('J',plan))return {ok:false,code:'no-valid-result'};
   draft.history.push(port.historyMark());
   draft.token=port.token();
   reset();
   return {ok:true,code:'applied-repeat'};
  }
  const selected=(port.joinSelection?.()||[]).filter(eligible);
  if(selected.length>1)stageMultiple(selected);
  else if(selected.length)stage(selected);
  else prompt();
  return {
   view:()=>draft,
   describe:()=>({
    phase:draft.phase,
    actions:[
     ...(draft.phase==='source'?[{id:'M',labelKey:'cadEdit.multiple'}]:[]),
     ...(draft.source&&!draft.targets.size&&['cadArc','cadEllipse'].includes(draft.source.type)?[{id:'C',labelKey:'cadEdit.close'}]:[]),
     {id:'U',labelKey:'cadEdit.undo',enabled:draft.history.length>0}
    ]
   }),
   preview(e){
    if(!port.current(draft.token)){show(null);return {ok:false,code:'stale-context'};}
    if(draft.phase==='second'){
     const target=e.point&&port.pick(e.point);
     show(eligible(target)&&eligible(draft.source)?join.pair(draft.source,target):null);
    }
    return {ok:true};
   },
   input(e){
    if(!port.current(draft.token)){show(null);return {ok:false,code:'stale-context'};}
    const key=String(e.type==='keyword'?e.value:e.text??'').trim().toUpperCase();
    if(key==='U'||key==='UNDO'){
     const mark=draft.history.at(-1);
     if(!mark||!port.undoOwn(mark))return {ok:false,code:'nothing-to-back'};
     draft.history.pop();draft.token=port.token();reset();return {ok:true};
    }
    if(key==='EXIT'){port.finish();return {ok:true};}
    if((key==='M'||key==='MULTIPLE')&&draft.phase==='source')return stageMultiple([]);
    if((key==='C'||key==='CLOSE')&&draft.source&&!draft.targets.size)return apply(join.close(draft.source));
    if(e.type==='selection'){
     const owners=(e.ids||[]).map(id=>port.byId?.(id)).filter(Boolean);
     if(!owners.length)return {ok:false,code:'selection-required'};
     if(draft.phase==='joinMultiple'||draft.phase==='source'&&owners.length>1&&!e.remove)return stageMultiple(owners,e.remove);
     return stage(owners,e.remove);
    }
    if(e.type==='enter'){
     if(draft.phase==='second'){draft.phase='joinTargets';show(null);prompt();return {ok:true};}
     if(draft.targets.size)return apply(draft.plan);
     port.finish();return {ok:true};
    }
    if(e.type!=='point')return {ok:false,code:'invalid-keyword'};
    const target=port.pick(e.point);
    if(!eligible(target)){if(draft.phase==='second')show(null);return {ok:false,code:'target-not-modifiable'};}
    if(draft.phase==='joinMultiple')return stageMultiple([target],e.shift);
    if(draft.phase!=='second')return stage([target],e.shift);
    const plan=join.pair(draft.source,target);
    show(plan);
    return apply(plan);
   },
   commit:apply,cancel:()=>port.clear(),finalize:()=>port.clear()
  };
 }
 function install(registry,port){
  let settings={offset:100,fillet:0,chamfer:0,chamfer2:0,chamferAngle:45,chamferMethod:'distance',trim:true,offsetLayer:'source',offsetErase:false,polyArc:1};try{Object.assign(settings,JSON.parse(localStorage.getItem('pieniplan-cad-modify-settings-v1')||'{}'));}catch{}
  if(![0,1].includes(settings.polyArc))settings.polyArc=1;
  const save=()=>{try{localStorage.setItem('pieniplan-cad-modify-settings-v1',JSON.stringify(settings));}catch{}};
  registry.register({id:'FILLETPOLYARC',aliases:[],available:c=>c.mode==='cad',transactional:false,historyOwner:'personal-settings',create(){const value=settings.polyArc;port.prompt('FILLETPOLYARC','polyArc',{value});return{view:()=>({phase:'polyArc',value}),describe:()=>({phase:'polyArc',input:['integer']}),input(e){const n=e.type==='enter'?value:e.type==='text'&&/^[01]$/.test(e.text.trim())?Number(e.text):NaN;return[0,1].includes(n)?{ok:true,commit:true,value:n}:{ok:false,code:'invalid-number'};},commit(n){settings.polyArc=n;save();return true;},cancel:()=>port.clear(),finalize:()=>port.clear()};}});
  for(const [id,alias] of definitions)registry.register({id,aliases:[alias],available:c=>c.mode==='cad',transactional:false,historyOwner:'cad-change-set',create(){
   if(id==='J'&&root.cadJoin)return createJoin(port);
   const draft={token:port.token(),phase:id==='O'?'distance':'source',distance:id==='O'?settings.offset:id==='F'?settings.fillet:settings.chamfer,distance2:settings.chamfer2,angle:settings.chamferMethod==='angle'?settings.chamferAngle:null,trim:settings.trim,through:false,offsetLayer:settings.offsetLayer,offsetErase:Boolean(settings.offsetErase),multiple:false,source:null,sourcePoint:null,first:null,lastPointer:null,plan:null,history:[]};
   const prompt=()=>port.prompt(id,draft.phase,draft),clearPreview=()=>{draft.plan=null;port.preview(null);};
   const sourceReset=()=>{delete draft.measureStart;draft.source=null;draft.sourcePoint=null;draft.first=null;draft.optionReturn=null;draft.phase='source';port.source(null);clearPreview();prompt();};
   function resumeOffset(id,point){
    const source=id&&port.byId?.(id);
    if(!source||!port.allowed(id))return sourceReset();
    draft.source=source;draft.sourcePoint=point;draft.phase='result';
    port.source(id);clearPreview();prompt();
   }
   function beginOption(phase){delete draft.measureStart;clearPreview();if(['source','second','result','polyline'].includes(draft.phase)||id==='O'&&draft.phase==='distance'&&draft.optionReturn==null&&['offsetLayer','offsetErase'].includes(phase))draft.optionReturn=draft.phase;draft.phase=phase;}
   function finishOption(){const phase=draft.optionReturn;draft.optionReturn=null;if(phase==='polyline'||phase==='distance'){draft.phase=phase;clearPreview();prompt();return;}if(['second','result'].includes(phase)&&draft.source&&port.allowed(draft.source.id)){draft.phase=phase;clearPreview();port.source(draft.source.id);prompt();return;}sourceReset();}
   const getPoint=e=>{if(e.type==='point')return port.resolve(e.point,draft.first||draft.sourcePoint);if(e.type==='text'){const p=port.parsePoint(e.text,{base:draft.first||draft.sourcePoint,direction:draft.lastPointer&&draft.first?{x:draft.lastPointer.x-draft.first.x,y:draft.lastPointer.y-draft.first.y}:null});return p.ok?p.point:null;}return null;};
   const parameter=()=>['distance','distance2','angleDistance'].includes(draft.phase);
   function referencePoint(e){if(e.type==='point')return port.resolve(e.point,draft.measureStart||null);if(e.type==='text'&&/[,<]/.test(e.text||'')){const q=port.parsePoint(e.text,{base:draft.measureStart||null});return q?.ok?q.point:null;}return null;}
   function distanceInput(e,fallback){if(e.type==='enter')return draft.measureStart?{ok:false}:{ok:true,mm:fallback};if(e.type==='text'&&!/[,<]/.test(e.text||''))return port.parseLength(e.text);const p=referencePoint(e);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return{ok:false};if(!draft.measureStart){draft.measureStart={...p};clearPreview();prompt();return{ok:true,pending:true};}return{ok:true,mm:Math.hypot(p.x-draft.measureStart.x,p.y-draft.measureStart.y)};}
   function acceptedDistance(){delete draft.measureStart;clearPreview();}
   function protectBoundary(plan){
    if(plan?.before?.length&&port.boundaryReferenceProtected?.(plan)){
     draft.failure='boundary-dxf-reference-protected';
     return null;
    }
    return plan;
   }
   function polylinePlan(o){
    draft.failure=null;
    return protectBoundary(root.cadPolylineCorners.all(o,draft.distance,{kind:id==='CH'?'CHAMFER':'FILLET',distance2:draft.distance2,angle:draft.angle,trim:draft.trim,polyArc:settings.polyArc}));
   }
   function breakAt(point){
    const {source,first}=draft;
    const plan=root.cadPolyline?.is(source)?root.cadPolyline.breakBetween(source,first,point):['cadCircle','cadArc','cadEllipse'].includes(source?.type)?root.cadCurveOperations.breakBetween(source,first,point):ops.breakLine(source,first,point);
    return protectBoundary(plan);
   }
   function compute(e){draft.failure=null;const p=getPoint(e),source=draft.source;if(!p||!source)return null;
    if(id==='O'){
     if(!port.allowed(source.id)){draft.failure='target-not-modifiable';return null;}
     const options={through:draft.through},isPolyline=root.cadPolyline?.is(source);
     const plan=isPolyline?root.cadPolyline.offset(source,draft.distance,p,options):ops.offset(source,draft.distance,p,options);
     if(plan){
      // Native line and arc offsets use their support geometry without extending their stored bounds.
      const geometry=root.geometryQuery;
      if(draft.through&&isPolyline&&!plan.after.some(o=>geometry.projectNearest(o,p)?.distance<=geometry.tolerance.model))return null;
      plan.offsetPoint=p;
      if(draft.offsetLayer==='current')for(const o of plan.after)o.cadLayer=port.layer();
      if(draft.offsetErase){
       plan.before=[source];for(const o of plan.after)o.id='__offset_new_owner__';
       if(port.offsetEraseProtected?.(plan)){draft.failure='offset-dxf-reference-protected';return null;}
      }
     }
     return plan;
    }
    if(id==='BR')return breakAt(p);
    const target=port.pick(e.point||p);if(!target||!port.allowed(target.id))return null;
    if(id==='J')return root.cadJoin?root.cadJoin.pair(source,target):root.cadPolyline?.is(source)?root.cadPolyline.joinOpen(source,target):['cadArc','cadEllipse'].includes(source.type)?root.cadCurveOperations.join(source,target):ops.join(source,target);
    return protectBoundary(cornerPair(source,target,p,e));
   }
   function cornerPair(source,target,p,e){
    if(id==='F'&&(root.cadSplineFillet?.is(source)||root.cadSplineFillet?.is(target)))return ops.fillet(source,draft.sourcePoint,target,e.point||p,e.shift?0:draft.distance,{trim:draft.trim,layer:port.layer()});
    if(['F','CH'].includes(id)&&target.id!==source.id&&(root.cadPolyline?.is(source)||root.cadPolyline?.is(target)))return root.cadPolylineCorners.pair(source,draft.sourcePoint,target,e.point||p,e.shift?0:draft.distance,{kind:id==='CH'?'CHAMFER':'FILLET',distance2:e.shift?0:draft.distance2,angle:e.shift?null:draft.angle,trim:draft.trim,layer:port.layer()});
    if(root.cadPolyline?.is(source)){if(target.id!==source.id)return null;return root.cadPolylineCorners.corner(source,draft.sourcePoint,e.point||p,e.shift?0:draft.distance,{kind:id==='CH'?'CHAMFER':'FILLET',distance2:e.shift?0:draft.distance2,angle:draft.angle,trim:draft.trim,polyArc:settings.polyArc});}

    return id==='CH'?e.shift?ops.fillet(source,draft.sourcePoint,target,e.point||p,0,{trim:draft.trim,layer:port.layer()}):ops.chamfer(source,draft.sourcePoint,target,e.point||p,draft.distance,{distance2:e.shift?0:draft.distance2,angle:draft.angle,trim:draft.trim,layer:port.layer()}):ops.fillet(source,draft.sourcePoint,target,e.point||p,e.shift?0:draft.distance,{trim:draft.trim,layer:port.layer()});
   }
   function apply(plan){
    if(plan?.noChange){if(draft.multiple)sourceReset();else port.finish();return{ok:true,code:'no-change'};}
    if(!plan)return {ok:false,code:'no-valid-result'};
    if(id==='O'||id==='J'||draft.multiple){
     if(!port.commit(id,plan))return {ok:false,code:'no-valid-result'};
     const mark=port.historyMark();
     draft.history.push({mark,sourceId:draft.source?.id,sourcePoint:draft.sourcePoint});
     draft.token=port.token();
     if(id==='O'&&draft.multiple){
      const created=mark?.ops?.find(op=>!op.before&&op.after);
      resumeOffset(created?.id,plan.offsetPoint);
     }else sourceReset();
     return {ok:true,code:'applied-repeat'};
    }
    return {ok:true,commit:true,value:plan};
   }
   prompt();return{view:()=>draft,describe:()=>({phase:draft.phase,pointBase:parameter()?draft.measureStart||null:['result','first','second'].includes(draft.phase)?draft.first||draft.sourcePoint||null:undefined,...(parameter()?{pointInputRole:id+':'+draft.phase+':'+(draft.measureStart?'referenceEnd':'referenceStart')}:{}),actions:[...(id==='O'?[['T','through'],['D','distance'],['L','layer'],['E','erase'],...(draft.phase==='result'?[['M','multiple']]:[])]:id==='F'?[['R','radius'],['P','polyline'],['TRIM','trim'],['M','multiple']]:id==='CH'?[['D','distance'],['A','angle'],['E','method'],['P','polyline'],['TRIM','trim'],['M','multiple']]:id==='BR'?[['F','first']]:id==='J'&&draft.source&&['cadArc','cadEllipse'].includes(draft.source.type)?[['C','close']]:[]),['U','undo']].map(([value,key])=>({id:value,labelKey:'cadEdit.'+key,active:value==='M'&&draft.multiple||value==='TRIM'&&draft.trim,enabled:value==='U'?draft.history.length>0:value==='F'?Boolean(draft.source):true}))}),
    preview(e){
     if(e.point)draft.lastPointer=e.point;
     if(!port.current(draft.token)){clearPreview();return {ok:false,code:'stale-context'};}
     if(parameter()){
      const p=referencePoint({...e,type:'point'});
      port.preview(draft.measureStart&&p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(Math.hypot(p.x-draft.measureStart.x,p.y-draft.measureStart.y))?{before:[],after:[{id:'__distance_reference100__',type:'cadLine',cadLayer:port.layer(),a:{...draft.measureStart},b:{...p}}]}:null);
      return {ok:true};
     }
     if(draft.phase==='polyline'){
      const o=port.pick(e.point);
      draft.plan=o&&port.allowed(o.id)&&root.cadPolyline.is(o)?polylinePlan(o):null;
     }else{
      const type=id==='O'&&draft.phase==='result'&&e.type==='text'?'text':'point';
      draft.plan=['result','second'].includes(draft.phase)?compute({...e,type}):null;
     }
     port.preview(draft.plan);return {ok:true};
    },
    input(e){if(!port.current(draft.token)){clearPreview();return{ok:false,code:'stale-context'};}
     const key=e.type==='keyword'?String(e.value).toUpperCase():e.type==='text'?String(e.text).trim().toUpperCase():'';
     if(id==='O'&&key==='EXIT'){port.finish();return{ok:true};}
     if(['U','UNDO'].includes(key)){
      const h=draft.history.at(-1);
      if(!h?.mark||!port.undoOwn(h.mark))return {ok:false,code:'nothing-to-back'};
      draft.history.pop();draft.token=port.token();
      if(id==='O'&&draft.multiple)resumeOffset(h.sourceId,h.sourcePoint);else sourceReset();
      return {ok:true};
     }
     if(id==='J'&&draft.source&&['C','CLOSE'].includes(key))return apply(root.cadJoin?.close(draft.source));
     if(e.type==='enter'&&!['distance','distance2','angleDistance','angleValue','trimChoice','methodChoice','offsetLayer','offsetErase'].includes(draft.phase)){port.finish();return{ok:true};}
     if(id==='O'&&draft.phase==='offsetLayer'){const choice=e.type==='enter'?draft.offsetLayer.toUpperCase():key;if(!['S','SOURCE','C','CURRENT'].includes(choice))return{ok:false,code:'invalid-keyword'};draft.offsetLayer=['C','CURRENT'].includes(choice)?'current':'source';settings.offsetLayer=draft.offsetLayer;save();finishOption();return{ok:true};}
     if(id==='O'&&draft.phase==='offsetErase'){const choice=e.type==='enter'?(draft.offsetErase?'Y':'N'):key;if(!['Y','YES','N','NO'].includes(choice))return{ok:false,code:'invalid-keyword'};draft.offsetErase=['Y','YES'].includes(choice);settings.offsetErase=draft.offsetErase;save();finishOption();return{ok:true};}
     if(id==='O'&&['L','LAYER','E','ERASE'].includes(key)){beginOption(key.startsWith('L')?'offsetLayer':'offsetErase');prompt();return{ok:true};}
     if(id==='O'&&['T','THROUGH'].includes(key)){draft.through=true;sourceReset();return{ok:true};}
     if(['M','MULTIPLE'].includes(key)&&(['F','CH'].includes(id)||id==='O'&&draft.phase==='result')){draft.multiple=!draft.multiple;prompt();return{ok:true};}
     if(draft.phase==='trimChoice'){const choice=e.type==='enter'?(draft.trim?'T':'N'):key;if(!['T','TRIM','Y','YES','N','NO','NOTRIM'].includes(choice))return{ok:false,code:'invalid-keyword'};draft.trim=['T','TRIM','Y','YES'].includes(choice);settings.trim=draft.trim;save();finishOption();return{ok:true};}
     if(['TRIM','T'].includes(key)&&['F','CH'].includes(id)){beginOption('trimChoice');prompt();return{ok:true};}
     if(id==='CH'&&draft.phase==='methodChoice'){const choice=e.type==='enter'?(settings.chamferMethod==='angle'?'A':'D'):key;if(!['D','DISTANCE','A','ANGLE'].includes(choice))return{ok:false,code:'invalid-keyword'};settings.chamferMethod=choice.startsWith('A')?'angle':'distance';draft.angle=choice.startsWith('A')?settings.chamferAngle:null;save();finishOption();return{ok:true};}if(id==='CH'&&['E','METHOD'].includes(key)){beginOption('methodChoice');prompt();return{ok:true};}
     if(['D','DISTANCE','R','RADIUS'].includes(key)&&['O','F','CH'].includes(id)){beginOption('distance');draft.through=false;if(id==='CH'){draft.angle=null;settings.chamferMethod='distance';}prompt();return{ok:true};}
     if(id==='BR'&&['F','FIRST'].includes(key)&&draft.source){draft.phase='first';prompt();return{ok:true};}
     if(['F','CH'].includes(id)&&['P','POLYLINE'].includes(key)){clearPreview();draft.phase='polyline';prompt();return{ok:true};}
     if(['F','CH'].includes(id)&&draft.phase==='polyline'){
      const o=e.type==='point'?port.pick(e.point):null;
      if(!o||!port.allowed(o.id)||!root.cadPolyline?.is(o)){clearPreview();return{ok:false,code:'unsupported-geometry'};}
      draft.plan=polylinePlan(o);
      if(draft.failure){clearPreview();return{ok:false,code:draft.failure};}
      port.preview(draft.plan);return apply(draft.plan);
     }
     if(id==='CH'&&['A','ANGLE'].includes(key)){beginOption('angleDistance');prompt();return{ok:true};}
     if(draft.phase==='angleDistance'){const v=distanceInput(e,draft.distance);if(v?.pending)return{ok:true};if(!v?.ok||!Number.isFinite(v.mm)||v.mm<0)return{ok:false,code:'invalid-distance'};acceptedDistance();draft.distance=v.mm;draft.phase='angleValue';prompt();return{ok:true};}
     if(draft.phase==='angleValue'){const a=e.type==='enter'?settings.chamferAngle:root.cadUnits?.parseCommandAngle?root.cadUnits.parseCommandAngle(e.text).degrees:Number(e.text);if(!(a>=0&&a<180)||a===0&&draft.distance!==0)return{ok:false,code:'invalid-angle'};draft.angle=a;settings.chamferAngle=a;settings.chamferMethod='angle';settings.chamfer=draft.distance;save();finishOption();return{ok:true};}
     if(draft.phase==='distance'||draft.phase==='distance2'||draft.phase==='source'&&['F','CH'].includes(id)&&key&&!keys.includes(key)){
      const v=parameter()?distanceInput(e,draft.phase==='distance2'?draft.distance2:draft.distance):e.type==='text'?port.parseLength(e.text):null;if(v?.pending)return{ok:true};
      if(v?.ok){if(!Number.isFinite(v.mm)||v.mm<(id==='O'?1e-8:0))return{ok:false,code:'invalid-distance'};acceptedDistance();if(draft.phase==='distance2'){draft.distance2=v.mm;settings.chamfer2=v.mm;save();finishOption();return{ok:true};}draft.distance=v.mm;settings[id==='O'?'offset':id==='F'?'fillet':'chamfer']=v.mm;
       if(id==='CH'&&draft.phase==='distance'){draft.phase='distance2';prompt();return{ok:true};}if(id==='CH'){draft.distance2=v.mm;settings.chamfer2=v.mm;}save();finishOption();return{ok:true};}
      if(draft.phase!=='source')return{ok:false,code:'invalid-distance'};
     }
     if(draft.phase==='source'){const obj=e.type==='point'?port.pick(e.point):null;if(!obj||!port.allowed(obj.id))return{ok:false,code:'target-not-modifiable'};
      const supported=id==='O'?(['cadLine','cadRay','cadXline','cadCircle','cadArc'].includes(obj.type)||root.cadPolyline?.is(obj)):id==='BR'?(['cadLine','cadCircle','cadArc','cadEllipse'].includes(obj.type)||root.cadPolyline?.is(obj)):id==='J'?(['cadLine','cadArc','cadEllipse'].includes(obj.type)||root.cadPolyline?.is(obj)&&!obj.closed):(['cadLine','cadRay','cadXline'].includes(obj.type)||root.cadPolyline?.is(obj)||id==='F'&&['cadCircle','cadArc','cadEllipse'].includes(obj.type));
      if(!supported)return{ok:false,code:'unsupported-geometry'};draft.source=obj;draft.sourcePoint=e.point;port.source(obj.id);draft.phase=['J','F','CH'].includes(id)?'second':'result';if(id==='BR')draft.first=(root.cadPolyline?.is(obj)?root.cadPolyline.nearest(obj,e.point):root.geometryQuery.projectNearest(obj,e.point))?.point;prompt();return{ok:true};}
     if(draft.phase==='first'){const p=getPoint(e);if(!p)return{ok:false,code:'invalid-coordinate'};draft.first=(root.cadPolyline?.is(draft.source)?root.cadPolyline.nearest(draft.source,p):root.geometryQuery.projectNearest(draft.source,p))?.point;if(!draft.first)return{ok:false,code:'no-valid-result'};draft.phase='result';prompt();return{ok:true};}
     if(id==='BR'&&key==='@'){
      draft.failure=null;
      const plan=breakAt(draft.first);
      if(!plan){clearPreview();return{ok:false,code:draft.failure||'no-valid-result'};}
      return apply(plan);
     }
     const plan=compute(e);if(!plan){clearPreview();return{ok:false,code:draft.failure||'no-valid-result'};}draft.plan=plan;port.preview(plan);return apply(plan);
    },commit(plan){if(!port.current(draft.token))throw Error('stale-context');return port.commit(id,plan);},cancel:()=>port.clear(),finalize:()=>port.clear()
   };
  }});
 }
 root.nativeModifyCommands=Object.freeze({install,settingIds:['FILLETPOLYARC'],ids:definitions.map(d=>d[0]),keyword:(id,phase,key)=>definitions.some(d=>d[0]===id)&&keys.includes(key),resolve:raw=>definitions.find(d=>d.includes(String(raw).toUpperCase()))?.[0]||null});
})();

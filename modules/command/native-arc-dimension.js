/* Circular-edge length dimension. Existing annotation history owns commit. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},ids=['DIMARC'];
 function keyword(id,phase,k){return id==='DIMARC'&&(['text','textAngle','mtext'].includes(phase)||phase==='location'&&['T','TEXT','M','MTEXT','A','ANGLE','P','PARTIAL','L','LEADER','N','NL','NOLEADER'].includes(k));}
 function install(registry,p){registry.register({id:'DIMARC',aliases:[],available:c=>c.mode==='cad',transactional:false,historyOwner:'cad-change-set',create(){let editorSerial=0;const d={phase:'source',token:p.token(),original:null,anchor:null,from:0,to:1,leader:false},live=()=>!d.closed&&p.current(d.token)&&(!d.witness||!p.byId||p.inspect(d.witness.id)&&JSON.stringify(p.byId(d.witness.id))===d.witness.signature),stale=()=>{d.closed=true;editorSerial++;p.preview(null);return{ok:false,code:'stale-context'};},base=()=>['location','partialStart','partialEnd'].includes(d.phase)?d.original.center:undefined,show=()=>p.prompt(d),read=e=>e.type==='point'?e.typed?{...e.point}:p.resolve(e.point,base()):e.type==='text'?p.parse(e.text,{base:base(),direction:d.original&&d.pointer?{x:d.pointer.x-d.original.center.x,y:d.pointer.y-d.original.center.y}:null})?.point:null;
  const selectingRange=()=>d.phase==='partialStart'||d.phase==='partialEnd';
  const rangeFraction=point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&
    (point.x!==d.original.center.x||point.y!==d.original.center.y)?M.cadArcLength.fraction(d.original,point):null;
  function measuredRange(first,last){
    const delta=last-first;
    if(Math.abs(delta)<1e-8)return null;
    if(!d.anchor?.periodic)return [Math.min(first,last),Math.max(first,last)];
    // The picked order selects one of the two arcs in the source's direction.
    if(1-Math.abs(delta)<1e-8)return null;
    return [first,delta<0?last+1:last];
  }
  function previewRange(cursor){
    const fixed=d.phase==='partialEnd'?d.partialFirst:null,sourceGeometry=[];
    const {center,radius,startAngle,sweep}=d.original;
    const pointAt=fraction=>({type:'cadPoint',point:M.cadArcLength.at(center,radius,startAngle+sweep*fraction)});
    const range=fixed!=null&&cursor!=null&&measuredRange(fixed,cursor);
    if(range){
      const [from,to]=range;
      sourceGeometry.push({type:'cadArc',center:{...center},radius,startAngle:startAngle+sweep*from,sweep:sweep*(to-from)});
      sourceGeometry.push(pointAt(fixed),pointAt(cursor));
    }else if((fixed??cursor)!=null)sourceGeometry.push(pointAt(fixed??cursor));
    p.preview(sourceGeometry.length?{sourceGeometry}:null);
  }
  const data=point=>{const o={kind:'arcLength',center:{...d.original.center},radius:d.original.radius,startAngle:d.original.startAngle+d.original.sweep*d.from,sweep:d.original.sweep*(d.to-d.from),arcPoint:{...point},...(d.leader?{leader:true}:{}),...(d.textOverride!=null?{textOverride:d.textOverride}:{}),...(d.textAngle!=null?{textAngle:d.textAngle}:{})},a=d.anchor?{...d.anchor,from:d.from,to:d.to}:null,r=M.cadDimensionPartial.relation(o,a?{arc:a}:{});if(r)o.association=r;return o;};show();return{view:()=>d,describe:()=>({phase:d.phase,pointBase:base(),input:['point','coordinate','keyword'],actions:d.phase==='location'?[{id:'PARTIAL',labelKey:'cad96.arcDim.partial'},{id:d.leader?'NOLEADER':'LEADER',labelKey:d.leader?'cad96.arcDim.noLeader':'cad96.arcDim.leader'},{id:'TEXT',labelKey:'cad96.ordinate.text'},{id:'ANGLE',labelKey:'cad96.ordinate.angle'}].filter(a=>a.id!=='LEADER'||Math.abs(d.original.sweep*(d.to-d.from))>90):[]}),
   preview(e){
    if(!live())return stale();
    const pointer=e.point||e.pointer;
    if(pointer)d.pointer={...pointer};
    const active=selectingRange()||d.phase==='location';
    const q=active&&(e.type==='text'?read(e):pointer?read({...e,type:'point',point:pointer}):null);
    if(selectingRange())previewRange(rangeFraction(q));
    else{
      const o=q&&data(q);
      p.preview(o&&M.cadArcLength.geometry(o)?o:null);
    }
    return{ok:true};
   },
   input(e){if(!live())return stale();const raw=String(e.type==='keyword'?e.value:e.text||'').trim(),k=raw.toUpperCase();
    if(d.phase==='source'){
      if(e.type!=='point')return{ok:false,code:'selection-required'};
      const o=p.pick(e.point),A=M.cadArcLength;
      if(!o||!p.inspect(o.id))return{ok:false,code:'unsupported-geometry'};
      const closed=A.closedSource(o),q=closed||A.source(o,e.point);
      if(!q)return{ok:false,code:'unsupported-geometry'};
      d.witness={id:o.id,signature:JSON.stringify(o)};
      d.original=q;
      d.anchor=closed?{kind:'arc96',sourceId:o.id,periodic:true}:A.anchor(o,e.point);
      d.phase=closed?'partialStart':'location';
      show();return{ok:true};
    }
    if(d.phase==='mtext')return{ok:false,code:'invalid-input'};
    if(d.phase==='text'){if(!['text','enter'].includes(e.type)||String(e.text??'').length>100000||String(e.text??'').includes('\0'))return{ok:false,code:'invalid-input'};if(e.type==='text')d.textOverride=String(e.text);d.phase='location';show();return{ok:true};}
    if(d.phase==='textAngle'){if(e.type==='enter'){d.phase='location';show();return{ok:true};}const a=M.cadUnits.parseCommandDirection(raw);if(!a.ok)return{ok:false,code:'invalid-number'};d.textAngle=p.worldAngle(a.degrees);d.phase='location';show();return{ok:true};}
    if(d.phase==='location'){if(['L','LEADER','N','NL','NOLEADER'].includes(k)){if(['L','LEADER'].includes(k)&&Math.abs(d.original.sweep*(d.to-d.from))<=90)return{ok:false,code:'unsupported-option'};d.leader=['L','LEADER'].includes(k);p.preview(null);show();return{ok:true};}if(['P','PARTIAL'].includes(k)){d.phase='partialStart';p.preview(null);show();return{ok:true};}if(['T','TEXT','M','MTEXT','A','ANGLE'].includes(k)){d.phase=k==='A'||k==='ANGLE'?'textAngle':k==='M'||k==='MTEXT'?'mtext':'text';p.preview(null);show();if(d.phase==='mtext'){const ticket=++editorSerial;try{p.editText(d.textOverride??'<>',d.pointer||d.original.center,value=>{if(!live()||ticket!==editorSerial||d.phase!=='mtext')return;editorSerial++;if(value!=null){if(typeof value==='string'&&value.length<=100000&&!value.includes('\0'))d.textOverride=value;else d.lastError='invalid-input';}d.phase='location';show();});}catch(error){editorSerial++;d.phase='location';show();return{ok:false,code:error.message||'editor-unavailable'};}}return{ok:true};}}
    const q=read(e);if(!q)return{ok:false,code:'invalid-coordinate'};
    if(selectingRange()){
      const n=rangeFraction(q);
      if(n==null)return{ok:false,code:'invalid-coordinate'};
      if(d.phase==='partialStart'){
        d.partialFirst=n;d.phase='partialEnd';previewRange(null);show();return{ok:true};
      }
      const range=measuredRange(d.partialFirst,n);
      if(!range)return{ok:false,code:'no-valid-result'};
      const [from,to]=range;
      d.from=from;d.to=to;
      if(Math.abs(d.original.sweep*(to-from))<=90)d.leader=false;
      d.phase='location';p.preview(null);show();return{ok:true};
    }
    const o=data(q);return M.cadArcLength.geometry(o)?{ok:true,commit:true,value:o}:{ok:false,code:'no-valid-result'};
   },commit(o){if(!live())throw Error('stale-context');return p.commit(o);},cancel(){d.closed=true;editorSerial++;p.preview(null);p.clear();},finalize(){d.closed=true;editorSerial++;p.preview(null);p.clear();}};
 }});}
 M.nativeArcDimension=Object.freeze({ids,keyword,install});
})();

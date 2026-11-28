/* Shared simple linetype authority. Legacy owners retain their established display.
 * Explicit native scales/generation use model millimetres across screen and output. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},own=(o,k)=>Object.hasOwn(o||{},k),defaults={DASHED:[12,-6],CENTER:[24,-6,2,-6],DOTTED:[0,-4]};
 const positive=n=>Number.isFinite(n)&&n>0&&n<=1e9;
 const currentKey='cadCeltscale102',currentCapability='cad.stroke.defaults.v1',settingIds=['LTSCALE','CELTSCALE','PLINEGEN','PLINEWID'];
 const currentRequired=settings=>own(settings,currentKey);
 function currentValue(settings={}){if(currentRequired(settings)&&!positive(settings[currentKey]))throw Error('invalid-current-linetype-scale');return currentRequired(settings)?settings[currentKey]:1;}
 const creationTypes=new Set(['cadLine','cadXline','cadRay','cadCircle','cadArc','cadEllipse','cadPolyline','cadText','cadDimension','cadLeader','cadHatch','cadPoint','cadInsert']);
 function applyCurrent(o,settings={}, {mode='cad'}={}){if(mode!=='cad'||!currentRequired(settings)||!creationTypes.has(o?.type)||o.floorId||o.planRole||o.planGeometry||o.readonly||own(o,'linetypeScale'))return o;return{...o,linetypeScale:currentValue(settings)};}
 function validate(o){if(own(o,'linetypeScale')&&!positive(o.linetypeScale))throw Error('invalid-linetype-scale');if(own(o,'linetypeGeneration')&&(o.type!=='cadPolyline'||typeof o.linetypeGeneration!=='boolean'))throw Error('invalid-linetype-generation');return o;}
 const patternCache=new WeakMap(),basicPatterns=new Map(Object.entries(defaults));
 function patterns(archive){if(!archive)return basicPatterns;const old=patternCache.get(archive);if(old&&old.sections===archive.sections)return old.map;const map=new Map(Object.entries(defaults)),pairs=archive.sections?.find(s=>s.name==='TABLES')?.pairs||[],records=M.architecturalDxf?.records(pairs)||[];for(const r of records){if(M.architecturalDxf.first(r,0)!=='LTYPE')continue;const name=String(M.architecturalDxf.first(r,2,'')).toUpperCase(),values=r.filter(p=>p[0]===49).map(p=>Number(p[1])*(archive.unitFactor||1)),complex=r.some(p=>p[0]===74&&Number(p[1])!==0);if(values.length<=128&&values.every(Number.isFinite)&&values.some(v=>v!==0)&&!complex)map.set(name,values);else map.set(name,[]);}patternCache.set(archive,{sections:archive.sections,map});return map;}
 const legacyPatterns=new Set(['CONTINUOUS','DASHED','CENTER','BYLAYER','BYBLOCK']);
 function activateNamedPattern(o){
  const name=o.linetype;
  if(!name||legacyPatterns.has(String(name).toUpperCase())||own(o,'linetypeScale'))return o;
  return {...o,linetypeScale:1};
 }
 function world(o,settings={}){return own(o,'linetypeScale')||own(o,'linetypeGeneration')||positive(settings.cadLinetypeScale93);}
 function style(o,name,{settings={},archive=null,zoom=1,paper=false,scale=1,namedPattern=false}={}){
  const key=String(name||'CONTINUOUS').toUpperCase(),scaled=world(o,settings);
  // An archived simple named pattern has model lengths even at the implicit scale of 1.
  // DASHED and CENTER retain their legacy presentation until explicitly scaled.
  const lookup=scaled||(namedPattern&&!legacyPatterns.has(key));
  const raw=lookup?patterns(archive).get(key):null;
  if(!scaled&&!raw?.length){
   const dash=key==='DASHED'?[8,4]:key==='CENTER'?[12,3,2,3]:[];
   return{native:false,dash:dash.map(v=>paper?v*scale*.18/1.4:v),factor:1};
  }
  validate(o);
  const factor=(settings.cadLinetypeScale93||1)*(o.linetypeScale||1),dash=[];
  for(const v of raw||[]){
   if(v>=0){if(dash.length%2)dash.push(0);dash.push(v*factor);}
   else{if(!(dash.length%2))dash.push(0);dash.push(-v*factor);}
  }
  if(dash.length%2)dash.push(0);
  return{native:true,dash:dash.map(v=>v*(paper?1:zoom)),factor,dots:raw?.includes(0)??false};
 }
 // On an infinite line the visible start can precede the defining point.
 // Keep the equivalent nonnegative phase for SVG and vector PDF.
 function clippedLinePhase(line,start,dash,scale=1){
  const distance=Math.hypot(start.x-line.a.x,start.y-line.a.y)*scale;
  if(M.geometryQuery.parameter(line,start)>=0)return distance;
  const period=dash.reduce((sum,length)=>sum+length,0);
  return period>0?(period-distance%period)%period:0;
 }
 const lengths=new WeakMap();
 function length(e){if(e.type==='cadLine')return Math.hypot(e.b.x-e.a.x,e.b.y-e.a.y);if(e.type==='cadArc')return e.radius*Math.abs(e.sweep)*Math.PI/180;if(e.type==='cadBezier'){const speed=t=>{const p=M.cadBezier.derivative(e,t);return Math.hypot(p.x,p.y);},a=speed(0),b=speed(.5),c=speed(1),whole=(a+4*b+c)/6,tol=Math.max(1e-7,whole*1e-10);function rec(l,r,fa,fm,fb,s,eps,n){const mid=(l+r)/2,p=speed((l+mid)/2),q=speed((mid+r)/2),left=(mid-l)*(fa+4*p+fm)/6,right=(r-mid)*(fm+4*q+fb)/6,delta=left+right-s;if(!n||Math.abs(delta)<15*eps)return left+right+delta/15;return rec(l,mid,fa,p,fm,left,eps/2,n-1)+rec(mid,r,fm,q,fb,right,eps/2,n-1);}return rec(0,1,a,b,c,whole,tol,16);}return 0;}
 function offsets(o){const entry=M.cadPolyline.get(o);let found=lengths.get(entry);if(found)return found;const map=new Map();let total=0;for(const e of entry.edges){map.set(e.edgeId,total);total+=length(e);}found={map,total};lengths.set(entry,found);return found;}
 function phase(o,e,period=Infinity){if(!o.linetypeGeneration||Math.abs((e.startWidth||0)-(e.endWidth||0))>1e-9)return 0;const n=offsets(o).map.get(e.edgeId)||0;return Number.isFinite(period)&&period>0?n%period:n;}
 function required(objects,settings={}){return own(settings,'cadPlinegen93')||positive(settings.cadLinetypeScale93)||objects.some(o=>own(o,'linetypeScale')||own(o,'linetypeGeneration'));}
 function install(registry,p){for(const id of settingIds)registry.register({id,aliases:[],available:c=>c.mode==='cad',transactional:false,create(){const value=p.value(id),token=p.token?.();let explicit=false;const current=()=>(token==null||!p.current||p.current(token))&&p.value(id)===value;p.prompt(id,value);return{describe:()=>({phase:'value',input:['number']}),input(e){if(!current())return{ok:false,code:'stale-context'};const n=e.type==='enter'?value:e.type==='text'&&String(e.text).trim()!==''?id==='PLINEWID'&&p.parseLength?p.parseLength(e.text)?.mm:rootNumber(e.text):NaN;if(id==='PLINEGEN'?![0,1].includes(n):id==='PLINEWID'?!(Number.isFinite(n)&&n>=0&&n<=1e7):!positive(n))return{ok:false,code:'invalid-number'};explicit=e.type!=='enter';return{ok:true,commit:true,value:n};},commit:n=>{if(!current())throw Error('stale-context');return p.set(id,n,{explicit});}};}});}
 function rootNumber(text){const q=M.commandFoundation?.parseInput(text,{expect:'number'});return q?.ok?q.value:NaN;}
 M.cadStroke=Object.freeze({positive,validate,patterns,activateNamedPattern,world,style,clippedLinePhase,length,offsets,phase,required,install,settingIds,currentKey,currentCapability,currentRequired,currentValue,applyCurrent});
})();

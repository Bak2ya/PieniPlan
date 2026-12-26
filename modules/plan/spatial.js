/* Rigid building registration and explicitly authored vertical dimensions.
 * No unit conversion, drawing geometry mutation or inference from list order. */
(()=>{
'use strict';
const M=globalThis.PieniPlanModules ||= {}, capability='plan.spatial.v1';
const own=(o,k)=>Object.hasOwn(o,k), finite=n=>Number.isFinite(n)&&Math.abs(n)<=1e10;
const hasLanding=objects=>(objects||[]).some(o=>own(o,'architecturalRole')||o.stairLink&&own(o.stairLink,'landingSpaceUuid'));
const required=s=>hasLanding(s.objects)||s.floors?.some(f=>own(f,'spatial'))||s.objects?.some(o=>own(o,'stairLink'));
function validate(s,caps){
 const bad=k=>{throw Error('plan-spatial:'+k);};
 if(!required(s))return;
 if(s.drawingModel?.version!==2||!caps.includes(capability))bad('capability');
 const id=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=256;
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.split(' ').includes(k)))bad('field');};
 const num=(o,keys,positive=false)=>{for(const k of keys.split(' '))if(own(o,k)&&(!finite(o[k])||positive&&o[k]<=0))bad(k);};
 const levels=new Map(s.drawingModel.levels.map(l=>[l.id,l.buildingId])), floors=new Map(s.floors.map(f=>[f.id,f]));
 const retired=new Set(Object.keys(s.drawingModel.spaceRegistry||{}));
 for(const f of s.floors)if(own(f,'spatial')){
  const d=f.spatial,t=f.viewAlignment;
  shape(d,'version frameId rank slab finish ceiling openings retiredSpaceUuids');
  if(d.version!==1||own(d,'rank')&&!Number.isSafeInteger(d.rank))bad('rank');
  if(own(d,'frameId')){
   if(!id(d.frameId)||!t||own(t,"referenceFloorId")&&t.referenceFloorId!==null&&!id(t.referenceFloorId)||t.version!==1||![t.x,t.y,t.rotation].every(finite)||own(t,'scale')&&t.scale!==1)bad('frame');
   if(t.referenceFloorId){
    const ref=floors.get(t.referenceFloorId);
    if(ref===f||!ref||ref.buildingId!==f.buildingId||ref.spatial?.frameId!==d.frameId)bad('reference');
    let p=f;const visited=new Set();
    while(p?.viewAlignment?.referenceFloorId){
     if(visited.has(p))bad('reference-cycle');visited.add(p);p=floors.get(p.viewAlignment.referenceFloorId);
    }
   }
  }
  if(own(d,'retiredSpaceUuids')){
   if(!Array.isArray(d.retiredSpaceUuids))bad('retired');
   for(const uuid of d.retiredSpaceUuids){if(!id(uuid)||retired.has(uuid))bad('retired-conflict');retired.add(uuid);}
  }
  num(d,'slab ceiling',true);num(d,'finish');if(d.finish<0)bad('finish');
  if(own(d,'openings')){
   if(!Array.isArray(d.openings))bad('openings');
   const seen=new Set();
   for(const a of d.openings){
    shape(a,'id kind x y width depth rotation toLevelId');
    if(!id(a.id)||seen.has(a.id)||!['stair','lift','void'].includes(a.kind)||![a.x,a.y,a.width,a.depth,a.rotation].every(finite)||a.width<=0||a.depth<=0||own(a,'toLevelId')&&levels.get(a.toLevelId)!==f.buildingId)bad('opening');
    seen.add(a.id);
   }
  }
 }
 for(const o of s.objects)if(own(o,'stairLink')){
  const l=o.stairLink,f=floors.get(o.floorId);
  shape(l,'version physicalId location fromLevelId toLevelId startZ endZ risers going nextId landing travel landingSpaceUuid');
  if(!f||!f.buildingId||o.type!=='stair'||l.version!==1||!id(l.physicalId)||!['inside','outside','unknown'].includes(l.location)||!['up','down'].includes(l.travel))bad('flight');
  for(const key of ['fromLevelId','toLevelId'])if(own(l,key)&&levels.get(l[key])!==f.buildingId)bad(key);
  if(own(l,'nextId')&&(!id(l.nextId)||l.nextId===l.physicalId))bad('next');
  num(l,'startZ endZ');num(l,'risers going landing',true);
  if(own(l,'risers')&&(!Number.isInteger(l.risers)||l.risers>10000))bad('risers');
  if(finite(l.startZ)&&finite(l.endZ)&&(l.endZ-l.startZ)*(l.travel==='up'?1:-1)<=0)bad('height-direction');
 }

 if(hasLanding(s.objects)){
  if(!caps.includes('plan.landing.v1'))bad('landing-capability');
  for(const o of s.objects){
   if(own(o,'architecturalRole')&&(o.type!=='space'||o.architecturalRole!=='landing'||!id(o.spaceUuid)))bad('landing-role');
   const l=o.stairLink;if(!l||!own(l,'landingSpaceUuid'))continue;
   const same=s.objects.filter(x=>x.floorId===o.floorId);
   const room=same.filter(x=>x.type==='space'&&x.spaceUuid===l.landingSpaceUuid);
   const next=same.filter(x=>x.type==='stair'&&x.stairLink?.physicalId===l.nextId);
   if(!id(l.landingSpaceUuid)||!id(l.nextId)||room.length!==1||room[0].architecturalRole!=='landing'||next.length!==1||next[0]===o||l.travel!=='up'||next[0].stairLink.travel!=='up'||same.filter(x=>x.stairLink?.physicalId===l.physicalId).length!==1)bad('landing-reference');
   if(l.toLevelId||next[0].stairLink.fromLevelId||same.filter(x=>x.stairLink?.nextId===l.nextId).length!==1)bad('landing-conflict');
   if(!touch(o,room[0],true)||!touch(next[0],room[0],false))bad('landing-distance');
   if(finite(l.endZ)&&finite(next[0].stairLink.startZ)&&Math.abs(l.endZ-next[0].stairLink.startZ)>1)bad('landing-elevation');
   const chain=new Set();let cur=l;
   while(cur?.nextId){if(chain.has(cur.physicalId))bad('landing-cycle');chain.add(cur.physicalId);cur=same.find(x=>x.stairLink?.physicalId===cur.nextId)?.stairLink;}
  }
 }
}
// Test actual UP edge midpoint against the space in drawing-local millimetres.
function touch(stair,room,upper){
 const p=stair.polygon,q=room.polygon;
 if(p?.length!==4||!q||q.length<3||room.invalid)return false;
 const high=upper===((stair.upDirection??1)===1),a=p[high?3:0],b=p[high?2:1],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 let inside=false;
 for(let i=0;i<q.length;i++){
  const a=q[i],b=q[(i+1)%q.length],dx=b.x-a.x,dy=b.y-a.y;
  const u=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(x-a.x-dx*u,y-a.y-dy*u)<=300)return true;
  if((a.y>y)!==(b.y>y)&&x<a.x+(y-a.y)*dx/dy)inside=!inside;
 }
 return inside;
}
function explicitHeight(b,f){
 const h=M.planArchitecture.resolve('floorHeight',b,f);
 return h.source==='program'?null:h.value;
}
function inspect(b,floors,objects,versions){
 const warnings=[], active=new Map(), seen=new Map(), rank=new Set(), links=new Map();
 const selected=floors.filter(f=>versions.find(v=>v.drawingId===f.id)?.current);
 const frames=new Set(selected.map(f=>f.spatial?.frameId).filter(Boolean));
 if(frames.size>1)warnings.push('서로 다른 좌표계가 있습니다. 동일 좌표계만 겹쳐 보세요.');
 for(const f of selected){
  const d=f.spatial||{}, v=versions.find(v=>v.drawingId===f.id), z=f.architecture?.elevation,h=explicitHeight(b,f);
  const warn=t=>warnings.push(f.name+' · '+t);
  active.set(v.levelId,f);
  if(!d.frameId)warn('기준점 미지정');
  if(d.rank==null)warn('층 순서 미지정');
  else if(rank.has(d.rank))warn('층 순서 중복');else rank.add(d.rank);
  if(z==null)warn('기준고 미지정');
  if(!h)warn('층고 미지정');
  if(h&&d.ceiling>h)warn('천장 높이가 층고를 초과합니다.');
  if(h&&d.slab+(d.finish||0)>=h)warn('바닥 구성 두께를 확인하세요.');
  let over=0,missing=0;
  for(const o of objects.filter(o=>o.floorId===f.id)){
   const kind=M.planArchitecture.kind(o);
   if(h&&M.planArchitecture.keysFor[kind]&&M.planArchitecture.resolve(kind+'Base',b,f,o).value+M.planArchitecture.resolve(kind+'Height',b,f,o).value>h)over++;
   if(o.type!=='stair')continue;
   const l=o.stairLink;
   if(!l){missing++;continue;}
   if(l.startZ==null||l.endZ==null)warn(l.physicalId+' · 높이 미지정');
   if(seen.has(l.physicalId))warn(l.physicalId+' · 같은 구간 중복 표시, 높이·위치 대조 필요');
   seen.set(l.physicalId,l);links.set(o,l);
  }
  if(over)warn('층고를 넘는 요소 '+over+'개 · 기본값 포함');
  if(missing)warn('미연결 계단 '+missing+'개');
 }
 const ordered=selected.filter(f=>f.spatial?.rank!=null).sort((a,b)=>a.spatial.rank-b.spatial.rank);
 ordered.slice(1).forEach((f,i)=>{
  const prev=ordered[i],z=prev.architecture?.elevation,h=explicitHeight(b,prev),next=f.architecture?.elevation;
  if(z!=null&&next!=null&&(next<=z||h&&Math.abs(next-z-h)>1))warnings.push(prev.name+' → '+f.name+' · 기준고 차이와 층 순서·층고 확인');
 });
 for(const l of links.values()){
  const warn=t=>warnings.push(l.physicalId+' · '+t);
  for(const [key,z] of [['fromLevelId',l.startZ],['toLevelId',l.endZ]])if(l[key]){
   const level=active.get(l[key]);
   if(!level)warn('현재 묶음에 연결층 도면 없음');
   else if(z!=null&&level.architecture?.elevation!=null&&Math.abs(level.architecture.elevation-z)>1)warn('연결층과 높이 차이 확인');
  }
  if(l.nextId){
   const n=seen.get(l.nextId);
   if(!n)warn('다음 구간 없음');
   else if(l.endZ!=null&&n.startZ!=null&&Math.abs(l.endZ-n.startZ)>1)warn('중간참 높이 불연속');
   const path=new Set();let item=l;
   while(item){if(path.has(item)){warn('순환 연결');break;}path.add(item);item=seen.get(item.nextId);}
  }
 }
 return warnings;
}
M.planSpatial=Object.freeze({hasLanding,touch,required,validate,capability,explicitHeight,inspect});
})();

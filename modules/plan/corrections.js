/* FacilityManager correction envelopes are untrusted review input, never drawing data. */
(()=>{
'use strict';
const M=globalThis.PieniPlanModules,V=M.planVersions,D=M.planDrawings,S=M.planSpatial;
const yes=(v,reason)=>{if(!v)throw Error(reason);},own=(o,k)=>Object.hasOwn(o,k);
const fields=(o,allowed)=>yes(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.split(' ').includes(k)),'알 수 없는 필드 또는 손상된 요청입니다.');
const id=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=255&&!/[\x00-\x1f]/.test(x)&&!['__proto__','prototype','constructor'].includes(x);
const num=x=>Number.isFinite(x)&&Math.abs(x)<=1e10,hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x);
const keys={x:'X 이동',y:'Y 이동',rotation:'반시계 회전',elevation:'기준고',floorHeight:'층고',slab:'슬래브',finish:'마감',ceiling:'천장',rank:'층 순서',startZ:'시작 높이',endZ:'도착 높이',risers:'실제 단수',going:'단너비',landing:'도착참 깊이',fromLevelId:'출발층',toLevelId:'도착층',nextId:'다음 구간'};
const flightKeys=Object.keys(keys).slice(9);
const group=k=>flightKeys.includes(k)?'stairLink':['elevation','floorHeight'].includes(k)?'architecture':['x','y','rotation'].includes(k)?'viewAlignment':'spatial';
function scalar(k,v){
 if(k.endsWith('Id'))return id(v);
 if(!num(v))return false;
 if(k==='rank')return Number.isSafeInteger(v);
 if(k==='risers')return Number.isInteger(v)&&v>=1&&v<=10000;
 if(['floorHeight','slab','ceiling','going','landing'].includes(k))return v>0;
 return k!=='finish'||v>=0;
}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function issue(i){
 fields(i,'kind id physicalId spaceUuid polygon');
 yes(id(i.kind)&&id(i.id)&&(!own(i,'physicalId')||i.physicalId===null||id(i.physicalId)),'대상 식별자가 올바르지 않습니다.');
 if(i.kind==='space')yes(id(i.spaceUuid),'공간 UUID가 없습니다.');
 if(i.kind==='zone'){
  const q=i.polygon;
  yes(Array.isArray(q)&&q.length===4&&q.every(p=>{fields(p,'x y');return num(p.x)&&num(p.y); }),'검토 구역 좌표를 확인하세요.');
  const signs=q.map((p,j)=>Math.sign(cross(p,q[(j+1)%4],q[(j+2)%4])));
  yes(signs[0]&&signs.every(x=>x===signs[0]),'검토 구역이 겹치거나 면적이 없습니다.');
 }
}
function parse(text){
 yes(typeof text==='string'&&text.length<=5100000,'요청 파일이 너무 큽니다.');
 const r=JSON.parse(text.replace(/^\uFEFF/,'')),v=r?.schemaVersion;
 yes(r?.format==='PieniPlanCorrectionRequest'&&[1,2].includes(v),'지원하는 .ppatch v1 또는 v2를 선택하세요.');
 fields(r,'format schemaVersion requestId createdAt unit angleUnit coordinates target changes issue reason'+(v===2?' proposal attachments':''));
 yes(uuid(r.requestId)&&typeof r.createdAt==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(r.createdAt)&&Number.isFinite(Date.parse(r.createdAt)),'요청 ID 또는 생성 시각 오류');
 yes(r.unit==='mm'&&r.angleUnit==='deg'&&r.coordinates===(v===1?'building-absolute':'drawing-local'),'단위 또는 좌표계 불일치');
 yes(typeof r.reason==='string'&&r.reason.trim()&&r.reason.length<=500&&Array.isArray(r.changes),'사유 또는 수정 목록 오류');
 const t=r.target;fields(t,'packageId buildingId drawingId levelId frameId packageRevision revision fingerprint');
 yes([t.packageId,t.buildingId,t.drawingId].every(id)&&[t.levelId,t.frameId].every(k=>k===null||id(k))&&[t.fingerprint,t.packageRevision].every(k=>k===null||hash(k))&&(t.revision===null||Number.isSafeInteger(t.revision)&&t.revision>0),'출처 필드를 확인하세요.');
 if(r.issue!==null)issue(r.issue);
 if(v===1){
  yes(r.changes.length?r.issue===null||r.issue.kind==='stair':['drawing','opening','stair'].includes(r.issue?.kind),'지원하지 않는 보정 대상입니다.');
  const used=new Set();
  for(const c of r.changes){
   fields(c,'field before after');
   const k=c.field;
   yes(typeof k==='string'&&own(keys,k)&&!used.has(k)&&flightKeys.includes(k)===!!r.issue&&
    (c.before===null||scalar(k,c.before))&&scalar(k,c.after),'중복 또는 잘못된 보정값');
   used.add(k);
  }
 }else{
  yes(r.issue&&r.changes.length===0&&Array.isArray(r.attachments)&&r.attachments.length<=3,'v2는 수치 적용 없이 검토만 합니다.');
  for(const a of r.attachments){
   fields(a,'kind data');
   yes(['photo','capture'].includes(a.kind)&&typeof a.data==='string'&&a.data.length<1600000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(a.data),'JPEG 첨부 파일만 허용합니다.');
   const b=atob(a.data.split(',')[1]);yes(b.startsWith('\xff\xd8\xff')&&b.endsWith('\xff\xd9'),'손상된 JPEG입니다.');
  }
  if(r.proposal!==null){
   const p=r.proposal;fields(p,'kind first second area flights landing');
   yes(id(p.first)&&['entrance','landing'].includes(p.kind)&&Array.isArray(p.flights),'알 수 없는 연결 제안');
   if(p.kind==='entrance')yes(p.second===null&&p.area===null&&p.landing===null&&r.issue.kind==='stair'&&r.issue.id===p.first&&p.flights.length===1,'현관 계단 대상 오류');
   else{
    issue(p.landing);
    yes(p.flights.length===2&&id(p.second)&&p.first!==p.second&&['space','zone'].includes(p.landing.kind)&&
     p.area===(p.landing.kind==='space'?p.landing.spaceUuid:p.landing.id)&&
     (r.issue.kind==='stair'?[p.first,p.second].includes(r.issue.id):D.canonical(r.issue)===D.canonical(p.landing)),'계단참과 요청 대상 불일치');
   }
   p.flights.forEach((a,i)=>{
    fields(a,'id upDirection treads risers');
    yes(a.id===(i?p.second:p.first)&&[1,-1].includes(a.upDirection)&&Number.isInteger(a.treads)&&a.treads>0&&(a.risers===null||scalar('risers',a.risers)),'계단 방향 또는 단수 오류');
   });
  }
 }
 return r;
}
// Only technical receipts. No request text, image or owner geometry in storage.
const storage='pieni.corrections.140.',memo=new Map();
function get(k){try{return JSON.parse(localStorage.getItem(storage+k))||memo.get(k);}catch{return memo.get(k);}}
function put(k,value){memo.set(k,value);try{localStorage.setItem(storage+k,JSON.stringify(value));return true;}catch{return false;}}
function remember(pkg){
 if(pkg?.schemaVersion!==2||!hash(pkg.packageRevision))return;
 const rows=pkg.drawingModel.versions.map(v=>{const r=pkg.drawingModel.records[v.drawingId];return [v.drawingId,r.revision,r.fingerprint];});
 put('source.'+pkg.packageRevision,{packageId:pkg.packageId,partial:pkg.scope.kind==='partial',rows});
}
function receipt(r){
 const a=get('request.'+r.requestId.toLowerCase());
 yes(!a||a.digest===D.hash(r),'요청 ID가 같지만 내용이 다릅니다. 발신자에게 확인하세요.');
 return a;
}
function mark(r,status,info={}){
 const a=receipt(r);
 return put('request.'+r.requestId.toLowerCase(),{...a,...info,status,digest:D.hash(r)});
}
function target(s,r){
 const t=r.target,m=s.drawingModel,f=s.floors.find(x=>x.id===t.drawingId),v=V.row(s,t.drawingId);
 yes(V.enabled(s)&&m.packageId===t.packageId&&f&&v&&t.buildingId===f.buildingId&&id(t.levelId)&&t.levelId===v.levelId,'프로젝트·건물·도면·물리층이 일치하지 않습니다.');
 yes(t.frameId===(f.spatial?.frameId??null),'공통 좌표계가 변경되었습니다.');
 yes(t.revision&&t.fingerprint&&t.packageRevision,'원본 리비전 정보가 부족합니다.');
 return {f,v,m,record:m.records[f.id],objects:V.objects(s,f.id)};
}
function inspect(s,r){
 const a=receipt(r),{f,v,m,record,objects}=target(s,r),t=r.target,i=r.issue;
 const find=k=>objects.find(o=>o.id===k);
 if(a?.applied&&m.records[a.applied]?.fingerprint===a.result)throw Error('이미 반영한 요청입니다. 승인본 전달 상태를 확인하세요.');
 if(a?.applied&&a.applied!==t.drawingId&&m.records[a.applied])throw Error('이 요청으로 이미 만든 변경 도면이 수정되었습니다. 최신 상태를 검토하세요.');
 let obj;
 if(i){
  if(i.kind==='drawing')yes(i.id===f.id,'다른 도면을 가리킵니다.');
  else if(i.kind==='opening'){obj=f.spatial?.openings?.find(o=>o.id===i.id);yes(obj,'개구부가 없습니다.');}
  else if(i.kind!=='zone'){
   obj=find(i.id);yes(obj&&obj.type===i.kind,'객체 ID 또는 종류 불일치');
   if(i.kind==='space')yes(obj.spaceUuid===i.spaceUuid,'공간 UUID 불일치');
   if(i.kind==='stair'&&(i.physicalId!=null||r.changes.length))yes(id(i.physicalId)&&i.physicalId===obj.stairLink?.physicalId,'물리 계단 ID 불일치');
  }
 }
 const changes=r.changes.map(c=>{
  const k=group(c.field),actual=(k==='stairLink'?obj:f)?.[k]?.[c.field]??null;
  return {...c,actual};
 });
 yes(!changes.length||!changes.every(c=>c.actual===c.after),'이미 목표값과 일치합니다.');
 yes(record.revision===t.revision&&record.fingerprint===t.fingerprint&&V.content(s,v)===t.fingerprint,'요청 이후 원본 도면이 변경되었습니다. 새 요청이 필요합니다.');
 const proof=get('source.'+t.packageRevision);
 const issued=proof?.packageId===t.packageId&&proof.rows?.some(([d,n,h])=>d===f.id&&n===t.revision&&h===t.fingerprint);
 if(!issued){
  let match=false;
  try{match=M.planVersionPackage.make(s,{styles:s.toolSettings?.planObjectStyles||{}}).packageRevision===t.packageRevision;}catch{}
  yes(match,'원본 전체·부분 패키지의 출처를 확인할 수 없습니다. 당시 PPKG를 대조하세요.');
 }
 const mismatch=changes.find(c=>c.actual!==c.before);
 if(mismatch)throw Error(keys[mismatch.field]+' 불일치 · 요청 당시 '+(mismatch.before??'미지정')+' / 현재 '+(mismatch.actual??'미지정')+' / 요청값 '+mismatch.after);
 if(changes.some(c=>group(c.field)==='viewAlignment'))yes(t.frameId&&f.viewAlignment,'정렬 기준이 없어 자동 보정을 보류합니다.');
 if(obj?.stairLink&&changes.length){
  const physical=objects.filter(o=>o.stairLink?.physicalId===i.physicalId);
  yes(physical.length===1,'동일한 물리 계단 표현이 여러 개입니다.');
 }
 for(const flight of r.proposal?.flights||[]){
  const o=find(flight.id);
  yes(o?.type==='stair'&&M.planStair.rectangular(o)&&(o.upDirection??1)===flight.upDirection&&o.treadCount===flight.treads&&
   (o.stairLink?.risers??null)===flight.risers,'실제 UP 방향·단수·구간 정보가 요청과 다릅니다.');
 }
 const landing=r.proposal?.landing;
 if(landing?.kind==='space')yes(find(landing.id)?.type==='space'&&find(landing.id).spaceUuid===landing.spaceUuid,'계단참 공간 출처가 다릅니다.');
 return {f,v,m,objects,obj,changes,partial:!!proof?.partial};
}

const localDate=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
const snapshot=s=>({...s,floors:structuredClone(s.floors),objects:s.objects.map(o=>o.floorId?structuredClone(o):o),buildings:structuredClone(s.buildings),drawingModel:M.planBackgrounds.copyModel(s.drawingModel)});
function branch(s,r,opt,uid){
 const src=r.target.drawingId;
 const res=V.fork(s,{sourceDrawingId:src,sourceFingerprint:r.target.fingerprint,name:opt.name||V.row(s,src).name+' · 정정',description:'도면 수정',modifiedDate:opt.date||localDate(),appliedDate:null,planned:!!opt.planned},{uid});
 return res.state;
}
function linksSafe(s,f,changed,issues){
 const current=new Set(s.drawingModel.versions.filter(v=>v.current&&v.levelId!==V.row(s,f.id).levelId).map(v=>v.drawingId));
 current.add(f.id);
 const links=s.objects.filter(o=>o.stairLink&&current.has(o.floorId)&&s.floors.some(x=>x.id===o.floorId&&x.buildingId===f.buildingId));
 for(const stair of changed){
  const l=stair.stairLink;yes(l,'기존 구간 연결이 없습니다.');
  const seen=new Set();let item=l;
  while(item){
   yes(!seen.has(item.physicalId),'계단이 순환 연결됩니다.');seen.add(item.physicalId);
   yes(links.filter(x=>x.stairLink.physicalId===item.physicalId).length===1,'다른 계단 표시와 충돌합니다.');
   if(!item.nextId)break;
   const next=links.find(o=>o.stairLink.physicalId===item.nextId)?.stairLink;
   yes(next,'다음 구간을 확인할 수 없습니다.');
   yes(item.endZ==null||next.startZ==null||Math.abs(item.endZ-next.startZ)<=1,'다음 구간과 중간참 높이가 연결되지 않습니다.');
   item=next;
  }
  const prev=links.filter(o=>o.stairLink.nextId===l.physicalId);
  if(l.location==='outside'&&!l.fromLevelId&&l.toLevelId&&!l.nextId)yes(!prev.length,'다른 계단에 이어지는 구간입니다. 외부 지면에서 바로 진입할 수 없습니다.');
  yes(prev.length<=1&&prev.every(x=>x.stairLink.endZ==null||l.startZ==null||Math.abs(x.stairLink.endZ-l.startZ)<=1),'이전 구간과 충돌합니다.');
  for(const [k,h] of [['fromLevelId','startZ'],['toLevelId','endZ']])if(l[k]){
   const dest=s.floors.find(x=>current.has(x.id)&&V.row(s,x.id).levelId===l[k]);
   yes(dest,'연결층의 도면을 현재 범위에서 확인할 수 없습니다.');
   const z=dest.architecture?.elevation;
   yes(z==null||l[h]==null||Math.abs(z-l[h])<=1,'계단 높이가 연결층의 기준고와 다릅니다.');
   if(l.location!=='outside'&&!dest.spatial?.openings?.some(o=>o.kind==='stair'))issues.push(dest.name+' · 계단실 개구부를 확인하세요.');
  }
 }
}
// Both entry points work on detached drafts. Never infer an elevation from a tread count.
function connect(first,second,room,levelId,uid){
 const link=o=>o.stairLink??={version:1,physicalId:uid('flight'),location:'unknown',travel:'up'};
 yes(first?.type==='stair'&&M.planStair.rectangular(first),'직사각형 계단을 선택하세요.');
 const l=link(first);yes(l.travel==='up','확정된 진행 방향과 다릅니다.');
 if(!second){
  yes(l.location!=='inside'&&!l.fromLevelId&&!l.nextId&&!l.landingSpaceUuid&&(!l.toLevelId||l.toLevelId===levelId),'기존 내부·층간 계단 연결과 모순됩니다.');
  l.location='outside';l.toLevelId=levelId;return;
 }
 yes(first!==second&&M.planStair.rectangular(second)&&first.floorId===second.floorId&&room?.floorId===first.floorId&&room.spaceUuid,'같은 도면의 다른 계단과 공간을 선택하세요.');
 const u=link(second);
 yes(u.travel==='up'&&!l.toLevelId&&!u.fromLevelId&&(!l.nextId||l.nextId===u.physicalId),'이미 확정된 층·구간 연결과 충돌합니다.');
 yes(!l.landingSpaceUuid||l.landingSpaceUuid===room.spaceUuid,'다른 계단참이 이미 연결돼 있습니다.');
 yes(S.touch(first,room,true)&&S.touch(second,room,false),'오름 끝과 다음 시작이 참에 닿지 않습니다. 300 mm 이내인지 확인하세요.');
 l.landingSpaceUuid=room.spaceUuid;l.nextId=u.physicalId;room.architecturalRole='landing';
}
function stage(s,r,opt,uid,uuidFn){
 const before=inspect(s,r),issues=[],notes=[],forked=opt.fork||V.readonly(s,before.f.id);
 const next=forked?branch(s,r,opt,uid):snapshot(s);
 const fid=forked?next.activeFloorId:before.f.id, v=V.row(next,fid), f=next.floors.find(x=>x.id===fid),objects=V.objects(next,fid);
 next.activeFloorId=fid;next.activeBuildingId=f.buildingId;
 const obj=k=>objects.find(x=>forked?v.origins[x.id]?.sourceObjectId===k:x.id===k);
 const changed=[],p=r.proposal,edit=o=>yes(o&&V.editable(next,o),'숨기거나 잠근 레이어의 객체입니다.');
 if(r.changes.length){
  const selected=before.changes.filter(c=>!opt.use||opt.use.includes(c.field));yes(selected.length,'적용할 보정값을 선택하세요.');
  for(const c of selected){
   const k=group(c.field);let o=f;
   if(k==='stairLink'){o=obj(r.issue.id);edit(o);if(!changed.includes(o))changed.push(o);}
   if(!o[k])o[k]=k==='spatial'?{version:1}:{};
   o[k][c.field]=c.after;notes.push(keys[c.field]+' '+(c.actual??'미지정')+' → '+c.after);
  }
 }else if(p){
  const first=obj(p.first);edit(first);changed.push(first);
  if(p.kind==='entrance'){
   connect(first,null,null,v.levelId,uid);
   notes.push('외부 지면 → '+f.name+' · UP '+(first.upDirection??1)+' · 높이 추정 없음');
  }else{
   const second=obj(p.second);edit(second);changed.push(second);
   let room=objects.find(o=>o.type==='space'&&o.spaceUuid===(p.landing.kind==='space'?p.landing.spaceUuid:opt.room));
   if(!room&&p.landing.kind==='zone'&&opt.room==='@zone'&&opt.boundary){
    const q=structuredClone(p.landing.polygon), seed=q.reduce((a,x)=>({x:a.x+x.x/4,y:a.y+x.y/4}),{x:0,y:0});
    const areaM2=Math.abs(cross(q[0],q[1],q[2])+cross(q[0],q[2],q[3]))/2e6;
    // Boundary contact is permitted. Reject interior overlap even for crossing thin rectangles.
    const overlaps=(poly,other)=>{
     const interior=(p,shape)=>{
      let hit=false;
      for(let j=0;j<shape.length;j++){
       const a=shape[j],b=shape[(j+1)%shape.length];
       if(Math.abs(cross(a,b,p))<1e-6&&(p.x-a.x)*(p.x-b.x)+(p.y-a.y)*(p.y-b.y)<=0)return false;
       if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
      }
      return hit;
     };
     const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
     const part=(p,q)=>p.some((a,i)=>interior(a,q)||interior(middle(a,p[(i+1)%p.length]),q));
     if(interior(seed,other)||part(poly,other)||part(other,poly))return true;
     return poly.some((a,i)=>other.some((c,j)=>{
      const b=poly[(i+1)%poly.length],d=other[(j+1)%other.length];
      return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
     }));
    };
    yes(!objects.some(x=>x.type==='space'&&x.polygon?.length&&(overlaps(q,x.polygon))),'기존 공간과 겹칩니다. 실제 공간을 직접 지정하세요.');
    room={type:'space',id:uid('space'),floorId:fid,layerId:'spaces',spaceUuid:uuidFn(),name:'계단참',spaceType:'unspecified',seed,polygon:q,wallIds:[],areaM2,managedAreaM2:null,managedAreaSource:null,areaMode:'calculated',manualAreaM2:null,invalid:false};
    next.objects.push(room);edit(room);
   }else{yes(room,'실제 계단참 공간을 지정하거나 경계를 확인하세요.');edit(room);}
   connect(first,second,room,v.levelId,uid);
   notes.push('UP '+p.first+' → '+room.name+' → '+p.second,'공간 UUID '+room.spaceUuid);
  }
 }else yes(forked,'직접 편집을 열어 수정하세요.');
 if(changed.length)linksSafe(next,f,changed,issues);
 const h=S.explicitHeight(next.buildings.find(x=>x.id===f.buildingId),f);
 for(const x of next.floors){
  if(!V.row(next,x.id)?.current||x.buildingId!==f.buildingId||f.spatial?.rank==null||x.spatial?.rank==null||V.row(next,x.id).levelId===v.levelId)continue;
  if(x.spatial.rank===f.spatial.rank)throw Error('현재 물리층 순서가 중복됩니다.');
  const lo=x.spatial.rank<f.spatial.rank?x:f,hi=lo===x?f:x;
  const height=S.explicitHeight(next.buildings.find(a=>a.id===f.buildingId),lo);
  if(hi.spatial.rank-lo.spatial.rank===1&&height&&Number.isFinite(hi.architecture?.elevation)&&Number.isFinite(lo.architecture?.elevation)){
   const delta=lo.architecture.elevation+height-hi.architecture.elevation;
   if(Math.abs(delta)>1)issues.push(lo.name+' → '+hi.name+' · 기준고와 층고 차이 '+Math.round(delta*100)/100+' mm. 인접 층은 변경하지 않습니다.');
  }
 }
 if(f.architecture?.floorHeight==null&&h!=null)notes.push('상속 층고 '+h+' mm');
 if(f.spatial?.ceiling>h&&h)issues.push('천장이 층고보다 높습니다.');
 M.planArchitecture.validate(next);
 S.validate(next,[S.capability,'plan.landing.v1']);
 next.drawingModel=V.sync(next);V.validate(next);
 const result=next.drawingModel.records[fid];
 yes(forked||result.fingerprint!==r.target.fingerprint,'이미 같은 상태입니다.');
 return {next,fid,notes,issues,selected:changed[0]?.id||obj(r.issue?.id)?.id,forked,result};
}
function subject(s,r,fid){
 const i=r.issue;
 if(!i||['zone','drawing'].includes(i.kind))return null;
 if(i.kind==='opening')return D.hash(s.floors.find(x=>x.id===fid)?.spatial?.openings?.find(x=>x.id===i.id)??null);
 const v=V.row(s,fid);
 const o=V.objects(s,fid).find(o=>fid===r.target.drawingId?o.id===i.id:v.origins[o.id]?.sourceObjectId===i.id);
 return D.hash(o??null);
}
function confirmResult(s,r,linkedId){
 const t=r.target,source=target(s,r),v=V.row(s,linkedId),record=s.drawingModel.records[linkedId];
 yes(v&&v.levelId===t.levelId&&record&&V.content(s,v)===record.fingerprint,'수정본을 다시 확인하세요.');
 if(linkedId===t.drawingId)yes(record.revision>t.revision&&record.fingerprint!==t.fingerprint,'도면을 먼저 수정하세요.');
 else yes(source.record.fingerprint===t.fingerprint&&v.sourceDrawingId===t.drawingId&&v.sourceFingerprint===t.fingerprint,'승인된 원본과 직접 연결된 변경 도면만 가능합니다.');
 const a=receipt(r);
 if(a?.manual===linkedId&&a.subject&&!a.applied)yes(subject(s,r,linkedId)!==a.subject,'선택된 대상이 아직 변경되지 않았습니다.');
 return record;
}
async function deliver(client,folder,account,pkg,name,current=()=>true){
 M.planVersionPackage.validate(pkg);
 const work=()=>sendCopy(client,folder,account,pkg,name,current);
 if(!globalThis.navigator?.locks)return work();
 return navigator.locks.request('pieniplan.delivery.'+D.hash([account.key,folder.id,pkg.packageRevision]),work);
}
async function sendCopy(client,folder,account,pkg,name,current){
 const revision=pkg.packageRevision,key='sent.'+D.hash([account.key,folder.id,revision]);
 const check=async()=>{
  yes(current(),'전달이 취소되었거나 도면이 달라졌습니다.');
  const user=await client.account(),dest=await client.deliveryMeta(folder.id);
  yes(user.key===account.key&&dest.name===folder.name&&dest.id===folder.id&&!dest.trashed&&dest.mimeType==='application/vnd.google-apps.folder'&&dest.capabilities?.canAddChildren,'계정 또는 폴더 쓰기 권한을 확인하세요.');
  yes(current(),'전달이 취소되었습니다.');
 };
 await check();const cached=get(key);
 if(cached?.done)throw Error('동일한 수정본을 이미 전달했습니다.');
 let fileId=cached?.fileId;
 const verify=async()=>{
  const remote=await client.deliveryMeta(fileId);
  yes(remote.id===fileId&&!remote.trashed&&remote.parents?.includes(folder.id),'전달 폴더가 일치하지 않습니다.');
  const copy=JSON.parse(await client.deliveryText(fileId));M.planVersionPackage.validate(copy);
  yes(copy.packageRevision===revision&&copy.packageId===pkg.packageId,'저장본 검증 실패');
  put(key,{fileId,done:true});return remote;
 };
 if(fileId){try{return await verify();}catch(e){if(e.message!=='remote-missing')throw e;}}
 else fileId=await client.reserve();
 await check();
 yes(put(key,{fileId}),'중복 방지 기록을 저장할 수 없습니다. 파일로 전달하세요.');
 const meta={id:fileId,name,parents:[folder.id],mimeType:'application/json',appProperties:{pieniApp:'PieniPlan',kind:'planDelivery',operation:revision}};
 await client.createFile(meta,new Blob([JSON.stringify(pkg)],{type:'application/json'}));
 return verify();
}
M.corrections=Object.freeze({connect,subject,keys,parse,remember,receipt,mark,inspect,stage,confirmResult,deliver,localDate,linksSafe});
})();


'use strict';

let activeLang = 'en';
const workerMessages = {
  en: {
    binary: 'Binary DXF is not supported. Save the file as ASCII DXF and try again.',
    structureStage: 'Structure', structureDetail: 'Checking DXF sections.',
    blocksStage: 'Blocks', blocksDetail: '{count} block definitions found',
    entitiesMissing: 'ENTITIES section was not found.',
    entitiesStage: 'Entities', entitiesDetail: '{count} entities checked',
    noEntities: 'No supported line entities were found.',
    unspecified: 'unspecified',
    readingStage: 'Reading', readingDetail: 'Reading the DXF file.',
    regionStage: 'Drawing region', regionDetail: 'Finding the main drawing region and external entities.',
    doneStage: 'Done', doneDetail: '{count} entities analyzed'
  },
  ko: {
    binary: '바이너리 DXF는 지원하지 않습니다. ASCII DXF로 저장해 주세요.',
    structureStage: '구조 분석', structureDetail: 'DXF 섹션을 확인하고 있습니다.',
    blocksStage: '블록 분석', blocksDetail: '{count}개 블록 정의 확인',
    entitiesMissing: 'ENTITIES 섹션을 찾지 못했습니다.',
    entitiesStage: '요소 분석', entitiesDetail: '{count}개 요소 확인',
    noEntities: '가져올 수 있는 선 요소가 없습니다.',
    unspecified: '미지정',
    readingStage: '읽기', readingDetail: 'DXF 파일을 읽고 있습니다.',
    regionStage: '도면 영역 분석', regionDetail: '주요 도면 영역과 외부 요소를 찾고 있습니다.',
    doneStage: '완료', doneDetail: '{count}개 요소 분석 완료'
  }
};
function wm(key, vars={}){
  let v=(workerMessages[activeLang]||workerMessages.en)[key]||workerMessages.en[key]||key;
  for(const [k,val] of Object.entries(vars))v=v.replaceAll(`{${k}}`,String(val));
  return v;
}

function send(id, data){ postMessage({id, ...data}); }
function progress(id, stage, ratio, detail=''){ send(id,{progress:{stage,ratio,detail}}); }

function q(arr,p){ if(!arr.length)return 0; const i=Math.max(0,Math.min(arr.length-1,Math.floor((arr.length-1)*p))); return arr[i]; }
function entityCenter(e){
  if(e.type==='line') return [(e.x1+e.x2)/2,(e.y1+e.y2)/2];
  if(e.type==='polyline'){ let x=0,y=0; for(const p of e.points){x+=p[0];y+=p[1]} return [x/e.points.length,y/e.points.length]; }
  if(e.type==='circle'||e.type==='arc') return [e.cx,e.cy];
  return [e.x||0,e.y||0];
}
function entityPoints(e){
  if(e.type==='line')return [[e.x1,e.y1],[e.x2,e.y2]];
  if(e.type==='polyline')return e.points||[];
  if(e.type==='circle'||e.type==='arc')return [[e.cx-e.r,e.cy-e.r],[e.cx+e.r,e.cy+e.r]];
  if(e.type==='text'||e.type==='point')return [[e.x,e.y]];
  return [];
}
function boundsForEntities(ents){
  let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;
  for(const e of ents){for(const p of entityPoints(e)){if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))continue; minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);miny=Math.min(miny,p[1]);maxy=Math.max(maxy,p[1]);}}
  return Number.isFinite(minx)?{minx,miny,maxx,maxy}:{minx:0,miny:0,maxx:1,maxy:1};
}
function robustMain(ents){
  if(ents.length<50) return {entities:ents,bounds:boundsForEntities(ents),outlierCount:0};
  const centers=ents.map(entityCenter).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
  const xs=centers.map(p=>p[0]).sort((a,b)=>a-b), ys=centers.map(p=>p[1]).sort((a,b)=>a-b);
  const mx=q(xs,.5), my=q(ys,.5);
  const dxs=centers.map(p=>Math.abs(p[0]-mx)).sort((a,b)=>a-b), dys=centers.map(p=>Math.abs(p[1]-my)).sort((a,b)=>a-b);
  const madx=Math.max(1,q(dxs,.5)), mady=Math.max(1,q(dys,.5));
  const tx=Math.max(madx*20,(q(xs,.99)-q(xs,.01))*1.35,1), ty=Math.max(mady*20,(q(ys,.99)-q(ys,.01))*1.35,1);
  const kept=ents.filter(e=>{const c=entityCenter(e);return Math.abs(c[0]-mx)<=tx&&Math.abs(c[1]-my)<=ty});
  if(kept.length<ents.length*.75) return {entities:ents,bounds:boundsForEntities(ents),outlierCount:0};
  return {entities:kept,bounds:boundsForEntities(kept),outlierCount:ents.length-kept.length};
}

function detectRegions(ents){
  const main=robustMain(ents), e=main.entities;
  if(e.length<20) return {mainBounds:main.bounds,outlierCount:main.outlierCount,candidates:[]};
  const b=main.bounds, w=Math.max(1,b.maxx-b.minx), h=Math.max(1,b.maxy-b.miny);
  const cols=70, rows=Math.max(30,Math.min(70,Math.round(cols*h/w)));
  const cellW=w/cols, cellH=h/rows;
  const counts=new Map(), members=new Map();
  for(let i=0;i<e.length;i++){
    const c=entityCenter(e[i]);
    let gx=Math.floor((c[0]-b.minx)/cellW), gy=Math.floor((c[1]-b.miny)/cellH);
    gx=Math.max(0,Math.min(cols-1,gx));gy=Math.max(0,Math.min(rows-1,gy));
    const k=gx+','+gy; counts.set(k,(counts.get(k)||0)+1); if(!members.has(k))members.set(k,[]);members.get(k).push(i);
  }
  const occupied=new Set([...counts].filter(([,n])=>n>=3).map(([k])=>k));
  const dilated=new Set(occupied);
  for(const k of occupied){const [x,y]=k.split(',').map(Number);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<cols&&ny<rows)dilated.add(nx+','+ny)}}
  const seen=new Set(), comps=[];
  for(const k of dilated){if(seen.has(k))continue;const stack=[k],cells=[];seen.add(k);while(stack.length){const cur=stack.pop();cells.push(cur);const [x,y]=cur.split(',').map(Number);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nk=(x+dx)+','+(y+dy);if(dilated.has(nk)&&!seen.has(nk)){seen.add(nk);stack.push(nk)}}}comps.push(cells)}
  const candidates=[];
  for(const cells of comps){
    const cellSet=new Set(cells), idx=[];
    for(const [k,arr] of members){if(cellSet.has(k))idx.push(...arr)}
    const uniq=[...new Set(idx)]; if(uniq.length<Math.max(35,e.length*.0025))continue;
    const eb=boundsForEntities(uniq.map(i=>e[i]));
    if((eb.maxx-eb.minx)<w*.006||(eb.maxy-eb.miny)<h*.006)continue;
    candidates.push({box:eb,count:uniq.length});
  }
  candidates.sort((a,b2)=>b2.count-a.count);
  const trimmed=candidates.slice(0,12).sort((a,b2)=> b2.box.maxy-a.box.maxy || a.box.minx-b2.box.minx);
  return {mainBounds:main.bounds,outlierCount:main.outlierCount,candidates:trimmed};
}

function dxfHeaderUnits(text){
  const lines=text.replace(/\r/g,'').split('\n');
  for(let i=0;i+3<lines.length;i+=2){if(lines[i].trim()==='9'&&lines[i+1].trim()==='$INSUNITS'){for(let j=i+2;j<Math.min(lines.length,i+14);j+=2){if(lines[j].trim()==='70'){const n=Number(lines[j+1].trim());if(Number.isFinite(n))return n}}}}
  return 0;
}
function dxfUnitInfo(code){const map={1:['inch',.0254],2:['ft',.3048],4:['mm',.001],5:['cm',.01],6:['m',1]};const v=map[code];return v?{code,label:v[0],metersPerUnit:v[1]}:{code:code||0,label:wm('unspecified'),metersPerUnit:null}}
function toPairs(text){const lines=text.replace(/\r/g,'').split('\n'),pairs=[];for(let i=0;i+1<lines.length;i+=2){const code=Number(lines[i].trim());if(Number.isFinite(code))pairs.push({code,value:lines[i+1].trim()})}return pairs}
function sectionRange(pairs,name){for(let i=0;i<pairs.length-1;i++){if(pairs[i].code===0&&pairs[i].value==='SECTION'&&pairs[i+1].code===2&&pairs[i+1].value===name){const s=i+2;for(let j=s;j<pairs.length;j++)if(pairs[j].code===0&&pairs[j].value==='ENDSEC')return[s,j]}}return[-1,-1]}
const num=(a,c,d=0)=>{const p=a.find(x=>x.code===c);const n=p?Number(p.value):d;return Number.isFinite(n)?n:d}, str=(a,c,d='')=>{const p=a.find(x=>x.code===c);return p?p.value:d};
function readRecord(pairs,i,end){if(i>=end||pairs[i].code!==0)return null;const type=pairs[i].value;i++;
  if(type==='POLYLINE'){const head=[];while(i<end&&pairs[i].code!==0)head.push(pairs[i++]);const verts=[];while(i<end&&pairs[i].code===0&&pairs[i].value==='VERTEX'){i++;const a=[];while(i<end&&pairs[i].code!==0)a.push(pairs[i++]);verts.push([num(a,10),num(a,20),num(a,42),num(a,70),num(a,30)])}if(i<end&&pairs[i].code===0&&pairs[i].value==='SEQEND')i++;return{type,a:head,verts,next:i}}
  const a=[];while(i<end&&pairs[i].code!==0)a.push(pairs[i++]);return{type,a,next:i};
}
function bulgeArc(a,b,bulge,layer){
  const dx=b[0]-a[0],dy=b[1]-a[1],chord=Math.hypot(dx,dy);if(chord<1e-9||Math.abs(bulge)<1e-9)return null;
  const theta=4*Math.atan(bulge),half=theta/2,sin=Math.sin(Math.abs(half));if(Math.abs(sin)<1e-9)return null;
  const radius=Math.abs(chord/(2*sin)),ux=dx/chord,uy=dy/chord,nx=-uy,ny=ux,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const offset=chord/(2*Math.tan(half)),cx=mid[0]+nx*offset,cy=mid[1]+ny*offset;
  const startAngle=Math.atan2(a[1]-cy,a[0]-cx)*180/Math.PI,sweep=theta*180/Math.PI;
  return{type:'arc',cx,cy,r:radius,startAngle,sweep,layer,sourceType:'LWPOLYLINE_BULGE'};
}
function polylinePrimitives(verts,closed,layer,sourceType){
  const out=[],count=closed?verts.length:verts.length-1;
  for(let i=0;i<count;i++){
    const v=verts[i],w=verts[(i+1)%verts.length],arc=bulgeArc([v.x,v.y],[w.x,w.y],v.bulge,layer);
    out.push(arc?{...arc,sourceType:sourceType+'_BULGE'}:{type:'line',x1:v.x,y1:v.y,x2:w.x,y2:w.y,layer,sourceType});
  }return out;
}
function primitiveFromRecord(r,defaultLayer='0'){
  const a=r.a, layer=str(a,8,defaultLayer)||defaultLayer;
  if(r.type==='LINE')return[{type:'line',x1:num(a,10),y1:num(a,20),x2:num(a,11),y2:num(a,21),layer}];
  if(r.type==='POINT'){
    const x=str(a,10),y=str(a,20),z=str(a,30,'0'),thickness=str(a,39,'0');
    if(![x,y,z,thickness].every(value=>value&&Number.isFinite(Number(value)))||Number(z)!==0||Number(thickness)!==0)return[];
    return[{type:'point',x:Number(x),y:Number(y),layer,...(num(a,60)!==0?{referenceInvisible:true}:{})}];
  }
  if(r.type==='POLYLINE'){
    // Only plain planar 2D chains. Reject unsupported geometry before installing any import.
    const flags=num(a,70,0);
    if(!Number.isInteger(flags)||(flags&~129)!==0||num(a,30)!==0||num(a,210)!==0||num(a,220)!==0||num(a,230,1)!==1)throw new Error('Unsupported DXF POLYLINE flags/elevation/extrusion');
    if(r.verts.some(v=>v[3]!==0||v[4]!==0))throw new Error('Unsupported DXF POLYLINE vertex flags/elevation');
    const closed=(flags&1)!==0;
    if(!r.verts.some(v=>v[2]))return r.verts.length>1?[{type:'polyline',points:r.verts.map(v=>v.slice(0,2)),closed,layer}]:[];
    return polylinePrimitives(r.verts.map(v=>({x:v[0],y:v[1],bulge:v[2]||0})),closed,layer,'POLYLINE');
  }
  if(r.type==='LWPOLYLINE'){
    if((num(a,70)&~129)!==0||num(a,38)!==0||num(a,210)!==0||num(a,220)!==0||num(a,230,1)!==1)throw new Error('Unsupported DXF LWPOLYLINE flags/elevation/extrusion');
    const verts=[];let cur=null;
    for(const p of a){
      if(p.code===10){if(cur&&Number.isFinite(cur.x)&&Number.isFinite(cur.y))verts.push(cur);cur={x:Number(p.value),y:NaN,bulge:0};}
      else if(p.code===20&&cur)cur.y=Number(p.value);
      else if(p.code===42&&cur)cur.bulge=Number(p.value)||0;
    }
    if(cur&&Number.isFinite(cur.x)&&Number.isFinite(cur.y))verts.push(cur);
    if(verts.length<2)return[];
    return polylinePrimitives(verts,(num(a,70,0)&1)!==0,layer,'LWPOLYLINE');
  }
  if(r.type==='CIRCLE')return[{type:'circle',cx:num(a,10),cy:num(a,20),r:Math.abs(num(a,40)),layer}];
  if(r.type==='ARC'){
    const cx=num(a,10),cy=num(a,20),rr=Math.abs(num(a,40)),startAngle=num(a,50),endAngle=num(a,51);let sweep=((endAngle-startAngle)%360+360)%360;if(sweep===0)sweep=360;
    return[{type:'arc',cx,cy,r:rr,startAngle,sweep,layer,sourceType:'ARC'}];
  }
  if(r.type==='TEXT'||r.type==='MTEXT'||r.type==='ATTRIB'||r.type==='ATTDEF'){
    const chunks=a.filter(x=>x.code===1||x.code===3).map(x=>x.value),dirX=num(a,11,NaN),dirY=num(a,21,NaN);
    const rotation=Number.isFinite(dirX)&&Number.isFinite(dirY)&&Math.hypot(dirX,dirY)>1e-9?Math.atan2(dirY,dirX)*180/Math.PI:num(a,50,0);
    return[{type:'text',x:num(a,10),y:num(a,20),text:chunks.join('').replace(/\\P/g,' '),height:Math.abs(num(a,40,180))||180,rotation,layer,sourceType:r.type}];
  }
  return[];
}
function transformPoint(p,bx,by,ix,iy,sx,sy,rot){const x=(p[0]-bx)*sx,y=(p[1]-by)*sy,r=rot*Math.PI/180;return[ix+x*Math.cos(r)-y*Math.sin(r),iy+x*Math.sin(r)+y*Math.cos(r)]}
function transformEntity(e,base,ins){const sx=ins.sx,sy=ins.sy,rot=ins.rot,layer=e.layer==='0'?(ins.layer||'0'):e.layer;const pt=p=>transformPoint(p,base.x,base.y,ins.x,ins.y,sx,sy,rot);
  if(e.type==='line'){const a=pt([e.x1,e.y1]),b=pt([e.x2,e.y2]);return{...e,x1:a[0],y1:a[1],x2:b[0],y2:b[1],layer}}
  if(e.type==='point'){
    const [x,y]=pt([e.x,e.y]);
    const layers=(e.referenceLayers||[e.layer]).map(name=>name==='0'?ins.layer:name);
    return{...e,x,y,layer,referenceLayers:[...new Set([ins.layer,...layers])],
      ...(ins.invisible||e.referenceInvisible?{referenceInvisible:true}:{})};
  }
  if(e.type==='polyline')return{...e,points:e.points.map(pt),layer};
  if(e.type==='circle'){if(Math.abs(Math.abs(sx)-Math.abs(sy))<=1e-12*Math.max(Math.abs(sx),Math.abs(sy))&&sx!==0&&sy!==0){const c=pt([e.cx,e.cy]);return{...e,cx:c[0],cy:c[1],r:e.r*Math.abs(sx),layer}}const pts=[];for(let k=0;k<=24;k++){const a=2*Math.PI*k/24;pts.push(pt([e.cx+e.r*Math.cos(a),e.cy+e.r*Math.sin(a)]))}return{type:'polyline',points:pts,closed:true,layer,sourceType:'CIRCLE',approximation:'nonuniform-insert'}}
  if(e.type==='arc'){if(Math.abs(Math.abs(sx)-Math.abs(sy))<=1e-12*Math.max(Math.abs(sx),Math.abs(sy))&&sx!==0&&sy!==0){const c=pt([e.cx,e.cy]);const flip=sx*sy<0?-1:1;return{...e,cx:c[0],cy:c[1],r:e.r*Math.abs(sx),startAngle:Math.atan2(sy*Math.sin(e.startAngle*Math.PI/180),sx*Math.cos(e.startAngle*Math.PI/180))*180/Math.PI+rot,sweep:e.sweep*flip,layer}}const pts=[];const steps=Math.max(8,Math.ceil(Math.abs(e.sweep)/10));for(let k=0;k<=steps;k++){const a=(e.startAngle+e.sweep*k/steps)*Math.PI/180;pts.push(pt([e.cx+e.r*Math.cos(a),e.cy+e.r*Math.sin(a)]))}return{type:'polyline',points:pts,closed:false,layer,sourceType:e.sourceType||'ARC',approximation:'nonuniform-insert'}}
  if(e.type==='text'){const a=pt([e.x,e.y]);const scale=(Math.abs(sx)+Math.abs(sy))/2;return{...e,x:a[0],y:a[1],height:(e.height||180)*scale,rotation:(e.rotation||0)+rot,layer}}
  return e;
}
// Read definitions without interpreting geometry. Only reachable INSERT definitions are validated.
function parseBlocks(pairs){
  const [s,e]=sectionRange(pairs,'BLOCKS'),blocks=new Map();if(s<0)return blocks;let i=s;
  while(i<e){const r=readRecord(pairs,i,e);if(!r){i++;continue}i=r.next;if(r.type!=='BLOCK')continue;
    const name=str(r.a,2)||str(r.a,3),base={x:num(r.a,10),y:num(r.a,20)},records=[];
    while(i<e){const rr=readRecord(pairs,i,e);if(!rr){i++;continue}i=rr.next;if(rr.type==='ENDBLK')break;records.push(rr)}
    if(name)blocks.set(name,{base,records});
  }return blocks;
}
function parseDxf(text,id){
  if(/^AutoCAD Binary DXF/i.test(text.trim()))throw new Error(wm('binary'));
  const pairs=toPairs(text);progress(id,wm('structureStage'),.08,wm('structureDetail'));
  const blocks=parseBlocks(pairs);progress(id,wm('blocksStage'),.20,wm('blocksDetail',{count:blocks.size.toLocaleString()}));
  const [s,e]=sectionRange(pairs,'ENTITIES');if(s<0)throw new Error(wm('entitiesMissing'));
  const entities=[],usedBlocks=new Set(),omittedByType={};let ignored=0,expandedInserts=0,i=s,seen=0;
  function expand(r,chain=[]){
    if(r.type==='INSERT'){
      const name=str(r.a,2),b=blocks.get(name);
      if(!b)throw new Error(`Unresolved DXF INSERT: ${name}`);
      if(chain.includes(name)||chain.length>=64)throw new Error(`Cyclic/deep DXF INSERT: ${[...chain,name].join(' > ')}`);
      if(num(r.a,30)!==0||num(r.a,210)!==0||num(r.a,220)!==0||num(r.a,230,1)!==1||num(r.a,70,1)!==1||num(r.a,71,1)!==1)throw new Error(`Unsupported DXF INSERT elevation/extrusion/array: ${name}`);
      const ins={x:num(r.a,10),y:num(r.a,20),sx:num(r.a,41,1),sy:num(r.a,42,1),rot:num(r.a,50),layer:str(r.a,8,'0')||'0',invisible:num(r.a,60)!==0};
      if(!ins.sx||!ins.sy)throw new Error(`Invalid DXF INSERT scale: ${name}`);
      usedBlocks.add(name);expandedInserts++;const out=[];
      for(const rr of b.records)for(const be of expand(rr,[...chain,name]))out.push(transformEntity(be,b.base,ins));return out;
    }
    let prim;try{prim=primitiveFromRecord(r,'0')}catch(err){throw new Error(`${err.message} (${chain.length?'BLOCK '+chain.join(' > '):'ENTITIES'}; ${r.type}; handle ${str(r.a,5,'?')})`)}
    if(!prim.length&&!['SEQEND','ENDBLK'].includes(r.type)){ignored++;omittedByType[r.type]=(omittedByType[r.type]||0)+1}return prim;
  }
  while(i<e){const r=readRecord(pairs,i,e);if(!r){i++;continue}i=r.next;seen++;for(const ent of expand(r))entities.push(ent);
    if(seen%5000===0)progress(id,wm('entitiesStage'),Math.min(.65,.20+seen/50000*.45),wm('entitiesDetail',{count:seen.toLocaleString()}));
  }
  if(!entities.length)throw new Error(wm('noEntities'));
  const unit=dxfUnitInfo(dxfHeaderUnits(text)),layers=[...new Set(entities.flatMap(e=>[e.layer||'0',...(e.referenceLayers||[])]))].sort((a,b)=>a.localeCompare(b,activeLang==='ko'?'ko':'en'));
  return{entities,ignored,unit,layers,stats:{blocks:blocks.size,usedBlocks:usedBlocks.size,unusedBlocks:blocks.size-usedBlocks.size,expandedInserts,unresolvedInserts:0,sourceRecords:seen,omittedByType,approximatedCurves:entities.filter(e=>e.approximation).length}};
}

onmessage = (e) => {
  const {id,type,text,lang}=e.data||{};
  activeLang=String(lang||'en').toLowerCase().startsWith('ko')?'ko':'en';
  if(type!=='parseAndAnalyze')return;
  try{
    progress(id,wm('readingStage'),.02,wm('readingDetail'));
    const raw=parseDxf(text,id);
    progress(id,wm('regionStage'),.78,wm('regionDetail'));
    const geometry=raw.entities.filter(e=>e.type!=='point');
    const analysis=geometry.length?detectRegions(geometry):{mainBounds:boundsForEntities(raw.entities),outlierCount:0,candidates:[]};
    raw.analysis=analysis;
    progress(id,wm('doneStage'),1,wm('doneDetail',{count:raw.entities.length.toLocaleString()}));
    send(id,{ok:true,result:raw});
  }catch(err){send(id,{ok:false,error:String(err?.message||err)})}
};

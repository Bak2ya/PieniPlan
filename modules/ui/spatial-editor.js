(()=>{
'use strict';
const M=globalThis.PieniPlanModules,V=M.planVersions,A=M.floorAlignment,S=M.planSpatial;
const copy=x=>structuredClone(x), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?String(Math.round(n*100)/100):'—', dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const style=`
#buildingSpatialBtn{white-space:nowrap;flex:none}
#sp139{width:min(1160px,96vw);max-height:94dvh;padding:0;border-radius:16px;background:var(--surface);color:var(--text);border:1px solid var(--border);box-shadow:0 20px 80px #0005;margin:auto;font-size:14px;line-height:1.5}
#sp139::backdrop{background:#0009}
#sp139 *{box-sizing:border-box}
#sp139 header,#sp139 footer,#sp139 nav,#sp139 .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#sp139 header,#sp139 footer,#sp139 nav{padding:12px 20px;background:var(--surface)}
#sp139 header{border-bottom:1px solid var(--border)}
#sp139 footer{position:sticky;bottom:0;border-top:1px solid var(--border)}
#sp139 h2{font-size:18px;margin:0 auto 0 0}
#sp139 h3{font-size:14px;margin:10px 0 6px}
#sp139 p{margin:8px 0;color:var(--text-2)}
#sp139 main{padding:0 20px 20px;display:grid;grid-template-columns:minmax(280px,34%) minmax(0,1fr);gap:18px}
#sp139 section,#sp139 aside{min-width:0}
#sp139 label{display:flex;flex-flow:column;gap:4px;min-width:0;color:var(--text-2);font-size:13px}
#sp139 input,#sp139 select,#sp139 button{font:inherit;line-height:1.3;border-radius:8px;height:auto;min-height:34px;padding:7px 10px;background:var(--bg);color:var(--text);border:1px solid var(--border-strong);max-width:100%}
#sp139 input,#sp139 select{width:100%;min-width:0}
#sp139 button{white-space:normal;cursor:pointer}
#sp139 :focus-visible{outline:2px solid var(--accent);outline-offset:1px}
#sp139 button.on,#sp139 button:hover{border-color:var(--accent);color:var(--accent)}
#sp139 button.primary{background:var(--accent);color:var(--bg);font-weight:650}
#sp139 :disabled{opacity:.6;cursor:default}
#sp139 .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
#sp139 .box{padding:12px;background:var(--bg);border-radius:10px;margin-bottom:10px;overflow:auto}
#sp139 figure{min-width:0;margin:0;background:var(--bg);border:1px solid var(--border);padding:8px;border-radius:10px}
#sp139 svg{display:block;width:100%;height:auto;max-height:34vh}
#sp139 svg[data-map]{cursor:crosshair}
#sp139 output{flex:1;min-width:120px;color:var(--accent);overflow-wrap:anywhere}
#sp139 table{width:100%;font-variant-numeric:tabular-nums;white-space:nowrap}
#sp139 td,#sp139 th{text-align:right;padding:5px}
#sp139 td:first-child,#sp139 th:first-child{text-align:left}
#sp139 .accent{color:var(--accent)}
#sp139 .warnings{max-height:210px;overflow:auto}
@media(max-width:800px){#sp139 main{grid-template-columns:minmax(0,1fr)}#sp139 footer{position:static}}
`;
function geometry(objects){
 const lines=[],snaps=[],walls=[];
 const add=p=>{if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))snaps.push(p);};
 for(const o of objects){
  const poly=o.polygon||o.vertices;
  if(o.type==='wall'&&o.a&&o.b){
   walls.push(o);lines.push([o.a,o.b]);add(o.a);add(o.b);add({x:(o.a.x+o.b.x)/2,y:(o.a.y+o.b.y)/2});
  }else if(o.type==='stair'||o.planNature==='column'){
   if(poly?.length){lines.push([...poly,poly[0]]);poly.forEach(add);add({x:poly.reduce((s,p)=>s+p.x,0)/poly.length,y:poly.reduce((s,p)=>s+p.y,0)/poly.length});}
   add(o.center);add(o.point);
  }
 }
 const cross=(p,q)=>p.x*q.y-p.y*q.x,sub=(p,q)=>({x:p.x-q.x,y:p.y-q.y});
 if(walls.length<=600)for(let i=0;i<walls.length;i++)for(let j=0;j<i;j++){
  const {a,b}=walls[i],{a:c,b:d}=walls[j],u=sub(b,a),v=sub(d,c),den=cross(u,v);
  if(!den||walls[i].geometry==='arc'||walls[j].geometry==='arc')continue;
  const k=cross(sub(c,a),v)/den,h=cross(sub(c,a),u)/den;
  if(k>0&&k<1&&h>0&&h<1)add({x:a.x+k*u.x,y:a.y+k*u.y});
 }
 return {lines,snaps,walls};
}
function open(s,uid,existing,commit,lang){
 const bid=s.activeBuildingId||s.floors.find(f=>f.id===s.activeFloorId)?.buildingId,b=s.buildings.find(x=>x.id===bid);
 const floors=copy(s.floors.filter(x=>x.buildingId===bid)),by=id=>floors.find(f=>f.id===id);
 if(!floors.length)throw Error('건물과 도면을 먼저 선택하세요.');
 const levels=copy(s.drawingModel.levels.filter(l=>l.buildingId===bid)),versions=s.drawingModel.versions,row=f=>versions.find(v=>v.drawingId===f.id),level=f=>levels.find(l=>l.id===row(f).levelId);
 const objects=s.objects.filter(o=>o.floorId&&by(o.floorId)&&(['wall','door','window','stair'].includes(o.type)||o.planNature==='column')).map(o=>o.type==='stair'?copy(o):o);
 const spaces=s.objects.filter(o=>o.type==='space'&&by(o.floorId)&&o.spaceUuid).map(copy);
 const stairs=objects.filter(o=>o.type==='stair'),geom=new Map(floors.map(f=>[f,geometry(objects.filter(o=>o.floorId===f.id))]));
 const editable=f=>!V.readonly(s,f.id),editStair=o=>!!o&&V.editable(s,o);
 let f=by(s.activeFloorId)||floors[0],base=by(f.viewAlignment?.referenceFloorId)||floors.find(x=>x.spatial?.frameId&&!x.viewAlignment?.referenceFloorId)||f;
 let tab=0,flight=stairs.find(o=>o.id===s.selectedObjectId),source=[],target=[],origin=false,notice='',maps={},draftHole={};
 const dialog=document.createElement('dialog');dialog.id='sp139';dialog.setAttribute('aria-labelledby','sp139title');
 const $=sel=>dialog.querySelector(sel),ss=x=>x.spatial??={version:1},opt=(id,value,name)=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(name)}</option>`;
 const field=(label,k,v,mode='number',extra='')=>`<label>${label}<input data-k="${k}" type="${mode}" ${mode==='number'?'step="any"':''} placeholder="미지정" value="${esc(v)}" ${extra}></label>`;
 const pick=(label,k,v,pairs,empty=false)=>`<label>${label}<select data-k="${k}">${empty?opt('',v,'미지정'):''}${pairs.map(([id,n])=>opt(id,v,n)).join('')}</select></label>`;
 const btn=(k,t,off=false)=>`<button type="button" data-do="${k}" ${off?'disabled':''}>${t}</button>`;
 const title=x=>(level(x).name===x.name?x.name:level(x).name+' / '+x.name)+(row(x).planned?' · 예정':row(x).current?'':' · 이력');
 
 const lock=x=>{if(!editable(x))throw Error('확정 이력입니다. 변경 도면을 만들어 편집하세요.');};
 const msg=t=>{notice=t;$('output').textContent=t;};
 const clear=()=>{source=[];target=[];origin=false;notice='';};
 function anchor(){
  if(!base.spatial?.frameId){lock(base);ss(base).frameId=uid('frame');base.viewAlignment={...A.normalize(base.viewAlignment),referenceFloorId:null};}
  return base.spatial.frameId;
 }
 function align(t){
  lock(f);if(f===base)throw Error('대상 도면을 선택하세요.');
  if(base.viewAlignment?.referenceFloorId===f.id)throw Error('기준과 대상이 서로를 참조합니다. 공통 원점을 먼저 다시 지정하세요.');
  let ref=base;const visited=new Set();
  while(ref?.viewAlignment?.referenceFloorId){
   if(visited.has(ref)||ref.viewAlignment.referenceFloorId===f.id)throw Error('기준 도면이 순환합니다. 공통 원점을 지정하세요.');
   visited.add(ref);ref=by(ref.viewAlignment.referenceFloorId);
  }
  const frameId=anchor();
  if(floors.some(x=>x.viewAlignment?.referenceFloorId===f.id&&x.spatial?.frameId&&x.spatial.frameId!==frameId))throw Error('기준 도면입니다. 먼저 해당 건물의 기준점을 지정하세요.');
  ss(f).frameId=frameId;f.viewAlignment={version:1,x:t.x,y:t.y,rotation:t.rotation,referenceFloorId:base.id,method:t.method||'manual'};
 }
 function rebase(point){
  lock(base);
  const prev=base.spatial?.frameId,delta=A.point(point,base.viewAlignment);
  const group=floors.filter(x=>x===base||prev&&x.spatial?.frameId===prev&&editable(x));
  if(floors.some(x=>!editable(x)&&x.spatial?.frameId&&group.includes(by(x.viewAlignment?.referenceFloorId))))throw Error('확정 이력이 참조하는 기준점은 변경할 수 없습니다.');
  const id=uid('frame');
  for(const x of group){
   const t=A.normalize(x.viewAlignment);
   x.viewAlignment={version:1,x:t.x-delta.x,y:t.y-delta.y,rotation:t.rotation,referenceFloorId:x===base?null:base.id,method:'manual'};
   ss(x).frameId=id;
  }
  clear();notice='새 원점 · 같은 좌표계의 편집 가능 도면 '+group.length+'개';
 }
 function plot(groups,w,h,key){
  const pts=groups.flatMap(([x,t])=>geom.get(x).snaps.map(p=>A.point(p,t)));
  if(!pts.length)return '<p>벽·기둥·계단 기준점 없음</p>';
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
  const scale=Math.min((w-30)/(x1-x0||1),(h-30)/(y1-y0||1));
  const xy=p=>[w/2+(p.x-(x1+x0)/2)*scale,h/2-(p.y-(y1+y0)/2)*scale];
  if(key)maps[key]=geom.get(groups[0][0]).snaps.map(p=>({p,q:xy(p)}));
  return `<svg viewBox="0 0 ${w} ${h}" ${key?'data-map="'+key+'"':''}>`+groups.map(([x,t,c,marks])=>{
   const holes=(x.spatial?.openings||[]).map(r=>{
    const p=M.planStair.footprint(r,r.width,r.depth,r.rotation);
    return '<polygon points="'+p.map(v=>xy(A.point(v,t)).join(',')).join(' ')+'" fill="var(--accent)" fill-opacity=".22" stroke="var(--accent)" stroke-dasharray="4 2"/>';
   }).join('');
   const path=geom.get(x).lines.map(line=>'M'+line.map(p=>xy(A.point(p,t)).join(',')).join('L')).join('');
   const dots=(marks||[]).map((p,i)=>{const [u,v]=xy(A.point(p,t));return `<circle cx="${u}" cy="${v}" r="6" fill="${c}"/><text x="${u+7}" y="${v}" fill="currentColor">${i+1}</text>`;}).join('');
   return `<path d="${path}" stroke="${c}" fill="none" opacity=".78" stroke-width="${c==='currentColor'?3:1.7}"/>`+dots+holes;
  }).join('')+'</svg>';
 }
 function section(){
  const fs=floors.filter(x=>row(x).current||x===f),known=fs.filter(x=>x.architecture?.elevation!=null);
  const zs=known.flatMap(x=>[x.architecture.elevation-(x.spatial?.slab||0),x.architecture.elevation+(S.explicitHeight(b,x)||0)]);
  const flights=stairs.filter(o=>fs.includes(by(o.floorId))&&o.stairLink?.startZ!=null&&o.stairLink.endZ!=null);
  for(const o of flights)zs.push(o.stairLink.startZ,o.stairLink.endZ);
  if(!zs.length)return '<p>기준고 또는 계단 양 끝 높이를 입력하면 단면이 나타납니다.</p>';
  const min=Math.min(...zs),max=Math.max(...zs),y=n=>220-190*(n-min)/Math.max(1000,max-min);
  return '<svg viewBox="0 0 640 252" role="img" aria-label="높이 단면">'+known.map(x=>{
   const z=x.architecture.elevation,d=x.spatial||{},c=x===f?'var(--accent)':'currentColor',top=z-(d.finish||0);
   return `<g fill="${c}"><text x="6" y="${y(z)-5}" font-size="13">${esc(x.name.slice(0,12))} · ${fmt(z)}</text>
    <rect x="144" width="480" y="${y(top)}" height="${Math.max(0,y(top-(d.slab||0))-y(top))}" opacity=".28"/>
    <path d="M144 ${y(z)}H624" stroke="${c}" stroke-width="2"/>
    ${d.ceiling?`<path d="M144 ${y(z+d.ceiling)}H624" stroke="${c}" stroke-dasharray="4 4"/>`:''}</g>`;
  }).join('')+flights.map((o,i)=>{
   const l=o.stairLink,x=160+440*i/flights.length,w=350/flights.length;
   const next=flights.findIndex(n=>n.stairLink.physicalId===l.nextId);
   const landing=next>=0&&Math.abs(flights[next].stairLink.startZ-l.endZ)<.01?440*(next-i)/flights.length-w:l.landing?16:0;
   return `<path d="M${x} ${y(l.startZ)} l${w} ${y(l.endZ)-y(l.startZ)} h${landing}" fill="none" stroke="var(--accent)" stroke-width="${o===flight?5:2}"/>`;
  }).join('')+'</svg>';
 }
 function preview(){
  const t=f.viewAlignment,l=flight?.stairLink;
  const fr=flight&&M.planStair.frame(flight);
  if(tab===1){
   const diff=source.length===2&&target.length===2?Math.abs(dist(...source)-dist(...target)):null;
   $('aside').innerHTML=`<div class="grid"><figure>① 기준 · ${esc(base.name)}${plot([[base,null,'currentColor',target]],320,198,'target')}</figure><figure>② 대상 · ${esc(f.name)}${plot([[f,null,'var(--accent)',source]],320,198,'source')}</figure></div>
   <div class="box">겹침 · 기준선 / <span class="accent">대상선</span>　${diff==null?'축척 1:1':'두 점 거리 차이 '+fmt(diff)+' mm · 축척 유지'}
   ${plot([[base,base.viewAlignment,'currentColor',target],[f,t,'var(--accent)',source]],640,256)}</div>`;
   return;
  }
  if(tab===3){
   $('aside').innerHTML='<div class="box">바닥 개구부 · 점선 / 선택 계단 · 모서리 표시'+plot([[f,null,'currentColor',flight?.polygon]],640,310)+'</div><p>사각 개구부의 좌표는 이 도면의 로컬 기준입니다. 선택 계단은 계단 연결에서 변경할 수 있습니다.</p>';
   return;
  }
  const warnings=S.inspect(b,floors,objects,versions);
  $('aside').innerHTML=(tab===2?`<div class="box">${plot([[f,null,'currentColor',flight?.polygon]],620,150)}폭 ${fmt(fr?.width)} · 단너비 ${fmt(l?.going)} · 단높이 ${fmt(l?.risers?Math.abs(l.endZ-l.startZ)/l.risers:null)} mm</div>`:'')+
   `<div class="box">2D 단면 · 높이 기준 개념도 (mm)${section()}<p>실선 바닥　점선 천장　채움 슬래브　사선 계단 · 가로 위치는 도식입니다.</p></div>
   <div class="box"><table><thead><tr><th>층 / 도면</th><th>순서</th><th>기준고</th><th>층고</th><th>정렬</th></tr></thead><tbody>${[...floors].sort((x,y)=>(x.spatial?.rank??Infinity)-(y.spatial?.rank??Infinity)).map(x=>`<tr class="${x===f?'accent':''}"><td>${esc(title(x))}</td><td>${fmt(x.spatial?.rank)}</td><td>${fmt(x.architecture?.elevation)}</td><td>${fmt(S.explicitHeight(b,x))}</td><td>${x.spatial?.frameId?x.viewAlignment?.referenceFloorId?'연결':'기준':'—'}</td></tr>`).join('')}</tbody></table></div>
   <h3>현재 도면 정합성 검사 · ${warnings.length}건 확인 필요</h3><div class="warnings">${warnings.map(x=>'<p>'+esc(x)+'</p>').join('')}</div>`;
 }
 function render(){
  const options=floors.map(x=>[x.id,title(x)]),lo=levels.map(l=>[l.id,l.name]);
  const d=f.spatial||{},a=f.architecture||{},t=A.normalize(f.viewAlignment),local=stairs.filter(o=>o.floorId===f.id);
  if(!local.includes(flight))flight=local[0];
  const l=flight?.stairLink||{},rd=!editable(f),lockFlight=!editStair(flight);
  let fields='';
  if(tab===0)fields=field('연결된 물리적 층 이름','levelName',level(f).name,'text','maxlength="255"')+`<p>이름은 같은 층의 모든 이력에 공통입니다. 도면 목록과 별개로 낮은 층부터 순서를 입력하세요. 지하층은 음수도 가능합니다.</p>
   <div class="grid">${field('실제 순서','rank',d.rank)}${field('기준고 Z','elevation',a.elevation)}${field('층고','floorHeight',a.floorHeight)}${field('슬래브 두께','slab',d.slab)}${field('바닥 마감 두께','finish',d.finish)}${field('천장 높이','ceiling',d.ceiling)}</div>
   <p>빈칸은 미지정입니다. 건물에서 상속한 층고는 표에만 표시합니다. 프로그램 기본 높이는 사용하지 않습니다.</p>
   ${btn('derive','입력한 층부터 빈 기준고 계산',rd)}
   <p>순서가 연속인 현재 층에 직접 설정 또는 상속한 층고만 더합니다. 계산 후 표를 확인하세요.</p>`;
  if(tab===1)fields=pick('기준 도면','base',base.id,options)+`<div class="row" style="margin-top:10px">${btn('origin','공통 원점 지정',!editable(base))}${btn('clear','점 선택 취소')}</div>
   <p>${origin?'① 기준에서 새 원점을 클릭하세요.':f===base?'원점을 지정하고 위에서 다른 대상 도면을 선택하세요.':source.length<target.length?'② 대상에서 대응점을 클릭하세요.':source.length===2?'두 점의 거리 차이를 확인하세요.':'① 기준에서 '+(target.length+1)+'번째 점을 선택하세요.'}</p>
   <p>벽 끝·교차·중점, 기둥과 계단의 중심·모서리에 맞춥니다. 두 번째 점 쌍은 회전을 결정합니다.</p>
   <div class="grid">${field('X 이동','x',t.x)}${field('Y 이동','y',t.y)}${field('반시계 회전 °','rotation',t.rotation)}</div>
   <div class="row">${btn('auto','자동 후보 보기',rd||base===f)}${btn('manual','입력값으로 연결',rd||base===f)}${btn('reset','대상 정렬 해제',rd)}</div>
   <p>원본 좌표와 축척을 유지합니다. 겹침은 구조선 약도입니다. 후보는 적용 전까지 저장되지 않습니다.</p>`;
  if(tab===2)fields=!flight?'<p>이 도면에 계단이 없습니다.</p>':pick('계단 구간','flight',flight.id,local.map((o,i)=>[o.id,(i+1)+' · '+o.id+' / '+(o.stairLink?.physicalId||'미연결')]))+
   `<p>같은 계단을 다른 도면에도 표시할 때만 같은 구간 ID를 지정하세요. 높이는 건물 기준 절대값입니다.</p>`+
   (!flight.stairLink?btn('link','구간 정보 입력',lockFlight):field('물리 구간 ID','physicalId',l.physicalId,'text')+`<div class="grid">${pick('출발층','fromLevelId',l.fromLevelId,lo,true)}${pick('도착층','toLevelId',l.toLevelId,lo,true)}${field('시작 Z','startZ',l.startZ)}${field('도착 Z','endZ',l.endZ)}
   ${pick('진행','travel',l.travel,[['up','상승'],['down','하강']])}${pick('구분','location',l.location,[['unknown','미지정'],['inside','내부'],['outside','외부']])}
   ${field('실제 단수','risers',l.risers)}${field('단너비','going',l.going)}${field('도착참 깊이','landing',l.landing)}${pick('다음 구간','nextId',l.nextId,[...new Set(stairs.map(x=>x.stairLink?.physicalId).filter(k=>k&&k!==l.physicalId))].map(k=>[k,k]),true)}</div>
   <div class="row">${btn('ends','층 기준고 가져오기',lockFlight)}${btn('unlink','연결 해제',lockFlight)}</div><p>평면 표시 ${esc(flight.treadCount??'—')}단 · 미입력 단수와 높이는 추정하지 않습니다.</p>`);
  if(tab===2&&flight){
   const rooms=spaces.filter(x=>x.floorId===f.id&&!x.invalid);
   const choices=local.filter(x=>x!==flight);
   const choose=(name,id,v,pairs)=>pick(name,id,v,pairs,true).replace('data-k=','id=');
   fields+='<div class="row">'+btn('entrance','외부 지면 → 이 층',lockFlight)+'</div><p>높이를 추정하지 않습니다. 두 구간을 이을 때는 아래쪽 계단부터 선택하세요.</p>';
   fields+='<div class="grid">'+choose('계단참 공간','landingRoom',l.landingSpaceUuid,rooms.map(x=>[x.spaceUuid,x.name+' · '+x.id]))+
    choose('위쪽 계단','landingUpper',l.nextId&&choices.find(x=>x.stairLink?.physicalId===l.nextId)?.id,choices.map(x=>[x.id,x.id]))+'</div>'+
    '<div class="row">'+btn('joinLanding','계단참 연결',lockFlight||!rooms.length||!choices.length)+btn('dropLanding','참 연결 해제',lockFlight||!l.landingSpaceUuid)+'</div>'+
    (!rooms.length?'<p>공간을 먼저 그리면 계단참으로 지정할 수 있습니다.</p>':'');
  }
  if(tab===3)fields=`<p>이 층 바닥의 개구부를 도면 로컬 좌표로 지정하세요. 기존 공간 면적은 바뀌지 않습니다.</p>
    <div class="grid">${pick('종류','kind',draftHole.kind||'stair',[['stair','계단실'],['lift','승강기'],['void','복층 · 보이드']])}${pick('연결층','toLevelId',draftHole.toLevelId,lo,true)}
    ${['x','y','width','depth','rotation'].map((k,i)=>field(['시작 X','시작 Y','폭','깊이','회전 °'][i],k,draftHole[k]??(k==='rotation'?0:''))).join('')}</div>
    <div class="row">${btn('outline','선택 계단 윤곽 사용',!flight||rd)}${btn('hole','개구부 등록',rd)}${btn('discard','비우기',rd)}</div>`+
   (d.openings||[]).map((o,i)=>`<p>${esc(o.kind)} · ${fmt(o.width)} × ${fmt(o.depth)}　${btn('remove'+i,'삭제',rd)}</p>`).join('');
  dialog.innerHTML=`<style>${style}</style><header><h2 id="sp139title">${esc(b.name)} · 층 정렬 및 단면</h2>${pick('대상 도면','floor',f.id,options)}</header>
   <nav>${['물리적 층','기준점 정렬','계단 연결','개구부'].map((n,i)=>`<button data-do="tab${i}" class="${tab===i?'on':''}" aria-pressed="${tab===i}">${n}</button>`).join('')}</nav>
   <main><section>${rd?'<p>확정 이력 · 읽기 전용</p>':''}${fields}</section><aside></aside></main>
   <footer><output aria-live="polite">${esc(notice||(!existing?'적용하면 날짜별 도면 관리가 시작됩니다.':'치수 단위 mm · 빈칸은 미지정'))}</output>${btn('cancel','취소')}<button class="primary" data-do="apply">건물 설정 적용</button></footer>`;
  for(const el of dialog.querySelectorAll('section [data-k]'))if(!['base','flight'].includes(el.dataset.k))el.disabled=rd||tab===2&&lockFlight||tab===1&&f===base;
  preview();
 }
 function checkDraft(next){
  for(const l of levels){
   const original=next.drawingModel.levels.find(x=>x.id===l.id);
   if(original.name===l.name)continue;
   if(!l.name||/[\x00-\x1f]/.test(l.name)||levels.some(x=>x!==l&&x.name.toLowerCase()===l.name.toLowerCase()))throw Error('층 이름을 중복 없이 입력하세요.');
   original.name=l.name;
  }
  const map=new Map([...stairs,...spaces].map(x=>[x.id,x]));
  next.floors=next.floors.map(x=>by(x.id)?copy(by(x.id)):x);
  next.objects=next.objects.map(o=>map.has(o.id)?copy(map.get(o.id)):o);
  const old=next.drawingModel.legacy?.drawingModel||next.drawingModel.legacy;
  for(const uuid of old?.retiredSpaceUuids||[]){
   const host=next.floors.find(x=>x.id===old.spaceOrigins?.[uuid]);
   if(!host||!editable(host)||host.spatial?.retiredSpaceUuids?.includes(uuid))continue;
   (ss(host).retiredSpaceUuids??=[]).push(uuid);
  }
  S.validate(next,[S.capability,'plan.landing.v1']);
 }
 function act(k){
  if(k==='cancel'){dialog.close();return;}
  if(k==='apply'){
   if(origin||target.length!==source.length)throw Error('대응점 지정을 마치거나 점 선택을 취소하세요.');
   if(Object.keys(draftHole).length)throw Error('개구부를 등록하거나 입력을 지우세요.');
   if(!dialog.querySelectorAll('input:invalid').length){commit(checkDraft);dialog.close();return;}
   throw Error('입력한 숫자를 확인하세요.');
  }
  if(k.startsWith('tab')){tab=Number(k.slice(3));clear();}
  if(k==='clear')clear();
  if(k==='origin'){clear();origin=true;}
  if(k==='reset'){
   lock(f);
   if(floors.some(x=>x.viewAlignment?.referenceFloorId===f.id))throw Error('다른 도면에서 참조 중입니다. 해당 연결부터 해제하세요.');
   delete f.viewAlignment;if(f.spatial)delete f.spatial.frameId;clear();
  }
  if(k==='manual'){align(A.normalize(f.viewAlignment));clear();}
  if(k==='auto'){
   const a=A.automatic(geom.get(f).walls,geom.get(base).walls,{referenceTransform:base.viewAlignment,referenceFloorId:base.id});
   if(!a.candidate)throw Error('대응점을 직접 지정하세요.');
   clear();align(a.candidate);
   notice=(a.ambiguous?'여러 후보 · ':'후보 · ')+'일치점 '+a.hits+' · RMS '+fmt(a.rms)+' mm · 적용 전 확인';
  }
  if(k==='derive'){
   const order=floors.filter(x=>row(x).current&&x.spatial?.rank!=null).sort((a,b)=>a.spatial.rank-b.spatial.rank);
   if(!order.includes(f)||f.architecture?.elevation==null||new Set(order.map(x=>x.spatial.rank)).size!==order.length)throw Error('현재 도면의 기준고와 중복 없는 순서가 필요합니다.');
   let n=0;
   for(let i=order.indexOf(f)+1;i<order.length;i++){
    const prev=order[i-1],x=order[i],h=S.explicitHeight(b,prev);
    if(!editable(x)||x.spatial.rank!==prev.spatial.rank+1||!h||x.architecture?.elevation!=null)break;
    (x.architecture??={}).elevation=prev.architecture.elevation+h;n++;
   }
   notice=n+'개 기준고 계산 · 적용 전에 확인하세요.';
  }
  if(['joinLanding','entrance','dropLanding'].includes(k)){
   lock(f);
   const joins=k==='joinLanding',drop=k==='dropLanding';
   const room=(joins||drop)?spaces.find(x=>x.floorId===f.id&&x.spaceUuid===(drop?flight.stairLink.landingSpaceUuid:$('#landingRoom').value)):null;
   const upper=joins?stairs.find(x=>x.floorId===f.id&&x.id===$('#landingUpper').value):null;
   if(!editStair(flight)||joins&&!editStair(upper)||(joins||drop)&&!editStair(room))throw Error('편집 가능한 계단과 실제 계단참 공간을 지정하세요.');
   const [a,b,c]=[flight,upper,room].map(copy);
   if(drop){
    delete a.stairLink.landingSpaceUuid;delete a.stairLink.nextId;
    if(!stairs.some(x=>x!==flight&&x.floorId===f.id&&x.stairLink?.landingSpaceUuid===c.spaceUuid))delete c.architecturalRole;
   }else{
    M.corrections.connect(a,b,c,level(f).id,uid);
    const draft={...s,floors,objects:stairs.map(o=>o===flight?a:o===upper?b:o)};
    M.corrections.linksSafe(draft,f,[a,b].filter(Boolean),[]);
   }
   flight.stairLink=a.stairLink;if(b)upper.stairLink=b.stairLink;
   if(c){if(c.architecturalRole)room.architecturalRole=c.architecturalRole;else delete room.architecturalRole;}
   notice='미리보기 · 적용을 눌러 확정하세요.';
  }
  if(k==='link')flight.stairLink={version:1,physicalId:uid('flight'),location:'unknown',travel:'up'};
  if(k==='unlink'){
   if(flight.stairLink.landingSpaceUuid)throw Error('참 연결을 먼저 해제하세요.');
   if(stairs.some(x=>x.stairLink?.nextId===flight.stairLink.physicalId))throw Error('앞 구간의 다음 구간 연결부터 해제하세요.');
   delete flight.stairLink;
  }
  if(k==='ends'){
   const l=flight.stairLink;
   for(const [key,z] of [['fromLevelId','startZ'],['toLevelId','endZ']]){
    const n=floors.find(x=>row(x).current&&row(x).levelId===l[key])?.architecture?.elevation;
    if(n!=null)l[z]=n;
   }
  }
  if(k==='outline'){
   if(!M.planStair.rectangular(flight))throw Error('직사각형 계단을 선택하세요.');
   const a=M.planStair.frame(flight);draftHole={...draftHole,x:a.origin.x,y:a.origin.y,width:a.width,depth:a.length,rotation:a.rotation};
  }
  if(k==='hole'){
   const h={id:uid('opening'),kind:'stair',rotation:0,...draftHole};
   if(!Number.isFinite(h.x)||!Number.isFinite(h.y)||!(h.width>0&&h.depth>0))throw Error('시작점과 양수 폭·깊이를 입력하세요.');
   (ss(f).openings??=[]).push(h);draftHole={};notice='개구부 등록 · 적용 전';
  }
  if(k==='discard')draftHole={};
  if(k.startsWith('remove'))ss(f).openings.splice(Number(k.slice(6)),1);
  render();
 }
 function run(cb){try{cb();}catch(error){msg(({'plan-spatial:height-direction':'시작·도착 높이와 상승·하강 방향을 확인하세요.','plan-spatial:rank':'층 순서는 정수로 입력하세요.','plan-spatial:flight':'구간 ID를 확인하세요.','plan-spatial:risers':'단수는 1 이상의 정수로 입력하세요.'})[error.message]||error.message);}}
 dialog.addEventListener('input',e=>run(()=>{
  const k=e.target.dataset.k;if(!k)return;
  const value=e.target.type==='number'?e.target.valueAsNumber:e.target.value.trim();
  if(k==='floor'||k==='base'||k==='flight'){
   if(k==='floor'){if(Object.keys(draftHole).length){e.target.value=f.id;throw Error('개구부를 등록하거나 비우세요.');}f=by(value);}
   if(k==='base')base=by(value);
   if(k==='flight')flight=stairs.find(o=>o.id===value);
   clear();render();return;
  }
  lock(f);
  const empty=e.target.value==='';if(e.target.validity.badInput)throw Error('숫자를 확인하세요.');
  if(k==='nextId'&&flight?.stairLink?.landingSpaceUuid){e.target.value=flight.stairLink.nextId;throw Error('참 연결을 먼저 해제하세요.');}
  if(k==='physicalId'&&stairs.some(x=>x.stairLink?.nextId&&x.stairLink.nextId===flight.stairLink.physicalId)){
   e.target.value=flight.stairLink.physicalId;throw Error('앞 구간의 연결을 해제한 뒤 ID를 수정하세요.');
  }
  if(k==='levelName'){level(f).name=value;preview();return;}
  if(tab===1){clear();align({...A.normalize(f.viewAlignment),[k]:empty?0:value});}
  else{
   const obj=tab===0?['floorHeight','elevation'].includes(k)?(f.architecture??={}):ss(f):tab===2?flight.stairLink:draftHole;
   if(empty)delete obj[k];else obj[k]=value;
   if(f.architecture&&!Object.keys(f.architecture).length)delete f.architecture;
  }
  msg('미리보기 · 아직 적용되지 않았습니다.');preview();
 }));
 dialog.addEventListener('click',e=>run(()=>{
  const cmd=e.target.closest('button')?.dataset.do;if(cmd)return act(cmd);
  const svg=e.target.closest('svg[data-map]');if(!svg)return;
  const key=svg.dataset.map,p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const hit=maps[key].map(x=>({...x,d:Math.hypot(x.q[0]-p.x,x.q[1]-p.y)})).sort((a,b)=>a.d-b.d)[0];
  if(!hit||hit.d>16)throw Error('기준선 모서리나 중심 가까이 클릭하세요.');
  if(origin){if(key!=='target')throw Error('① 기준 도면을 클릭하세요.');rebase(hit.p);}
  else{
   lock(f);if(f===base)throw Error('다른 대상 도면을 선택하세요.');
   if(key==='target'){
    if(target.length===2&&source.length===2)clear();
    if(target[0]&&dist(target[0],hit.p)<1e-6)throw Error('첫 번째 점과 다른 점을 고르세요.');
    target[source.length]=hit.p;
   }else{
    if(target.length<=source.length)throw Error('① 기준에서 먼저 선택하세요.');
    const points=[...source,hit.p];
    align(A.manual(points,target,{referenceTransform:base.viewAlignment,rotation:f.viewAlignment?.rotation||0}));
    source=points;notice='정렬 미리보기 · '+source.length+'쌍';
   }
  }
  render();
 }));
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 render();document.body.append(dialog);dialog.showModal();
}
M.spatialEditor={open};
})();


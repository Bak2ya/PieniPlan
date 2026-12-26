/* Review state stays in this window. Photos never enter project or delivery data. */
(()=>{
'use strict';
const M=globalThis.PieniPlanModules,C=M.corrections,V=M.planVersions,D=M.planDrawings;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
#ppReview{margin:auto;width:min(1040px,96vw);height:min(810px,94dvh);max-height:94dvh;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:18px;box-shadow:0 20px 80px #0005;font-size:14px;line-height:1.52;padding:0}
#ppReview[open]{display:flex;flex-direction:column}
#ppReview::backdrop{background:#0009}
#ppReview *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}
#ppReview header,#ppReview footer,#ppReview .actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#ppReview header,#ppReview footer{padding:14px 20px;border-bottom:1px solid var(--border)}
#ppReview footer{border:0;border-top:1px solid var(--border)}
#ppReview h2{font-size:19px;margin:0 auto 0 0}
#ppReview h3{font-size:15px;margin:0 0 10px}
#ppReview p{color:var(--text-2);margin:6px 0 10px}
#ppReview .hint{font-size:12px;color:var(--text-2)}
#ppReview main{flex:1;overflow:auto;padding:20px;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
#ppReview .intro{grid-column:1/-1;max-width:540px;text-align:center;align-self:center;margin:auto;line-height:1.8}
#ppReview button,#ppReview input:not([type=checkbox]),#ppReview select{background:var(--surface);color:var(--text);font:inherit;border-radius:8px;border:1px solid var(--border-strong);height:auto;min-height:40px;max-width:100%;padding:8px 13px;white-space:normal}
#ppReview button{cursor:pointer;word-break:keep-all}
#ppReview button:disabled{opacity:.55;cursor:default}
#ppReview button:hover{border-color:var(--accent)}
#ppReview button.primary{font-weight:650;background:var(--accent);color:var(--bg)}
#ppReview :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#ppReview section{background:var(--bg);border-radius:12px;padding:16px;margin:0 0 12px}
#ppReview label{display:flex;gap:8px;align-items:center;margin:8px 0}
#ppReview input[type=checkbox]{accent-color:var(--accent);width:18px;height:18px;flex:none}
#ppReview select{width:100%}
#ppReview label:has(select),#ppReview label:has(input:not([type=checkbox])){display:grid;gap:4px}
#ppReview .delta{margin-top:14px}
#ppReview label:has(input[type=checkbox]){word-break:keep-all}
#ppReview input:not([type=checkbox]){width:100%}
#ppReview .note{color:var(--text);white-space:pre-wrap;user-select:text}
#ppReview .accent,#ppReview output{color:var(--accent)}
#ppReview output{flex:1;min-width:128px}
#ppReview img{max-height:250px;max-width:100%;border-radius:8px;object-fit:contain}
#ppReview svg{display:block;width:100%;color:var(--text-2)}
#ppReview details{margin:10px 0}
#ppReview summary{cursor:pointer}
#ppReview .delta{border-left:3px solid var(--accent);padding:0 12px}
#ppReview .delta:empty,#ppReview [hidden]{display:none!important}
@media(max-width:740px){#ppReview main{grid-template-columns:1fr;padding:12px}#ppReview header,#ppReview footer{padding:10px}#ppReview footer output{flex-basis:100%}}
`;
const button=(k,t,primary=false)=>`<button type="button" data-action="${k}" class="${primary?'primary':''}">${t}</button>`;
const option=(v,t)=>`<option value="${esc(v)}">${esc(t)}</option>`;
function plot(s,fid,r,ids){
 const a=V.objects(s,fid),w=new Map(a.filter(o=>o.type==='wall').map(o=>[o.id,o]));
 const all=[],focus=[],paths=[],arrows=[];
 function draw(pts,hot,closed=false,arrow=false){
  if(!pts?.length||!pts.every(q=>Number.isFinite(q?.x)&&Number.isFinite(q?.y)))return;
  all.push(...pts);if(hot)focus.push(...pts);paths.push({pts,hot,closed,arrow});
 }
 for(const o of a){
  const hot=ids.includes(o.id),host=w.get(o.wallId);
  if(o.polygon)draw(o.polygon,hot,true);
  else if(host&&hot){const z=host.a,k=host.b;draw([{x:z.x+(k.x-z.x)*o.t,y:z.y+(k.y-z.y)*o.t}],true);}
  else if(o.a&&o.b)draw([o.a,o.b],hot);
  else if(hot)draw(o.vertices||[o.point||o.center],true);
  if(o.type==='stair'&&hot&&o.polygon?.length===4){
   const [a,b,c,d]=o.polygon,mid=(x,y)=>({x:(x.x+y.x)/2,y:(x.y+y.y)/2});
   const p=[mid(a,b),mid(c,d)];if(o.upDirection===-1)p.reverse();draw(p,true,false,true);
  }
 }
 if(r.issue.kind==='zone')draw(r.issue.polygon,true,true);
 if(r.issue.kind==='opening'){
  const o=s.floors.find(f=>f.id===fid)?.spatial?.openings?.find(o=>o.id===r.issue.id);
  if(o)draw(M.planStair.footprint(o,o.width,o.depth,o.rotation),true,true);
 }
 if(!all.length)return '';
 const points=focus.length?focus:all;
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;
 for(const p of points){x=Math.min(p.x,x);X=Math.max(p.x,X);y=Math.min(p.y,y);Y=Math.max(p.y,Y);}
 const k=Math.min(320/Math.max(X-x,1400),176/Math.max(Y-y,1100));
 const xy=p=>[220+(p.x-(x+X)/2)*k,125-(p.y-(y+Y)/2)*k];
 return '<svg viewBox="0 0 440 250" role="img" aria-label="도면 위치와 실제 오름 방향"><defs><marker id="ppArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>'+
 paths.sort((a,b)=>Number(a.hot)-Number(b.hot)).map(({pts,hot,closed,arrow})=>pts.length===1?`<circle cx="${xy(pts[0])[0]}" cy="${xy(pts[0])[1]}" r="8" fill="var(--accent)"/>`:
 `<path d="M${pts.map(p=>xy(p).join(',')).join('L')}${closed?'Z':''}" stroke="${hot?'var(--accent)':'currentColor'}" stroke-width="${hot?2.8:1.5}" fill="${closed&&hot?'var(--accent)':'none'}" fill-opacity=".13" opacity="${hot?1:.56}" ${arrow?'marker-end="url(#ppArrow)"':''}/>`).join('')+'</svg>';
}
let active=null;
async function decode(file,limit){
 if(!file||file.size>limit)throw Error('파일 크기를 확인하세요.');
 return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
}
async function photos(r){
 for(const a of r.attachments||[]){
  const img=new Image();img.src=a.data;await img.decode();
  if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>24000000)throw Error('사진 해상도가 너무 큽니다.');
 }
}
function open(api){
 const s=api.state;
 if(document.getElementById('ppReview'))return;
 if(active?.project!==s.projectId)active=null;
 const dialog=document.createElement('dialog');dialog.id='ppReview';dialog.setAttribute('aria-labelledby','ppReviewTitle');
 const $=q=>dialog.querySelector(q),all=q=>Array.from(dialog.querySelectorAll(q));
 let r=active?.r,ctx,draft,token,batch,dest,acct,busy=false,mode='read';
 dialog.innerHTML=`<style>${css}</style><header><h2 id="ppReviewTitle">도면 수정 요청</h2>${button('file','요청 열기')}${button('forget','검토 닫기')}</header><main></main><footer><output aria-live="polite"></output><div class="actions"></div></footer>
 <input hidden type="file" id="patchFile" accept=".ppatch"><input hidden type="file" id="patchProof" accept=".ppkg">`;
 const say=t=>$('output').textContent=t;
 const actions=html=>$('footer .actions').innerHTML=html;
 const stop=()=>{dialog.close();};
 const safeName=()=>('Plan_'+batch.activeDrawingId+'_r'+batch.drawingModel.records[batch.activeDrawingId].revision+'.ppkg').replace(/[^a-zA-Z0-9가-힣._-]/g,'_');
 const err=e=>say(({'permission':'Drive 쓰기 권한이 없습니다. 파일로 저장해 전달하세요.','network':'네트워크를 확인하세요. 다시 시도하면 전송된 사본부터 검사합니다.','auth-required':'저장 및 동기화에서 Google 계정을 다시 연결하세요.','remote-missing':'대상 폴더나 저장본을 찾지 못했습니다.','plan-spatial:height-direction':'층 높이와 상승·하강 방향이 모순됩니다.'})[e.message]||e.message);
 function fresh(){if(!api.current(token))throw Error('도면이 바뀌었습니다. 검토를 다시 여세요.');}
 function intro(note){
  $('main').innerHTML=`<div class="intro"><h2>현장 의견을 도면과 대조하세요</h2><p>FacilityManager에서 받은 .ppatch 파일을 선택하세요.<br>수치 보정과 객체별 검토 요청을 구분합니다.</p>
   ${button('file','수정 요청 파일 선택',true)}<p class="hint">파일을 열어도 도면이 바뀌거나 공유되지 않습니다.<br>요청은 발신 인증이 아닙니다. 전달 경로를 확인하세요.</p></div>`;
  actions(button('close','닫기'));say(note||'v1 · v2  /  개인 작업본에서 검토');
 }
 function head(images=true){
  const t=r.target,f=s.floors.find(x=>x.id===t.drawingId),b=s.buildings.find(x=>x.id===t.buildingId);
  return `<section><div class="hint">v${r.schemaVersion} · ${r.changes.length?'수치 보정':r.proposal?.kind==='entrance'?'외부 진입':r.proposal?'계단참 연결':'현장 메모'} · ${esc(r.createdAt.slice(0,10))}</div>
   <h3>${esc(b?.name||t.buildingId)}　/　${esc(f?.name||t.drawingId)}　·　r${esc(t.revision)}</h3>
   <p class="note">${esc(r.reason)}</p><details><summary>출처 및 대상 확인</summary>
   <p class="hint">요청　${esc(r.requestId)}<br>프로젝트　${esc(t.packageId)}<br>건물　${esc(t.buildingId)}<br>도면　${esc(t.drawingId)}<br>층　${esc(t.levelId)}<br>좌표계　${esc(t.frameId)}<br>대상　${esc(r.issue?.id||t.drawingId)}<br>도면 지문　${esc(t.fingerprint)}<br>수신본　${esc(t.packageRevision)}</p></details>
   ${(images?r.attachments||[]:[]).map((a,i)=>`<img alt="요청 사진 ${i+1}" src="${a.data}">`).join('')}</section>`;
 }
 function show(){
  mode='read';draft=null;batch=null;dest=null;ctx=null;token=api.token();
  if(!r)return intro();
  const old=C.receipt(r);
  if(old?.applied&&s.drawingModel?.records?.[old.applied]?.fingerprint===old.result){
   result(old.applied,'이미 반영한 요청 · 중복 적용하지 않습니다.');return;
  }
  if(old?.manual&&s.drawingModel?.records?.[old.manual]?.fingerprint!==old.baseline&&s.drawingModel?.records?.[old.manual]){
   try{C.confirmResult(s,r,old.manual);result(old.manual,'직접 수정한 결과를 검토하세요.');return;}catch{}
  }
  try{ctx=C.inspect(s,r);}catch(e){
   $('main').innerHTML=`<div>${head()}</div><section><h3>적용 보류</h3><p>${esc(e.message)}</p>${!V.enabled(s)?button('enable','날짜별 도면 관리 시작'):button('proof','원본 PPKG 대조')}<p class="hint">원본 대조는 작업 중인 도면을 교체하지 않습니다.</p></section>`;
   actions(button('hold','보류')+button('close','닫기'));err(e);return;
  }
  const p=r.proposal,manual=!r.changes.length&&!p,sealed=V.readonly(s,ctx.f.id),rooms=ctx.objects.filter(o=>o.type==='space'&&!o.invalid);
  const repeated=old?.applied&&!s.drawingModel.records[old.applied]||old?.applied===r.target.drawingId&&old?.result!==ctx.record.fingerprint;
  const ids=p?p.flights.map(o=>o.id):[r.issue?.id];
  if(p?.landing?.kind==='space')ids.push(p.landing.id);
  const chart=plot(s,ctx.f.id,{...r,issue:p?.landing||r.issue||{}},ids);
  const body=ctx.changes.map(c=>`<label><input type="checkbox" data-change="${c.field}" checked><span>${C.keys[c.field]}　${esc(c.actual??'미지정')} → <strong>${esc(c.after)}</strong> ${c.field==='rotation'?'°':c.field.endsWith('Id')||['rank','risers'].includes(c.field)?'':'mm'}</span></label>`).join('');
  const proposal=p?`<p class="note">${p.kind==='entrance'?'외부 지면 → '+esc(ctx.f.name):esc(p.first)+' → 계단참 → '+esc(p.second)}</p>
    ${p.flights.map(x=>`<p class="hint">${esc(x.id)} · UP ${x.upDirection>0?'+1':'−1'} · 표시 ${x.treads}단 · 실제 ${x.risers??'미지정'}</p>`).join('')}
    <p>실제 오름 방향을 확인하세요. 미상 높이와 단수는 비워 둡니다.</p>
    ${p.landing?.kind==='zone'?`<label>연결 공간<select id="patchRoom">${option('','공간 선택')}${rooms.map(x=>option(x.spaceUuid,x.name+' · '+x.id)).join('')}${option('@zone','경계 확인 후 새 공간 만들기')}</select></label>
    <label id="boundaryLine" hidden><input type="checkbox" id="patchBoundary">표시한 구역을 실제 계단참 경계로 확인했습니다.</label>`:''}`:'';
  const images=r.attachments?.length?`<section><h3>첨부 ${r.attachments.length}장</h3>${r.attachments.map((a,i)=>`<img alt="요청 사진 ${i+1}" src="${a.data}">`).join('')}</section>`:'';
  $('main').innerHTML=`<div>${head(false)}<section><h3>${r.issue?.kind==='zone'?'제안 구역':r.issue?esc(r.issue.id):'도면 전체'} · 대상 위치</h3>${chart}<div class="hint">강조선은 검토 대상, 화살표는 실제 UP 방향입니다.</div></section></div>
  <div><section><h3>${manual?'직접 편집':p?'연결 제안':'보정할 항목'}</h3>${body}${proposal}
    ${manual?'<p>메모에서 수치를 자동 추출하지 않습니다. 직접 편집한 후 수정 요청을 다시 여세요.</p>':''}
    </section><section><h3>반영 방식</h3><select id="patchMode">${sealed?'':option('edit','오류 정정 · 같은 도면 리비전 갱신')}${option('fork','정정본 · 원본 보호')}${option('planned','구조 변경 · 새 예정 도면')}</select>
    <div id="patchBranch" ${sealed?'':'hidden'}><label>이름<input id="branchName" value="${esc(ctx.f.name+' · 정정')}"></label><label>수정일<input id="branchDate" type="date" value="${C.localDate()}"></label><p class="hint">현재 도면이 봉인되고 변경본은 새 ID와 원본 연결을 갖습니다.</p></div>
    ${repeated?'<label><input type="checkbox" id="patchRepeat">이전에 반영한 요청입니다. 되돌리거나 복원한 도면에 다시 적용합니다.</label>':''}
    <div id="patchDiff" class="delta"></div></section>${images}</div>`;
  actions(button('hold','보류')+(manual?button('manual','직접 편집',true):button('preview','변경 대조',true)));
  say((old?.status==='hold'?'보류한 요청 · ':'')+'출처와 현재 도면 일치 · '+(ctx.partial?'부분본':'전체본'));
 }
 function opts(){return {use:all('[data-change]:checked').map(el=>el.dataset.change),room:$('#patchRoom')?.value,boundary:$('#patchBoundary')?.checked,fork:$('#patchMode').value!=='edit',planned:$('#patchMode').value==='planned',date:$('#branchDate').value,name:$('#branchName').value.trim()};}
 function result(id,note){
  const rec=C.confirmResult(s,r,id);mode='result';token=api.token();
  const row=V.row(s,id),previous=active?.previous;
  const count=previous?Object.keys(rec.elements).filter(k=>previous.elements[k]!==rec.elements[k]).length:null;
  const removed=previous?Object.keys(previous.elements).filter(k=>!Object.hasOwn(rec.elements,k)).length:0;
  active.output=id;
  $('main').innerHTML=`<div>${head()}</div><div><section><h3>수정 결과 · ${esc(row.name)}</h3><p>${esc(r.target.drawingId)} r${r.target.revision} → ${esc(id)} r${rec.revision}</p><p>${esc(active.notes?.join(' · ')||'도면 내용 지문 변경')}</p><p class="hint">${count==null?'':'변경·추가 객체 '+count+'개 · 제외 '+removed+'개 · '}개인 프로젝트의 저장과 전달은 별개입니다.</p>
    ${button('save','개인 PPRJ 저장')}</section><section><h3>승인본 준비</h3>
    <p>수정한 도면과 필수 기준 도면만 포함합니다. 요청·사진·운영 정보는 포함하지 않습니다.</p>
    ${button('prepare','포함 도면 확인',true)}</section></div>`;
  actions(button('close','닫기'));say(note);
 }
 function delivery(){
  fresh();const id=active.output,record=C.confirmResult(s,r,id);
  batch=api.package({kind:'drawing',drawingId:id});
  if(batch.schemaVersion!==2||batch.drawingModel.records[id].fingerprint!==record.fingerprint)throw Error('수정본이 달라졌습니다.');
  mode='delivery';token=api.token();
  const has=batch.requiredCapabilities.includes('plan.landing.v1');
  $('main').innerHTML=`<div><section><h3>전달할 PPKG2</h3><p>${esc(safeName())}</p>${batch.buildings.flatMap(b=>b.drawings.map(f=>`<p>${esc(b.name)} / ${esc(f.name)} · r${batch.drawingModel.records[f.id].revision} · ${f.id===id?'수정본':'필수 참조'}</p>`)).join('')}
    ${has?'<p class="accent">계단참 공간 연결이 있습니다. plan.landing.v1 지원 수신기에서 여세요. FM Build36에서는 지원이 보장되지 않습니다.</p>':''}
    <p class="hint">다른 층의 누락은 삭제를 의미하지 않습니다. 전달 후 시설관리자의 별도 승인이 필요합니다.</p>
    <label><input type="checkbox" id="patchConsent">수정 내용과 포함 범위를 확인하고 전달을 승인합니다.</label></section></div>
   <div><section><h3>파일로 전달</h3><p>다운로드한 새 사본을 원하는 공유 폴더에 넣을 수 있습니다.</p>${button('export','PPKG 파일 받기',true)}</section>
    <section><h3>Google Drive</h3><p>현재 연결된 계정에서 접근할 수 있는 폴더만 표시합니다.</p>${button('folders','계정 및 폴더 확인')}<div id="pickDest"></div></section></div>`;
  actions(button('back','뒤로')+button('close','닫기'));say('전달 전 · 승인한 사본만 내보냅니다.');consent();
 }
 function consent(){for(const el of all('[data-action="export"],[data-action="send"]'))el.disabled=!$('#patchConsent')?.checked||el.dataset.action==='send'&&!dest;}
 function apply(){
  fresh();
  if(!draft||draft.issues.length&&!$('#impact')?.checked)throw Error('검토 내용을 먼저 확인하세요.');
  active.previous=ctx.m.records[ctx.f.id];active.notes=draft.notes;
  api.publish(draft.next,token,draft.selected);
  C.mark(r,'applied',{applied:draft.fid,result:draft.result.fingerprint});
  result(draft.fid,'도면에 반영됨 · 저장 또는 실행 취소가 가능합니다.');
 }
 async function act(k){
  if(k==='forget'){active=null;r=null;stop();return;}
  if(k==='close'){stop();return;}
  if(k==='file'){ $('#patchFile').click();return;}
  if(k==='enable'){stop();api.enable();return;}
  if(k==='proof'){ $('#patchProof').click();return;}
  if(k==='hold'){C.mark(r,'hold');stop();return;}
  fresh();
  if(k==='save'){stop();await api.save();return;}
  if((k==='preview'||k==='manual'||k==='apply')&&$('#patchRepeat')&&!$('#patchRepeat').checked)throw Error('이전에 반영한 요청입니다. 재적용 여부를 확인하세요.');
  if(k==='preview'){
   draft=null;$('#patchDiff').replaceChildren();
   draft=C.stage(s,r,opts(),api.uid,api.uuid);
   $('#patchDiff').innerHTML=`<h3>적용 전후</h3>${draft.notes.map(x=>'<p>'+esc(x)+'</p>').join('')}${draft.issues.map(x=>'<p class="accent">'+esc(x)+'</p>').join('')}${draft.issues.length?'<label><input id="impact" type="checkbox">영향을 확인했습니다.</label>':''}`;
   $('#patchDiff').scrollIntoView({block:'nearest'});
   actions(button('hold','보류')+button('apply','선택 내용 반영',true));say('미리보기 · 아직 도면에 반영되지 않았습니다.');
  }
  if(k==='apply')apply();
  if(k==='manual'){
   const opt=opts();active.previous=ctx.m.records[ctx.f.id];let fid=ctx.f.id,selected=ctx.obj;
   if(opt.fork){
    const d=C.stage(s,r,opt,api.uid,api.uuid);fid=d.fid;selected=d.next.objects.find(o=>o.id===d.selected);
    api.publish(d.next,token,d.selected);
   }
   C.mark(r,'manual',{applied:null,result:null,manual:fid,subject:C.subject(s,r,fid),baseline:s.drawingModel.records[fid].fingerprint});
   stop();api.show(fid,selected?.type?selected:null);
  }
  if(k==='prepare')delivery();
  if(k==='back')result(active.output,'전달 전');
  if(k==='export'||k==='send'){
   if(!$('#patchConsent').checked)throw Error('수정본 전달을 먼저 승인하세요.');
   C.confirmResult(s,r,active.output);
   if(k==='export'){api.download(batch,safeName().slice(0,-5));C.remember(batch);say('다운로드 시작 · 대상 폴더에서 파일을 확인하세요.');}
   else{
    if(!dest||!acct)throw Error('관리 폴더를 선택하세요.');
    say('사본 전달 및 저장본 확인 중…');
    const file=await C.deliver(api.drive.client,dest,acct,batch,safeName(),()=>dialog.open&&api.current(token));
    C.remember(batch);say('Drive 저장본 대조 완료 · '+file.name);
   }
  }
  if(k==='folders'){
   dest=null;acct=null;$('#pickDest').replaceChildren();
   if(api.drive?.auth.snapshot().status!=='connected')throw Error('설정 → 저장 및 동기화에서 먼저 연결하거나 파일로 전달하세요.');
   const user=await api.drive.client.account(),folders=await api.drive.client.deliveryFolders();
   fresh();acct=user;$('#patchConsent').checked=false;
   $('#pickDest').innerHTML=`<p>${esc(user.label||user.key)}</p><select aria-label="관리 폴더" id="folderChoice">${option('','폴더 선택')}${folders.map((x,i)=>option(i,x.name+' · '+x.id.slice(-8)+(x.capabilities?.canAddChildren?'':' (읽기 전용)'))).join('')}</select><p id="destination"></p>${button('send','새 사본 전달')}`;
   $('#folderChoice').onchange=e=>{
    const folder=folders[e.target.value];dest=folder?.capabilities?.canAddChildren?folder:null;
    $('#destination').textContent=dest?dest.name+' · '+dest.id:'쓰기 가능한 폴더를 선택하세요.';
    $('#patchConsent').checked=false;consent();
   };
   consent();say(folders.length?'폴더와 계정을 확인하세요.':'접근 가능한 폴더가 없습니다. 파일로 전달하세요.');
  }
 }
 async function run(fn){
  if(busy)return;busy=true;
  const root=$('main');root.inert=true;dialog.setAttribute('aria-busy','true');
  try{await fn();}catch(e){err(e);}finally{busy=false;root.inert=false;dialog.removeAttribute('aria-busy');}
 }
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.action;if(k)run(()=>act(k));});
 dialog.addEventListener('change',e=>{
  const el=e.target;
  if(el.type==='file'){
   const file=el.files[0];el.value='';if(!file)return;
   run(async()=>{
    if(el.id==='patchProof'){
     const pkg=JSON.parse(await decode(file,180000000));M.planVersionPackage.validate(pkg);
     if(pkg.packageRevision!==r.target.packageRevision)throw Error('요청 당시 PPKG와 다릅니다.');
     C.remember(pkg);show();return;
    }
    draft=null;ctx=null;r=null;active=null;batch=null;dest=null;mode='read';intro('확인 중…');
    if(!/\.ppatch$/i.test(file.name))throw Error('.ppatch 파일을 선택하세요.');
    const q=C.parse(await decode(file,5100000));
    const prior=C.receipt(q);await photos(q);if(!prior)C.mark(q,"read");r=q;active={project:s.projectId,r};show();
   });
  }else if(mode==='read'&&ctx&&el.id!=='impact'){
   draft=null;$('#patchDiff').replaceChildren();
   $('#patchBranch').hidden=$('#patchMode').value==='edit';
   if($('#boundaryLine')){
    $('#boundaryLine').hidden=$('#patchRoom').value!=='@zone';
    if(el.id==='patchRoom')$('#patchBoundary').checked=false;
   }
   const manual=!r.changes.length&&!r.proposal;
   actions(button('hold','보류')+(manual?button('manual','직접 편집',true):button('preview','변경 대조',true)));
  }else if(el.id==='patchConsent')consent();
 });
 document.body.append(dialog);dialog.showModal();
 try{show();}catch(e){intro(e.message);}
}
M.correctionReview=Object.freeze({open});
})();

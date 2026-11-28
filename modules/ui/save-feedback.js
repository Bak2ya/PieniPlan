/* Save receipts are presentation metadata, never project data or credentials.
 * Call only at an actual I/O receipt; this owner does not make a save succeed. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},key='pieniplan-save-receipts-v1',kinds=new Set(['browser','file','download','drive','export']),phases=new Set(['saving','success','requested','saved-older','uploading','synced','pending','offline','auth-required','error','conflict']);
 const clone=v=>JSON.parse(JSON.stringify(v)),pad=n=>String(n).padStart(2,'0');
 function validDate(value){const d=value instanceof Date?value:new Date(value);if(!Number.isFinite(d.getTime()))throw Error('save-date');return d;}
 function stamp(value){const d=validDate(value);return String(d.getFullYear())+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes());}
 function localTime(value,{full=false}={}){const d=validDate(value);return(full?d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())+' ':'')+pad(d.getHours())+':'+pad(d.getMinutes());}
 function baseName(value){let text=String(value||'PieniPlan').replace(/\.(?:pprj|ppln|pieniplan|ppkg|dxf)$/i,'');const match=text.match(/_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(?:_(\d+))?$/);if(match){const[y,m,d,h,min]=match.slice(1,6).map(Number),date=new Date(y,m-1,d,h,min);if(date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d&&date.getHours()===h&&date.getMinutes()===min)text=text.slice(0,match.index);}return text||'PieniPlan';}
 function fileName(value,{at=new Date(),timestamp=true,collision=1}={}){const base=baseName(value);return base+(timestamp?'_'+stamp(at)+(collision>1?'_'+Math.floor(collision):''):'')+'.pprj';}
 function namePolicy({storage,now=()=>new Date()}={}){
  const nameKey='pieniplan-download-names-v1';let value={version:1,enabled:true,uses:[]},blocked=false;
  const validUse=q=>q&&typeof q.base==='string'&&q.base.length<=255&&/^\d{8}_\d{4}$/.test(q.stamp)&&Number.isSafeInteger(q.count)&&q.count>=1;
  try{const raw=storage?.getItem(nameKey);if(raw){const q=JSON.parse(raw);if(q.version!==1||typeof q.enabled!=='boolean'||Object.keys(q).some(k=>!['version','enabled','last','uses'].includes(k))||q.last&&!validUse(q.last)||q.uses&&(!Array.isArray(q.uses)||q.uses.length>64||!q.uses.every(validUse)))throw Error('download-names-version');value={version:1,enabled:q.enabled,uses:clone(q.uses||q.last&&[q.last]||[])};}}catch{blocked=true;}
  function suggest(base,at=now()){base=baseName(base);const minute=stamp(at),last=value.uses.find(q=>q.base===base&&q.stamp===minute),n=last?last.count+1:1;return fileName(base,{at,timestamp:value.enabled,collision:n});}
  function setEnabled(enabled){if(blocked)throw Error('download-names-version');if(typeof enabled!=='boolean')throw Error('download-names-value');const next={...value,enabled};storage?.setItem(nameKey,JSON.stringify(next));value=next;return enabled;}
  function record(name){if(blocked)return false;const match=String(name).match(/^(.*)_(\d{8}_\d{4})(?:_(\d+))?\.pprj$/i);if(!match)return false;const previous=value.uses.find(q=>q.base===match[1]&&q.stamp===match[2]),count=Number(match[3]||1);if(!Number.isSafeInteger(count)||count<1)return false;const use={base:match[1],stamp:match[2],count:Math.max(count,previous?.count||0)},next={...value,uses:[...value.uses.filter(q=>q!==previous),use].slice(-64)};value=next;try{storage?.setItem(nameKey,JSON.stringify(next));return true;}catch{return false;}}
  return Object.freeze({suggest,record,setEnabled,enabled:()=>value.enabled,blocked:()=>blocked,key:nameKey});
 }
 function create({current,storage,now=()=>new Date(),changed=()=>{},notice=()=>{}}){
  const records=new Map(),session=String(Date.now())+'-'+Math.random().toString(36).slice(2);let serial=0,blocked=false,persistent=Boolean(storage),presentationError=false;
  try{const raw=storage?.getItem(key);if(raw){const q=JSON.parse(raw);if(q.version!==1||!Array.isArray(q.records)||q.records.length>24)throw Error('save-receipts-version');for(const pair of q.records){if(!Array.isArray(pair)||pair.length!==2)throw Error('save-receipts-value');const[id,value]=pair;if(typeof id!=='string'||!value?.channels||Array.isArray(value.channels)||typeof value.channels!=='object')throw Error('save-receipts-value');for(const[kind,entry]of Object.entries(value.channels)){if(!kinds.has(kind)||!entry||!phases.has(entry.phase)||typeof entry.at!=='string'||!Number.isFinite(Date.parse(entry.at))||typeof entry.name!=='string'||entry.name.length>255)throw Error('save-receipts-value');const receipt=entry.lastReceipt;if(receipt&&(!['success','requested','saved-older','synced'].includes(receipt.phase)||typeof receipt.at!=='string'||!Number.isFinite(Date.parse(receipt.at))||typeof receipt.name!=='string'||receipt.name.length>255))throw Error('save-receipts-value');}records.set(id,clone(value));}}}catch{records.clear();blocked=true;persistent=false;}
  function persist(){if(blocked||!storage)return;try{storage.setItem(key,JSON.stringify({version:1,records:[...records].slice(-24)}));persistent=true;}catch{persistent=false;}}
  function start(kind,context=current()){if(!kinds.has(kind)||!context?.projectId)throw Error('save-receipt-kind');return Object.freeze({kind,projectId:String(context.projectId),revision:context.epoch,serial:++serial,session});}
  function snapshot(){const c=current(),r=records.get(String(c?.projectId));return{projectId:c?.projectId,dirty:Boolean(c?.dirty),persistent,blocked,presentationError,channels:clone(r?.channels||{}),currentSession:session,revision:c?.epoch};}
  function update(ticket,phase,{at=now(),name='',acceptedEpoch=null,detail=null,notify=true}={}){
   if(!ticket||ticket.session!==session||!kinds.has(ticket.kind)||!phases.has(phase))throw Error('save-receipt-ticket');
   if(ticket.kind==='download'&&phase==='success')throw Error('download-is-request-not-disk-receipt');
   if(ticket.kind==='drive'&&phase==='success')throw Error('cloud-needs-confirmed-sync-receipt');
   if(ticket.kind!=='drive'&&['synced','uploading','conflict','auth-required','offline'].includes(phase))throw Error('save-receipt-channel');
   const time=validDate(at).toISOString(),id=ticket.projectId,r=records.get(id)||{channels:{}},before=r.channels[ticket.kind]||{},latest=before.session!==session||ticket.serial>=(before.serial||0),success=['success','requested','saved-older','synced'].includes(phase),receipt={at:time,name:String(name||'').slice(0,255),phase,epoch:acceptedEpoch,session,serial:ticket.serial};
   const next={...before};if(success&&(!before.lastReceipt||time>=before.lastReceipt.at))next.lastReceipt=receipt;
   if(latest){const signature=[phase,name,acceptedEpoch,detail].join('|');if(before.signature===signature&&before.serial===ticket.serial)return false;Object.assign(next,{phase,at:time,name:receipt.name,detail:detail===null?null:String(detail).slice(0,500),epoch:acceptedEpoch,session,serial:ticket.serial,signature});}
   r.channels[ticket.kind]=next;records.delete(id);records.set(id,r);while(records.size>24)records.delete(records.keys().next().value);persist();
   const c=current();if(String(c?.projectId)!==id)return false;
   try{changed(snapshot());if(notify&&latest)notice({projectId:id,kind:ticket.kind,phase,name:receipt.name,at:time,detail:next.detail,currentRevision:acceptedEpoch!==null&&acceptedEpoch===c.epoch&&!c.dirty});}catch(error){presentationError=true;globalThis.console?.warn?.('Save receipt presentation failed',error);}return true;
  }
  return Object.freeze({start,update,snapshot,key,refresh:()=>{try{changed(snapshot());}catch(error){presentationError=true;globalThis.console?.warn?.('Save receipt presentation failed',error);}}});
 }
 function failureDetail(error,t){
  const name=String(error?.name||''),cause=String(error?.message||error||'').replace(/[\r\n\t]+/g,' ').slice(0,350),kind=name==='QuotaExceededError'?'quota':['NotAllowedError','SecurityError','NoModificationAllowedError'].includes(name)?'permission':'io';
  return(t('save109.failure.'+kind)+(cause?' · '+(name&&name!=='Error'?name+': ':'')+cause:'')).slice(0,500);
 }
 function message(t,event){
  const text=t('save108.phase.'+event.phase,{kind:t('save108.kind.'+event.kind),name:event.name||''});
  return ['error','conflict','auth-required'].includes(event.phase)&&event.detail?text+' · '+String(event.detail).slice(0,500):text;
 }
 function mount({owner,parent,t,onAction=()=>{}}){
  const D=parent.ownerDocument,root=D.createElement('div'),trigger=D.createElement('button'),label=D.createElement('span'),icon=D.createElement('span'),panel=D.createElement('section'),heading=D.createElement('h3'),body=D.createElement('dl'),note=D.createElement('p'),warning=D.createElement('p'),toast=D.createElement('div'),toastText=D.createElement('span'),action=D.createElement('button'),dismiss=D.createElement('button');let pinned=false,timer=0,hideTimer=0,toastEvent=null,restoring=false,lastRenderKey=null,toastHovered=false;const queue=[];
  root.className='save-state108';trigger.type='button';trigger.className='save-indicator108';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','saveDetails108');icon.className='ui-icon icon-save';icon.setAttribute('aria-hidden','true');label.className='save-indicator-label108';trigger.append(icon,label);panel.id='saveDetails108';panel.className='save-details108';panel.hidden=true;panel.setAttribute('aria-label',t('save108.details'));heading.textContent=t('save108.details');panel.append(heading,body);root.append(trigger,panel);parent.append(root);
  note.className=warning.className='save-state-note108';panel.append(note,warning);
  toast.className='save-toast108';toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.setAttribute('aria-atomic','true');action.type=dismiss.type='button';action.className='small-button';dismiss.className='icon-button';dismiss.textContent='×';toast.append(toastText,action,dismiss);D.body.append(toast);
  function position(){const r=trigger.getBoundingClientRect(),width=Math.min(360,innerWidth-24);panel.style.width=width+'px';panel.style.left=Math.max(12,Math.min(r.right-width,innerWidth-width-12))+'px';panel.style.top=r.bottom+7+'px';}
  function open(){clearTimeout(hideTimer);panel.hidden=false;trigger.setAttribute('aria-expanded','true');position();render();}
  function close(){panel.hidden=true;pinned=false;trigger.setAttribute('aria-expanded','false');}
  trigger.onclick=()=>{if(pinned)close();else{pinned=true;open();}};root.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')open();});trigger.addEventListener('focus',()=>{if(!restoring)open();});root.addEventListener('pointerleave',()=>{hideTimer=setTimeout(()=>{if(!pinned&&!root.contains(D.activeElement))close();},250);});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)&&!pinned)close();});root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();close();restoring=true;try{trigger.focus({preventScroll:true});}finally{restoring=false;}}else if(['Enter',' '].includes(e.key))e.stopPropagation();});D.addEventListener('pointerdown',e=>{if(!root.contains(e.target))close();},true);window.addEventListener('resize',()=>{if(!panel.hidden)position();});
  function dismissToast({clear=false}={}){clearTimeout(timer);if(toast.contains(D.activeElement))trigger.focus({preventScroll:true});toast.hidden=true;toastEvent=null;if(clear)queue.length=0;else if(queue.length)showToast(queue.shift());}
  dismiss.onclick=dismissToast;action.onclick=()=>{const event=toastEvent;dismissToast();if(event)onAction(event);};
  function actionLabel(event){return t(event.kind==='drive'?'save108.checkSync':event.kind==='download'?'save108.retryDownload':event.kind==='export'?'save108.exportOptions':'save108.retry');}
  function showToast(event){
   if(event.projectId!==owner.snapshot().projectId)return;
   const important=['error','conflict','auth-required'].includes(event.phase);
   const queued=queue.findIndex(item=>item.kind===event.kind);
   if(queued>=0)queue.splice(queued,1);
   if(toastEvent&&toastEvent.kind!==event.kind&&!important){queue.push(event);if(queue.length>8)queue.shift();return;}
   clearTimeout(timer);
   toastEvent=event;
   toastText.textContent=message(t,event);
   const pending=['pending','offline'].includes(event.phase);
   toast.dataset.tone=important?'error':pending?'pending':'normal';
   toast.setAttribute('role',important?'alert':'status');
   toast.setAttribute('aria-live',important?'assertive':'polite');
   action.hidden=!important&&!pending;
   action.textContent=actionLabel(event);
   toast.hidden=false;
   scheduleToast();
  }
  function scheduleToast(){
   clearTimeout(timer);
   if(!toastEvent||toastHovered||toast.contains(D.activeElement)||['error','conflict','auth-required'].includes(toastEvent.phase))return;
   const pending=['pending','offline'].includes(toastEvent.phase);
   timer=setTimeout(dismissToast,pending?8000:2500);
  }
  toast.addEventListener('pointerenter',()=>{toastHovered=true;clearTimeout(timer);});
  toast.addEventListener('pointerleave',()=>{toastHovered=false;scheduleToast();});
  toast.addEventListener('focusin',()=>clearTimeout(timer));
  toast.addEventListener('focusout',()=>scheduleToast());
  toast.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dismissToast();}
   else if(['Enter',' '].includes(event.key))event.stopPropagation();
  });
  function render(){
   const s=owner.snapshot();if(toastEvent&&toastEvent.projectId!==s.projectId)dismissToast({clear:true});const renderKey=JSON.stringify([s.projectId,s.dirty,s.channels,s.persistent,s.blocked,t('save108.details')]);if(renderKey===lastRenderKey)return;lastRenderKey=renderKey;heading.textContent=t('save108.details');panel.setAttribute('aria-label',heading.textContent);dismiss.setAttribute('aria-label',t('settings.close'));note.textContent=t('save108.scopeNote');warning.textContent=t('save108.sessionOnly');warning.hidden=!s.blocked&&s.persistent;if(toastEvent){toastText.textContent=message(t,toastEvent);action.textContent=actionLabel(toastEvent);}body.replaceChildren();let latest=null;
   for(const kind of ['browser','file','download','drive','export']){const item=s.channels[kind],receipt=item?.lastReceipt,term=D.createElement('dt'),description=D.createElement('dd');term.textContent=t('save108.kind.'+kind);description.textContent=receipt?localTime(receipt.at,{full:true})+(kind==='download'?' · '+t('save108.requestOnly'):''):t('save108.none');if(receipt?.name){const file=D.createElement('small');file.textContent=receipt.name;description.append(file);}if(item?.session===s.currentSession&&['saving','uploading','pending','offline','auth-required','error','conflict'].includes(item.phase)){const state=D.createElement('small');state.textContent=message(t,{...item,kind});description.append(state);}body.append(term,description);if(receipt&&(!latest||receipt.at>latest.receipt.at))latest={kind,receipt};}
   const active=Object.entries(s.channels).filter(([,item])=>item.session===s.currentSession&&['saving','uploading','pending','offline','auth-required','error','conflict'].includes(item.phase)).sort((a,b)=>{const rank=x=>['error','conflict','auth-required'].includes(x.phase)?2:1;return rank(b[1])-rank(a[1])||b[1].at.localeCompare(a[1].at);})[0];
   const text=active?message(t,{...active[1],kind:active[0]}):s.dirty?t('save108.unsaved'):latest?t('save108.recent',{time:localTime(latest.receipt.at)}):t('save108.none');label.textContent=text;trigger.title=t('save108.details')+' · '+text;trigger.setAttribute('aria-label',trigger.title);root.dataset.state=active?active[1].phase:s.dirty?'dirty':'normal';
  }
  render();return Object.freeze({render,showToast,close,dismissToast,message:event=>message(t,event)});
 }
 function mountNamePolicy({policy,parent,t}){
  const D=parent.ownerDocument,section=D.createElement('section'),head=D.createElement('div'),icon=D.createElement('span'),title=D.createElement('h3'),row=D.createElement('label'),label=D.createElement('span'),op=D.createElement('span'),input=D.createElement('input'),scope=D.createElement('p'),error=D.createElement('p');
  section.className='settings-section';section.dataset.localFilenamePolicy='108';head.className='settings-section-heading107';icon.className='ui-icon icon-file';icon.setAttribute('aria-hidden','true');title.dataset.i18n='save108.localFiles';title.textContent=t(title.dataset.i18n);head.append(icon,title);row.className='settings-row';label.dataset.i18n='save108.timestamp';label.textContent=t(label.dataset.i18n);op.className='settings-operation';input.type='checkbox';input.checked=policy.enabled();input.disabled=policy.blocked();input.id='downloadTimestamp108';op.append(input);row.append(label,op);scope.className=error.className='settings-section-copy';scope.dataset.i18n='save108.timestampScope';scope.textContent=t(scope.dataset.i18n);error.setAttribute('role','status');error.hidden=!policy.blocked();error.dataset.i18n='save108.futureNames';error.textContent=t(error.dataset.i18n);input.onchange=()=>{try{policy.setEnabled(input.checked);error.hidden=true;}catch(e){input.checked=policy.enabled();error.dataset.i18n='save108.preferenceFailed';error.textContent=t(error.dataset.i18n);error.hidden=false;}};section.append(head,row,scope,error);parent.append(section);return section;
 }
 M.saveFeedback=Object.freeze({key,stamp,localTime,baseName,fileName,namePolicy,create,failureDetail,message,mount,mountNamePolicy});
})();

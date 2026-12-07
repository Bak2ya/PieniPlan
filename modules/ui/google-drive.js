/* Optional cloud UI. Existing local save/open and PPRJ codec remain the owners. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 function create(p){
  const D=document,t=p.t,store=M.localWorkStore.create(),profile=M.settingsProfile.create({toolbar:p.toolbar,bindings:p.bindings,theme:p.theme,applyTheme:p.applyTheme}),$=id=>D.getElementById(id);let client,workspace,settings,account=null,timer=null,dialog=null,consented=false,lastProject=null,savingLocal=false,pendingHome106=false,lastSettingsCopy106=null,driveOperation108=null;
  const auth=M.googleDriveAuth.create({changed:q=>{if(!['connected','requesting'].includes(q.status))client?.cancelAll();refresh();}});client=M.driveClient.create({auth,progress:q=>{if(status)status.textContent=t('drive105.progress',{sent:Math.round(q.sent/q.total*100)});}});
  workspace=M.driveWorkspace.create({client,store,auth,validate:p.validate,opened:(text,name)=>p.open(text,name),changed:q=>{reportDrive108(q);refresh();}});settings=M.driveSettings.create({client,store,auth,profile});
  function reportDrive108(q){
   if(!driveOperation108||!p.saveReceipts)return;
   const phase=q.phase;
   if(!['uploading','pending'].includes(phase)||!q.busy)return;
   p.saveReceipts.update(driveOperation108.ticket,phase,{name:driveOperation108.name,notify:phase==='uploading'});
  }
  async function syncDrive108(text,name,options){
   if(workspace.snapshot().busy)throw Error('sync-busy');
   const ticket=p.saveReceipts?.start('drive');
   driveOperation108=ticket?{ticket,name}:null;
   try{
    const result=await workspace.sync(text,name,options);
    if(ticket){
     const phase=result.conflict?'conflict':workspace.snapshot().phase;
     const accepted=phase==='synced'&&p.saveReceipts.current(ticket);
     if(phase==='synced'&&!accepted){
      p.saveReceipts.update(ticket,'saved-older',{name,notify:false});
      p.saveReceipts.update(ticket,'pending',{name});
     }else p.saveReceipts.update(ticket,phase,{name:result.file?.name||name,acceptedEpoch:accepted?ticket.revision:null});
    }
    return result;
   }catch(error){
    if(ticket)p.saveReceipts.update(ticket,driveFailure108(error),{name});
    throw error;
   }finally{driveOperation108=null;}
  }
  function driveFailure108(error){return error?.message==='auth-required'?'auth-required':error?.message==='network'?'offline':'error';}
  function pendingDrive108(phase,name,{notify=true}={}){if(!p.saveReceipts)return;const ticket=p.saveReceipts.start('drive');p.saveReceipts.update(ticket,phase,{name,notify});}
  function el(tag,text,cls){const q=D.createElement(tag);if(text)q.textContent=text;if(cls)q.className=cls;return q;}
  function button(label,action,cls='small-button'){const q=el('button',null,cls),span=el('span',t(label));span.dataset.i18n=label;q.append(span);q.type='button';q.onclick=()=>{Promise.resolve().then(action).catch(showError);};return q;}
  function showError(e,{openSettings=true}={}){const code=['network','auth-required','insufficient','popup-blocked','api-disabled','permission','remote-missing','rate-limit','local-pending','settings-profile-version','binding-profile-version','toolbar-profile-version','workspace-changed','auth-cancelled','missing-reference'].includes(e?.message)?e.message:'operation-failed';const text=t('drive105.error.'+code);if(dialog?.message)dialog.message.textContent=text;else{if(openSettings)p.settings('storage');status.textContent=text;status.setAttribute('role','alert');}refresh(false);}
  const panel=el('section',null,'settings-page');panel.dataset.settingsPanel='storage';panel.hidden=true;const title=el('div',t('drive105.storage'),'settings-page-title');title.dataset.i18n='drive105.storage';panel.append(title);const section=el('section',null,'settings-section'),heading=el('h3','Google Drive'),row=el('div',null,'settings-row'),status=el('span',t('drive105.disconnected'),'settings-section-copy'),op=el('div',null,'settings-operation');row.append(status,op);section.append(heading,row);panel.append(section);D.querySelector('.settings-content').append(panel);const nav=button('drive105.storage',()=>p.settings('storage'),'settings-nav-item');nav.dataset.settingsPage='storage';nav.dataset.i18n='drive105.storage';nav.onclick=null;D.querySelector('.settings-sidebar').append(nav);
  const connect=el('button',t('drive105.connect'),'small-button');connect.type='button';connect.dataset.i18n='drive105.connect';connect.onclick=()=>{if(!globalThis.google?.accounts?.oauth2){connect.disabled=true;M.googleDriveAuth.load().then(()=>{connect.disabled=false;status.textContent=t('drive105.ready');}).catch(e=>{connect.disabled=false;showError(e);});return;}connect.disabled=true;const requested=auth.connect();requested.then(async()=>{await workspace.connect();account=workspace.snapshot().account;await settings.setAccount(account);consented=false;refresh();if(pendingHome106){pendingHome106=false;await fileList();}}).catch(showError).finally(()=>{connect.disabled=false;});};op.append(connect);
  const disconnectButton=button('drive105.disconnect',()=>disconnect(false));op.append(disconnectButton);
  const revoke=button('drive105.revoke',()=>confirm('drive105.revoke','drive105.revokeCopy',async()=>{await disconnect(true);closeDialog();}));section.append(revoke);
  const choiceSection=el('section',null,'settings-section');const preferencesTitle=el('h3',t('drive105.preferences'));preferencesTitle.dataset.i18n='drive105.preferences';choiceSection.append(preferencesTitle);const choices=[];for(const kind of M.settingsProfile.kinds){const label=el('label',null,'settings-check-row'),input=D.createElement('input');input.type='checkbox';input.value=kind;input.checked=kind==='tools';const name=el('span',t('drive105.category.'+kind));name.dataset.i18n='drive105.category.'+kind;label.className='settings-row';const operation=el('span',null,'settings-operation');operation.append(input);label.append(name,operation);choiceSection.append(label);choices.push(input);input.onchange=()=>updateChoices();}const actions=el('div',null,'settings-operation');actions.classList.add('settings-copy-actions106');actions.append(button('drive105.settingsOpen',settingsList),button('drive105.settingsSave',()=>confirm('drive105.settingsSave','drive105.settingsCopy',async()=>{const current=dialog;lastSettingsCopy106=await settings.save(selected());refresh();status.textContent=t('drive105.settingsSaved');if(dialog===current)closeDialog();})));choiceSection.append(actions);const settingsMeta106=el('p',t('drive106.lastUnknown'),'settings-section-copy');choiceSection.append(settingsMeta106);panel.append(choiceSection);function updateChoices(){for(const b of actions.querySelectorAll('button'))b.disabled=!choices.some(q=>q.checked)||auth.snapshot().status!=='connected';}updateChoices();
  const privacy=el('p',t('drive105.privacy'),'settings-section-copy');privacy.dataset.i18n='drive105.privacy';section.append(privacy);
  function driveLogo(){const logo=el('img');logo.src='assets/google-drive-official-128.png';logo.alt='';logo.width=20;logo.height=20;logo.className='drive-logo107';return logo;}
  const connectionHeading=el('div',null,'settings-section-heading107');heading.before(connectionHeading);connectionHeading.append(driveLogo(),heading);
  const copyHeading=el('div',null,'settings-section-heading107'),copyIcon=el('span',null,'ui-icon icon-copy');copyIcon.setAttribute('aria-hidden','true');preferencesTitle.before(copyHeading);copyHeading.append(copyIcon,preferencesTitle);
  const documents=el('section',null,'settings-section'),documentHeading=el('div',null,'settings-section-heading107'),documentTitle=el('h3',t('drive107.documents')),documentIcon=el('span',null,'ui-icon icon-file'),documentStatus=el('p',null,'settings-section-copy'),documentActions=el('div',null,'settings-operation');documentTitle.dataset.i18n='drive107.documents';documentIcon.setAttribute('aria-hidden','true');documentHeading.append(documentIcon,documentTitle);documentStatus.setAttribute('role','status');documentActions.append(button('drive105.sync',()=>save(false)),button('drive105.copies',()=>copies()));documents.append(documentHeading,documentStatus,documentActions);panel.insertBefore(documents,choiceSection);
  const menu=$('fileMenu'),group=$('fileDriveManagement'),menuStatus=$('fileStorageStatus');
  function menuAction(action){menu.hidden=true;for(const details of menu.querySelectorAll('details'))details.open=false;return action();}
  $('fileOpenDriveAction').onclick=()=>menuAction(()=>Promise.resolve(openFromHome()).catch(showError));
  $('fileDriveCopyAction').onclick=()=>menuAction(()=>Promise.resolve().then(saveNamedCopy).catch(showError));
  const menuRows=[['drive105.storage',()=>p.settings('storage'),'settings'],['drive105.sync',()=>save(false),'rotate'],['drive105.copies',()=>copies(),'layers']];
  for(const [label,action,name]of menuRows){
   const q=button(label,()=>menuAction(action),'menu-row menu-row-icon');q.dataset.driveAction=label;
   const icon=el('span',null,'ui-icon icon-'+name);icon.setAttribute('aria-hidden','true');q.prepend(icon);group.append(q);
  }
  function selected(){const values=choices.filter(q=>q.checked).map(q=>q.value);if(!values.length)throw Error('settings-category');return values;}
  function refresh(update=true){if(!workspace)return;const q=workspace.snapshot(),state=auth.snapshot().status,rawPhase=q.binding&&globalThis.navigator?.onLine===false?'offline':state==='connected'?q.phase:['disconnected','cancelled'].includes(state)?q.binding?'auth-required':'local':state,phase=rawPhase==='local'&&p.localSaved?.()?'local-saved':rawPhase;const stateIcon=el('span',null,'ui-icon icon-'+(['error','conflict','expired','auth-required'].includes(phase)?'info':['local','local-saved'].includes(phase)?'file':'save'));stateIcon.setAttribute('aria-hidden','true');const labels=[p.storageLabel?.(),q.binding?t('drive105.state.'+phase):null].filter(Boolean);
   menuStatus.replaceChildren(...(labels.length?[stateIcon,el('span',labels.join(' · '))]:[]));menuStatus.hidden=!labels.length;if(update){status.textContent=account?account.label+' · '+t('drive105.'+(state==='connected'?'connected':state)):t('drive105.'+state);status.removeAttribute('role');}menu.dataset.driveState=phase;
   documentStatus.textContent=t('drive105.state.'+phase);connect.hidden=state==='connected';connect.disabled=state==='requesting';connect.dataset.i18n=account?'drive106.reconnect':'drive105.connect';connect.textContent=t(connect.dataset.i18n);disconnectButton.hidden=!account&&state!=='connected';revoke.disabled=state!=='connected';updateChoices();settingsMeta106.textContent=lastSettingsCopy106?t('drive106.lastCopy',{date:metadataLine(lastSettingsCopy106)}):t('drive106.lastUnknown');
  }
  function closeDialog(){if(!dialog)return;const q=dialog;dialog=null;if(q.homeIntent106)pendingHome106=false;q.back.remove();for(const[node,inert]of q.inert)node.inert=inert;if(q.focus?.isConnected)q.focus.focus({preventScroll:true});}
  function modal(titleKey,copyKey){closeDialog();const back=el('div',null,'dialog-backdrop drive-backdrop105'),box=el('div',null,'dialog drive-dialog105'),header=el('div',null,'dialog-header-row'),title=el('h2',t(titleKey),'dialog-title'),close=el('button','×','icon-button'),message=el('p',copyKey?t(copyKey):'','settings-section-copy'),body=el('div',null,'drive-dialog-content105'),footer=el('div',null,'dialog-actions');close.type='button';close.onclick=closeDialog;close.setAttribute('aria-label',t('action.cancel'));close.dataset.i18nAria='action.cancel';title.id='driveDialogTitle105';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby',title.id);message.setAttribute('role','status');header.append(title,close);box.append(header,message,body,footer);back.append(box);const inert=[...D.querySelectorAll('#appShell,#startScreen,.dialog-backdrop:not([hidden])')].map(node=>[node,node.inert]);for(const[node]of inert)node.inert=true;dialog={back,body,message,footer,copyKey,focus:D.activeElement,inert};D.body.append(back);back.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();closeDialog();}if(e.key==='Tab'){const all=[...back.querySelectorAll('button,input,select,a[href],summary,[tabindex="0"]')].filter(q=>!q.disabled&&q.getClientRects().length);const i=all.indexOf(D.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();all.at(-1)?.focus();}else if(!e.shiftKey&&(i<0||i===all.length-1)){e.preventDefault();all[0]?.focus();}}});close.focus();return dialog;}
  function confirm(title,copy,action){const q=modal(title,copy);if(copy==='drive105.uploadConsent'){
   if(account)q.message.textContent+='\n'+account.label;
   const help=el('details'),summary=el('summary',t('drive106.uploadDetails'));help.append(summary,el('p',t('drive106.uploadTechnical'),'settings-section-copy'));q.body.append(help);
  }q.footer.append(button('action.cancel',closeDialog),button(title,async()=>{for(const b of q.footer.querySelectorAll('button'))b.disabled=true;try{await action();}finally{for(const b of q.footer.querySelectorAll('button'))b.disabled=false;}}));}
  function requireAccount(){if(!account||auth.snapshot().status!=='connected'){p.settings('storage');throw Error('auth-required');}}
  function metadataLine(file){return[file.modifiedTime?new Date(file.modifiedTime).toLocaleString():null,file.size?Math.round(Number(file.size)/1024)+' KB':null].filter(Boolean).join(' · ');}
  function identityDetails106(file){const details=el('details',null,'drive-file-details106');details.append(el('summary',t('drive106.fileDetails')),el('small','ID: '+file.id));return details;}
  async function fileList(){requireAccount();const q=modal('drive105.open'),files=await workspace.list();if(dialog!==q)return;const local=await workspace.localCopies(),groups=new Map();for(const f of files){const family=f.appProperties?.family||f.id;if(!groups.has(family))groups.set(family,[]);groups.get(family).push(f);}if(!files.length)q.body.append(el('p',t('drive105.empty')));
   for(const [family,list]of groups){const heads=M.driveWorkspace.tips(list),wrap=el('section',null,'drive-project106');if(heads.length>1)wrap.append(el('strong',t('drive105.state.conflict')));for(const file of heads){const localRecord=local.find(x=>x.value?.binding?.family===family&&x.key.endsWith(':'+family))?.value||local.find(x=>x.value?.binding?.family===family)?.value,pending=Boolean(localRecord?.pending&&(localRecord.hash!==file.appProperties?.hash||localRecord.name!==file.name)),displayState=heads.length>1?'drive105.state.conflict':pending?'drive106.localPending':localRecord?.hash===file.appProperties?.hash&&localRecord?.binding?.revision===file.id&&!localRecord.pending?'drive105.state.synced':'drive106.cloudAvailable',b=el('button',null,'drive-file105');b.type='button';b.append(el('strong',file.name),el('small','PPRJ · '+metadataLine(file)),el('small',t('drive106.revisions',{count:list.length})+' · '+t(displayState)+(localRecord?' · '+t('drive105.localCopy'):'')));b.onclick=()=>{closeDialog();Promise.resolve(workspace.open(file)).then(ok=>{if(ok)lastProject=p.projectId();}).catch(showError);};wrap.append(b,identityDetails106(file));}q.body.append(wrap);}}
  async function copies(){const q=modal('drive105.copies'),rows=await workspace.localCopies();if(dialog!==q)return;for(const r of rows.filter(r=>r.value?.text)){const b=el('button',r.value.name+' · '+t('drive105.state.'+(r.value.pending?'pending':'local')),'drive-file105');b.type='button';b.onclick=()=>{closeDialog();workspace.restore(r.value).then(ok=>{if(ok){lastProject=p.projectId();}}).catch(showError);};q.body.append(b);}}
  async function conflict(result){const q=modal('drive105.conflict','drive105.conflictCopy');for(const file of result.heads||[]){const view=el('button',file.name+' · '+metadataLine(file),'drive-file105');view.type='button';view.onclick=()=>confirm('drive105.cloudUse','drive105.cloudUseCopy',async()=>{closeDialog();await workspace.open(file,{replace:true});lastProject=p.projectId();closeDialog();});q.body.append(view);}q.footer.append(button('drive105.localKeep',closeDialog),button('drive105.keepBoth',async()=>{const value=capture();await syncDrive108(value.text,value.name,{copyAs:true});lastProject=p.projectId();closeDialog();}));}
  async function disconnect(revoke){let saveError=null;if(workspace.snapshot().binding){try{const value=capture(false);await workspace.preserve(value.text,value.name);}catch(e){saveError=e;}}try{if(revoke)await auth.revoke();else auth.disconnect();}finally{await workspace.disconnect();account=null;await settings.setAccount(null);consented=false;refresh();}if(saveError)throw saveError;}
  function capture(forCloud=true){const payload=p.payload();p.validate(payload);if(forCloud&&payload.drawing?.references?.some(r=>['image','pdf'].includes(r.type)&&!r.dataUrl))throw Error('missing-reference');return{text:JSON.stringify(payload),name:p.name()};}
  async function save(copyAs){requireAccount();if(!consented){if(dialog?.copyKey==='drive105.uploadConsent')return;const consentProject106=p.projectId();confirm('drive105.save','drive105.uploadConsent',async()=>{if(consentProject106!==p.projectId())throw Error('workspace-changed');consented=true;closeDialog();await save(copyAs);});return;}const value=capture();if(workspace.snapshot().binding?.projectId&&workspace.snapshot().binding.projectId!==p.projectId())workspace.detach();lastProject=p.projectId();const project=lastProject,result=await syncDrive108(value.text,value.name,{copyAs});if(result.conflict&&project===p.projectId())await conflict(result);return result;}
  function saveNamedCopy(){
   requireAccount();
   const id=p.projectId();
   const q=modal('drive105.copy','file.driveCopyHelp');
   const name=el('input',null,'text-input');
   name.value=p.name().replace(/\.pprj$/i,'')+t('file.copySuffix');name.maxLength=180;
   name.setAttribute('aria-label',t('file.copyName'));q.body.append(name);
   const saveButton=button('action.saveProjectPprj',async()=>{
    if(p.projectId()!==id)throw Error('workspace-changed');
    const chosen=name.value.trim().replace(/\.pprj$/i,'').trim();
    if(!chosen||/[\\/:*?"<>|\x00-\x1f]/.test(chosen)){q.message.textContent=t('project.invalidName');name.focus();return;}
    saveButton.disabled=true;
    try{
     const value=capture(),result=await workspace.sync(value.text,chosen+'.pprj',{copyAs:true,detachedCopy:true});
     if(result.conflict)throw Error('operation-failed');
     p.notify(t('file.driveCopySaved',{name:result.file.name}));
     if(dialog===q)closeDialog();
    }finally{saveButton.disabled=false;}
   },'small-button primary');
   q.footer.append(button('action.cancel',closeDialog),saveButton);
   name.focus();name.select();
  }
  async function settingsList(){requireAccount();const q=modal('drive105.settingsOpen','drive106.manualSettings'),files=await settings.list();if(dialog!==q)return;if(!files.length)q.body.append(el('p',t('drive105.empty')));const sorted=files.sort((a,b)=>String(b.modifiedTime).localeCompare(String(a.modifiedTime)));lastSettingsCopy106=sorted[0]||null;refresh();for(const file of sorted){const b=el('button',null,'drive-file105'),categories=(file.appProperties?.categories||'').split(',').filter(k=>M.settingsProfile.kinds.includes(k));b.type='button';b.append(el('strong',t('drive106.settingsTitle')),el('small',metadataLine(file)),el('small',categories.length?categories.map(k=>t('drive105.category.'+k)).join(' · '):t('drive106.reviewCategories')));if(file.appProperties?.device)b.append(el('small',t('drive106.device',{name:file.appProperties.device})));b.onclick=()=>settings.read(file,selected()).then(prepared=>{const next=modal('drive105.settingsOpen','drive105.settingsConflict');next.body.append(el('h3',t('drive106.settingsTitle')),el('p',metadataLine(file),'settings-section-copy'),profileComparison(prepared));const applicable=Object.keys(prepared.ticket.categories).length;if(!applicable)next.body.append(el('p',t('drive106.noCategories')));const apply=button('drive105.cloudApply',()=>{settings.apply(prepared);p.preferencesChanged();status.textContent=t('drive105.settingsApplied');closeDialog();});apply.disabled=!applicable;next.footer.append(button('drive105.localKeep',closeDialog),apply,button('drive105.settingsSave',async()=>{lastSettingsCopy106=await settings.save(selected());refresh();closeDialog();}));}).catch(showError);q.body.append(b,identityDetails106(file));}}
  function profileComparison(prepared){const view=el('div',null,'drive-profile-preview105'),local=prepared.ticket.before.categories,cloud=prepared.ticket.categories;let total=0;for(const kind of Object.keys(cloud)){const block=el('section',null,'settings-section');block.append(el('h3',t('drive105.category.'+kind)));let count=0;const show=(name,left,right)=>{if(left===right)return;count++;total++;const row=el('p');row.textContent=t('drive105.preferenceDifference',{name,local:left,cloud:right});block.append(row);};if(kind==='tools'){const known=new Map(Object.keys(M.cadFeatureStatus.groups).flatMap(cat=>p.toolbar.rows(cat)).map(r=>[r.id,r])),ids=new Set([...Object.keys(local.tools?.visibility||{}),...Object.keys(cloud.tools.visibility)]);for(const id of ids){const r=known.get(id),fallback=r?p.toolbar.defaultVisible(r):false,label=r?(r.labelKey?t(r.labelKey):M.cadFeatureStatus.text(r.label,p.language())):id;show(label,t((local.tools?.visibility[id]??fallback)?'drive105.shown':'drive105.hidden'),t((cloud.tools.visibility[id]??fallback)?'drive105.shown':'drive105.hidden'));}}else if(kind==='theme'){show(t('drive105.category.theme'),t('appearance.'+local.theme),t('appearance.'+cloud.theme));}else{const left=local[kind]?.commands||{},right=cloud[kind].commands,ids=new Set([...Object.keys(left),...Object.keys(right)]),key=kind==='aliases'?'aliases':'shortcut';for(const id of ids){const name=p.bindings.entries.find(c=>c.id===id)?.name||id,format=q=>Array.isArray(q)?q.join(', '):q??t('drive105.defaultValue');show(name,format(left[id]?.[key]),format(right[id]?.[key]));}}if(!count)block.append(el('p',t('drive105.noDifferences')));view.append(block);}view.dataset.differences=String(total);return view;}
  function dirty(){const binding=workspace.snapshot().binding;if(!binding)return;if(binding.projectId&&binding.projectId!==p.projectId()){workspace.detach();clearTimeout(timer);timer=null;return;}clearTimeout(timer);const project=p.projectId();timer=setTimeout(()=>{timer=null;if(project!==p.projectId()){workspace.detach();return;}try{const value=capture(false);savingLocal=true;workspace.preserve(value.text,value.name).then(()=>{if(project===p.projectId())pendingDrive108(globalThis.navigator?.onLine===false?'offline':'pending',value.name,{notify:false});}).catch(error=>{if(project===p.projectId())pendingDrive108(driveFailure108(error),value.name);}).finally(()=>{savingLocal=false;});}catch(e){showError(e);}},500);}
  async function afterLocalSave(projectId){
   const binding=workspace.snapshot().binding;
   if(!binding||binding.projectId&&binding.projectId!==projectId||projectId!==p.projectId())return{local:true};
   let value;
   try{value=capture(false);await workspace.preserve(value.text,value.name);}
   catch(error){
    if(projectId!==p.projectId())return{local:true,stale:true};
    pendingDrive108(driveFailure108(error),value?.name||p.name());showError(error,{openSettings:false});return{local:true,pending:true};
   }
   if(projectId!==p.projectId())return{local:true,stale:true};
   refresh();
   const offline=globalThis.navigator?.onLine===false,needsAuth=auth.snapshot().status!=='connected';
   if(offline||needsAuth||workspace.snapshot().busy){
    pendingDrive108(offline?'offline':needsAuth?'auth-required':'pending',value.name);
    return{local:true,pending:true};
   }
   try{await save(false);return{local:true,phase:workspace.snapshot().phase};}
   catch(error){if(projectId!==p.projectId())return{local:true,stale:true};showError(error,{openSettings:false});return{local:true,pending:true};}
  }
  function openFromHome(){if(globalThis.navigator?.onLine===false){const q=modal('drive106.home','drive106.offlineHome');q.footer.append(button('action.cancel',closeDialog));return;}if(account&&auth.snapshot().status==='connected')return fileList();pendingHome106=true;const q=modal('drive106.home','drive106.homeConnect');q.homeIntent106=true;const action=button(account?'drive106.reconnect':'drive105.connect',async()=>{if(!globalThis.google?.accounts?.oauth2){action.disabled=true;try{await M.googleDriveAuth.load();if(dialog===q)q.message.textContent=t('drive105.ready');}finally{action.disabled=false;}return;}pendingHome106=true;connect.click();});q.footer.append(button('action.cancel',()=>{pendingHome106=false;closeDialog();}),action);}
  $('startDriveBtn')?.addEventListener('click',()=>Promise.resolve(openFromHome()).catch(showError));
  function documentOpened(){clearTimeout(timer);timer=null;workspace.detach();lastProject=p.projectId();}
  window.addEventListener('online',()=>refresh());window.addEventListener('offline',()=>{if(workspace.snapshot().binding)menuStatus.textContent=t('drive105.state.offline');});window.addEventListener('beforeunload',e=>{if(savingLocal||timer){e.preventDefault();e.returnValue='';}});
  refresh();return Object.freeze({dirty,documentOpened,workspace,auth,client,settings,profile,refresh,afterLocalSave,openFromHome});
 }
 M.googleDriveUI=Object.freeze({create});
})();

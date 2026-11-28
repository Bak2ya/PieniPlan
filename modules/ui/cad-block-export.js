/* DXF-only WBLOCK workflow. Saving and source mutation are separate commit boundaries. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 function create(p){let overlay=null,busy=false;const L=(ko,en)=>p.language()==='ko'?ko:en;
  function exportError(code,mode){
   if(code==='native-dimension-deleted-source-has-foreign-reference'||code==='native-dimension-deleted-owner-has-foreign-dictionary'){
    if(mode==='drawing')return L(
     'DXF 치수 참조에 필요한 객체가 도면에 없습니다. 참조 대상을 복구한 뒤 다시 저장하세요.',
     'This drawing is missing a target required by a DXF dimension reference. Restore the referenced object before saving again.');
    return L(
     'DXF 치수 참조에 필요한 객체가 내보낼 범위에서 빠졌습니다. 전체 CAD 도면을 선택하거나 필요한 객체를 함께 선택한 뒤 내보내기를 다시 여세요.',
     'This export omits a target required by a DXF dimension reference. Choose Entire CAD drawing or include the referenced object and reopen the export.');
   }
   return p.error?.(code)||code;
  }
  function close(){if(busy)return false;overlay?.remove();overlay=null;return true;}
  function open(){if(p.state.toolset!=='cad')return false;close();if(busy)return false;const token=p.token(),snapshot=JSON.stringify(p.source()),selection=[...p.selection()];
   overlay=document.createElement('div');overlay.className='feature-backdrop';overlay.dataset.cadBlockExport='';const box=document.createElement('section');box.className='feature-dialog';box.role='dialog';box.setAttribute('aria-modal','true');box.setAttribute('aria-label',L('블록 내보내기 · DXF','Write block · DXF'));overlay.append(box);document.body.append(overlay);
   const h=document.createElement('h2');h.textContent=L('블록 내보내기 · DXF','Write block · DXF');box.append(h);const note=document.createElement('p');note.textContent=L('선택 객체·기존 블록·전체 CAD 도면을 DXF로 저장합니다. 기준점은 WCS 좌표이며 원본 형상은 이동하지 않습니다.','Save selected objects, an existing block or the whole CAD drawing as DXF. Base point is WCS; original geometry stays in place.');box.append(note);
   function field(label,input){const row=document.createElement('label');row.className='feature-field';const title=document.createElement('span');title.textContent=label;input.setAttribute('aria-label',label);row.append(title,input);box.append(row);return input;}
   function select(label,options){const s=document.createElement('select');for(const [v,text]of options){const o=document.createElement('option');o.value=v;o.textContent=text;s.append(o);}return field(label,s);}
   function input(label,value,type='text'){const q=document.createElement('input');q.type=type;q.value=value;if(type==='number')q.step='any';return field(label,q);}
   const source=select(L('내보낼 대상','Source'),[['selection',L('현재 선택','Current selection')],['drawing',L('전체 CAD 도면','Entire CAD drawing')],['block',L('기존 블록','Existing block')]]),definition=select(L('블록 정의','Block definition'),p.state.blockDefinitions.map(d=>[d.name,d.name])),name=input(L('파일·블록 이름','File / block name'),'Block'),x=input('WCS X',0,'number'),y=input('WCS Y',0,'number'),retention=select(L('저장 후 원본','After saving'),[['retain',L('유지','Retain')],['convert',L('블록으로 전환','Convert to block')],['delete',L('삭제','Delete')]]);
   source.value=selection.length?'selection':'drawing';function fields(){definition.disabled=source.value!=='block';retention.disabled=source.value!=='selection';if(retention.disabled)retention.value='retain';}source.onchange=fields;fields();
   const status=document.createElement('p');status.role='status';box.append(status);const actions=document.createElement('div');actions.className='feature-actions';const save=document.createElement('button');save.type='button';save.textContent=L('DXF로 저장','Save DXF');const cancel=document.createElement('button');cancel.type='button';cancel.textContent=L('취소','Cancel');cancel.onclick=close;actions.append(cancel,save);box.append(actions);
   const current=()=>p.current(token)&&p.state.toolset==='cad'&&JSON.stringify(p.source())===snapshot;
   save.onclick=async()=>{if(busy)return;const mode=source.value;let original=[];try{if(!current())throw Error('stale-block-export');const base={x:Number(x.value),y:Number(y.value)};if(!x.value.trim()||!y.value.trim())throw Error('invalid-block-base');const filename=name.value.trim();if(!filename||/[<>:"/\\|?*\u0000-\u001f]/.test(filename))throw Error('invalid-block-name');
     const document=p.source(),action=retention.value,options={base,...(mode==='block'?{blockName:definition.value}:mode==='selection'?{ids:selection}:{})};if(action!=='retain'){original=selection.map(id=>p.state.objects.find(o=>o.id===id));if(!original.length||original.some(o=>!o||!p.modifiable(o)))throw Error('target-not-modifiable');if(action==='convert'&&root.cadBlocks.get(filename))throw Error('duplicate-block-name');}
     const converted=action==='convert'?p.convertDefinition(filename,original,base):null;
     if(action!=='retain')p.preflight?.(action,original,converted);
     const exported=root.cadBlockExport.subset(document,options);busy=true;save.disabled=true;cancel.disabled=true;status.textContent=L('DXF 작성 중…','Writing DXF…');const result=await p.write(exported);if(!current())throw Error('stale-block-export');
     overlay.style.zIndex='399';const saved=await p.save(new Blob([result.text],{type:'application/dxf;charset=utf-8'}),filename+'.dxf');if(!saved){status.textContent=L('저장을 취소했습니다. 원본은 유지됩니다.','Save cancelled. Originals retained.');return;}if(!current())throw Error('stale-block-export');if(action!=='retain')p.commit(action,original,converted,base);status.textContent=L('DXF 저장 완료','DXF saved');p.status(result);busy=false;close();
    }catch(e){status.textContent=exportError(e.message,mode);}finally{busy=false;if(overlay)overlay.style.zIndex='';save.disabled=false;cancel.disabled=false;}};
   overlay.onclick=e=>{if(e.target===overlay)close();};overlay.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}};source.focus();return true;
  }return Object.freeze({open,close,get active(){return Boolean(overlay);}});
 }root.cadBlockExportUI=Object.freeze({create});
})();

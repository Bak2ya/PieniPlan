/* Local style draft; document changes use existing guarded history/changesets. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=v=>JSON.parse(JSON.stringify(v));
 function create(p){let overlay=null,previous=null;const L=(ko,en)=>p.language()==='ko'?ko:en;function close(){overlay?.remove();overlay=null;previous?.isConnected&&previous.focus({preventScroll:true});}
 function open(){if(p.state.toolset!=='cad')return false;close();previous=document.activeElement;const token=p.token();overlay=document.createElement('div');overlay.className='feature-backdrop';const box=document.createElement('section');box.className='feature-dialog text-style-dialog';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',L('문자 스타일','Text styles'));overlay.append(box);document.body.append(overlay);overlay.onclick=e=>{if(e.target===overlay)close();};overlay.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const items=[...box.querySelectorAll('button,input,select')].filter(e=>!e.disabled),i=items.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&i===items.length-1){e.preventDefault();items[0].focus();}}};
  const title=document.createElement('h2');title.textContent=L('문자 스타일 · STYLE','Text styles · STYLE');box.append(title);const select=document.createElement('select');select.id='textStyleSelect';select.setAttribute('aria-label',L('스타일','Style'));for(const name of ['__new__','Standard',...p.state.textStyles.map(s=>s.name).filter(n=>n.toUpperCase()!=='STANDARD')]){const o=document.createElement('option');o.value=name;o.textContent=name==='__new__'?L('새 스타일','New style'):name;select.append(o);}select.value=p.state.toolSettings.textStyleName||'Standard';box.append(select);
  const fields={},fontSelect=document.createElement('select'),sourceFont=document.createElement('input');
  sourceFont.type='text';sourceFont.readOnly=true;
  for(const face of root.cadTextStyles.packagedFaces){
    const option=document.createElement('option');option.value=face.file;option.textContent=L(face.ko,face.en);fontSelect.append(option);
  }
  for(const [id,ko,en,type]of [['name','이름','Name','text'],['font','글꼴','Font','select'],['height','기본 높이 mm (0 = 직접 지정)','Default height mm (0 = set on creation)','number'],['widthFactor','폭 비율','Width factor','number'],['oblique','기울기 (°)','Oblique angle (°)','number']]){
    const row=document.createElement('label');row.className='settings-row';
    const span=document.createElement('span');span.textContent=L(ko,en);
    const op=document.createElement('span');op.className='settings-operation';
    const input=id==='font'?fontSelect:document.createElement('input');
    if(id!=='font')input.type=type;
    input.id='textStyle-'+id;input.className='text-input';if(type==='number')input.step='any';
    input.setAttribute('aria-label',span.textContent);
    if(id==='font'){sourceFont.id=input.id;sourceFont.className=input.className;sourceFont.setAttribute('aria-label',span.textContent);}
    op.append(input);row.append(span,op);box.append(row);fields[id]=input;
  }
  const note=document.createElement('p');note.className='settings-section-copy';note.textContent=L('원본 글꼴·SHX 및 문자별 서식을 보존합니다. 외부 도면에서 가져온 스타일은 읽기 전용일 수 있습니다.','Source fonts, SHX and inline formatting are preserved. Imported styles may be read-only.');box.append(note);
  const status=document.createElement('p');status.setAttribute('role','status');box.append(status);
  let before=null;
  function load(){
    before=select.value==='__new__'?null:p.state.textStyles.find(s=>s.name===select.value)||root.cadTextStyles.defaults();
    const v=before||root.cadTextStyles.defaults('Style '+(p.state.textStyles.length+1)),font=v.managed?fontSelect:sourceFont;
    if(fields.font!==font){fields.font.replaceWith(font);fields.font=font;}
    for(const k in fields)fields[k].value=v[k];
    fields.name.readOnly=!!before&&(!before.managed||before.name.toUpperCase()==='STANDARD');
    for(const k of ['height','widthFactor','oblique'])fields[k].disabled=!!before&&!before.managed;
    status.textContent=before&&!before.managed?L('원본 스타일: 표시 글꼴 대체가 있을 수 있습니다.','Source style: display font substitution may occur.'):'';
  }
  select.onchange=load;load();const actions=document.createElement('div');actions.className='text-style-actions';box.append(actions);
  function action(text,run){const b=document.createElement('button');b.className='small-button';b.textContent=text;b.onclick=()=>{try{if(!p.current(token))throw Error(L('도면이 바뀌었습니다. 창을 다시 여세요.','Drawing changed. Reopen this dialog.'));run();}catch(e){const message={'invalid-text-style':L('이름·높이·폭 비율·기울기를 확인하세요.','Check name, height, width factor and angle.'),'duplicate-text-style':L('같은 이름의 스타일이 있습니다.','This style name already exists.'),'text-style-in-use':L('사용 중인 스타일은 삭제할 수 없습니다.','A style in use cannot be deleted.'),'protected-text-style':L('Standard 스타일은 삭제할 수 없습니다.','Standard cannot be deleted.'),'source-text-style-readonly':L('원본 스타일은 읽기 전용입니다.','Source styles are read-only.')}[e.message];status.textContent=message||e.message;}};actions.append(b);return b;}
  action(L('적용','Apply'),()=>{if(before&&!before.managed)throw Error(L('원본 스타일은 수정할 수 없습니다. 새 스타일을 만드세요.','Create a new style to keep the source style.'));const v={...root.cadTextStyles.defaults(),name:fields.name.value.trim(),font:fields.font.value,height:fields.height.valueAsNumber,widthFactor:fields.widthFactor.valueAsNumber,oblique:fields.oblique.valueAsNumber};root.cadTextStyles.validate([v]);p.commit(before,v);close();open();});
  action(L('복제','Clone'),()=>{if(!before?.managed)throw Error(L('포함된 글꼴을 사용하는 스타일만 복제할 수 있습니다.','Only styles using the bundled font can be cloned.'));let n=1,name=before.name+' Copy';while(p.state.textStyles.some(s=>s.name.toUpperCase()===name.toUpperCase()))name=before.name+' Copy '+(++n);const v={...clone(before),name};delete v.dxf;p.commit(null,v);close();open();});
  action(L('스타일 기본값','Style defaults'),()=>{if(!before?.managed)throw Error('source-text-style-readonly');const v=root.cadTextStyles.defaults(fields.name.value.trim());p.commit(before,v);close();open();});
  action(L('미사용 스타일 정리','Purge unused'),()=>{const count=p.purge();close();open();});
  action(L('현재로 설정','Set current'),()=>{if(!before)throw Error(L('먼저 스타일을 적용하세요.','Apply the style first.'));p.currentStyle(before.name);close();});
  action(L('선택 문자에 적용','Assign to selected text'),()=>{if(!before)throw Error(L('먼저 스타일을 적용하세요.','Apply the style first.'));p.assign(before.name);close();});
  action(L('삭제','Delete'),()=>{if(!before)throw Error(L('스타일을 선택하세요.','Choose a style.'));p.commit(before,null);close();open();});
  const done=document.createElement('button');done.className='small-button';done.textContent=L('닫기','Close');done.onclick=close;actions.append(done);select.focus();return true;
 }
 return{open,close};}
 root.textStyleUI=Object.freeze({create});
})();

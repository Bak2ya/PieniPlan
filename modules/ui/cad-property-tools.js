/* CAD-only draft dialogs; drawing publication stays in guarded application ports. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 function create(p){let overlay=null,previous=null,dispose=null;const W=root.cadPropertyWorkflows,L=(ko,en)=>p.language()==='ko'?ko:en;
  function close(){dispose?.();dispose=null;overlay?.remove();overlay=null;if(previous?.isConnected)previous.focus({preventScroll:true});}
  function dialog(title){close();previous=document.activeElement;overlay=document.createElement('div');overlay.className='feature-backdrop';const box=document.createElement('section');box.className='feature-dialog text-style-dialog cad-property-dialog';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',title);const h=document.createElement('h2');h.textContent=title;box.append(h);overlay.append(box);document.body.append(overlay);overlay.onclick=e=>{if(e.target===overlay)close();};overlay.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const fields=[...box.querySelectorAll('button,input,select,textarea')].filter(x=>!x.disabled&&!x.closest('[hidden]')),i=fields.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();fields.at(-1)?.focus();}else if(!e.shiftKey&&i===fields.length-1){e.preventDefault();fields[0]?.focus();}}};queueMicrotask(()=>box.querySelector('input,select,button')?.focus());return box;}
  function field(box,id,label,value,type='text',choices=null){const row=document.createElement('label');row.className='settings-row';const name=document.createElement('span');name.textContent=label;const input=document.createElement(choices?'select':type==='textarea'?'textarea':'input');if(!choices&&type!=='textarea')input.type=type;input.id=id;input.className='text-input';input.setAttribute('aria-label',label);if(choices)for(const [value,label]of choices){const option=document.createElement('option');option.value=value;option.textContent=label;input.append(option);}if(type==='checkbox')input.checked=!!value;else input.value=value??'';if(type==='number')input.step='any';const op=document.createElement('span');op.className='settings-operation';op.append(input);row.append(name,op);box.append(row);return input;}
  function note(box,ko,en){const n=document.createElement('p');n.textContent=L(ko,en);box.append(n);}
  function hatchPattern(ids){
    if(!p.cad())return false;
    const objects=p.objects(ids);
    if(!objects.length||objects.length!==ids.length||objects.some(o=>o.type!=='cadHatch'))return false;
    const H=root.cadHatchPatterns,token=p.token(),snapshots=objects.map(o=>JSON.stringify(o));
    let definition='';
    if(objects.length===1&&H.available(objects[0]))try{definition=H.toPAT(objects[0]);}catch{}
    return hatchPatternDialog({title:L('해치 PAT 패턴 가져오기 · 편집','Import / edit hatch PAT pattern'),
      initial:{definition},sample:()=>objects[0],multiple:objects.length>1,current:()=>p.current(token),
      apply:(pattern,options)=>p.hatchPattern(ids,pattern,options,token,snapshots)});
  }
  function hatchPatternDraft({current,apply,initial}){
    if(!p.cad()||!current())return false;
    function sample(pattern,options){
      const spacing=({angle,offset})=>{
        const a=angle*Math.PI/180;
        return Math.abs(Math.cos(a)*offset.y-Math.sin(a)*offset.x);
      };
      const family=pattern.families.reduce((min,f)=>spacing(f)<spacing(min)?f:min);
      const a=options.angle*Math.PI/180,{x,y}=family.base,k=options.scale;
      const cx=options.offset.x+k*(x*Math.cos(a)-y*Math.sin(a));
      const cy=options.offset.y+k*(x*Math.sin(a)+y*Math.cos(a));
      const r=spacing(family)*k*4;
      return {type:'cadHatch',points:[{x:cx-r,y:cy-r},{x:cx+r,y:cy-r},{x:cx+r,y:cy+r},{x:cx-r,y:cy+r}]};
    }
    return hatchPatternDialog({title:L('새 해치의 PAT 패턴','PAT pattern for new hatch'),
      initial,sample,current,apply,creating:true});
  }
  function hatchPatternDialog({title,initial={},sample,multiple=false,current,apply:submit,creating=false}){
    const H=root.cadHatchPatterns,box=dialog(title);
    const upload=field(box,'hatch-pat-file',L('PAT 파일','PAT file'),'','file');
    upload.accept='.pat,.PAT,text/plain';
    const content=field(box,'hatch-pat-text',L('PAT 정의','PAT definition'),initial.definition||'','textarea');
    content.rows=8;content.spellcheck=false;content.style.minHeight='9em';
    content.placeholder='*USER_PATTERN, Custom pattern\n45, 0,0, 0,100\n';
    const chosen=field(box,'hatch-pat-pattern',L('패턴','Pattern'),'','text',[]);
    const units=field(box,'hatch-pat-unit',L('PAT 길이 단위','PAT length unit'),initial.unit||'1','text',[
      ['1',L('밀리미터 (mm)','Millimeters (mm)')],['25.4',L('인치 (in)','Inches (in)')]]);
    const angle=field(box,'hatch-pat-angle',L('추가 회전 (°)','Additional rotation (°)'),initial.angle??0,'number');
    const scale=field(box,'hatch-pat-scale',L('축척','Scale'),initial.scale??1,'number');
    const offsetX=field(box,'hatch-pat-offset-x',L('무늬 이동 X (mm)','Pattern offset X (mm)'),initial.offset?.x??0,'number');
    const offsetY=field(box,'hatch-pat-offset-y',L('무늬 이동 Y (mm)','Pattern offset Y (mm)'),initial.offset?.y??0,'number');
    const NS='http://www.w3.org/2000/svg',preview=document.createElementNS(NS,'svg');
    preview.id='hatch-pat-preview';preview.setAttribute('role','img');
    preview.setAttribute('aria-labelledby','hatch-pat-preview-title');
    preview.style.width='100%';preview.style.height='160px';preview.style.display='none';
    box.append(preview);
    if(multiple)note(box,'첫 번째 선택 해치로 미리 봅니다. 적용하면 선택한 모든 해치의 패턴이 바뀝니다.',
      'Preview shows the first selected hatch. Apply changes the patterns of all selected hatches.');
    if(creating)note(box,'PAT의 길이 단위를 확인하세요. 적용 후 도면에서 해치 영역을 지정합니다.',
      'Check the PAT length unit. After applying the pattern, pick the hatch area in the drawing.');
    else note(box,'선택한 해치의 무늬만 바꿉니다. 경계와 원본 객체는 유지됩니다. PAT의 길이 단위를 확인하세요.',
      'Changes only the selected hatch patterns. Boundaries and original owners are retained. Check the PAT length unit.');
    const status=document.createElement('p');status.id='hatch-pat-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');box.append(status);
    content.setAttribute('aria-describedby',status.id);
    let patterns=[],fileRevision=0,patternName=initial.patternName;
    function clearPreview(){preview.replaceChildren();preview.style.display='none';}
    function showPreview(pattern,options){
      const owner=H.applyPATEdit(sample(pattern,options),pattern,options),data=p.hatchPreview(owner),b=data.bounds;
      const width=b.maxx-b.minx,height=b.maxy-b.miny,pad=Math.max(width,height)*.05;
      if(![width,height,pad].every(Number.isFinite)||width<=0||height<=0)throw Error('invalid-hatch-boundary');
      const node=(name,attributes={})=>{const element=document.createElementNS(NS,name);for(const[k,v]of Object.entries(attributes))element.setAttribute(k,String(v));return element;};
      const title=node('title',{id:'hatch-pat-preview-title'});title.textContent=L('해치 패턴 미리보기','Hatch pattern preview');
      const defs=node('defs'),clip=node('clipPath',{id:'hatch-pat-preview-clip'});
      clip.append(node('path',{d:data.boundary,'clip-rule':'evenodd'}));defs.append(clip);
      const lineWidth=Math.max((width+2*pad)/(preview.clientWidth||320),(height+2*pad)/160);
      const lines=node('g',{'clip-path':'url(#hatch-pat-preview-clip)',stroke:'currentColor','stroke-width':lineWidth,fill:'none'});
      // Pattern dash lengths stay in drawing units; non-scaling strokes would
      // instead measure their dashes in screen pixels and change the pattern.
      for(const e of data.segments){const line=node('line',{x1:e.a.x,y1:-e.a.y,x2:e.b.x,y2:-e.b.y});
        if(e.dash.length){line.setAttribute('stroke-dasharray',e.dash.join(' '));line.setAttribute('stroke-dashoffset',String(e.phase));if(e.dots)line.setAttribute('stroke-linecap','round');}
        lines.append(line);
      }
      preview.setAttribute('viewBox',[b.minx-pad,-b.maxy-pad,width+2*pad,height+2*pad].join(' '));
      preview.replaceChildren(title,defs,lines,node('path',{d:data.boundary,stroke:'currentColor','stroke-width':1,fill:'none',opacity:.5,'vector-effect':'non-scaling-stroke'}));
      preview.style.display='block';
    }
    function message(error){
      const line=error.line?L(error.line+'행: ','Line '+error.line+': '):'';
      const reasons={
        'unsupported-pat-unit-or-type-directive':L('이 PAT의 단위·유형 지시문은 지원하지 않습니다.','The unit/type directives in this PAT are not supported.'),
        'duplicate-pat-name':L('패턴 이름이 중복되었습니다.','Pattern names must be unique.'),
        'invalid-pat-name':L('패턴 이름은 31자 이하의 영문·숫자·기호 _.$-를 사용하세요.','Use a pattern name of up to31 ASCII letters, digits or _.$-.'),
        'degenerate-pat-pitch':L('패턴 선 사이의 간격이 필요합니다.','Pattern lines need nonzero spacing.'),
        'pat-dash-needs-gap':L('대시 무늬에 음수 길이의 공백을 포함하세요.','A dashed pattern needs a negative-length gap.'),
        'hatch-pattern-budget':L('패턴이 너무 촘촘합니다. 간격이나 축척을 늘리세요.','The pattern is too dense. Increase its spacing or scale.'),
        'empty-pat-file-or-pattern':L('PAT 정의를 입력하거나 파일을 선택하세요.','Enter a PAT definition or select a file.'),
        'stale-pat-context':L('도면이 바뀌었습니다. 창을 닫고 다시 열어 주세요.','The drawing changed. Close and reopen this dialog.')
      };
      return line+(reasons[error.message]||L('PAT 정의의 이름·숫자·선 개수를 확인하세요.','Check the PAT names, numbers and line count.'));
    }
    let apply;
    function refresh(){
      try{
        if(!p.cad()||!current())throw Error('stale-pat-context');
        patterns=H.parsePAT(content.value,{unitFactor:Number(units.value)});
        const previous=chosen.value||patternName;chosen.replaceChildren();
        for(const pattern of patterns){const option=document.createElement('option');option.value=pattern.name;option.textContent=pattern.name+(pattern.description?' — '+pattern.description:'');chosen.append(option);}
        if(patterns.some(item=>item.name===previous))chosen.value=previous;
        if(!Number.isFinite(Number(angle.value))||!angle.value.trim()||!Number.isFinite(Number(scale.value))||Number(scale.value)<=0||[offsetX,offsetY].some(input=>!input.value.trim()||!Number.isFinite(Number(input.value))))throw Error('invalid-pat-number');
        const pattern=patterns.find(item=>item.name===chosen.value);
        patternName=pattern.name;
        showPreview(pattern,{angle:Number(angle.value),scale:Number(scale.value),offset:{x:Number(offsetX.value),y:Number(offsetY.value)}});
        status.textContent=L(patterns.length+'개 패턴 · 선택한 패턴의 선 계열 '+pattern.families.length+'개',
          patterns.length+' patterns · '+pattern.families.length+' line families in the selected pattern');
        apply.disabled=false;
        return true;
      }catch(error){patterns=[];apply.disabled=true;clearPreview();status.textContent=message(error);return false;}
    }
    actions(box,()=>{
      if(!box.isConnected||!refresh())return;
      const pattern=patterns.find(item=>item.name===chosen.value);
      if(!submit(pattern,{angle:Number(angle.value),scale:Number(scale.value),offset:{x:Number(offsetX.value),y:Number(offsetY.value)}},
        {definition:content.value,unit:units.value,patternName:pattern.name}))throw Error(message({message:'stale-pat-context'}));
      close();p.focusCanvas?.();
    });
    apply=box.querySelector('.text-style-actions button');
    content.oninput=()=>{fileRevision++;refresh();};
    for(const input of [chosen,units,angle,scale,offsetX,offsetY])input.onchange=refresh;
    for(const input of [angle,scale,offsetX,offsetY])input.oninput=refresh;
    upload.onchange=async()=>{
      const file=upload.files?.[0],revision=++fileRevision;
      if(!file)return;
      if(file.size>1_000_000){apply.disabled=true;clearPreview();status.textContent=L('PAT 파일은 1MB 이하로 선택하세요.','Select a PAT file of1MB or less.');return;}
      apply.disabled=true;clearPreview();status.textContent=L('PAT 파일을 읽는 중입니다.','Reading PAT file.');
      try{const text=await file.text();if(!box.isConnected||revision!==fileRevision)return;content.value=text;refresh();}
      catch{if(box.isConnected&&revision===fileRevision){apply.disabled=true;clearPreview();status.textContent=L('파일을 읽지 못했습니다. 다시 선택하거나 정의를 붙여넣으세요.','Could not read the file. Select it again or paste the definition.');}}
    };
    refresh();
    return true;
  }
  function actions(box,run){const status=document.createElement('p');status.setAttribute('role','status');box.append(status);const bar=document.createElement('div');bar.className='text-style-actions';box.append(bar);const button=(text,fn)=>{const b=document.createElement('button');b.className='small-button';b.textContent=text;b.onclick=()=>{try{fn();}catch(e){status.textContent=L('적용하지 못했습니다. 입력값·선택·도면 상태를 확인하세요.','Could not apply. Check values, selection and drawing context.')+' ('+e.message+')';}};bar.append(b);return b;};button(L('적용','Apply'),run);button(L('취소','Cancel'),close);return button;}
  function similar(){if(!p.cad())return false;const box=dialog(L('유사 객체 선택 설정','Select Similar Settings')),mask=p.similarMode(),items=[[1,'색상','Color'],[2,'레이어','Layer'],[4,'선종류','Linetype'],[8,'선종류 축척','Linetype scale'],[16,'선가중치','Lineweight'],[32,'플롯 스타일','Plot style'],[64,'객체 스타일','Object style'],[128,'참조 이름','Reference name']],fields=items.map(([bit,ko,en])=>[bit,field(box,'similar-'+bit,L(ko,en),mask&bit,'checkbox')]);note(box,'객체 종류는 항상 일치해야 합니다. 기존 도면에 저장된 속성값을 비교합니다.','Object type always matches. Comparison uses properties stored in the drawing.');actions(box,()=>{p.setSimilarMode(fields.reduce((n,[bit,f])=>n+(f.checked?bit:0),0));close();});return true;}
  function match(done=()=>{}){if(!p.cad())return false;const token=p.token(),box=dialog(L('속성 일치 설정 · MATCHPROP','Match Properties Settings')),settings=p.matchSettings(),labels={transparency98:['투명도','Transparency'],linetypeScale:['선종류 축척','Linetype scale'],color:['색상','Color'],layer:['레이어','Layer'],linetype:['선종류','Linetype'],lineweight:['선가중치','Lineweight'],text:['문자 스타일','Text style'],textAppearance:['문자 폭·기울기·반전','Text width, slant and reflection'],dimension:['치수 스타일','Dimension style'],hatch:['해치 패턴','Hatch pattern'],polyline:['폴리라인 폭·선종류 생성','Polyline width and linetype generation']},fields=W.families.map(k=>[k,field(box,'match-'+k,L(...labels[k]),settings[k],'checkbox')]);note(box,'문자 내용·해치 경계·가변 폭·곡선 맞춤은 유지합니다. 원본 해치 무늬는 원점과 함께 복사합니다. 플롯 스타일·3D·주석 축척은 아직 지원하지 않습니다.','Text content, hatch boundaries, variable widths and curve fitting are preserved. Original hatch patterns copy their origins. Plot styles, 3D and annotation scales are not yet supported.');actions(box,()=>{if(!box.isConnected||!p.cad()||!p.current(token)||JSON.stringify(p.matchSettings())!==JSON.stringify(settings))throw Error('stale-context');p.setMatchSettings(Object.fromEntries(fields.map(([k,f])=>[k,f.checked])));close();done();});return true;}
  function batch(ids){if(!p.cad())return false;const objects=p.objects(ids);if(!objects.length)return false;const token=p.token(),box=dialog(L('여러 객체 형상 속성','Batch Geometry Properties')),common=W.descriptors(objects[0]).filter(f=>objects.every(o=>W.descriptors(o).some(g=>g.key===f.key))),fields=[];for(const f of common){const vals=objects.map(o=>W.editValue?W.editValue(o,f.key):W.value(o,f.key)),mixed=!vals.every(v=>v===vals[0]),input=field(box,'batch-'+f.key,L(f.ko,f.en),mixed?'':vals[0],f.type==='number'?'number':f.key==='text'&&objects.every(o=>o.mtext||o.type==='cadLeader')?'textarea':'text',f.choices?[...(mixed?[['',L('다양함 · 유지','Varies · preserve')]]:[]),...f.choices.map(v=>[v,f.key==='textVerticalAlignment'?({baseline:L('기준선','Baseline'),bottom:L('아래','Bottom'),middle:L('가운데','Middle'),top:L('위','Top')})[v]:f.key==='verticalAlignment'?([L('위','Top'),L('가운데','Middle'),L('아래','Bottom')][Number(v)]):f.key==='alignment'?({left:L('왼쪽','Left'),center:L('가운데','Center'),right:L('오른쪽','Right')})[v]:['textOverrides.backwards','textOverrides.upsideDown'].includes(f.key)?(v==='true'?L('예','Yes'):L('아니요','No')):f.key==='patternSource93'?(v==='dxf'?L('원본 DXF 무늬','Original DXF pattern'):L('기본 무늬','Basic pattern')):v])]:null);input.dataset.type=f.type;if(mixed)input.placeholder=L('다양함 · 빈 칸 유지','Varies · blank preserves');input.dataset.original=input.value;fields.push([f.key,input]);}if(common.some(f=>f.key==='lineSpacing')&&objects.some(o=>W.editValue?.(o,'lineSpacing')===null))note(box,'원본 최소 간격 문자는 간격 입력을 비우면 유지합니다. 숫자를 입력하면 정확 간격으로 변경합니다.','Leave spacing blank to preserve native AtLeast text. Entering a number sets Exact spacing.');note(box,'바꾼 필드만 적용합니다. 빈 칸은 유지하며 하나라도 유효하지 않으면 전체를 적용하지 않습니다.','Only changed fields apply. Blank fields are preserved; invalid input rejects the entire edit.');actions(box,()=>{if(!p.current(token))throw Error('stale-context');const patch=Object.fromEntries(fields.filter(([,f])=>f.value.trim()!==''&&f.value!==f.dataset.original).map(([k,f])=>[k,f.dataset.type==='number'?Number(f.value):f.value]));if(!Object.keys(patch).length)throw Error('empty-patch');p.batch(ids,patch);close();});return true;}
  function setByLayer(done=()=>{}){if(!p.cad())return false;const token=p.token(),box=dialog(L('레이어 속성으로 설정 · SETBYLAYER','Set ByLayer Settings')),mode=p.setByLayerMode(),fields=[[1,'색상','Color'],[2,'선종류','Linetype'],[4,'선가중치','Lineweight'],[128,'투명도','Transparency']].map(([bit,ko,en])=>[bit,field(box,'setbylayer-'+bit,L(ko,en),Boolean(mode&bit),'checkbox')]);note(box,'선택한 개별 속성값을 지우고 각 객체의 레이어 값을 사용합니다.','Replace the selected object overrides with their layer values.');actions(box,()=>{if(!p.current(token))throw Error('stale-context');const next=fields.reduce((n,[bit,f])=>f.checked?n|bit:n,mode&~135);p.setSetByLayerMode(next);close();done();});return true;}
  function filters(){if(!p.cad())return false;let token=p.token(),box=dialog(L('레이어 필터','Layer Filters')),list=p.filters(),select=field(box,'filter-choice',L('필터','Filter'),'new','text',[['new',L('새 필터','New filter')],...list.map(f=>[f.id,W.filterLabel(f,list)])]),name=field(box,'filter-name',L('이름','Name'),''),kind=field(box,'filter-kind',L('종류','Type'),'property','text',[['property',L('속성 조건','Property filter')],['group',L('레이어 그룹','Layer group')]]),parent=field(box,'filter-parent',L('상위 필터','Parent filter'),'','text',[['',L('없음','None')]]),rowsHost=document.createElement('div');rowsHost.className='cad-filter-rows';box.append(rowsHost);let rowFields=[],loadedDraft=null;
   const names=field(box,'filter-names',L('그룹 레이어 (한 줄에 하나)','Group layers (one per line)'),'','textarea'),preview=document.createElement('p');preview.setAttribute('role','status');preview.id='filter-preview';box.append(preview);
   const originalFiltersSignature=JSON.stringify(list),filterContextCurrent=()=>p.current(token)&&JSON.stringify(p.filters())===originalFiltersSignature;
   const draftOwner=root.cadLayerFilterDraft.create(list,{layers:()=>p.layerNames(),nonce:globalThis.crypto?.randomUUID?.()||'layer-filter-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}),listedSelection=new Set(),mime=root.cadLayerFilterDraft.mime,transfer=document.createElement('section'),tree=document.createElement('div'),layerPane=document.createElement('div'),layerList=document.createElement('div'),count=document.createElement('p');let listSource=null,currentDrag=null,rangeAnchor=null;const collapsedFilters=new Set();
   dispose=()=>{currentDrag=null;draftOwner.cancel();};transfer.className='cad-filter-workspace';tree.className='cad-filter-tree';tree.setAttribute('role','tree');tree.setAttribute('aria-label',L('레이어 필터 트리','Layer filter tree'));layerPane.className='cad-filter-layer-pane';const search=field(layerPane,'filter-layer-search',L('목록 레이어 검색','Search listed layers'),'','search');layerList.className='cad-filter-layer-list';layerList.setAttribute('role','listbox');layerList.setAttribute('aria-label',L('그룹으로 끌어넣을 레이어','Layers to add to a group'));layerList.setAttribute('aria-multiselectable','true');count.id='filter-layer-count';count.setAttribute('role','status');layerPane.append(count,layerList);transfer.append(tree,layerPane);box.insertBefore(transfer,rowsHost);
   function transferError(error){preview.textContent=L('그룹에 추가하지 못했습니다. ','Could not add layers to group. ')+(error.message==='pending-new-filter'?L('새 필터 입력을 먼저 적용하거나 취소하세요.','Apply or cancel the new filter draft first.'):error.message==='invalid-drop-group'?L('레이어 그룹을 대상으로 선택하세요.','Choose a static layer group.'):error.message==='foreign-layer-drag'?L('이 창의 레이어 목록에서 끌어넣으세요.','Drag from this dialog’s layer list.'):['stale-context','stale-drag-layer'].includes(error.message)?L('도면 상태가 바뀌었습니다. 필터 창을 다시 여세요.','The drawing changed. Reopen the filter dialog.'):L('현재 필터의 입력 조건을 확인하세요.','Check the current filter draft.'));}
   function refreshChoices(id){select.replaceChildren();for(const[value,label]of [['new',L('새 필터','New filter')],...list.map(f=>[f.id,W.filterLabel(f,list)])]){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}select.value=id;}
   function receiveLayerDrop(text,target){if(!filterContextCurrent())throw Error('stale-context');if(select.value==='new'&&JSON.stringify(draft())!==loadedDraft)throw Error('pending-new-filter');const pending=select.value!=='new'&&JSON.stringify(draft())!==loadedDraft?draft():null,result=draftOwner.drop(text,target,{filterDraft:pending});list=result.filters;currentDrag=null;refreshChoices(target);listSource=target;load();renderTransfer();return result;}
   function ownedDrag(event){return Boolean(currentDrag&&event.dataTransfer&&!event.dataTransfer.files?.length&&[...event.dataTransfer.types].includes(mime));}
   function addTreeNode(filter,host,level){const node=document.createElement('button');node.type='button';node.className='small-button cad-filter-node';node.setAttribute('role','treeitem');node.setAttribute('aria-level',String(level));node.setAttribute('aria-selected',String(listSource===filter.id));node.dataset.filterTarget=filter.id;node.textContent=(filter.kind==='group'?L('그룹 · ','Group · '):L('속성 · ','Property · '))+filter.label;node.title=W.filterLabel(filter,list);node.onclick=()=>{select.value=filter.id;listSource=filter.id;load();renderTransfer();};node.ondragover=event=>{event.preventDefault();event.stopPropagation();let allowed=ownedDrag(event)&&filter.kind==='group'&&filterContextCurrent();if(event.dataTransfer)event.dataTransfer.dropEffect=allowed?'copy':'none';node.classList.toggle('cad-filter-drop-ready',allowed);};node.ondragleave=()=>node.classList.remove('cad-filter-drop-ready');node.ondrop=event=>{event.preventDefault();event.stopPropagation();node.classList.remove('cad-filter-drop-ready');try{if(!ownedDrag(event))throw Error('foreign-layer-drag');receiveLayerDrop(event.dataTransfer.getData(mime),filter.id);}catch(error){transferError(error);}};host.append(node);const children=list.filter(f=>f.parentId===filter.id);if(children.length){node.setAttribute('aria-expanded',String(!collapsedFilters.has(filter.id)));const caret=document.createElement('span');caret.className='ui-icon icon-caret-down-filled cad-filter-caret';caret.dataset.icon='PieniPlanFilledCaretDown';caret.setAttribute('aria-hidden','true');if(collapsedFilters.has(filter.id))caret.classList.add('cad-filter-caret-collapsed');caret.onclick=event=>{event.stopPropagation();toggleTree(filter.id);};node.prepend(caret);const nested=document.createElement('div');nested.setAttribute('role','group');nested.className='cad-filter-children';nested.hidden=collapsedFilters.has(filter.id);host.append(nested);for(const child of children)addTreeNode(child,nested,level+1);}}
   function focusTree(id){const node=id==null?tree.querySelector('[role="treeitem"]'):[...tree.querySelectorAll('[data-filter-target]')].find(n=>n.dataset.filterTarget===id);node?.focus({preventScroll:true});}
   function toggleTree(id){if(collapsedFilters.has(id))collapsedFilters.delete(id);else collapsedFilters.add(id);renderTransfer();focusTree(id);}
   tree.onkeydown=event=>{if(event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;const node=event.target.closest('[role="treeitem"]');if(!node)return;const visible=[...tree.querySelectorAll('[role="treeitem"]')].filter(n=>!n.closest('[hidden]')),index=visible.indexOf(node),id=node.dataset.filterTarget;let focus=null;if(event.key==='ArrowDown')focus=visible[Math.min(visible.length-1,index+1)];else if(event.key==='ArrowUp')focus=visible[Math.max(0,index-1)];else if(event.key==='Home')focus=visible[0];else if(event.key==='End')focus=visible.at(-1);else if(event.key==='ArrowRight'){if(node.getAttribute('aria-expanded')==='false'){event.preventDefault();toggleTree(id);return;}if(node.getAttribute('aria-expanded')==='true')focus=node.nextElementSibling?.querySelector('[role="treeitem"]');}else if(event.key==='ArrowLeft'){if(node.getAttribute('aria-expanded')==='true'){event.preventDefault();toggleTree(id);return;}if(node.parentElement.getAttribute('role')==='group')focus=node.parentElement.previousElementSibling;}else return;event.preventDefault();focus?.focus({preventScroll:true});};
   function renderLayerList(){const source=list.find(f=>f.id===listSource),all=source?p.filterPreview(source,list):p.layerNames(),query=search.value.trim().toLocaleLowerCase(),matches=all.filter(name=>name.toLocaleLowerCase().includes(query)),shown=matches.slice(0,250);layerList.replaceChildren();for(const name of shown){const row=document.createElement('button');row.type='button';row.className='small-button';row.draggable=true;row.dataset.filterLayer=name;row.setAttribute('role','option');row.setAttribute('aria-selected',String(listedSelection.has(name)));row.textContent=name;row.title=name;row.onclick=event=>{if(event.shiftKey&&rangeAnchor&&shown.includes(rangeAnchor)){const a=shown.indexOf(rangeAnchor),b=shown.indexOf(name);if(!event.ctrlKey&&!event.metaKey)listedSelection.clear();for(const item of shown.slice(Math.min(a,b),Math.max(a,b)+1))listedSelection.add(item);}else if(event.ctrlKey||event.metaKey){if(listedSelection.has(name))listedSelection.delete(name);else listedSelection.add(name);rangeAnchor=name;}else{listedSelection.clear();listedSelection.add(name);rangeAnchor=name;}renderLayerList();[...layerList.children].find(el=>el.dataset.filterLayer===name)?.focus({preventScroll:true});};row.ondragstart=event=>{try{if(!filterContextCurrent())throw Error('stale-context');if(!event.dataTransfer)throw Error('drag-unavailable');const incoming=listedSelection.has(name)?[...listedSelection]:[name];currentDrag=draftOwner.begin(incoming);event.dataTransfer.setData(mime,currentDrag);event.dataTransfer.effectAllowed='copy';}catch(error){event.preventDefault();currentDrag=null;transferError(error);}};row.ondragend=()=>{currentDrag=null;draftOwner.end();for(const n of tree.querySelectorAll('.cad-filter-drop-ready'))n.classList.remove('cad-filter-drop-ready');};layerList.append(row);}count.textContent=(source?W.filterLabel(source,list):L('전체 레이어','All layers'))+' · '+shown.length+'/'+matches.length+' · '+L('선택 ','Selected ')+listedSelection.size+(matches.length>250?L(' · 검색어로 범위를 좁히세요.',' · Narrow the list using search.'):'');}
   function renderTransfer(){tree.replaceChildren();const all=document.createElement('button');all.type='button';all.className='small-button cad-filter-node';all.setAttribute('role','treeitem');all.setAttribute('aria-level','1');all.setAttribute('aria-selected',String(listSource===null));all.textContent=L('전체 레이어','All layers');all.onclick=()=>{listSource=null;renderTransfer();};tree.append(all);for(const f of list.filter(f=>!f.parentId))addTreeNode(f,tree,1);renderLayerList();}
   search.oninput=renderLayerList;transfer.ondragover=event=>{event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='none';};transfer.ondrop=event=>{event.preventDefault();event.stopPropagation();transferError(Error('invalid-drop-group'));};note(layerPane,'목록의 레이어를 그룹으로 끌어넣으세요. Ctrl/⌘·Shift로 여러 개를 선택할 수 있습니다. 변경은 적용할 때 저장됩니다.','Drag listed layers onto a group. Use Ctrl/⌘ or Shift to select multiple layers. Changes are saved on Apply.');
   const flags=[['frozen','동결','Frozen'],['locked','잠김','Locked'],['visible','표시','Visible'],['printable','인쇄 가능','Printable'],['used','사용 중','Used']],choices=[['',L('상관없음','Any')],['true',L('예','Yes')],['false',L('아니요','No')]];
   function readRows(){
    return rowFields.map(fields=>Object.fromEntries(Object.entries(fields)
      .filter(([,field])=>field.value.trim()!=='')
      .map(([key,field])=>{
       const value=field.value;
       if(flags.some(([flag])=>flag===key))return [key,value==='true'];
       if(key==='lineweight')return [key,value.trim().toUpperCase()==='DEFAULT'?'DEFAULT':Number(value)];
       if(key==='transparency98')return [key,Number(value)];
       return [key,value];
      })));
   }
   function draft(){return{id:select.value==='new'?'__new_filter_draft__':select.value,label:name.value.trim(),kind:kind.value,...(parent.value?{parentId:parent.value}:{}),...(kind.value==='group'?{names:[...new Set(names.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean))]}:{rows:readRows()})};}
   function showPreview(){try{const f=draft(),all=list.filter(v=>v.id!==f.id).concat(f),matches=p.filterPreview?.(f,all)||[];preview.textContent=L('결과 ','Matches ')+matches.length+' · '+matches.slice(0,25).join(', ')+(matches.length>25?' …':'');}catch{preview.textContent=L('조건을 확인하세요.','Check filter conditions.');}}
   function addRow(data={name:'*'}){if(rowFields.length>=20)return;const index=rowFields.length,group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=(index?L('또는 조건 ','OR row '):L('조건 ','Condition row '))+(index+1);group.append(legend);rowsHost.append(group);const suffix=index?'-'+(index+1):'',fields={name:field(group,'filter-pattern'+suffix,L('이름 패턴 (* ? # @ , ~)','Name pattern (* ? # @ , ~)'),data.name||'*')};for(const [key,ko,en]of flags)fields[key]=field(group,'filter-'+key+suffix,L(ko,en),data[key]==null?'':String(data[key]),'text',choices);for(const [key,ko,en]of [['color','색상 (#RRGGBB)','Color (#RRGGBB)'],['linetype','선종류','Linetype'],['lineweight','선가중치 mm','Lineweight mm'],['transparency98','투명도 % (0–100)','Transparency % (0–100)']])fields[key]=field(group,'filter-'+key+suffix,L(ko,en),data[key]??'');for(const f of Object.values(fields)){f.oninput=showPreview;f.onchange=showPreview;}rowFields.push(fields);const remove=document.createElement('button');remove.className='small-button';remove.type='button';remove.textContent=L('이 조건 삭제','Remove this row');remove.onclick=()=>{if(rowFields.length<2)return;const values=readRows().filter((_,i)=>i!==rowFields.indexOf(fields));renderRows(values);showPreview();};group.append(remove);}
   function renderRows(values){rowFields=[];rowsHost.replaceChildren();for(const row of values.length?values:[{name:'*'}])addRow(row);}
   function descendants(id){const set=new Set([id]);for(let i=0;i<list.length;i++)for(const f of list)if(set.has(f.parentId))set.add(f.id);return set;}
   function parents(){const current=parent.value,excluded=descendants(select.value);parent.replaceChildren();for(const [id,label]of [['',L('없음','None')],...list.filter(f=>!excluded.has(f.id)&&(kind.value!=='group'||f.kind==='group')).map(f=>[f.id,W.filterLabel(f,list)])]){const o=document.createElement('option');o.value=id;o.textContent=label;parent.append(o);}parent.value=[...parent.options].some(o=>o.value===current)?current:'';}
   function toggle(){names.closest('label').hidden=kind.value!=='group';rowsHost.hidden=kind.value==='group';parents();showPreview();}
   function load(){const f=list.find(f=>f.id===select.value);name.value=f?.label||'';kind.value=f?.kind||'property';renderRows(f?.rows||[{name:'*'}]);names.value=(f?.names||[]).join('\n');parents();parent.value=f?.parentId||'';toggle();loadedDraft=JSON.stringify(draft());}
   select.onchange=()=>{listSource=select.value==='new'?null:select.value;load();renderTransfer();};kind.onchange=toggle;parent.onchange=showPreview;name.oninput=showPreview;names.oninput=showPreview;
   note(box,'한 조건 안에서는 모두 일치(AND), 다른 조건끼리는 하나만 일치(OR)합니다. 하위 필터는 상위 필터의 결과 안에서 찾습니다.','Properties within a row use AND; different rows use OR. Nested filters search within their parent results.');
   note(box,'사용 중은 전체 CAD 도면과 블록 내부를 기준으로 합니다. 목록의 객체 수는 현재 작업 범위 기준입니다.','In use includes the whole CAD drawing and block contents. Object counts in the list remain scoped to the current work area.');
   function withDraft(f){return select.value==='new'?[...list,f]:list.map(v=>v.id===f.id?f:v);}
   function members(mode){if(!filterContextCurrent())throw Error('stale-context');const f=W.groupMembers(draft(),(listedSelection.size?[...listedSelection]:p.selectedLayers()),mode);names.value=f.names.join('\n');showPreview();}
   const button=actions(box,()=>{if(!filterContextCurrent())throw Error('stale-context');const f=draft();if(select.value!=='new'&&JSON.stringify(f)===loadedDraft&&!draftOwner.changed){p.activateFilter?.(f.id);close();return;}if(select.value==='new')f.id=p.uid();const next=draftOwner.stage(f);if(JSON.stringify(next)!==originalFiltersSignature)p.setFilters(next,f.id);else p.activateFilter?.(f.id);close();});button(L('또는 조건 추가','Add OR row'),()=>{if(kind.value==='group')return;addRow();showPreview();});button(L('선택 객체의 레이어로 그룹 만들기','Group selected object layers'),()=>{names.value=p.selectedLayers().join('\n');kind.value='group';toggle();});
   button(L('선택 레이어를 그룹에 추가','Add selected layers to group'),()=>members('add'));button(L('그룹을 선택 레이어로 교체','Replace group with selected layers'),()=>members('replace'));button(L('선택 레이어를 그룹에서 제거','Remove selected layers from group'),()=>members('remove'));
   button(L('검색 결과를 고정 그룹으로 변환','Convert matches to static group'),()=>{if(!filterContextCurrent())throw Error('stale-context');const f=draft(),all=withDraft(f),matches=p.filterPreview?.(f,all)||[],q=W.convertFilter(f,matches,all).find(v=>v.id===f.id);names.value=q.names.join('\n');kind.value='group';toggle();});
   button(L('삭제 · 하위 필터 포함','Delete including nested filters'),()=>{if(!filterContextCurrent())throw Error('stale-context');if(select.value==='new')return;if(draftOwner.changed)throw Error(L('먼저 변경을 적용하거나 취소하세요.','Apply or cancel the pending changes first.'));const remove=descendants(select.value);p.setFilters(list.filter(f=>!remove.has(f.id)),null);close();});load();renderTransfer();return true;
  }
  function history(){if(!p.cad())return false;const box=dialog(L('명령 기록','Command history')),search=field(box,'history-search',L('기록 검색','Search history'),''),kind=field(box,'history-kind',L('기록 종류','Entry type'),'all','text',[['all',L('전체','All')],['input',L('입력','Input')],['error',L('오류','Errors')]]),result=field(box,'history-text',L('기록 · 텍스트를 선택하여 복사할 수 있습니다','History · select text to copy'),'','textarea'),count=document.createElement('p');result.readOnly=true;result.rows=16;result.style.width='100%';result.closest('label').style.display='block';box.append(count);let snapshot=p.history(),exportText='';
   const format=r=>new Date(r.at).toISOString()+' '+(r.kind?'['+r.kind+'] ':'')+r.text;
   function refresh(){const query=search.value.toLocaleLowerCase(),rows=snapshot.rows.filter(r=>(kind.value==='all'||r.kind===kind.value)&&r.text.toLocaleLowerCase().includes(query));result.value=rows.map(format).join('\n');exportText=result.value;count.textContent=rows.length+' / '+snapshot.rows.length+L('건 · 이전 기록 제외 ',' entries · earlier entries excluded ')+snapshot.dropped;}
   note(box,'현재 실행 세션의 최근 최대5,000건·2MiB만 보관합니다. 한 항목은16,000자까지입니다. 검색은 추가 편의 기능이며, 프로젝트에는 기록을 저장하지 않습니다.','Retains up to5,000 entries/2MiB in this running session,16,000 characters per entry. Search is an extra convenience. History is not saved in projects.');
   const bar=document.createElement('div');bar.className='text-style-actions';box.append(bar);const status=document.createElement('p');status.setAttribute('role','status');box.append(status);
   function button(text,fn){const b=document.createElement('button');b.type='button';b.className='small-button';b.textContent=text;b.onclick=async()=>{try{await fn();}catch{status.textContent=L('자동 복사를 사용할 수 없습니다. 기록을 선택하고 Ctrl/Cmd+C로 복사하세요.','Automatic copy unavailable. Select text and use Ctrl/Cmd+C.');result.focus();}};bar.append(b);}
   const copy=async text=>{if(!text)return;await p.copyHistory(text);status.textContent=L('복사했습니다.','Copied.');};
   button(L('검색 결과 복사','Copy filtered results'),()=>copy(exportText));button(L('선택한 텍스트 복사','Copy selected text'),()=>copy(result.value.slice(result.selectionStart,result.selectionEnd)));button(L('텍스트 파일로 저장','Save text file'),()=>p.exportHistory('PieniPlan command history\nRetained session entries only; max5000/2MiB,16k chars per entry.\n'+exportText+'\n'));button(L('새로 고침','Refresh'),()=>{snapshot=p.history();refresh();});if(p.recordHistory){const recording=p.recording();button(L('파일 기록 시작','Start log file'),()=>{p.recordHistory(true);close();});button(L('파일 기록 종료·저장','Stop and save log file'),()=>{p.recordHistory(false);close();});const note=document.createElement('p');note.textContent=L('파일 기록: ','Log file: ')+(recording.active?'ON':recording.overflow?'LIMIT / SAVE':'OFF')+' · max20000 rows / 8MiB · LOGFILEOFF → .log';box.append(note);}button(L('닫기','Close'),close);search.oninput=refresh;kind.onchange=refresh;refresh();return true;
  }
  return Object.freeze({similar,match,batch,hatchPattern,hatchPatternDraft,setByLayer,filters,history,close});
 }
 root.cadPropertyToolsUI=Object.freeze({create});
})();

/* CAD definition browser/editor: isolated draft, explicit atomic Apply, no live model writes. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 function selectedDefinition(state){
  const selected=state.objects.filter(object=>state.selectedObjectIds.has(object.id));
  const blocks=root.cadBlocks;
  function definition(object){
   if(!object)return null;
   const name=blocks.is(object)?object.blockName:
    object.type==='cadDxfRecord'&&object.recordType==='INSERT'?root.architecturalDxf.insertBlockName(object.rawGroups):null;
   return name?blocks.get(name):null;
  }
  const active=definition(selected.find(object=>object.id===state.selectedObjectId));
  if(active)return active.name;
  for(const object of selected){const match=definition(object);if(match)return match.name;}
  return null;
 }
 function create(p){let overlay=null,returnFocus=null;const L=(ko,en)=>p.language()==='ko'?ko:en,clone=v=>JSON.parse(JSON.stringify(v));
  function close(){
   const previous=returnFocus;
   overlay?.remove();
   overlay=null;returnFocus=null;
   if(previous)queueMicrotask(()=>{if(!overlay&&document.activeElement===document.body&&previous.isConnected)previous.focus();});
  }
  function button(text,run){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=run;return b;}
  function importPanel(box,token){
   const input=document.createElement('input');input.type='file';input.accept='.pprj,.dxf';input.hidden=true;
   const openFile=button(L('블록 정의 가져오기…','Import block definition…'),()=>input.click());
   const pane=document.createElement('div');pane.className='feature-field';pane.dataset.blockImport='';
   const notice=document.createElement('p');notice.setAttribute('role','status');
   box.append(openFile,input,pane,notice);
   let request=0;
   input.onchange=async()=>{
    const file=input.files[0],revision=++request;input.value='';pane.replaceChildren();notice.textContent='';
    if(!file)return;
    const live=()=>revision===request&&box.isConnected&&p.current(token);
    try{
     let doc;
     if(/\.pprj$/i.test(file.name)){
      const drawing=root.projectStaging.validate(JSON.parse(await file.text())).drawing;
      doc={blockDefinitions:drawing.blockDefinitions||[],objects:drawing.objects,archive:drawing.dxfArchive,layerDefinitions:drawing.cadLayerDefinitions,layerVisibility:drawing.cadLayerVisibility,textStyles:drawing.textStyles,linetypeScale:drawing.toolSettings?.cadLinetypeScale93};
     }else if(/\.dxf$/i.test(file.name))doc=await root.architecturalDxfBridge.parse(await file.arrayBuffer());
     else throw Error('invalid-block-file');
     if(!live())return;
     const defs=doc.blockDefinitions.filter(def=>!def.name.startsWith('*')&&!def.name.includes('|'));
     if(!defs.length){notice.textContent=L('가져올 이름 있는 블록 정의가 없습니다.','No named block definitions in this file.');return;}
     const field=(title,control)=>{const label=document.createElement('label');label.className='feature-field';const text=document.createElement('span');text.textContent=title;label.append(text,control);pane.append(label);return label;};
     const select=document.createElement('select');field(L('원본 블록','Source block'),select);
     defs.forEach((def,i)=>select.add(new Option(def.name,String(i))));
     const action=document.createElement('select'),method=field(L('동명 블록 처리','Name conflict'),action);
     const name=document.createElement('input'),rename=field(L('새 블록 이름','New block name'),name);
     const submit=button('',apply);pane.append(submit);
     function update(reset){
      const def=defs[Number(select.value)],prior=root.cadBlocks.get(def.name);
      if(reset){
       action.replaceChildren();
       if(prior){action.add(new Option(L('기존 정의 유지','Keep existing definition'),'keep'));action.add(new Option(L('새 이름으로 독립 가져오기','Import independently with a new name'),'rename'));action.add(new Option(L('기존 정의 교체','Replace existing definition'),'replace'));}
       else action.add(new Option(L('가져오기','Import'),'import'));
       name.value=prior?def.name+'-2':def.name;
      }
      method.hidden=!prior;rename.hidden=!['rename','import'].includes(action.value);
      const replace=action.value==='replace',keep=action.value==='keep';
      notice.textContent='';submit.disabled=false;
      submit.textContent=keep?L('기존 정의 유지','Keep definition'):replace?L('기존 배치에 교체 적용','Apply replacement to existing placements'):L('정의 가져오기','Import definition');
      if(keep)return;
      if(replace){
       const impact=root.cadBlockTransfer.impact(p.state,prior.name);
       notice.textContent=L('변경될 도면 배치 '+impact.placements+'개 · 상위 정의 '+impact.parents+'개','Affected placements: '+impact.placements+' · parent definitions: '+impact.parents);
       if(!root.cadBlockTransfer.canReplace(p.state,prior,def)){submit.disabled=true;notice.textContent+=' · '+protectedMessage();}
      }else if(!name.value.trim()||root.cadBlocks.get(name.value.trim())){submit.disabled=true;notice.textContent=L('사용하지 않는 이름을 입력하세요.','Enter an unused name.');}
     }
     function protectedMessage(){return L('원본 소유권·참조 또는 단위 보존을 보장할 수 없습니다.','Original ownership, references or units cannot be safely preserved.');}
     function apply(){
      if(!live()){notice.textContent=L('도면이 바뀌었습니다. 블록 창을 다시 여세요.','Drawing changed. Reopen the block dialog.');return;}
      const def=defs[Number(select.value)],prior=root.cadBlocks.get(def.name),replace=action.value==='replace';
      try{
       if(action.value==='keep'){open(prior?.name);return;}
       if(replace&&(!prior||!root.cadBlockTransfer.canReplace(p.state,prior,def)))throw Error('block-transfer-ownership');
       const target=replace?prior.name:name.value.trim();
       if(!replace&&root.cadBlocks.get(target))throw Error('block-name-exists');
       const {next,dependencies,resources}=root.cadBlockTransfer.transferGraph(def,doc,target,p.state);
       p.commit(replace?prior:null,next,dependencies,resources,true);open(target);
      }catch(error){notice.textContent=error.message==='block-transfer-ownership'?protectedMessage():p.error(error.message);}
     }
     select.onchange=()=>update(true);action.onchange=name.oninput=()=>update(false);update(true);select.focus();
    }catch(error){if(live())notice.textContent=p.error(error.message);}
   };
  }

  function open(name){if(p.state.toolset!=='cad')return false;close();const token=p.token();name=name||selectedDefinition(p.state)||p.state.blockDefinitions[0]?.name;
   overlay=document.createElement('div');overlay.className='feature-backdrop';overlay.dataset.cadBlockDialog='';const box=document.createElement('section');box.className='feature-dialog';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',L('CAD 블록','CAD blocks'));overlay.append(box);document.body.append(overlay);overlay.onclick=e=>{if(e.target===overlay)close();};overlay.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();};
   const heading=document.createElement('h2');heading.textContent=L('CAD 블록 · 공유 정의','CAD blocks · shared definitions');box.append(heading);
   const controls=document.createElement('div');controls.className='feature-actions';controls.append(button(L('선택 객체로 만들기 · BLOCK','Create from selection · BLOCK'),()=>{close();p.run('BLOCK');}),button(L('닫기','Close'),close));box.append(controls);importPanel(box,token);
   if(!p.state.blockDefinitions.length){const msg=document.createElement('p');msg.textContent=L('CAD 도형을 선택하고 블록을 만드세요. Plan 구성품은 기존 라이브러리를 사용합니다.','Select CAD geometry and create a block. Plan components use their existing library.');box.append(msg);return true;}
   const select=document.createElement('select');select.setAttribute('aria-label',L('블록 정의','Block definition'));for(const d of p.state.blockDefinitions){const o=document.createElement('option');o.value=d.name;o.textContent=d.name;select.append(o);}select.value=root.cadBlocks.get(name)?.name||p.state.blockDefinitions[0].name;box.append(select);
   const host=document.createElement('div');box.append(host);
   function edit(){host.replaceChildren();const before=clone(root.cadBlocks.get(select.value)),draft=clone(before),canvas=document.createElement('canvas');canvas.width=640;canvas.height=240;canvas.style.cssText='width:100%;height:240px;background:var(--canvas,#fff);border:1px solid var(--border);';host.append(canvas);
    const info=document.createElement('p');info.textContent=L('정의 좌표는 기준점 (0,0)에 상대적입니다. 적용하면 같은 정의를 사용하는 모든 배치가 바뀝니다. 잠긴 배치가 있으면 변경할 수 없습니다.','Coordinates are relative to base (0,0). Apply updates all instances of this definition. Locked instances prevent changes.');host.append(info);
    const unitLabel=document.createElement('label');unitLabel.className='feature-field';const unitTitle=document.createElement('span');unitTitle.textContent=L('새 배치의 블록 단위 · 기존 배치는 유지','Block units for new insertions · existing instances stay');const units=document.createElement('select');units.setAttribute('aria-label',L('블록 삽입 단위','Block insertion units'));const unitNames=['Unitless','Inches','Feet','Miles','Millimeters','Centimeters','Meters','Kilometers','Microinches','Mils','Yards','Angstroms','Nanometers','Microns','Decimeters','Dekameters','Hectometers','Gigameters','Astronomical units','Light years','Parsecs','US survey feet','US survey inches','US survey yards','US survey miles'];if(!draft.insertionUnits95){const o=document.createElement('option');o.value='legacy';o.textContent=L('기존 배치 규칙 유지','Keep existing insertion rule');units.append(o);}for(const [code,name]of unitNames.entries()){const o=document.createElement('option');o.value=code;o.textContent=code+' · '+name;units.append(o);}units.value=draft.insertionUnits95?.unitCode??'legacy';units.disabled=Boolean(before.readonly);units.onchange=()=>{if(units.value==='legacy')delete draft.insertionUnits95;else draft.insertionUnits95={version:1,unitCode:Number(units.value),coordinateFactor:draft.insertionUnits95?.coordinateFactor||1};};unitLabel.append(unitTitle,units);host.append(unitLabel);
    const list=document.createElement('div');list.style.cssText='max-height:300px;overflow:auto';host.append(list);
    const error=document.createElement('p');error.setAttribute('role','status');host.append(error);
    const invalidColors=new Map();
    function validateDraft(){
      if(invalidColors.size)throw Error('invalid-cad-color');
      for(const object of draft.objects)if(root.cadEllipse?.is(object))root.cadEllipse.validate(object);
      if(root.cadDimensionAssociation.nativeDxf?.breaksOpaqueArcWitness?.(p.state.dxfArchive,before.objects,{
        before:before.objects,after:draft.objects
      }))throw Error('native-dimension-reference-protected');
    }
    function explain(message){
      if(message==='invalid-cad-color')return L(
        '색상은 ACI 1–255, #RRGGBB, ByLayer 또는 ByBlock을 입력하세요.',
        'Enter ACI 1–255, #RRGGBB, ByLayer or ByBlock for the color.'
      );
      if(message==='invalid-ellipse')return L(
        '타원 값을 확인하세요. 장축 벡터의 길이는 0보다 커야 합니다. 단축/장축 비율은 0 초과 1 이하, 호의 각도는 0°를 제외한 −360°~360°여야 합니다.',
        'Check the ellipse values. The major vector must have positive length, the axis ratio must be greater than 0 and at most 1, and the sweep must be nonzero and within ±360°.'
      );
      return p.error?.(message)||message;
    }
    function drawPreviewText(o,c,project,zoom){
      const text=o.affine?.original||o,m=o.affine?.matrix,layout=p.textLayout(text);
      if(!layout||layout.hidden)return;
      const anchor=project(m?root.cadBlocks.point(m,text.point):text.point);
      c.save();
      try{
        c.translate(anchor.x,anchor.y);
        c.scale(zoom,zoom);
        if(m)c.transform(m.a,-m.b,-m.c,m.d,0,0);
        c.rotate(-(text.rotation||0)*Math.PI/180);
        if(layout.rich){
          root.cadMtextRichLayout.draw(c,layout,{ink:c.fillStyle,forceInk:true});
          return;
        }
        const face=root.cadTextStyles.appearance(text),scale=(text.height||100)/100;
        c.transform(face.widthFactor*face.xDirection,0,-face.skew*face.xDirection,face.yDirection,0,0);
        c.scale(scale,scale);
        c.font='100px '+face.font;
        c.textBaseline='alphabetic';
        c.textAlign=text.alignment==='center'?'center':text.alignment==='right'?'right':'left';
        for(const [i,line] of layout.lines.entries())c.fillText(line,0,(i*layout.lineAdvancePx-(layout.verticalOffset||0))/scale);
      }finally{c.restore();}
    }
    function preview(){try{validateDraft();
      const members=root.cadHatchCurves.refreshDefinition(before.objects,draft.objects);
      const previewMembers=root.cadDimensionAssociation.refreshDefinition(before.objects,members);
      const leaves=root.cadBlocks.previewDefinition(draft,previewMembers),g=root.geometryQuery.create({textLayout:p.textLayout}),bounds=leaves.map(o=>g.bounds(o)).filter(Boolean).filter(b=>b.maxx-b.minx<1e10),c=canvas.getContext('2d');c.clearRect(0,0,640,240);if(!bounds.length){error.textContent='';return;}const b={minx:Math.min(...bounds.map(v=>v.minx)),maxx:Math.max(...bounds.map(v=>v.maxx)),miny:Math.min(...bounds.map(v=>v.miny)),maxy:Math.max(...bounds.map(v=>v.maxy))},z=Math.min(600/Math.max(1,b.maxx-b.minx),200/Math.max(1,b.maxy-b.miny)),point=q=>({x:320+(q.x-(b.minx+b.maxx)/2)*z,y:120-(q.y-(b.miny+b.maxy)/2)*z});c.strokeStyle='#547baf';c.fillStyle='#547baf';c.lineWidth=1.5;
      for(const o of leaves){
        if(o.type==='cadText'){drawPreviewText(o,c,point,z);continue;}
        const edges=root.cadHatchCurves.is(o)?root.cadHatchCurves.loops(o).flat():
          root.cadPolyline?.is(o)?root.cadPolyline.get(o).edges:
          root.cadPolylineWidth?.isAffine(o)?root.cadPolylineWidth.affineEdges(o):[o];
        for(const e of edges){
          c.beginPath();
          if(root.cadBezier?.is(e)){
            const [start,first,second,end]=e.controls.map(point);
            c.moveTo(start.x,start.y);
            if(end)c.bezierCurveTo(first.x,first.y,second.x,second.y,end.x,end.y);
            else c.quadraticCurveTo(first.x,first.y,second.x,second.y);
          }else if(root.cadEllipse?.is(e)){
            const center=point(e.center),major=Math.hypot(e.major.x,e.major.y)*z;
            c.ellipse(center.x,center.y,major,major*e.ratio,-Math.atan2(e.major.y,e.major.x),
              -e.startParam,-e.startParam-e.sweepParam,e.sweepParam>0);
          }else if(e.a&&e.b){
            const seg=root.geometryQuery.clipLine(e,b);if(!seg)continue;
            const a=point(seg.a),v=point(seg.b);c.moveTo(a.x,a.y);c.lineTo(v.x,v.y);
          }else if(e.center&&e.radius){
            const q=point(e.center);c.arc(q.x,q.y,e.radius*z,-(e.startAngle||0)*Math.PI/180,-((e.startAngle||0)+(e.sweep??360))*Math.PI/180,(e.sweep??360)>=0);
          }else if(e.points||e.segments){
            for(const s of e.segments||e.points.slice(1).map((q,i)=>({a:e.points[i],b:q}))){
              const a=point(s.a),v=point(s.b);c.moveTo(a.x,a.y);c.lineTo(v.x,v.y);
            }
          }
          c.stroke();
        }
      }error.textContent='';}catch(e){error.textContent=explain(e.message);}}
    function field(row,label,value,set,type='number',requireNumber=false){const lab=document.createElement('label');lab.className='feature-field';const span=document.createElement('span');span.textContent=label;const input=document.createElement('input');input.type=type;if(type==='number')input.step='any';input.value=value??'';input.oninput=()=>{set(requireNumber?input.valueAsNumber:type==='number'?Number(input.value):input.value);preview();};lab.append(span,input);row.append(lab);}
    function rows(){list.replaceChildren();if(draft.objects.length>1000){list.append(L('표시 한도 1,000개: 나머지 도형은 보존됩니다.','Display limit 1,000; remaining geometry is preserved.'));}for(const o of draft.objects.slice(0,1000)){const row=document.createElement('details'),summary=document.createElement('summary');summary.textContent=o.type+' · '+o.id;row.append(summary);row.open=draft.objects.length<4;
      for(const k of ['a','b','center','point','p1','p2','labelPoint','vertex','ray1','ray2'])if(o[k])for(const axis of ['x','y'])field(row,k+'.'+axis,o[k][axis],v=>o[k][axis]=v);
      for(const k of ['radius','height','width','rotation','startAngle','sweep','offset','angle'])if(o[k]!=null)field(row,k,o[k],v=>o[k]=v);
      if(root.cadEllipse?.is(o)){
        const degrees=Math.PI/180;
        field(row,L('장축 벡터 X','Major vector X'),o.major.x,v=>o.major.x=v,'number',true);
        field(row,L('장축 벡터 Y','Major vector Y'),o.major.y,v=>o.major.y=v,'number',true);
        field(row,L('단축/장축 비율','Minor/major ratio'),o.ratio,v=>o.ratio=v,'number',true);
        field(row,L('시작 매개각 (°)','Start parameter (°)'),o.startParam/degrees,
          v=>o.startParam=(v%360)*degrees,'number',true);
        field(row,L('호의 각도 (°)','Sweep (°)'),o.sweepParam/degrees,
          v=>o.sweepParam=v*degrees,'number',true);
      }
      if(o.readonly||o.type==='cadDxfRecord'){const warning=document.createElement('p');warning.textContent=L('원본 보존 객체 · 읽기 전용','Preserved source record · read-only');row.append(warning);for(const input of row.querySelectorAll('input'))input.disabled=true;list.append(row);continue;}if(o.text!=null)field(row,L('내용','Text'),o.text,v=>o.text=v,'text');
      field(row,L('레이어','Layer'),o.cadLayer||'0',v=>o.cadLayer=v,'text');field(row,L('색상 · ACI / #hex','Color · ACI / #hex'),
        invalidColors.get(o)??root.cadNativeColor.inspect(o).value??'ByLayer',v=>{
          let color;
          try{color=root.cadProperties.validate({color:v.trim()||null}).color;}
          catch(error){
            if(error.message!=='invalid-color')throw error;
            invalidColors.set(o,v);
            return;
          }
          invalidColors.delete(o);
          const updated=root.cadNativeColor.edit(o,{color});
          for(const key of ['colorSource100','colorIndex','adaptiveColor','dxfPresentation'])if(!Object.hasOwn(updated,key))delete o[key];
          Object.assign(o,updated);
        },'text');field(row,L('선종류','Linetype'),o.linetype||'BYLAYER',v=>o.linetype=v,'text');
      for(const [i,v] of (o.vertices||[]).entries())for(const axis of ['x','y'])field(row,v.id+'.'+axis,v[axis],n=>{
        const vertices=o.vertices.slice();
        vertices[i]={...vertices[i],[axis]:n};
        o.vertices=vertices;
      });
      for(const [i,v] of(o.points||[]).entries())for(const axis of ['x','y'])field(row,i+'.'+axis,v[axis],n=>v[axis]=n);
      if(o.matrix)for(const k of ['a','b','c','d','tx','ty'])field(row,'matrix.'+k,o.matrix[k],v=>o.matrix[k]=v);
      row.append(button(L('도형 제거','Remove geometry'),()=>{invalidColors.delete(o);draft.objects=draft.objects.filter(x=>x!==o);rows();preview();}));list.append(row);
    }}rows();preview();const actions=document.createElement('div');actions.className='feature-actions';actions.append(button(L('원 추가','Add circle'),()=>{draft.objects.push({id:p.uid('cadCircle'),type:'cadCircle',center:{x:0,y:0},radius:500,cadLayer:'0'});rows();preview();}),button(L('문자 추가','Add text'),()=>{draft.objects.push({id:p.uid('cadText'),type:'cadText',point:{x:0,y:0},text:L('건축 기호','Architectural symbol'),height:180,alignment:'left',rotation:0,cadLayer:'0'});rows();preview();}),button(L('선 추가','Add line'),()=>{draft.objects.push({id:p.uid('cadLine'),type:'cadLine',a:{x:0,y:0},b:{x:1000,y:0},cadLayer:'0'});rows();preview();}),button(L('삽입 · INSERT','Insert · INSERT'),()=>{close();p.run('INSERT');p.run(before.name);}),button(L('정의 적용','Apply definition'),()=>{try{if(!p.current(token))throw Error('stale-context');validateDraft();for(const o of draft.objects)if(o.type==='cadDimension'&&root.cadAnnotation2)o.segments=root.cadAnnotation2.segments(o);p.commit(before,draft);close();}catch(e){error.textContent=explain(e.message);p.status(e.message,'error');}}));if(before.readonly){info.textContent=L('외부 참조 블록 정의 · 읽기 전용','External reference block definition · read-only');for(const input of list.querySelectorAll('input'))input.disabled=true;for(const b of actions.querySelectorAll('button'))if(!b.textContent.includes('INSERT'))b.disabled=true;}host.append(actions);
   }select.onchange=edit;edit();select.focus();return true;
  }
  function openAttributes(fields,{accept,cancel}){
   close();
   returnFocus=document.activeElement;
   overlay=document.createElement('div');
   overlay.className='feature-backdrop';
   overlay.dataset.cadAttributeDialog='';
   const box=document.createElement('form');
   box.className='feature-dialog';
   box.setAttribute('role','dialog');
   box.setAttribute('aria-modal','true');
   const title=document.createElement('h2');
   title.id='cad-attribute-dialog-title';
   title.textContent=L('블록 속성값 편집','Edit block attribute values');
   box.setAttribute('aria-labelledby',title.id);
   box.append(title);
   const repeats=fields[0]?.repeats;
   if(repeats>1){
    const note=document.createElement('p');
    note.id='cad-attribute-repeat-note';
    note.textContent=L(`속성값을 바꾸면 배열의 ${repeats}개 배치에 모두 적용됩니다.`,
      `Attribute changes apply to all ${repeats} placements in this array.`);
    box.setAttribute('aria-describedby',note.id);
    box.append(note);
   }
   const inputs=fields.map(field=>{
    const label=document.createElement('label');
    label.className='feature-field';
    const tag=document.createElement('span'),input=document.createElement(field.multiline?'textarea':'input');
    tag.textContent=field.tag;
    if(field.multiline)input.rows=3;
    else input.type='text';
    input.value=field.text;
    label.append(tag,input);
    box.append(label);
    return input;
   });
   const status=document.createElement('p'),actions=document.createElement('div');
   status.setAttribute('role','status');
   actions.className='feature-actions';
   const cancelButton=button(L('취소','Cancel'),cancel),applyButton=document.createElement('button');
   applyButton.type='submit';
   applyButton.textContent=L('적용','Apply');
   actions.append(cancelButton,applyButton);
   box.append(status,actions);
   overlay.append(box);
   document.body.append(overlay);
   overlay.onclick=event=>{if(event.target===overlay)cancel();};
   overlay.onkeydown=event=>{
    event.stopPropagation();
    if(event.key==='Escape'){event.preventDefault();cancel();}
    const focusable=[...inputs,cancelButton,applyButton];
    if(event.key==='Tab'&&(event.shiftKey?document.activeElement===focusable[0]:document.activeElement===applyButton)){
     event.preventDefault();(event.shiftKey?applyButton:focusable[0]).focus();
    }
   };
   box.onsubmit=event=>{
    event.preventDefault();
    const changes=fields.flatMap((field,i)=>inputs[i].value===field.text?[]:[[field.index,inputs[i].value]]);
    const result=accept(changes);
    if(result?.ok===false)status.textContent=p.error(result.code);
   };
   inputs[0].focus();
   inputs[0].select();
  }
  return Object.freeze({open,openAttributes,close,get active(){return Boolean(overlay);}});
 }root.cadBlockUI=Object.freeze({create});
})();

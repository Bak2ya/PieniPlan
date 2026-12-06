/* Progressive CAD precision controls, using native form controls and dialog. */
(() => {
  'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
  function create(port){
    const host=port.host,dynamic=document.createElement('div');dynamic.className='cad-dynamic-input';dynamic.hidden=true;dynamic.setAttribute('role','group');
    const length=document.createElement('input'),angle=document.createElement('input');length.type=angle.type='text';length.inputMode=angle.inputMode='decimal';
    for(const [input,key]of [[length,'context.length'],[angle,'context.angle']]){const label=document.createElement('label');label.textContent=port.t(key);input.dataset.labelKey=key;input.setAttribute('aria-label',port.t(key));label.append(input);dynamic.append(label);}host.append(dynamic);
    const mode=document.createElement('select');mode.setAttribute('aria-label',port.t('cad87.dynamicMode'));for(const [value,key]of [['polar','cad87.distanceAngle'],['xy','cad87.absoluteXY'],['relative','cad87.relativeXY']]){const option=document.createElement('option');option.value=value;option.dataset.labelKey=key;option.textContent=port.t(key);mode.append(option);}dynamic.prepend(mode);
    const fields=[length,angle],locks=root.cadDynamicInput.create();let dirty=[false,false],dialog=null,current=null,effectiveMode='polar',requestedMode='polar',lastContext=null;
    function reset(){lastContext=null;locks.reset();dirty=[false,false];for(const input of fields){input.value='';input.removeAttribute('aria-invalid');input.removeAttribute('data-locked');}}
    mode.onchange=()=>{requestedMode=mode.value;reset();port.focus();update();length.focus();length.select();};
    function sync(p){if(lastContext!==p?.contextKey){lastContext=p?.contextKey;dirty=[false,false];for(const input of fields)input.removeAttribute('aria-invalid');}effectiveMode=p?.hasBase===false?'xy':requestedMode;mode.value=effectiveMode;locks.sync(p?.contextKey??null,effectiveMode);for(let i=0;i<2;i++){const locked=locks.status().values[i]!==null;fields[i].toggleAttribute('data-locked',locked);fields[i].parentNode.dataset.locked=String(locked);}}
    function parse(i){return port.parseField(fields[i].value,{mode:effectiveMode,index:i});}
    function lock(i){if(!dirty[i])return true;const n=parse(i);if(!locks.lock(i,n)){fields[i].setAttribute('aria-invalid','true');return false;}dirty[i]=false;fields[i].removeAttribute('aria-invalid');fields[i].toggleAttribute('data-locked',true);fields[i].parentNode.dataset.locked='true';return true;}
    for(const [i,input]of fields.entries()){input.addEventListener('input',()=>{dirty[i]=true;locks.unlock(i);input.removeAttribute('data-locked');input.parentNode.dataset.locked='false';input.removeAttribute('aria-invalid');port.changed?.();});input.addEventListener('blur',()=>{if(dirty[i]){lock(i);port.changed?.();}});}
    function submit(){const p=port.view();if(!p)return;sync(p);const raw=fields.map((input,i)=>dirty[i]||locks.status().values[i]!==null?input.value:null),values=raw.map((text,i)=>text===null?(effectiveMode==='polar'?(i?p.angle:p.length):p.point[i?'y':'x']-(effectiveMode==='relative'?p.base[i?'y':'x']:0)):port.parseField(text,{mode:effectiveMode,index:i}));
      if(!values.every(Number.isFinite)){fields[values.findIndex(n=>!Number.isFinite(n))].setAttribute('aria-invalid','true');return;}const result=effectiveMode==='polar'?port.submit(values[0]+'mm',String(values[1])):port.submitCoordinates(values[0]+'mm',values[1]+'mm',effectiveMode==='relative');if(result!==false&&result?.ok!==false){reset();port.focus();}else length.setAttribute('aria-invalid','true');}
    dynamic.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229)return;
      e.stopPropagation();
      if(port.handleToggleShortcut?.(e)){
        if(!e.repeat)port.focus();
        return;
      }
      if(e.key==='Tab'&&fields.includes(e.target)){
        e.preventDefault();
        const i=fields.indexOf(e.target);
        if(lock(i)){port.changed?.();const next=fields[1-i];next.focus();next.select();}
      }else if(e.key==='Enter'){
        e.preventDefault();submit();
      }else if(e.key==='Escape'){
        e.preventDefault();reset();port.cancel?.();port.focus();
      }
    });
    dynamic.addEventListener('pointerdown',e=>e.stopPropagation());
    function update(){for(const option of mode.options)option.textContent=port.t(option.dataset.labelKey);mode.setAttribute('aria-label',port.t('cad87.dynamicMode'));dynamic.setAttribute('aria-label',port.t('cadPrecision.dynamic'));const p=port.view();current=p;dynamic.hidden=!p;if(!p){reset();return;}const old=locks.status().scope;sync(p);if(old!==locks.status().scope)dirty=[false,false];for(const [i,input]of fields.entries()){const label=effectiveMode==='polar'?port.t(i===0&&p.distanceLabelKey?p.distanceLabelKey:input.dataset.labelKey):i?'Y':'X';input.parentNode.firstChild.textContent=label;input.setAttribute('aria-label',label);if(document.activeElement!==input&&!dirty[i]&&locks.status().values[i]===null){input.removeAttribute('aria-invalid');const n=effectiveMode==='polar'?(i?(p.displayAngle?.(p.angle)??p.angle):p.length):p.point[i?'y':'x']-(effectiveMode==='relative'?p.base[i?'y':'x']:0);const angular=effectiveMode==='polar'&&i===1;input.value=angular&&p.angleUnits?root.cadUnits.formatDrawingAngle(n,{mode:p.angleUnits,precision:p.anglePrecision??3}):angular&&Number.isInteger(p.anglePrecision)?n.toFixed(p.anglePrecision):String(Math.round(n*1000)/1000)+(angular?'':'mm');}}
      const point=port.toScreen(p.point);dynamic.style.left=Math.max(8,Math.min(host.clientWidth-dynamic.offsetWidth-8,point.x+16))+'px';dynamic.style.top=Math.max(8,Math.min(host.clientHeight-65,point.y+20))+'px';}
    function focus(){update();if(dynamic.hidden)return false;length.focus();length.select();return true;}
    function constrain(base,p){if(!port.settings().dynamic)return p;const key=port.contextKey();locks.sync(key,effectiveMode);if(locks.status().values.every(n=>n===null))return p;const localBase=base&&port.toFieldPoint?port.toFieldPoint(base):base,localPoint=port.toFieldPoint?port.toFieldPoint(p):p,q=locks.constrain(localBase,localPoint);return port.fromFieldPoint?port.fromFieldPoint(q):q;}
    function open(){
      dialog?.remove();dialog=document.createElement('dialog');dialog.className='cad-precision-dialog';dialog.setAttribute('aria-label',port.t('cadPrecision.settings'));
      const title=document.createElement('h3');title.textContent=port.t('cadPrecision.settings');dialog.append(title);
      const field=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=port.t('cadPrecision.running');field.append(legend);
      const settings=port.settings();for(const kind of port.kinds){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=settings.modes.includes(kind);input.dataset.snapKind=kind;input.addEventListener('change',()=>port.configure({modes:[...field.querySelectorAll('input:checked')].map(x=>x.dataset.snapKind)}));label.append(input,document.createTextNode(port.t('snap.'+kind)));field.append(label);}dialog.append(field);
      for(const [key,labelKey]of [['tracking','cadPrecision.tracking'],['trackingPolar','cad94.trackingPolar'],['shiftAcquire','cad94.shiftAcquire'],['additionalEnabled','cad94.additionalEnabled'],['dynamic','cadPrecision.dynamic'],['grid','cadPrecision.grid']]){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=!!settings[key];input.addEventListener('change',()=>port.configure({[key]:input.checked}));label.append(input,document.createTextNode(port.t(labelKey)));dialog.append(label);}
      const polar=document.createElement('label');polar.textContent=port.t('cadPrecision.polarAngle');const select=document.createElement('select');for(const n of[5,10,15,18,22.5,30,45,90]){const option=document.createElement('option');option.value=String(n);option.textContent=n+'°';select.append(option);}select.value=String(settings.polarAngle);select.onchange=()=>port.configure({polarAngle:Number(select.value)});polar.append(select);dialog.append(polar);
      const basisLabel=document.createElement('label');basisLabel.textContent=port.t('cad91.polarBasis');const basis=document.createElement('select');basis.id='osnapPolarBasis';basis.setAttribute('aria-label',port.t('cad91.polarBasis'));for(const [value,key]of [['absolute','cad91.polarAbsolute'],['relative','cad91.polarRelative']]){const option=document.createElement('option');option.value=value;option.textContent=port.t(key);basis.append(option);}basis.value=settings.polarRelative?'relative':'absolute';basis.onchange=()=>port.configure({polarRelative:basis.value==='relative'});basisLabel.append(basis);dialog.append(basisLabel);
      const grid=document.createElement('label');grid.textContent=port.t('cadPrecision.gridSpacing');const input=document.createElement('input');input.type='number';input.min='0.001';input.value=String(settings.gridSpacing);input.onchange=()=>{const n=Number(input.value);if(n>0&&Number.isFinite(n))port.configure({gridSpacing:n});else input.value=String(port.settings().gridSpacing);};grid.append(input);dialog.append(grid);
      const additional=document.createElement('input');additional.type='text';additional.className='text-input';additional.id='osnapPolarAdditional';additional.value=settings.polarAdditional.join(', ');additional.setAttribute('aria-label',port.t('cad87.additionalAngles'));additional.onchange=()=>{const raw=additional.value.trim(),values=raw?raw.split(/[,; ]+/).map(Number):[];if(values.length>32||values.some(n=>!Number.isFinite(n)||n<0||n>=360)){additional.setAttribute('aria-invalid','true');return;}additional.removeAttribute('aria-invalid');port.configure({polarAdditional:values,additionalEnabled:port.settings().additionalEnabled});};const additionalLabel=document.createElement('label');additionalLabel.htmlFor=additional.id;additionalLabel.textContent=port.t('cad87.additionalAngles');additionalLabel.append(additional);dialog.append(additionalLabel);
      const hint=document.createElement('p');hint.textContent=port.t('cadPrecision.hint');dialog.append(hint);const close=document.createElement('button');close.textContent=port.t('settings.close');const ownedDialog=dialog;close.onclick=()=>ownedDialog.close();dialog.append(close);ownedDialog.addEventListener('close',()=>{ownedDialog.remove();if(dialog===ownedDialog){dialog=null;port.focus();}});host.append(dialog);dialog.showModal();
    }
    return Object.freeze({update,focus,open,reset,constrain,status:locks.status,close:()=>dialog?.close()});
  }
  root.cadPrecisionUI=Object.freeze({create});
})();

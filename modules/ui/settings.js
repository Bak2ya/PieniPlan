/* Settings presentation owns navigation/rows/focus; persistence remains with each
 * existing preference or document owner. No migration or broad reset occurs. */
(() => {
  'use strict'; const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
  function create(port){
    const $=id=>document.getElementById(id), content=document.querySelector('.settings-content');
    const general=document.querySelector('[data-settings-panel="general"]');
    for(const page of ['environment','workspace']){const old=document.querySelector(`[data-settings-panel="${page}"]`);for(const section of [...old.querySelectorAll(':scope > .settings-section')])general.append(section);old.remove();}
    // Personal appearance/workspace first, then future-project defaults, recovery
    // and explicit import. Reordering presentation does not touch stored values.
    for(const selector of ['#settingsThemeChoices','#settingsLanguage','#settingsTextSize','#settingsSnapSensitivity','[name="inspectorOpenMethod"]','#settingsDefaultUnit','#settingsRecoveryEnabled','#settingsImportProject']){const section=general.querySelector(selector)?.closest('.settings-section');if(section)general.append(section);}
    const scrolls=new Map();let page='general',previousFocus=null;
    function row(label,description,control){const r=document.createElement('div');r.className='settings-row';const text=document.createElement('div');text.className='settings-row-label';if(label)text.append(label);if(description)text.append(description);const op=document.createElement('div');op.className='settings-operation';op.append(control);r.append(text,op);return r;}
    for(const section of general.querySelectorAll(':scope > .settings-section')){
      const select=section.querySelector(':scope > select'),title=section.querySelector(':scope > .settings-section-title'),desc=section.querySelector(':scope > .settings-section-copy');
      if(select){const label=document.createElement('label');label.htmlFor=select.id;label.textContent=title.textContent;if(title.dataset.i18n)label.dataset.i18n=title.dataset.i18n;title.remove();section.append(row(label,desc,select));}
      else if(section.querySelector('#settingsThemeChoices')){const label=section.querySelector('.settings-section-title');section.append(row(label,null,$('settingsThemeChoices')),row($('uiAccentLabel'),null,$('uiAccentControls')));}
    }
    // State choices keep the original radio nodes, listeners and preference keys.
    for(const group of general.querySelectorAll('.workspace-choice-group')){
      const legend=group.querySelector('legend'),label=document.createElement('span');label.textContent=legend.textContent;label.dataset.i18n=legend.dataset.i18n;
      group.setAttribute('aria-label',legend.textContent);group.dataset.i18nAria=legend.dataset.i18n;legend.remove();group.classList.add('settings-state-choice');
      for(const option of group.querySelectorAll('label')){const input=option.querySelector('input'),span=option.querySelector('span'),kind=input.name==='inspectorOpenMethod'?'Open':'Close',value=input.value==='hover'?'Hover':input.value==='auto'?'Auto':'Click';span.dataset.i18n='settings.panel'+kind+value+'Short';span.textContent=port.t(span.dataset.i18n);}
      const parent=group.parentElement;parent.append(row(label,null,group));
    }
    for(const [id,buttonId]of [['settingsRecoveryEnabled','settingsOpenRecovery'],['settingsImportPlan','settingsImportProject']]){
      const input=$(id),old=input.closest('label'),section=old.closest('.settings-section'),strong=old.querySelector('strong'),copy=old.querySelector('small')||section.querySelector(':scope > .settings-section-copy');
      const label=document.createElement('label');label.htmlFor=id;label.dataset.i18n=strong.dataset.i18n;label.textContent=strong.textContent;
      if(copy)copy.classList.add('settings-section-copy');section.insertBefore(row(label,copy,input),old);old.remove();
      const button=$(buttonId),status=id==='settingsRecoveryEnabled'?$('settingsRecoveryMeta'):null,aux=document.createElement('div');aux.className='settings-row settings-auxiliary';
      const text=document.createElement('div');text.className='settings-section-copy';if(status)text.append(status);const op=document.createElement('div');op.className='settings-operation';op.append(button);aux.append(text,op);section.append(aux);
    }
    function icon(name){const q=document.createElement('span');q.className='ui-icon icon-'+name;q.setAttribute('aria-hidden','true');return q;}
    function translated(tag,key){const q=document.createElement(tag);q.dataset.i18n=key;q.textContent=port.t(key);return q;}
    function sectionHeading(section,key,name){const h=translated('h3',key),wrap=document.createElement('div');wrap.className='settings-section-heading107';wrap.append(icon(name),h);section.prepend(wrap);}
    // Regroup original nodes, preserving their listeners and preference owners.
    const groups=[['display','eye',['#settingsThemeChoices','#settingsLanguage','#settingsTextSize']],['input','pointer',['#settingsSnapSensitivity']],['panels','layout-grid',['[name="inspectorOpenMethod"]']],['defaults','file',['#settingsDefaultUnit']]];
    for(const [key,name,selectors]of groups){const sources=[...new Set(selectors.map(q=>general.querySelector(q)?.closest('.settings-section')).filter(Boolean))],section=document.createElement('section');section.className='settings-section';section.dataset.settingsGroup=key;for(const source of sources){section.append(...source.childNodes);source.remove();}if(key==='panels')section.querySelector(':scope > .settings-section-title')?.remove();sectionHeading(section,'settings107.'+key,name);general.append(section);}
    for(const [id,key,name]of [['settingsRecoveryEnabled','settings.recovery','history'],['settingsImportProject','settings.importProjectTitle','folder']]){const section=$(id).closest('.settings-section');section.querySelector(':scope > .settings-section-title')?.remove();sectionHeading(section,key,name);general.append(section);}
    // Detailed help is available with hover, focus, click and touch. Important
    // scope/privacy/overwrite information stays in the normal reading flow.
    function detailed(node){if(!node||node.closest('.settings-help107'))return;const host=document.createElement('details'),summary=document.createElement('summary');host.className='settings-help107';summary.setAttribute('aria-label',port.t('settings107.help'));summary.dataset.i18nAria='settings107.help';summary.append(icon('info'));node.classList.add('settings-help-copy107');node.id=node.id||'settings-help107-'+(++detailed.count);summary.setAttribute('aria-describedby',node.id);node.before(host);host.append(summary,node);}
    detailed.count=0;
    function removeCopy(key){content.querySelector('[data-i18n="'+key+'"]')?.remove();}
    for(const key of ['settings.languageCopy','plan.appearanceCopy','settings.contextMenuCopy'])removeCopy(key);
    for(const key of ['settings.textSizeCopy','controls.copy','settings87.scopeCopy'])detailed(content.querySelector('[data-i18n="'+key+'"]'));
    // Keep each explanation beside the control group it describes, rather than
    // leaving unlabelled information icons on their own full-width rows.
    for(const [key,selector]of [['controls.copy','.controls-tabs'],['settings87.scopeCopy','.controls-scope']]){
      const help=content.querySelector('[data-i18n="'+key+'"]')?.closest('.settings-help107'),anchor=content.querySelector(selector);if(!help||!anchor)continue;
      const wrap=document.createElement('div');wrap.className='settings-help-anchor107';anchor.before(wrap);wrap.append(anchor,help);
    }
    function placeHelp(help){const summary=help.querySelector('summary'),copy=help.querySelector('.settings-help-copy107'),box=content.getBoundingClientRect(),button=summary.getBoundingClientRect();copy.style.width=Math.min(320,Math.max(100,box.width-24))+'px';const height=copy.getBoundingClientRect().height;copy.style.left=Math.max(box.left+12,Math.min(button.left,box.right-12-copy.getBoundingClientRect().width))+'px';copy.style.top=(button.bottom+height+4>box.bottom?Math.max(box.top+6,button.top-height-4):button.bottom+4)+'px';copy.style.visibility=button.bottom<box.top||button.top>box.bottom?'hidden':'visible';}
    for(const help of content.querySelectorAll('.settings-help107'))for(const event of ['mouseenter','focusin','toggle'])help.addEventListener(event,()=>placeHelp(help));
    content.addEventListener('scroll',()=>{for(const help of content.querySelectorAll('.settings-help107[open],.settings-help107:hover,.settings-help107:focus-within'))placeHelp(help);},{passive:true});
    window.addEventListener('resize',()=>{for(const help of content.querySelectorAll('.settings-help107[open],.settings-help107:focus-within'))placeHelp(help);});
    // Icon and translated text are siblings: language changes cannot erase icons.
    function decorate(){
      const names={general:'settings',controls:'tools',plan:'architecture',cad:'ruler',storage:'folder'};
      for(const button of document.querySelectorAll('.settings-sidebar [data-settings-page]')){if(button.querySelector('.ui-icon'))continue;const text=document.createElement('span');text.textContent=button.textContent;if(button.dataset.i18n){text.dataset.i18n=button.dataset.i18n;delete button.dataset.i18n;}button.replaceChildren(icon(names[button.dataset.settingsPage]||'settings'),text);}
      for(const [selector,name]of [['[data-i18n="nature.appearance"]','architecture'],['[data-i18n="plan.appearanceTitle"]','line'],['.settings-context-section > .settings-section-title','pointer']])for(const title of content.querySelectorAll(selector)){if(title.parentElement.classList.contains('settings-section-heading107'))continue;const wrap=document.createElement('div');wrap.className='settings-section-heading107';title.before(wrap);wrap.append(icon(name),title);}
    }
    decorate();
    const cad=document.querySelector('[data-settings-panel="cad"]');
    function renderPrecision(){
      const focus=document.activeElement;if(cad.contains(focus))return;
      cad.replaceChildren();const heading=document.createElement('div');heading.className='settings-page-title';heading.textContent='CAD Mode';cad.append(heading);
      const section=document.createElement('section');section.className='settings-section';const title=document.createElement('h3');title.textContent=port.t('cadPrecision.settings');section.append(title);
      const copy=document.createElement('p');copy.className='settings-section-copy';copy.textContent=port.t('settings87.cadCopy');section.append(copy);
      const precisionTitle=section.querySelector('h3'),precisionHeading=document.createElement('div');precisionHeading.className='settings-section-heading107';precisionTitle.before(precisionHeading);precisionHeading.append(icon('ruler'),precisionTitle);
      const s=port.precision.status(),snaps=document.createElement('fieldset');snaps.className='settings-snap-grid';const legend=document.createElement('legend');legend.textContent=port.t('cadPrecision.running');snaps.append(legend);
      for(const kind of port.precision.kinds){const label=document.createElement('label');label.className='settings-check-row';const input=document.createElement('input');input.type='checkbox';input.dataset.precision=kind;input.checked=s.modes.includes(kind);input.onchange=()=>port.configure({modes:[...snaps.querySelectorAll('input:checked')].map(el=>el.dataset.precision)});label.append(input,document.createTextNode(port.t('snap.'+kind)));snaps.append(label);}section.append(snaps);
      for(const [key,labelKey]of [['tracking','cadPrecision.tracking'],['trackingPolar','cad94.trackingPolar'],['shiftAcquire','cad94.shiftAcquire'],['additionalEnabled','cad94.additionalEnabled'],['dynamic','cadPrecision.dynamic'],['grid','cadPrecision.grid']]){const label=document.createElement('label'),input=document.createElement('input');label.textContent=port.t(labelKey);input.type='checkbox';input.checked=s[key];input.id='settingsCad-'+key;label.htmlFor=input.id;input.onchange=()=>port.configure({[key]:input.checked});section.append(row(label,null,input));}
      for(const key of ['polarAngle','gridSpacing']){const label=document.createElement('label');label.textContent=port.t('cadPrecision.'+key);label.htmlFor='settingsCad-'+key;let input;if(key==='polarAngle'){input=document.createElement('select');input.className='select-input';for(const n of [5,10,15,18,22.5,30,45,90]){const o=document.createElement('option');o.value=n;o.textContent=n+'°';input.append(o);}}else{input=document.createElement('input');input.type='number';input.min='.001';input.className='text-input settings-number';}input.id=label.htmlFor;input.value=s[key];input.onchange=()=>{const n=Number(input.value);if(n>0&&Number.isFinite(n))port.configure({[key]:n});else input.value=port.precision.status()[key];};section.append(row(label,null,input));}
      const additional=document.createElement('input');additional.type='text';additional.className='text-input';additional.id='settingsPolarAdditional';additional.value=s.polarAdditional.join(', ');additional.setAttribute('aria-label',port.t('cad87.additionalAngles'));additional.onchange=()=>{const raw=additional.value.trim(),values=raw?raw.split(/[,; ]+/).map(Number):[];if(values.length>32||values.some(n=>!Number.isFinite(n)||n<0||n>=360)){additional.setAttribute('aria-invalid','true');return;}additional.removeAttribute('aria-invalid');port.configure({polarAdditional:values,additionalEnabled:port.precision.status().additionalEnabled});};const additionalLabel=document.createElement('label');additionalLabel.htmlFor=additional.id;additionalLabel.textContent=port.t('cad87.additionalAngles');section.append(row(additionalLabel,null,additional));
      cad.append(section);if(port.renderCadTools){const tools=document.createElement('section');tools.className='settings-section personal-tools105';cad.append(tools);port.renderCadTools(tools);}
    }
    function rememberScroll(){scrolls.set(page,content.scrollTop);}
    function changePage(next){next=['environment','workspace'].includes(next)?'general':next;if(!$('settingsBackdrop').hidden)rememberScroll();if(next!==page)for(const help of content.querySelectorAll('.settings-help107[open]'))help.open=false;page=next;if(page==='cad')renderPrecision();decorate();queueMicrotask(()=>{content.scrollTop=scrolls.get(page)||0;});return page;}
    function opened(){if(!$('settingsBackdrop').hidden)return;previousFocus=document.activeElement;queueMicrotask(()=>$('settingsCloseIcon').focus({preventScroll:true}));}
    function closed(){if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null;}
    $('settingsBackdrop').addEventListener('keydown',e=>{
      e.stopPropagation();if(e.key==='Escape'){const help=content.querySelector('.settings-page:not([hidden]) .settings-help107[open]');if(help){help.open=false;help.querySelector('summary').focus();e.preventDefault();return;}e.preventDefault();port.close();return;}
      if(e.key!=='Tab')return;const els=[...$('settingsBackdrop').querySelectorAll('button,input,select,summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length),i=els.indexOf(document.activeElement);if(!els.length)return;if(e.shiftKey&&(i<=0)){e.preventDefault();els.at(-1).focus();}else if(!e.shiftKey&&(i<0||i===els.length-1)){e.preventDefault();els[0].focus();}
    });
    return {changePage,opened,closed,rememberScroll,renderPrecision,row};
  }
  root.settingsUI=Object.freeze({create});
})();

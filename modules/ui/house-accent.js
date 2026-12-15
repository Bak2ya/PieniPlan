/* Device appearance only. Keep document colors and exchange settings independent. */
(() => {
  'use strict';
  const modules = globalThis.PieniPlanModules ||= {};
  const key = 'pieniplan-ui-accent';
  const valid = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
  const hex = color => '#' + color.map(n => n.toString(16).padStart(2,'0')).join('');
  const mix = (a,b,t) => a.map((n,i)=>Math.round(n+(b[i]-n)*t));
  function luminance(color) {
    const [r,g,b] = color.map(n => n <= 10 ? n/3294.6 : ((n/255+.055)/1.055)**2.4);
    return .2126*r + .7152*g + .0722*b;
  }
  function ratio(a,b) {
    const x = luminance(a)+.05, y = luminance(b)+.05;
    return Math.max(x,y)/Math.min(x,y);
  }
  function colors(input,theme) {
    const light=theme==='light', raw=rgb(input), ink=rgb(light?'#000000':'#ffffff');
    const base=rgb(light?'#e4dacd':theme==='black'?'#0d1117':'#414247');
    // Include tinted active controls in the contrast test. Save only the user's raw choice.
    let accent=raw;
    for(let i=0;i<=100;i++){
      accent=mix(raw,ink,i/100);
      if(ratio(accent,base)>=4.5 && ratio(accent,mix(base,accent,light ? .10 : .14))>=4.5)break;
    }
    return {accent:hex(accent), onAccent:light?'#ffffff':'#101113',hover:hex(mix(accent,ink,.28))};
  }
  function systemColor() {
    if(!globalThis.CSS?.supports('color','AccentColor'))return null;
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;visibility:hidden;color:AccentColor';
    document.body.append(probe);
    const value=getComputedStyle(probe).color;
    probe.remove();
    const channels=value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    return channels ? hex(channels.slice(1).map(Number)) : null;
  }
  function connect({theme,render}) {
    const mode=document.getElementById('uiAccentMode'), picker=document.getElementById('uiAccentPicker');
    let custom=null;
    try {const value=localStorage.getItem(key); if(valid(value)) custom=value;}catch{}
    function apply(){
      const resolved=theme(), fallback=resolved==='dark'?'#65c6fa':'#3478f6';
      const raw=custom||systemColor()||fallback;
      const result=colors(raw,resolved),style=document.documentElement.style;
      for(const [name,value] of Object.entries({'--accent':result.accent,'--on-accent':result.onAccent,
        '--selection':result.accent,'--hover':result.hover}))style.setProperty(name,value);
      mode.value=custom?'custom':'system';
      if(picker.value!==raw.toLowerCase())picker.value=raw;
      picker.title=raw.toUpperCase();
    }
    function change(value){
      custom=value;
      try{if(custom)localStorage.setItem(key,custom);else localStorage.removeItem(key);}catch{}
      apply();render();
    }
    picker.addEventListener('change',()=>change(picker.value));
    mode.addEventListener('change',()=>change(mode.value==='custom'?picker.value:null));
    window.addEventListener('focus',()=>{if(!custom){apply();render();}});
    return {apply};
  }
  modules.houseAccent=Object.freeze({connect,colors});
})();

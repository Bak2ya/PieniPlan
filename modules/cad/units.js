/* PieniPlan Build26 P1: canonical-mm parse/format boundary. */
(() => {
  'use strict';
  const root = globalThis.PieniPlanModules = globalThis.PieniPlanModules || {};
  const finite=n=>Number.isFinite(n);
  const converted=(value,factor,unit)=>{const mm=value*factor;return finite(mm)?{ok:true,mm,unit}:{ok:false,code:'invalid-length'};};
  // Angular syntax is interpreted at the input boundary; saved geometry stays in
  // canonical degrees/radians. No expression evaluation or implicit unit changes.
  function parseAngle(raw,bearingAllowed=true){
    const s=String(raw??'').trim(),bad=()=>({ok:false,code:'invalid-angle'}),good=(degrees,unit)=>finite(degrees)?{ok:true,degrees,unit}:bad();
    if(!s)return bad();
    const cardinal={E:0,N:90,W:180,S:270};if(Object.hasOwn(cardinal,s.toUpperCase()))return good(cardinal[s.toUpperCase()],'bearing');
    const bearing=s.match(/^([NS])\s*(.*?)\s*([EW])$/i);
    if(bearing){if(!bearingAllowed)return bad();const q=parseAngle(bearing[2],false);if(!q.ok||!['degree','dms'].includes(q.unit)||q.degrees<0||q.degrees>90)return bad();const n=bearing[1].toUpperCase(),e=bearing[3].toUpperCase(),v=q.degrees;return good(n==='N'?(e==='E'?90-v:90+v):(e==='E'?270+v:270-v),'bearing');}
    const number='(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?',simple=s.match(new RegExp('^([+-]?'+number+')\\s*([dgr°]?)$','i'));
    if(simple){const value=Number(simple[1]),unit=simple[2].toLowerCase();return good(unit==='r'?value*180/Math.PI:unit==='g'?value*.9:value,unit==='r'?'rad':unit==='g'?'grad':'degree');}
    const dms=s.match(/^([+-]?)(\d+)\s*[d°]\s*(?:(\d+(?:\.\d+)?)\s*')?\s*(?:(\d+(?:\.\d+)?)\s*["”])?$/i);
    if(!dms||dms[3]==null&&dms[4]==null)return bad();const minutes=Number(dms[3]||0),seconds=Number(dms[4]||0);if(minutes>=60||seconds>=60||seconds&&minutes%1)return bad();return good((dms[1]==='-'?-1:1)*(Number(dms[2])+minutes/60+seconds/3600),'dms');
  }
  function parseMixedNumber(raw){
    const s=String(raw??'').trim().replace(/^([+-]?\d+)\s*-\s*(\d+\s*\/\s*\d+)$/,'$1 $2');if(!s)return NaN;
    if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))return Number(s);
    const m=s.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);if(!m)return NaN;
    const den=Number(m[4]);if(!den)return NaN;const value=(Number(m[2]||0)+Number(m[3])/den);return m[1]==='-'?-value:value;
  }
  function parseLength(raw,{defaultUnit='mm'}={}){
    const s=String(raw??'').trim();if(!s)return{ok:false,code:'empty-length'};
    // Architectural feet/inches: 4', 4'-6", 4' 6 1/2", -4'-6.5".
    const feet=s.match(/^([+-]?)(\d+(?:\.\d+)?)\s*'\s*(?:-?\s*([^"']+?)\s*(?:"|in)?)?$/i);
    if(feet){const fv=Number(feet[2]),iv=feet[3]==null||feet[3].trim()===''?0:parseMixedNumber(feet[3]);if(!finite(fv)||!finite(iv)||iv<0)return{ok:false,code:'invalid-length'};const sign=feet[1]==='-'?-1:1;return converted(sign*(fv*12+iv),25.4,'ft-in');}
    // Inches-only mixed fractions: 6 1/2", 1/2", 6.5in.
    const inches=s.match(/^([+-]?(?:(?:\d+(?:\s+|\s*-\s*))?\d+\s*\/\s*\d+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?))\s*(?:"|in|inch|inches)$/i);
    if(inches){const iv=parseMixedNumber(inches[1]);if(!finite(iv))return{ok:false,code:'invalid-length'};return converted(iv,25.4,'in');}
    const m=s.match(/^([+-]?(?:(?:\d+(?:\s+|\s*-\s*))?\d+\s*\/\s*\d+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?))\s*(mm|cm|m|in|inch|inches|ft|feet|foot|')?$/i);if(!m)return{ok:false,code:'invalid-length'};
    const v=parseMixedNumber(m[1]);if(!finite(v))return{ok:false,code:'invalid-length'};let u=(m[2]||defaultUnit).toLowerCase();if(u==="'")u='ft';const f={mm:1,cm:10,m:1000,in:25.4,inch:25.4,inches:25.4,ft:304.8,feet:304.8,foot:304.8}[u];if(!f)return{ok:false,code:'unknown-unit'};return converted(v,f,u);
  }
  let getAngleMode=()=>0;
  const configureAngleMode=getMode=>{getAngleMode=getMode;};
  const isAngleUnits=mode=>Number.isInteger(mode)&&mode>=0&&mode<=4;
  function parseAngleUnits(raw){
    const text=String(raw??'').trim(),mode=Number(text);
    return /^\+?\d+$/.test(text)&&isAngleUnits(mode)?mode:undefined;
  }
  function parseDrawingAngle(raw,{mode=0}={}){
    const parsed=parseAngle(raw);
    if(!parsed.ok||parsed.unit!=='degree'||/[d°]$/i.test(String(raw).trim()))return parsed;
    if(mode===2)return parseAngle(String(raw).trim()+'g');
    if(mode===3)return parseAngle(String(raw).trim()+'r');
    return parsed;
  }
  const parseCommandAngle=raw=>parseDrawingAngle(raw,{mode:getAngleMode()});
  // A drawing direction is measured from its zero. A signed increment only uses
  // the drawing's rotation direction; magnitudes and stored geometry use neither.
  const isAngleBase=value=>finite(value)&&value>=0&&value<360;
  const isAngleDirection=value=>value===0||value===1;
  function canonicalAngle(degrees){
    const remainder=degrees%360;
    const normalized=remainder<0?remainder+360:remainder;
    return normalized===360||normalized===0?0:normalized;
  }
  function parseAngleBaseHeader(raw){
    const text=String(raw??'').trim(),value=Number(text);
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text)&&finite(value)?canonicalAngle(value):undefined;
  }
  function parseAngleDirection(raw){
    const text=String(raw??'').trim(),value=Number(text);
    return /^\+?\d+$/.test(text)&&isAngleDirection(value)?value:undefined;
  }
  function parseAngleBaseSetting(raw){
    const value=parseCommandAngle(raw);
    return value.ok?canonicalAngle(value.degrees):undefined;
  }
  let getAngleFrame=()=>({});
  const configureAngleFrame=getFrame=>{getAngleFrame=getFrame;};
  const angleSign=direction=>direction===1?-1:1;
  function toDrawingAngle(degrees,{direction=false,bearing=false}={}){
    const {base=0,direction:sense=0}=getAngleFrame();
    if(direction&&bearing)return degrees;
    const value=(degrees-(direction?base:0))*angleSign(sense);
    return value===0?0:value;
  }
  function parseCommandDirection(raw){
    const value=parseCommandAngle(raw);
    if(!value.ok||value.unit==='bearing')return value;
    const {base=0,direction=0}=getAngleFrame();
    return {...value,degrees:base+value.degrees*angleSign(direction)};
  }
  function parseCommandRotation(raw){
    const value=parseCommandAngle(raw);
    return value.ok?{...value,degrees:toDrawingAngle(value.degrees)}:value;
  }
  const drawingUnitsCapability='cad.units.drawing-insertion.v1';
  const angleFrameCapability='cad.units.angle-frame.v1';
  function formatDrawingAngle(degrees,{mode=0,precision=1}={}){
    if(!Number.isFinite(degrees))return '—';
    if(mode===1)return root.cadDimensionAngular.dms(degrees,precision,0);
    if(mode===2)return (degrees/.9).toFixed(precision)+'g';
    if(mode===3)return (degrees*Math.PI/180).toFixed(precision)+'r';
    if(mode===4){
      const turn=((degrees%360)+360)%360;
      const cardinal={0:'E',90:'N',180:'W',270:'S'}[turn];
      if(cardinal)return cardinal;
      const north=turn<180,east=turn<90||turn>270;
      const magnitude=north?Math.abs(turn-90):Math.abs(turn-270);
      return `${north?'N':'S'} ${root.cadDimensionAngular.dms(magnitude,precision,0)} ${east?'E':'W'}`;
    }
    return formatAngle(degrees,{precision});
  }
  const angleUnitsCapability='cad.units.angle-format.v1';
  const anglePrecisionCapability='cad.units.angle-precision.v1';
  const lengthPrecisionCapability='cad.units.length-precision.v1';
  const isLengthPrecision=value=>Number.isInteger(value)&&value>=0&&value<=8;
  function parseLengthPrecision(raw){
    const text=String(raw??'').trim(),value=Number(text);
    return /^\+?\d+$/.test(text)&&isLengthPrecision(value)?value:undefined;
  }
  function formatLength(mm,{system='metric',precision=1,inchPrecision=Math.min(3,precision+1)}={}){if(system==='imperial'){const total=Math.abs(mm)/25.4,sign=mm<0?'-':'';let feet=Math.floor(total/12),inches=(total-feet*12).toFixed(inchPrecision);if(Number(inches)>=12){feet++;inches=(0).toFixed(inchPrecision);}return`${sign}${feet}'-${inches}"`;}return`${Number(mm).toFixed(precision)} mm`;}
  function formatArea(mm2,{system='metric',precision=2}={}){if(system==='imperial')return`${(Number(mm2)/92903.04).toFixed(precision)} ft²`;return`${(Number(mm2)/1e6).toFixed(precision)} m²`;}
  function formatAngle(deg,{precision=1}={}){return`${Number(deg).toFixed(precision)}°`;}
  root.cadUnits=Object.freeze({parseLength,parseAngle,formatLength,formatArea,formatAngle,
    lengthPrecisionCapability,isLengthPrecision,parseLengthPrecision,anglePrecisionCapability,
    isAnglePrecision:isLengthPrecision,parseAnglePrecision:parseLengthPrecision,angleUnitsCapability,
    configureAngleMode,isAngleUnits,parseAngleUnits,parseDrawingAngle,parseCommandAngle,formatDrawingAngle,
    drawingUnitsCapability,angleFrameCapability,configureAngleFrame,isAngleBase,isAngleDirection,parseAngleBaseHeader,parseAngleDirection,
    parseAngleBaseSetting,toDrawingAngle,parseCommandDirection,parseCommandRotation});
})();

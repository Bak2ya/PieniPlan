/* DXF line-family hatch authority, shared with the writer. Clipping is derived;
 * source families and exact boundary owners are never tessellated or replaced. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},rad=n=>n*Math.PI/180,clone=v=>JSON.parse(JSON.stringify(v));let units=()=>1;
 const first=(r,c,d=0)=>r.find(p=>p[0]===c)?.[1]??d,num=(r,c,d=0)=>Number(first(r,c,d));
 function configure(fn){units=fn;}
 function factor(o,f=units()){return o.hatchDefinition94?1:o.dxf?.unitFactor||f||1;}
 // A copied pattern owns only line-family style, never another entity's raw records.
 function sourcePairs(o){const d=o.hatchDefinition94;if(!d)return o.dxf?.raw||[];if(d.version!==1||typeof d.pattern!=='string'||!d.pattern||d.pattern.length>255||!Number.isFinite(d.angle)||!Number.isFinite(d.scale)||d.scale<=0||!Array.isArray(d.families)||!d.families.length||d.families.length>128)throw Error('invalid-hatch-definition');const rows=[[2,d.pattern],[52,d.angle],[41,d.scale],[78,d.families.length]];for(const e of d.families){if(!e||![e.angle,e.base?.x,e.base?.y,e.offset?.x,e.offset?.y].every(Number.isFinite)||!Array.isArray(e.dash)||e.dash.length>128||!e.dash.every(Number.isFinite))throw Error('invalid-hatch-definition');rows.push([53,e.angle],[43,e.base.x],[44,e.base.y],[45,e.offset.x],[46,e.offset.y],[79,e.dash.length],...e.dash.map(n=>[49,n]));}return rows;}
 function sourceName(o){return first(sourcePairs(o),2);}
 function capture(o){const families=decode(o).map(e=>({angle:Math.atan2(e.u.y,e.u.x)*180/Math.PI,base:clone(e.base),offset:clone(e.offset),dash:clone(e.dash)}));return{version:1,pattern:o.pattern,angle:o.angle??num(sourcePairs(o),52),scale:o.patternScale??num(sourcePairs(o),41,1),families};}
 function transfer(source,target){const out={...target};if(source.patternSource93==='dxf'){out.hatchDefinition94=capture(source);out.patternSource93='dxf';delete out.hatchPatternTransform;}else{delete out.hatchDefinition94;delete out.hatchPatternTransform;out.patternSource93='basic';}return out;}
 function framePresentation(matrix,angle,scale){
  const x=Math.cos(rad(angle)),y=Math.sin(rad(angle));
  return{angle:Math.atan2(matrix.b*x+matrix.d*y,matrix.a*x+matrix.c*y)*180/Math.PI,
         patternScale:scale*(Math.hypot(matrix.a,matrix.b)||1)};
 }
 function effectivePatternMatrix(o,angle,scale){
  const B=M.cadBlocks,base=o.hatchPatternTransform||B.matrix(),present=framePresentation(base,angle,scale);
  const extra=B.matrix({x:0,y:0},(o.angle??angle)-present.angle,(o.patternScale??scale)/present.patternScale);
  // Scalar property edits rotate and scale around the existing pattern origin.
  return{...B.multiply(extra,base),tx:base.tx,ty:base.ty};
 }
 function transformPairs(o,r,index,f=units()){const sourceFactor=factor(o,f),m=effectivePatternMatrix(o,num(r,52),num(r,41,1)||1),end=r.findIndex(([code],i)=>i>index&&([0,47,98,450].includes(code)||code>=1000)),data=clone(r.slice(index,end<0?r.length:end).filter(p=>p[0]!==10&&p[0]!==20));let dashScale=1;
  for(let i=0;i<data.length;i++){const [c,value]=data[i];if(c===53){const a=rad(Number(value)),x=m.a*Math.cos(a)+m.c*Math.sin(a),y=m.b*Math.cos(a)+m.d*Math.sin(a);dashScale=Math.hypot(x,y);data[i][1]=Math.atan2(y,x)*180/Math.PI;}else if(c===43||c===45){const code=c===43?44:46,j=data.findIndex((p,k)=>k>i&&p[0]===code);if(j<0)continue;const x=Number(value)*sourceFactor,y=Number(data[j][1])*sourceFactor;data[i][1]=(m.a*x+m.c*y+(c===43?m.tx:0))/f;data[j][1]=(m.b*x+m.d*y+(c===43?m.ty:0))/f;}else if(c===49)data[i][1]=Number(value)*dashScale*sourceFactor/f;}
  return data;
 }
 function decode(o,{unitFactor=factor(o),transformed=true}={}){const raw=sourcePairs(o),index=raw.findIndex(p=>p[0]===78),count=index<0?0:num(raw,78);if(o.type!=='cadHatch'||!count||count>128||String(first(raw,2,'')).toUpperCase()==='SOLID'||num(raw,450)||String(o.pattern).toUpperCase()!==String(first(raw,2)).toUpperCase())throw Error('unsupported-hatch-pattern');if(!Number.isFinite(unitFactor)||unitFactor<=0)throw Error('invalid-hatch-unit');const data=transformed?transformPairs(o,raw,index,unitFactor):raw.slice(index),families=[];let i=1;
  for(let n=0;n<count;n++){const start=i;while(i<data.length&&!(i>start&&[53,98,1001,0].includes(data[i][0])))i++;const row=data.slice(start,i),angle=rad(num(row,53,NaN)),base={x:num(row,43,NaN)*unitFactor,y:num(row,44,NaN)*unitFactor},offset={x:num(row,45,NaN)*unitFactor,y:num(row,46,NaN)*unitFactor},dash=row.filter(p=>p[0]===49).map(p=>Number(p[1])*unitFactor),u={x:Math.cos(angle),y:Math.sin(angle)},pitch=-u.y*offset.x+u.x*offset.y;if(![angle,base.x,base.y,offset.x,offset.y,...dash].every(Number.isFinite)||dash.length!==num(row,79)||dash.length>128||Math.abs(pitch)<1e-9||dash.length&&!dash.some(v=>v<0))throw Error('invalid-hatch-family');families.push({base,offset,u,pitch,dash});}
  return families;
 }
 function available(o){try{decode(o,{transformed:false});return true;}catch{return false;}}
 function bounds(o){if(M.cadHatchCurves?.is(o))return M.cadHatchCurves.bounds(o);const ps=o.loops?.flat()||o.points||[];if(!ps.length)throw Error('invalid-hatch-boundary');let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;for(const p of ps){minx=Math.min(minx,p.x);miny=Math.min(miny,p.y);maxx=Math.max(maxx,p.x);maxy=Math.max(maxy,p.y);}return{minx,miny,maxx,maxy};}
 function dashArray(raw){const out=[];for(const v of raw){if(v>=0){if(out.length%2)out.push(0);out.push(v);}else{if(!(out.length%2))out.push(0);out.push(-v);}}if(out.length%2)out.push(0);return out;}
 function strokeVariants(raw){
  if(!raw.length)return [{dash:[],origin:0,period:0}];
  let period=0;
  const ink=[],dots=[];
  for(const length of raw){
   const end=period+Math.abs(length);
   if(length>0){
    const previous=ink.at(-1);
    if(previous&&previous.end===period)previous.end=end;
    else ink.push({start:period,end});
   }else if(length===0)dots.push(period);
   period=end;
  }
  if(!Number.isFinite(period)||!(period>0))throw Error('invalid-hatch-family');
  const variants=[];
  if(ink.length){
   if(ink.length>1&&ink[0].start===0&&ink.at(-1).end===period){
    const first=ink.shift();
    ink.at(-1).end=period+first.end;
   }
   const origin=ink[0].start;
   const dash=ink.flatMap(({start,end},i)=>[end-start,(ink[i+1]?.start??origin+period)-end]);
   variants.push({dash,origin,period});
  }
  if(dots.length){
   // Only explicit zero lengths receive round point marks. Rendering them in a
   // separate stroke also keeps the caps on positive pen-down runs square.
   const marks=[...new Set(dots.map(x=>x===period?0:x))].sort((a,b)=>a-b),origin=marks[0];
   const dash=dashArray(marks.flatMap((mark,i)=>[0,mark-(marks[i+1]??origin+period)]));
   variants.push({dash,origin,period,dots:true});
  }
  return variants;
 }
 function intersectWindow(window,rect){
  let points=window;
  for(const [axis,edge,sign] of [['x',rect.minx,1],['x',rect.maxx,-1],['y',rect.miny,1],['y',rect.maxy,-1]]){
   if(!points.length)break;
   const other=axis==='x'?'y':'x',clipped=[];
   let a=points.at(-1),insideA=sign*(a[axis]-edge)>=0;
   for(const b of points){
    const insideB=sign*(b[axis]-edge)>=0;
    if(insideA!==insideB){
     const t=(edge-a[axis])/(b[axis]-a[axis]);
     clipped.push({[axis]:edge,[other]:a[other]+t*(b[other]-a[other])});
    }
    if(insideB)clipped.push(b);
    a=b;insideA=insideB;
   }
   points=clipped;
  }
  return points;
 }
 function segments(o,{rect=bounds(o),window,unitFactor=factor(o),budget=20000}={}){
  const families=decode(o,{unitFactor}),out=[];
  if(!Object.values(rect).every(Number.isFinite)||rect.maxx<rect.minx||rect.maxy<rect.miny)return out;
  let corners=[{x:rect.minx,y:rect.miny},{x:rect.minx,y:rect.maxy},{x:rect.maxx,y:rect.miny},{x:rect.maxx,y:rect.maxy}];
  if(window){
   // Enumerate by the clipped viewport polygon. Its axis-aligned bounds alone
   // overcount families nearly parallel to a long, rotated plot window.
   corners=intersectWindow(window,rect);
   if(!corners.length)return out;
   const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
   rect={minx:Math.min(...xs),miny:Math.min(...ys),maxx:Math.max(...xs),maxy:Math.max(...ys)};
  }
  let visits=0;
  for(const family of families){const {u,base,offset,pitch}=family,variants=strokeVariants(family.dash);if(!variants.length)continue;
   const ns=corners.map(p=>(-u.y*(p.x-base.x)+u.x*(p.y-base.y))/pitch),low=Math.ceil(Math.min(...ns)-1e-8),high=Math.floor(Math.max(...ns)+1e-8);
   if(!Number.isSafeInteger(low)||!Number.isSafeInteger(high)||visits+high-low+1>budget)throw Error('hatch-pattern-budget');
   for(let k=low;k<=high;k++){
    visits++;const p={x:base.x+k*offset.x,y:base.y+k*offset.y};let lo=-Infinity,hi=Infinity;
    for(const [key,min,max]of [['x',rect.minx,rect.maxx],['y',rect.miny,rect.maxy]]){
     if(Math.abs(u[key])<1e-12){if(p[key]<min-1e-8||p[key]>max+1e-8){hi=-Infinity;break;}}
     else{const a=(min-p[key])/u[key],b=(max-p[key])/u[key];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}
    }
    if(!(hi>lo)||![lo,hi].every(Number.isFinite))continue;
    const a={x:p.x+u.x*lo,y:p.y+u.y*lo},b={x:p.x+u.x*hi,y:p.y+u.y*hi};
    for(const {dash,origin,period,dots} of variants){
     const phase=period?(((lo-origin)%period)+period)%period:0;
     out.push({a,b,dash,phase,...(dots?{dots:true}:{})});
    }
   }
  }
  return out;
 }
 function basicWorldDefinition(o){
  const pattern=String(o.pattern||'ANSI31').toUpperCase(),angle=Number(o.angle??45),scale=o.patternScale||1;
  const pitch=o.spacingWorld*scale;
  if(!['ANSI31','CROSS'].includes(pattern)||!Number.isFinite(angle)||!Number.isFinite(pitch)||pitch<=0)return null;
  const axes=pattern==='CROSS'?[angle,angle+90]:[angle];
  const families=axes.map(direction=>({angle:direction,base:{x:0,y:0},
   offset:{x:-Math.sin(rad(direction))*pitch,y:Math.cos(rad(direction))*pitch},dash:[]}));
  return{version:1,pattern,angle,scale,families};
 }
 function transformStyle(o,m,out,{worldBasic=false}={}){
  if(o.patternSource93!=='dxf'){
   if(!worldBasic)return out;
   const definition=basicWorldDefinition(o);
   if(!definition)return out;
   // A skewed grid cannot be represented by one angle and one spacing.
   o={...o,hatchDefinition94:definition,hatchPatternTransform:undefined};
   out={...out,pattern:definition.pattern,patternSource93:'dxf',hatchDefinition94:definition};
  }
  const raw=sourcePairs(o),angle=num(raw,52),scale=num(raw,41,1)||1;
  // Compose the actual visible family frame before deriving its scalar controls.
  const transformed=M.cadBlocks.multiply(m,effectivePatternMatrix(o,angle,scale));
  return{...out,hatchPatternTransform:transformed,...framePresentation(transformed,angle,scale)};
 }
 function validate(o,{budget=true}={}){if(o.hatchDefinition94)sourcePairs(o);if(o.patternSource93==null)return;if(o.type!=='cadHatch'||!['dxf','basic'].includes(o.patternSource93))throw Error('invalid-hatch-pattern-source');if(o.patternSource93==='dxf'){if(budget)segments(o);else decode(o);}}
function parsePAT(text,{unitFactor=1}={}){
 if(typeof text!=='string'||text.length>1_000_000||!Number.isFinite(unitFactor)||unitFactor<=0)throw Error('invalid-pat-input');
 const patterns=[],names=new Set(),number=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
 let current=null,lineNumber=0;
 const fail=reason=>{const error=Error(reason);error.line=lineNumber;throw error;};
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  lineNumber++;
  if(/^\s*;\s*%(?:UNITS|TYPE)\s*=/i.test(raw))fail('unsupported-pat-unit-or-type-directive');
  const line=raw.split(';')[0].trim();if(!line)continue;
  if(line.startsWith('*')){
   if(current&&!current.families.length)fail('empty-pat-pattern');
   const comma=line.indexOf(','),name=(comma<0?line.slice(1):line.slice(1,comma)).trim();
   if(!/^[A-Za-z0-9_.$-]{1,31}$/.test(name)||name.toUpperCase()==='SOLID')fail('invalid-pat-name');
   if(names.has(name.toUpperCase()))fail('duplicate-pat-name');
   if(patterns.length>=256)fail('pat-pattern-budget');
   names.add(name.toUpperCase());current={name,description:comma<0?'':line.slice(comma+1).trim(),families:[]};patterns.push(current);continue;
  }
  if(!current)fail('pat-descriptor-without-header');
  const cells=line.split(',').map(value=>value.trim());
  if(cells.length<5||cells.length>133||cells.some(value=>!number.test(value)))fail('invalid-pat-descriptor');
  const values=cells.map(Number);if(!values.every(Number.isFinite))fail('invalid-pat-number');
  const [angle,x,y,dx,dy,...dash]=values;
  if(Math.abs(dy*unitFactor)<1e-9)fail('degenerate-pat-pitch');
  if(dash.length&&!dash.some(n=>n<0))fail('pat-dash-needs-gap');
  if(current.families.length>=128)fail('pat-family-budget');
  const rad=angle*Math.PI/180,u=Math.cos(rad),v=Math.sin(rad);
  const family={angle,base:{x:x*unitFactor,y:y*unitFactor},
   offset:{x:(dx*u-dy*v)*unitFactor,y:(dx*v+dy*u)*unitFactor},dash:dash.map(n=>n*unitFactor)};
  if(![family.base.x,family.base.y,family.offset.x,family.offset.y,...family.dash].every(Number.isFinite))fail('invalid-pat-scaled-value');
  current.families.push(family);
 }
 if(!patterns.length||!current.families.length)fail('empty-pat-file-or-pattern');
 return patterns;
}

 function fromPAT(owner,pattern,{angle=0,scale=1,offset={x:0,y:0}}={}){
  if(owner?.type!=='cadHatch'||!pattern||!/^[A-Za-z0-9_.$-]{1,31}$/.test(pattern.name)||pattern.name.toUpperCase()==='SOLID'||
      !Number.isFinite(angle)||!Number.isFinite(scale)||scale<=0||!Number.isFinite(offset?.x)||!Number.isFinite(offset?.y)||!Array.isArray(pattern.families))throw Error('invalid-pat-install');
  const result={...clone(owner),pattern:pattern.name,patternSource93:'dxf',angle,patternScale:scale,
    hatchDefinition94:{version:1,pattern:pattern.name,angle:0,scale:1,families:clone(pattern.families)}};
  delete result.hatchPatternTransform;
  if(offset.x||offset.y)result.hatchPatternTransform={a:1,b:0,c:0,d:1,tx:offset.x,ty:offset.y};
  delete result.dxfPresentation;
  validate(result);
  return result;
 }
 function toPAT(owner){
  const definition=capture(owner),name=String(definition.pattern||'');
  if(!/^[A-Za-z0-9_.$-]{1,31}$/.test(name)||name.toUpperCase()==='SOLID')throw Error('unsupported-pat-name');
  const rows=['*'+name+', Current drawing pattern'];
  for(const family of definition.families){
   const a=family.angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
   rows.push([family.angle,family.base.x,family.base.y,
     family.offset.x*u+family.offset.y*v,-family.offset.x*v+family.offset.y*u,...family.dash].join(', '));
  }
  const text=rows.join('\n')+'\n\n';
  parsePAT(text);
  return text;
 }
 function applyPATEdit(owner,pattern,{angle=0,scale=1,offset={x:0,y:0}}={}){
  if(owner?.patternSource93==='dxf'&&pattern?.name===owner.pattern&&
     angle===0&&scale===1&&offset?.x===0&&offset?.y===0){
   // The editor shows effective model-space families. Applying that same
   // definition should preserve the original DXF representation and style.
   let current;
   try{[current]=parsePAT(toPAT(owner));}catch{/* The new definition may still be valid. */}
   if(current&&JSON.stringify(pattern.families)===JSON.stringify(current.families))return owner;
  }
  return fromPAT(owner,pattern,{angle,scale,offset});
 }
 function movePattern(owner,delta){
  if(owner?.type!=='cadHatch'||owner.patternSource93!=='dxf'||!Number.isFinite(delta?.x)||!Number.isFinite(delta?.y)||!available(owner))throw Error('unsupported-hatch-pattern-move');
  const out=clone(owner);
  if(delta.x===0&&delta.y===0)return out;
  const matrix=out.hatchPatternTransform||M.cadBlocks.matrix();
  out.hatchPatternTransform={...matrix,tx:matrix.tx+delta.x,ty:matrix.ty+delta.y};
  if(!M.cadBlocks.matrixValid(out.hatchPatternTransform))throw Error('invalid-hatch-pattern-transform');
  validate(out);return out;
 }
 M.cadHatchPatterns=Object.freeze({capability:'cad.hatch.pattern.v1',definitionCapability:'cad.hatch.definition.v1',configure,parsePAT,fromPAT,toPAT,applyPATEdit,factor,sourcePairs,sourceName,capture,transfer,transformPairs,decode,available,bounds,dashArray,segments,transformStyle,validate,movePattern});
})();

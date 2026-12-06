/* Named document text styles. No personal settings or OS font enumeration.
 * Managed styles use bundled font files; unknown source fonts stay preserved. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 const emptyStyleSource=[];
 let source=()=>emptyStyleSource;
 let attributeMeasure=null,fitContext=null;
 const packagedFaces=Object.freeze([
  Object.freeze({file:'PieniPlanOutputSans.ttf',family:'PieniPlanOutputSans',ko:'고딕 (Noto Sans KR)',en:'Noto Sans KR'}),
  Object.freeze({file:'PieniPlanOutputSerif.ttf',family:'PieniPlanOutputSerif',ko:'명조 (PieniPlan Serif KR)',en:'PieniPlan Serif KR'})
 ]);
 const [defaultFace,serifFace]=packagedFaces;
 const packagedFace=file=>packagedFaces.find(face=>face.file===file);
 const faceCapability='cad.textstyle.packaged-faces.v1';
 const facesRequired=styles=>styles.some(s=>s.managed&&s.font!==defaultFace.file);
 const defaults=(name='Standard')=>({name,font:defaultFace.file,height:0,widthFactor:1,oblique:0,managed:true});
 const validName=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=255&&!/[\x00-\x1f<>/\\":;?*=|]/.test(n);
 function validate(list){if(!Array.isArray(list)||list.length>10000)throw Error('invalid-text-styles');const names=new Set();for(const s of list){if(!validName(s.managed?s.name:s.name?.replaceAll('|','_'))||names.has(s.name.toUpperCase())||typeof s.font!=='string'||!Number.isFinite(s.height)||s.height<0||s.height>1e7||!Number.isFinite(s.widthFactor)||s.widthFactor<.1||s.widthFactor>10||!Number.isFinite(s.oblique)||Math.abs(s.oblique)>85||s.managed!==true&&s.managed!==false||s.managed&&!packagedFace(s.font))throw Error('invalid-text-style');names.add(s.name.toUpperCase());}return list;}
 const configure=(get,measure)=>{source=get;if(measure!==undefined&&measure!==attributeMeasure){attributeMeasure=measure;fitContext=null;}};
 const find=name=>(source()||[]).find(s=>s.name.toUpperCase()===String(name||'Standard').toUpperCase());
 const clearFitMetrics=()=>{fitContext=null;};
 function fitLayoutContext(){
  const styles=source()||emptyStyleSource;
  if(fitContext?.styles!==styles)fitContext={styles};
  return fitContext;
 }
 function fittedAttribute(o){
  const {fitSpan,...text}=o;
  const a=appearance(text);
  // The main app measures the same font that the vector exporter embeds.
  // Worker bounds may run before any display fonts are available.
  const advance=attributeMeasure?attributeMeasure(text.text,outputFamily(text)).width/100:text.text.length*.6;
  const x=fitSpan.span/(advance*text.height*a.widthFactor),y=fitSpan.uniform?x:1;
  if(!Number.isFinite(x)||x<=0||!Number.isFinite(text.height*y))return null;
  return {anchor:a.xDirection<0?fitSpan.end:text.point,x,y,
   original:{...text,point:{x:0,y:0},rotation:0,fittedAttribute:true}};
 }
 function style(o){if(o?.planRole==='annotation')return null;const s=find(o?.textStyle);return s?.managed?s:null;}
 function outputFamily(o){return (packagedFace(style(o)?.font)||defaultFace).family;}
 const outputFont=o=>outputFamily(o)+', sans-serif';
 function view(o){return o;}
 const paperTextCapability='cad.annotation.paper-text-height.v1';
 const paperTextTag='PIENIPLAN_PAPER_TEXT';
 const hasPaperText=o=>Object.hasOwn(o,'paperTextHeight120')||Object.hasOwn(o.dxf||{},'paperText120');
 const paperTextRequired=objects=>objects.some(hasPaperText);
 const validPaperTextHeight=height=>Number.isFinite(height)&&height>0&&height<=1e12;
 function paperTextPacket(raw=[]){
  const markers=raw.flatMap((pair,index)=>pair[0]===1001&&String(pair[1]).toUpperCase()===paperTextTag?[index]:[]);
  if(markers.length!==1)return null;
  const [start]=markers;
  let end=start+1;
  while(end<raw.length&&raw[end][0]>=1000&&raw[end][0]!==1001)end++;
  const height=Number(raw[start+2]?.[1]);
  return end-start===3&&raw[start+1]?.[0]===1070&&String(raw[start+1][1])==='1'&&raw[start+2]?.[0]===1040&&
    String(raw[start+2][1]).trim()&&validPaperTextHeight(height)?{start,end,height}:null;
 }
 function paperTextNative(o){
  const native=o.dxf?.raw;
  if(!Array.isArray(native)||native.some(([code,value])=>code===1001&&String(value).toUpperCase()==='ACADANNOTATIVE'))return false;
  return o.type==='cadText'&&['TEXT','MTEXT'].includes(native[0]?.[1])&&!nativeColumns(o)||
    o.type==='cadLeader'&&native[0]?.[1]==='LEADER'&&Boolean(o.dxf.leaderAnnotation107);
 }
 function paperTextEditable(o){
  if(!o||o.planRole||o.floorId||o.fitSpan||o.dxf&&
    (o.dxf.paperText120!==true||!paperTextNative(o)||!paperTextPacket(o.dxf.raw)))return false;
  if(o.type==='cadText')return !o.affine&&typeof o.text==='string';
  return o.type==='cadLeader'&&typeof o.text==='string'&&Boolean(o.text.trim())&&!o.approximation;
 }
 function validatePaperText(o){
  if(!paperTextEditable(o)||Object.hasOwn(o,'paperTextHeight120')&&!validPaperTextHeight(o.paperTextHeight120))
   throw Error('invalid-paper-text-height');
 }
 function readPaperTextDxf(o,registered,warn){
  if(o.type!=='cadText'&&o.type!=='cadLeader')return;
  const raw=o.dxf?.raw;
  if(!raw?.some(([code,value])=>code===1001&&String(value).toUpperCase()===paperTextTag))return;
  const tag=paperTextPacket(raw);
  if(!registered||!tag||!paperTextNative(o)){
   warn('Unrecognized PieniPlan paper text height data was preserved without applying it.');
   return;
  }
  const candidate={...o,dxf:{...o.dxf,paperText120:true},paperTextHeight120:tag.height};
  if(paperTextEditable(candidate))Object.assign(o,candidate);
 }
 function writePaperTextDxf(o,record){
  if(!hasPaperText(o))return record;
  validatePaperText(o);
  const old=paperTextPacket(record),height=o.paperTextHeight120;
  if(old&&old.height===height)return record;
  const pairs=height==null?[]:[[1001,paperTextTag],[1070,1],[1040,height]];
  if(old)record.splice(old.start,old.end-old.start,...pairs);
  else record.push(...pairs);
  return record;
 }
 function withPaperTextHeight(o,height){
  if(!paperTextEditable(o)||!Number.isFinite(height)||height<0||height>1e12)throw Error('invalid-paper-text-height');
  if(height)return o.paperTextHeight120===height?o:{...o,paperTextHeight120:height};
  if(!Object.hasOwn(o,'paperTextHeight120'))return o;
  const next={...o};delete next.paperTextHeight120;return next;
 }
 function paperTextPresentation(o,denominator){
  if(!Object.hasOwn(o,'paperTextHeight120')||o.planRole)return null;
  const leader=o.type==='cadLeader';
  const anchor=leader?o.points.at(-1):o.point;
  const styleObject=o.affine?.original||o;
  let height=Number(styleObject.height)||(leader?140:180);
  if(o.affine){
   const m=o.affine.matrix,angle=(styleObject.rotation||0)*Math.PI/180,x=-Math.sin(angle),y=Math.cos(angle);
   height*=Math.hypot(m.a*x+m.c*y,m.b*x+m.d*y);
  }
  const factor=o.paperTextHeight120*denominator/height;
  if(!anchor||![anchor.x,anchor.y,factor].every(Number.isFinite)||factor<=0)throw Error('invalid-paper-text-frame');
  return {anchor,factor};
 }
 function minimumLineSpacing(object) {
  if (object?.type !== 'cadText' || !object.mtext || object.planRole || object.lineSpacing != null) return null;
  const raw = object.dxf?.raw || [];
  if (!raw.some(pair => pair[0] === 0 && pair[1] === 'MTEXT') || Number(raw.find(pair => pair[0] === 73)?.[1] ?? 1) !== 1) return null;
  const factor = Number(raw.find(pair => pair[0] === 44)?.[1] ?? 1);
  return Number.isFinite(factor) && factor >= .25 && factor <= 4 ? factor * 5 / 3 : null;
 }
 function lineSpacing(object) {
  let value = object.lineSpacing ?? minimumLineSpacing(object);
  if (value == null && object?.type === 'cadText' && object.mtext && !object.planRole) {
   const raw = object.dxf?.raw || [];
   if (raw.some(pair => pair[0] === 0 && pair[1] === 'MTEXT')) {
    try { value = exactLineSpacingFromDxf(raw); } catch {}
   }
  }
  value ??= 1.25;
  if (!Number.isFinite(value) || value <= 0) throw Error('invalid-mtext-line-spacing');
  return value;
 }
 function nativeLineSpacing(object) {
  const factor = lineSpacing(object) * 3 / 5;
  if (factor < .25 || factor > 4) throw Error('unsupported-mtext-line-spacing');
  return factor;
 }
 function exactLineSpacingFromDxf(raw) {
  const values = code => raw.filter(pair => pair[0] === code).map(pair => pair[1]);
  const modes = values(73), factors = values(44);
  if (Number(modes[0] ?? 1) !== 2) return null;
  const factor = Number(factors[0] ?? 1);
  if (modes.length > 1 || factors.length > 1 || !Number.isFinite(factor) || factor < .25 || factor > 4) throw Error('unsupported-native-mtext-line-spacing');
  return factor * 5 / 3;
 }
 function nativeLineSpacingPairs(object) {
  const raw = object.dxf?.raw || [];
  if (object.lineSpacing != null || !raw.some(pair => pair[0] === 0 && pair[1] === 'MTEXT')) return [[73,2],[44,nativeLineSpacing(object)]];
  const modes = raw.filter(pair => pair[0] === 73).map(pair => pair[1]);
  const factors = raw.filter(pair => pair[0] === 44).map(pair => pair[1]);
  const mode = Number(modes[0] ?? 1), factor = Number(factors[0] ?? 1);
  if (modes.length > 1 || factors.length > 1 || ![1,2].includes(mode) || !Number.isFinite(factor) || factor < .25 || factor > 4) throw Error('unsupported-native-mtext-line-spacing');
  return [[73,mode],[44,factor]];
 }
 // A read-only source map for safe plain-editor changes; original format controls stay native.
 function mtextContentTokens(native,{columnBreaks=false}={}) {
  if(typeof native!=='string'||native.includes('%<')||native.includes('\0'))throw Error('unsupported-native-mtext-content');
  const tokens=[];let index=0,offset=0,depth=0;
  const add=(raw,text)=>{tokens.push({raw,text,start:offset,end:offset+text.length});offset+=text.length;index+=raw.length;};
  while(index<native.length){const rest=native.slice(index),first=rest[0];
   if(first==='{'||first==='}'){depth+=first==='{'?1:-1;if(depth<0)throw Error('unsupported-native-mtext-content');add(first,'');continue;}
   const symbol=rest.match(/^%%[dpc]/i);if(symbol){add(symbol[0],{d:'°',p:'±',c:'Ø'}[symbol[0][2].toLowerCase()]);continue;}
   if(first!=='\\'){const char=String.fromCodePoint(native.codePointAt(index));add(char,char);continue;}
   if(/^\\[\\{}]/.test(rest)){add(rest.slice(0,2),rest[1]);continue;}
   if(rest.startsWith('\\P')||columnBreaks&&rest.startsWith('\\N')){add(rest.slice(0,2),'\n');continue;}
   if(rest.startsWith('\\~')){add(rest.slice(0,2),' ');continue;}
   const unicode=rest.match(/^\\U\+([0-9a-f]{4})/i);if(unicode){add(unicode[0],String.fromCharCode(parseInt(unicode[1],16)));continue;}
   const toggle=rest.match(/^\\[LlOoKk]/);if(toggle){add(toggle[0],'');continue;}
   const format=rest.match(/^\\[ACFHQTWacfhqtw][^;]*;/);if(format){add(format[0],'');continue;}
   const stack=rest.match(/^\\S([^;]+);/);if(stack){add(stack[0],stack[1].replace(/\^ /g,'^').replace(/[\^#]/g,'/'));continue;}
   throw Error('unsupported-native-mtext-content');
  }
  if(depth!==0)throw Error('unsupported-native-mtext-content');return tokens;
 }
 // In a native stack, braces are glyphs and only the first divider is structural.
 // Keep unsupported escapes/control decoding out of this canonical plain-text path.
 function mtextStackParts(raw) {
  if(typeof raw!=='string')return null;
  const match=raw.match(/^\\S([^\\;#^/\r\n]+)([#^/])([^\\;#^\r\n]+);$/);
  if(!match||/%%[dpc]/i.test(raw))return null;
  const lower=match[2]==='^'?match[3].replace(/^ /,''):match[3];
  return lower?{upper:match[1],separator:match[2],lower}:null;
 }
 function escapeMtextContent(text) {return String(text).replace(/\\/g,'\\\\').replace(/[{}]/g,value=>'\\'+value).replace(/%/g,'{%}').replace(/\r?\n/g,'\\P');}
 function mtextDxfPairs(value){
  const groups=[];
  let chunk='',length=0;
  for(const char of value){
   if(length===250){
    const caret=chunk.endsWith('^');
    groups.push([3,caret?chunk.slice(0,-1):chunk]);
    chunk=caret?'^':'';
    length=chunk.length;
   }
   chunk+=char;
   length++;
  }
  groups.push([1,chunk]);
  return groups;
 }
 function rewriteMtextContent(native,before,after) {
  if(typeof before!=='string'||typeof after!=='string'||after.includes('\0'))throw Error('invalid-native-mtext-content');if(before===after)return native;
  const tokens=mtextContentTokens(native);if(tokens.map(t=>t.text).join('')!==before)throw Error('native-mtext-content-provenance');
  let start=0,suffix=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;
  const split=(text,n)=>n>0&&n<text.length&&/[\uD800-\uDBFF]/.test(text[n-1])&&/[\uDC00-\uDFFF]/.test(text[n]);
  if(split(before,start)||split(after,start))start--;
  while(suffix<before.length-start&&suffix<after.length-start&&before[before.length-1-suffix]===after[after.length-1-suffix])suffix++;
  if(split(before,before.length-suffix)||split(after,after.length-suffix))suffix--;
  const end=before.length-suffix,inserted=after.slice(start,after.length-suffix);
  const stack=tokens.find(t=>t.raw.startsWith('\\S')&&t.start<=start&&end<=t.end&&start<t.end);
  if(stack){const original=mtextStackParts(stack.raw),visible=before.slice(stack.start,start)+inserted+before.slice(end,stack.end),divider=visible.indexOf('/'),parts=[visible.slice(0,divider),visible.slice(divider+1)];
   if(!original||divider<0||parts.some(part=>!part||/[\\;%#^\r\n]/.test(part)))throw Error('native-mtext-atomic-content-edit');
   const rewritten='\\S'+parts[0]+original.separator+(original.separator==='^'?' ':'')+parts[1]+';',output=tokens.map(t=>t===stack?rewritten:t.raw).join('');if(mtextContentTokens(output).map(t=>t.text).join('')!==after)throw Error('native-mtext-content-mismatch');return output;
  }
  if(tokens.some(t=>t.text&&(t.start<start&&start<t.end||t.start<end&&end<t.end)))throw Error('native-mtext-atomic-content-edit');
  let target=tokens.findIndex(t=>t.text&&t.end>start);
  if(target<0){const last=tokens.findLastIndex(t=>t.text);target=last>=0?last+1:tokens.findIndex(t=>t.raw==='}');if(target<0)target=tokens.length;}
  const escaped=escapeMtextContent(inserted);let output='';
  for(let i=0;i<=tokens.length;i++){if(i===target)output+=escaped;if(i===tokens.length)break;const t=tokens[i];if(!t.text||t.end<=start||t.start>=end)output+=t.raw;}
  if(mtextContentTokens(output).map(t=>t.text).join('')!==after)throw Error('native-mtext-content-mismatch');return output;
 }
 function insertMtextParagraphs(native,index,lines,atEnd){
  const body=escapeMtextContent(lines.join('\n'));
  if(atEnd)return native+'\\P'+body;
  if(!index)return body+'\\P'+native;
  let offset=0;
  for(const token of mtextContentTokens(native)){
   offset+=token.raw.length;
   if(token.text==='\n'&&!--index)return native.slice(0,offset)+body+'\\P'+native.slice(offset);
  }
  throw Error('native-mtext-content-mismatch');
 }
 function rewriteMtextParagraphs(native,before,after){
  if(before===after)return native;
  const source=before.split('\n'),target=after.split('\n');
  if(!mtextContentTokens(native).some(token=>!token.text||token.raw.startsWith('\\S')))
   return rewriteMtextContent(native,before,after);
  let first=0;
  while(first<source.length&&first<target.length&&source[first]===target[first])first++;
  let end=source.length,newEnd=target.length;
  while(end>first&&newEnd>first&&source[end-1]===target[newEnd-1]){end--;newEnd--;}
  const unique=(lines,finish)=>{
   const indices=new Map();
   for(let i=first;i<finish;i++)indices.set(lines[i],indices.has(lines[i])?-1:i);
   return indices;
  };
  const oldIndices=unique(source,end),newIndices=unique(target,newEnd),matches=[[first-1,first-1]];
  for(const [line,i] of oldIndices){
   const j=newIndices.get(line);
   if(i>=first&&j>matches.at(-1)[1])matches.push([i,j]);
  }
  matches.push([end,newEnd]);
  let current=before;
  // Work backwards between unchanged paragraphs so edits keep their own native formatting scopes.
  for(let m=matches.length-1;m>0;m--){
   const [end,newEnd]=matches[m],[last,newLast]=matches[m-1],start=last+1,newStart=newLast+1;
   const count=Math.min(end-start,newEnd-newStart);
   for(let i=0;i<count;i++){
    if(source[start+i]===target[newStart+i])continue;
    source[start+i]=target[newStart+i];
    const next=source.join('\n');
    native=rewriteMtextContent(native,current,next);
    current=next;
   }
   if(end-start===newEnd-newStart)continue;
   const index=start+count,addition=target.slice(newStart+count,newEnd);
   const atEnd=index===source.length;
   source.splice(index,end-index,...addition);
   const next=source.join('\n');
   native=addition.length?insertMtextParagraphs(native,index,addition,atEnd):rewriteMtextContent(native,current,next);
   current=next;
  }
  if(mtextContentTokens(native).map(token=>token.text).join('')!==after)throw Error('native-mtext-content-mismatch');
  return native;
 }
 function rewriteMtextAppearance(native,original,next) {
  validateOverrides(next);let content=native;const wrapper=native.match(/^\{\\W([0-9.e+-]+);\\Q([0-9.e+-]+);([\s\S]*)\}$/);
  if(wrapper){const width=Number(wrapper[1]),oblique=Number(wrapper[2]);if(!Number.isFinite(width)||width<.1||width>10||!Number.isFinite(oblique)||Math.abs(oblique)>85)throw Error('native-mtext-appearance-provenance');
   if(original.textOverrides){const prior=appearance(original);if(Math.abs(prior.widthFactor-width)>1e-12||Math.abs(prior.oblique-oblique)>1e-12)throw Error('native-mtext-appearance-provenance');}content=wrapper[3];
  }else if(original.textOverrides&&(original.textOverrides.widthFactor!=null||original.textOverrides.oblique!=null))throw Error('native-mtext-appearance-provenance');
  if(next.textOverrides==null)return content;const face=appearance(next);return'{\\W'+face.widthFactor+';\\Q'+face.oblique+';'+content+'}';
 }
 function nativeLineSpacingMatches(object, raw) {
  return Number(raw.find(pair => pair[0] === 73)?.[1] ?? 1) === 2 &&
   Math.abs(Number(raw.find(pair => pair[0] === 44)?.[1] ?? 1) - nativeLineSpacing(object)) <= 1e-12;
 }
 function nativeColumns(o){const r=o?.dxf?.raw||[];return r.some(p=>p[0]===0&&p[1]==='MTEXT')&&r.some(([code,value])=>code===75&&Number(value)!==0||code===101&&String(value).includes('Embedded Object'));}
 function textAttachmentSupported(o){if(o?.type!=='cadText'||o.mtext||o.planRole||o.affine||String(o.text??'').includes('\n'))return false;const r=o.dxf?.raw||[],type=r.find(p=>p[0]===0)?.[1];if(type&&type!=='TEXT')return false;const n=(code,value=0)=>Number(r.find(p=>p[0]===code)?.[1]??value);return [0,1,2].includes(n(72))&&[30,31,210,220].every(code=>n(code)===0)&&n(230,1)===1;}
 function validateOverrides(o){const v=o.textOverrides;if(v==null)return;if(o.planRole||!v||typeof v!=='object'||Object.keys(v).some(k=>!['widthFactor','oblique','backwards','upsideDown'].includes(k))||v.widthFactor!=null&&(!Number.isFinite(v.widthFactor)||v.widthFactor<.1||v.widthFactor>10)||v.oblique!=null&&(!Number.isFinite(v.oblique)||Math.abs(v.oblique)>85)||['backwards','upsideDown'].some(k=>v[k]!=null&&typeof v[k]!=='boolean')||o.mtext&&(v.backwards||v.upsideDown))throw Error('invalid-text-overrides');}
 function legacyMtextAppearance(o) {
  if(o?.type!=='cadText'||!o.mtext||o.planRole||Object.hasOwn(o,'textOverrides'))return null;const raw=o.dxf?.raw||[];if(raw[0]?.[0]!==0||raw[0]?.[1]!=='MTEXT')return null;
  const native=raw.filter(p=>p[0]===3).map(p=>String(p[1])).join('')+String(raw.find(p=>p[0]===1)?.[1]||''),match=native.match(/^\{\\W([0-9.e+-]+);\\Q([0-9.e+-]+);[\s\S]*\}$/);if(!match)return null;
  const widthFactor=Number(match[1]),oblique=Number(match[2]);return Number.isFinite(widthFactor)&&widthFactor>=.1&&widthFactor<=10&&Number.isFinite(oblique)&&Math.abs(oblique)<=85?{widthFactor,oblique}:null;
 }
 function appearance(o){const s=style(o),v=o.planRole?{}:o.textOverrides||legacyMtextAppearance(o)||{},x=v.backwards?-1:1,y=v.upsideDown?-1:1;return{widthFactor:v.widthFactor??s?.widthFactor??1,oblique:v.oblique??s?.oblique??0,skew:Math.tan((v.oblique??s?.oblique??0)*Math.PI/180),xDirection:x,yDirection:y,font:s||o.fittedAttribute?outputFont(o):'system-ui'};}
 function bounds(o,b){const a=appearance(o);if(a.widthFactor===1&&!a.skew&&a.xDirection===1&&a.yDirection===1)return b;const xs=[b.minx*a.widthFactor+b.miny*a.skew,b.minx*a.widthFactor+b.maxy*a.skew,b.maxx*a.widthFactor+b.miny*a.skew,b.maxx*a.widthFactor+b.maxy*a.skew].map(x=>x*a.xDirection),ys=[b.miny*a.yDirection,b.maxy*a.yDirection];return{...b,minx:Math.min(...xs),maxx:Math.max(...xs),miny:Math.min(...ys),maxy:Math.max(...ys)};}
 function svgTransform(o){const a=appearance(o);return a.widthFactor===1&&!a.skew&&a.xDirection===1&&a.yDirection===1?'':`translate(${o.point.x} ${-o.point.y}) matrix(${a.widthFactor*a.xDirection} 0 ${-a.skew*a.xDirection} ${a.yDirection} 0 0) translate(${-o.point.x} ${o.point.y})`;}
 const owners=(objects,definitions)=>[...objects,...definitions.flatMap(d=>d.objects||[])];
 function opaqueUse(key,list,handle=null){return list.some(o=>o.type==='cadDxfRecord'&&(o.rawGroups||o.dxf?.raw||[]).some(([code,value])=>code===7&&String(value).toUpperCase()===key||handle&&[340,1005].includes(code)&&String(value).toUpperCase()===handle));}
 function archiveFontUse(key,archive,handle=null){if(!archive)return false;const references=(pairs,names)=>{let type=null;for(const[code,value]of pairs){if(code===0)type=String(value).toUpperCase();if(names&&code===7&&['TEXT','MTEXT','ATTDEF','ATTRIB'].includes(type)&&String(value).toUpperCase()===key||handle&&[340,1005].includes(code)&&String(value).toUpperCase()===handle)return true;}return false;};return(archive.sections||[]).some(s=>s.name==='OBJECTS'&&references(s.pairs||[],false))||(archive.preservedBlocks||[]).some(b=>(b.rawRecords||[]).some(r=>references(r,true)));}
 function used(name,objects=[],definitions=[],dimensions=[],resource=find(name),archive=null){const key=String(name).toUpperCase(),list=owners(objects,definitions),handle=resource?.dxf?.raw?.find(p=>p[0]===5)?.[1],nativeHandle=handle?String(handle).toUpperCase():null;return list.some(o=>['cadText','cadLeader'].includes(o.type)&&String(o.textStyle||'Standard').toUpperCase()===key||o.type==='cadDimension'&&String(o.styleOverrides?.textStyle||'').toUpperCase()===key)||opaqueUse(key,list,nativeHandle)||archiveFontUse(key,archive,nativeHandle)||dimensions.some(d=>String(d.textStyle||'Standard').toUpperCase()===key);}
 function change(list,before,after,{objects=[],definitions=[],dimensions=[],current='Standard',archive=null}={}){const styles=list.slice(),index=before?styles.findIndex(s=>s.name.toUpperCase()===before.name.toUpperCase()):-1,actual=index<0?null:styles[index];if(before&&actual&&JSON.stringify(before)!==JSON.stringify(actual))throw Error('stale-text-style');if(before&&!before.managed)throw Error('source-text-style-readonly');if(before&&index<0&&before.name.toUpperCase()!=='STANDARD')throw Error('stale-text-style');const oldKey=before?.name.toUpperCase(),newName=after?.name,renamed=before&&after&&before.name!==after.name;
  if(before?.name.toUpperCase()==='STANDARD'&&(!after||renamed))throw Error('protected-text-style');if(!after){if(!before)throw Error('protected-text-style');if(current.toUpperCase()===oldKey||used(before.name,objects,definitions,dimensions,before,archive))throw Error('text-style-in-use');if(index>=0)styles.splice(index,1);}
  else{if(styles.some((s,i)=>i!==index&&s.name.toUpperCase()===newName.toUpperCase()))throw Error('duplicate-text-style');if(renamed&&newName.toUpperCase()!==oldKey&&(opaqueUse(oldKey,owners(objects,definitions))||archiveFontUse(oldKey,archive)))throw Error('source-text-style-readonly');if(index<0)styles.push(after);else styles[index]=after;}validate(styles);
  const affectedDims=new Set(dimensions.filter(d=>String(d.textStyle||'Standard').toUpperCase()===oldKey).map(d=>d.name.toUpperCase())),rewrite=o=>{let q=renamed&&o.textStyle&&o.textStyle.toUpperCase()===oldKey?{...o,textStyle:newName}:o;const ownFont=o.type==='cadDimension'&&String(o.styleOverrides?.textStyle||'').toUpperCase()===oldKey;if(renamed&&ownFont)q={...q,styleOverrides:{...q.styleOverrides,textStyle:newName}};if(before&&after&&o.type==='cadDimension'&&(ownFont||affectedDims.has(String(o.styleName||'Standard').toUpperCase()))&&o.dxfPresentation){q={...q};delete q.dxfPresentation;}return q;};
  return{styles,objects:objects.map(rewrite),definitions:definitions.map(d=>({...d,objects:d.objects.map(rewrite)})),dimensions:dimensions.map(rewrite),current:renamed&&current.toUpperCase()===oldKey?newName:after&&!before?newName:current};
 }
 function purgeable(list,options={}){return list.filter(s=>s.managed&&s.name.toUpperCase()!=='STANDARD'&&s.name.toUpperCase()!==String(options.current||'Standard').toUpperCase()&&!used(s.name,options.objects,options.definitions,options.dimensions,s,options.archive));}
 root.cadTextStyles=Object.freeze({capability:'cad.textstyle.v1',overrideCapability:'cad.text.override.v1',defaults,packagedFaces,packagedFace,defaultFace,serifFace,faceCapability,facesRequired,outputFamily,outputFont,validName,validate,validateOverrides,configure,find,style,view,fitLayoutContext,clearFitMetrics,fittedAttribute,minimumLineSpacing,lineSpacing,nativeLineSpacing,exactLineSpacingFromDxf,nativeLineSpacingPairs,escapeMtextContent,mtextContentTokens,mtextDxfPairs,mtextStackParts,rewriteMtextContent,rewriteMtextParagraphs,rewriteMtextAppearance,nativeLineSpacingMatches,nativeColumns,textAttachmentSupported,legacyMtextAppearance,appearance,bounds,svgTransform,used,change,purgeable,paperTextCapability,paperTextTag,hasPaperText,paperTextRequired,paperTextEditable,validatePaperText,withPaperTextHeight,paperTextPresentation,readPaperTextDxf,writePaperTextDxf});
})();

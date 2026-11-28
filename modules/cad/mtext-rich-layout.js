/* Measured native MTEXT display/output layout. Derived data is never persisted.
 * Coordinates are local drawing units; no object, RAW or identifier is edited. */
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const copy=value=>JSON.parse(JSON.stringify(value));
 const plain=parts=>parts.map(part=>part.text).join('');
 const font='PieniPlanOutputSans, sans-serif';
 const contexts=new WeakMap();
 const note=(object,parent,matrix=null)=>{if(object?.type==='cadText')contexts.set(object,{color:parent?.color,adaptiveColor:parent?.adaptiveColor===true,displayScale:matrix&&!object.affine?Math.hypot(matrix.c,matrix.d):1});};
 const context=object=>contexts.get(object)||null;
 const inherit=(target,source)=>{const value=context(source);if(value)contexts.set(target,{...value});return target;};
 function profile(object){
  if(object?.type!=='cadText'||!object.mtext||object.planRole||object.affine||M.cadTextStyles.nativeColumns(object))return null;
  const raw=object.dxf?.raw||[];
  if(raw[0]?.[0]!==0||raw[0]?.[1]!=='MTEXT')return null;
  try{
   const original=JSON.parse(object.dxf.signature);
   if(original.type!=='cadText'||!original.mtext)return null;
   const nativeHeight=Number(raw.find(pair=>pair[0]===40)?.[1]),factor=original.height/nativeHeight*(context(object)?.displayScale||1);
   if(!Number.isFinite(factor)||factor<=0)return null;
   let native=raw.filter(pair=>pair[0]===3).map(pair=>String(pair[1])).join('')+String(raw.find(pair=>pair[0]===1)?.[1]||'');
   if(object.text!==original.text)native=M.cadTextStyles.rewriteMtextContent(native,String(original.text||''),String(object.text||''));
   if(!equal(object.textOverrides??null,original.textOverrides??null))native=M.cadTextStyles.rewriteMtextAppearance(native,original,object);
   return{native,factor};
  }catch{return null;}
 }
 function parse(object){
  const source=profile(object);
  if(!source)return{supported:false,reason:'no-supported-source'};
  try{
   const tokens=M.cadTextStyles.mtextContentTokens(source.native),face=M.cadTextStyles.appearance(object);
   if(plain(tokens)!==String(object.text||''))return{supported:false,reason:'source-text-mismatch'};
   const initial={height:1,inlineAlignment:0,width:face.widthFactor,oblique:face.oblique,color:null,underline:false,overline:false,strike:false};
   let state={...initial};const scopes=[],runs=[],approximations=new Set();
   const append=text=>{
    if(!text)return;
    if(!Number.isFinite(state.height)||state.height<=0||object.height*state.height>1e12)throw Error('height-budget');
    const style=copy(state),previous=runs.at(-1);
    if(previous&&!previous.stack&&!previous.nonbreaking&&equal(previous.style,style))previous.text+=text;else runs.push({text,style});
   };
   for(const token of tokens){
    if(token.raw==='\\~'||/^[\u00a0\u202f]$/u.test(token.text)){runs.push({text:token.text,style:copy(state),nonbreaking:true});continue;}
    if(token.text){
     if(token.raw.startsWith('\\S')){const stack=M.cadTextStyles.mtextStackParts(token.raw);if(!stack||stack.upper+'/'+stack.lower!==token.text)return{supported:false,reason:'complex-stack-layout-pending'};runs.push({text:token.text,style:copy(state),stack});continue;}
     append(token.text);continue;
    }
    if(token.raw==='{'){scopes.push({...state});continue;}
    if(token.raw==='}'){if(!scopes.length)throw Error('scope');state=scopes.pop();continue;}
    const toggle=token.raw.match(/^\\([LlOoKk])$/);
    if(toggle){const key={l:'underline',o:'overline',k:'strike'}[toggle[1].toLowerCase()];state[key]=toggle[1]===toggle[1].toUpperCase();continue;}
    const control=token.raw.match(/^\\([ACFHQTWacfhqtw])([^;]*);$/);
    if(!control)throw Error('control');
    const command=control[1],value=control[2],number=Number(value);
    if(command==='C'){if(!Number.isInteger(number)||number<0||number>256)throw Error('color');state.color={kind:'aci',value:number};}
    else if(command==='c'){if(!Number.isInteger(number)||number<0||number>0xffffff)throw Error('color');state.color={kind:'rgb',value:number};}
    else if(command==='H'||command==='h'){
     const relative=/x$/i.test(value),height=Number(relative?value.slice(0,-1):value);
     if(!Number.isFinite(height)||height<=0)throw Error('height');
     state.height=relative?state.height*height:height*source.factor/object.height;
    }else if(command==='W'||command==='w'){const relative=value.endsWith('x'),width=Number(relative?value.slice(0,-1):value)*(relative?state.width:1);if(!Number.isFinite(width)||width<=0||width>100)throw Error('width');state.width=width;}
    else if(command==='Q'||command==='q'){if(!Number.isFinite(number)||Math.abs(number)>85)throw Error('oblique');state.oblique=number;}
    else if(command==='T'||command==='t'){if(number!==1)return{supported:false,reason:'tracking-layout-pending'};}
    else if(command==='A'){if(!Number.isInteger(number)||number<0||number>2)return{supported:false,reason:'invalid-inline-alignment'};state.inlineAlignment=number;}
    else if(command==='F'||command==='f')approximations.add('source-font-substitution');
    else return{supported:false,reason:'control-layout-pending'};
   }
   if(scopes.length)throw Error('scope');
   const rich=runs.some(run=>run.stack||run.nonbreaking||/[\u00a0\u202f]/u.test(run.text)||run.style.inlineAlignment!==0||run.style.height!==1||run.style.width!==face.widthFactor||run.style.oblique!==face.oblique||run.style.color||run.style.underline||run.style.overline||run.style.strike);
   return{supported:true,rich,runs,approximations:[...approximations]};
  }catch(error){return{supported:false,reason:String(error.message||error)};}
 }
 function layout(object,measure){
  const parsed=parse(object);
  if(!parsed.supported||!parsed.rich)return null;
  const height=Number(object.height)||180,limit=Math.max(0,Number(object.width)||0);
  const face=M.cadTextStyles?.outputFont?.(object)||font;
  const measured=new Map();
  const metrics=text=>{
   if(!measured.has(text)){
    const value=measure(text||' ',face),width=Number(value.width),left=Number(value.left??0),right=Number(value.right??width),ascent=Number(value.ascent??80),descent=Number(value.descent??20);
    if(![width,left,right,ascent,descent].every(Number.isFinite)||width<0||ascent<0||descent<0)throw Error('invalid-font-metrics');
    measured.set(text,{width,left,right,ascent,descent});
   }
   return measured.get(text);
  };
  function compose(parts){
   const fragments=[],rules=[],cells=[];let cursor=0,group='',groupStart=0,groupKey=null,ascent=0,descent=0;
   for(const [cell,part] of parts.entries()){
    const style=part.style,scale=height*style.height/100;
    if(part.stack){const shape=M.cadMtextStackShape.shape(part.stack,{height:height*style.height,size:1,alignment:'bottom',measure:metrics}),skew=Math.tan(style.oblique*Math.PI/180);cells.push({cell,alignment:style.inlineAlignment,ascent:-shape.miny,descent:shape.maxy});for(const f of shape.fragments){const k=f.height/100,m=f.metrics;fragments.push({cell,text:f.text,style:{...style,underline:false,overline:false,strike:false},x:cursor+f.x*style.width-f.baseline*skew,height:f.height,baselineOffset:f.baseline,advanceWidth:m.width*k*style.width,metrics:{left:m.left*k,right:m.right*k,ascent:m.ascent*k,descent:m.descent*k}});}for(const line of shape.lines)rules.push({...line,cell,x1:cursor+line.x1*style.width-line.y1*skew,x2:cursor+line.x2*style.width-line.y2*skew,color:style.color});const atom={style,x:cursor,baseline:0,height:height*style.height,advanceWidth:shape.width*style.width,metrics:{ascent:-shape.miny,descent:shape.maxy}};for(const line of decorations(atom))rules.push({cell,x1:line.x1,x2:line.x2,y1:line.y,y2:line.y,weight:line.weight,color:style.color});cursor+=shape.width*style.width;ascent=Math.max(ascent,-shape.miny);descent=Math.max(descent,shape.maxy);groupKey=null;group='';groupStart=cursor;continue;}
    const key=style.height+'|'+style.width+'|'+style.inlineAlignment,m=metrics(part.text);
    if(groupKey!==key){groupKey=key;group='';groupStart=cursor;}
    const advance=metrics(group+part.text).width*scale*style.width;
    const x=groupStart+advance-m.width*scale*style.width;
    cells.push({cell,alignment:style.inlineAlignment,ascent:m.ascent*scale,descent:m.descent*scale});fragments.push({cell,text:part.text,style:{...style},x,height:height*style.height,advanceWidth:m.width*scale*style.width,metrics:{left:m.left*scale,right:m.right*scale,ascent:m.ascent*scale,descent:m.descent*scale}});
    cursor=groupStart+advance;group+=part.text;ascent=Math.max(ascent,m.ascent*scale);descent=Math.max(descent,m.descent*scale);
   }
   if(!parts.length){const m=metrics(' ');ascent=m.ascent*height/100;descent=m.descent*height/100;}
   for(const cell of cells){if(!cell.alignment)continue;const offset=cell.alignment===2?-ascent+cell.ascent:(descent-ascent+cell.ascent-cell.descent)/2;for(const fragment of fragments)if(fragment.cell===cell.cell)fragment.baselineOffset=(fragment.baselineOffset||0)+offset;for(const rule of rules)if(rule.cell===cell.cell){rule.y1+=offset;rule.y2+=offset;}}
   return{parts,fragments,rules,width:cursor,ascent,descent};
  }
  const items=[];let word=[];
  const flush=()=>{if(word.length){items.push({kind:'word',parts:word,unbreakable:word.some(part=>part.nonbreaking||/[\u00a0\u202f]/u.test(part.text))});word=[];}};
  for(const run of parsed.runs){if(run.nonbreaking){if(!word.length&&items.at(-1)?.kind==='stack')word.push(...items.pop().parts);word.push({text:run.text,style:run.style,nonbreaking:true});continue;}if(run.stack){const previous=word.at(-1);if(previous&&(previous.nonbreaking||/[\u00a0\u202f]$/u.test(previous.text))){word.push(run);continue;}flush();items.push({kind:'stack',parts:[run]});continue;}for(const text of run.text.split(/(\n|[^\S\n\u00a0\u202f]+)/u)){
   if(!text)continue;
   if(text==='\n'){flush();items.push({kind:'newline'});}
   else if(/^[^\S\n\u00a0\u202f]+$/u.test(text)){flush();items.push({kind:'space',parts:[{text,style:run.style}]});}
   else{if(!word.length&&/^[\u00a0\u202f]/u.test(text)&&items.at(-1)?.kind==='stack')word.push(...items.pop().parts);word.push({text,style:run.style});}
  }}
  flush();
  const lines=[];let parts=[],spaces=[];
  const finish=()=>{lines.push(compose(parts));parts=[];spaces=[];};
  for(const item of items){
   if(item.kind==='newline'){finish();continue;}
   if(item.kind==='space'){spaces.push(...item.parts);continue;}
   const candidate=[...parts,...spaces,...item.parts];
   if(!limit||compose(candidate).width<=limit){parts=candidate;spaces=[];continue;}
   if(parts.length)finish();
   spaces=[];
   if(item.kind==='stack'||item.unbreakable||compose(item.parts).width<=limit){parts=item.parts;continue;}
   const text=plain(item.parts),segments=typeof Intl?.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(value=>value.segment):Array.from(text);
   let offset=0;
   for(const grapheme of segments){
    let at=0,style=null;
    for(const part of item.parts){if(at<=offset&&offset<at+part.text.length)style=part.style;at+=part.text.length;}
    if(!style)throw Error('grapheme-source');
    const next={text:grapheme,style};
    if(parts.length&&compose([...parts,next]).width>limit)finish();
    parts.push(next);offset+=grapheme.length;
   }
  }
  finish();
  const step=height*M.cadTextStyles.lineSpacing(object),minimum=M.cadTextStyles.minimumLineSpacing(object)!=null;
  let baseline=0,minx=Infinity,maxx=-Infinity,minDown=Infinity,maxDown=-Infinity;
  const fragments=[],baselines=[],rules=[];
  for(let index=0;index<lines.length;index++){
   const line=lines[index];
   if(index)baseline+=minimum?Math.max(step,lines[index-1].descent+line.ascent):step;
   baselines.push(baseline);
   const align=object.alignment==='center'?-.5*line.width:object.alignment==='right'?-line.width:0;
   for(const fragment of line.fragments){
    const x=fragment.x+align,fragmentBaseline=baseline+(fragment.baselineOffset||0),skew=Math.tan(fragment.style.oblique*Math.PI/180),m=fragment.metrics;
    for(const xx of [-m.left,m.right])for(const yy of [-m.ascent,m.descent]){minx=Math.min(minx,x+xx*fragment.style.width-yy*skew);maxx=Math.max(maxx,x+xx*fragment.style.width-yy*skew);}
    minDown=Math.min(minDown,fragmentBaseline-m.ascent);maxDown=Math.max(maxDown,fragmentBaseline+m.descent);
    const positioned={...fragment,x,baseline:fragmentBaseline};
    for(const decoration of decorations(positioned)){
     minx=Math.min(minx,decoration.x1,decoration.x2);maxx=Math.max(maxx,decoration.x1,decoration.x2);
     minDown=Math.min(minDown,decoration.y-decoration.weight/2);maxDown=Math.max(maxDown,decoration.y+decoration.weight/2);
    }
    fragments.push(positioned);
   }
   for(const rule of line.rules){const value={...rule,x1:rule.x1+align,x2:rule.x2+align,y1:rule.y1+baseline,y2:rule.y2+baseline};rules.push(value);minx=Math.min(minx,value.x1-value.weight/2,value.x2-value.weight/2);maxx=Math.max(maxx,value.x1+value.weight/2,value.x2+value.weight/2);minDown=Math.min(minDown,value.y1-value.weight/2,value.y2-value.weight/2);maxDown=Math.max(maxDown,value.y1+value.weight/2,value.y2+value.weight/2);}
  }
  if(!fragments.length)return null;
  const miny=-maxDown,maxy=-minDown,v=object.verticalAlignment,verticalOffset=v==null?0:v===0?-maxy:v===1?-(miny+maxy)/2:-miny;
  return{rich:true,font:face,fragments,rules,lines:lines.map(line=>plain(line.parts)),lineBaselines:baselines,lineAdvance:step,verticalOffset,minx,maxx,miny:miny+verticalOffset,maxy:maxy+verticalOffset,totalHeight:maxDown-minDown,approximations:parsed.approximations};
 }
 function decorations(fragment){
  const style=fragment.style,m=fragment.metrics,ys=[];
  if(style.underline)ys.push(Math.max(m.descent*.5,fragment.height*.08));
  if(style.overline)ys.push(-Math.max(m.ascent,fragment.height*.8));
  if(style.strike)ys.push(-m.ascent*.35);
  const skew=Math.tan(style.oblique*Math.PI/180);
  return ys.map(offset=>({x1:fragment.x-offset*skew,x2:fragment.x+fragment.advanceWidth-offset*skew,y:fragment.baseline+offset,weight:Math.max(.001,fragment.height*.03)}));
 }
 const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
 function color(value,ink,options){
  if(options.forceInk||!value)return ink;
  if(options.color){const resolved=options.color(value);if(resolved)return resolved;}
  if(value.kind==='rgb')return'#'+value.value.toString(16).padStart(6,'0');
  if(value.value===7)return options.adaptiveInk||ink;
  if(value.value===0||value.value===256)return ink;
  return M.architecturalDxf.aci(value.value)||ink;
 }
 function markup(result,{point={x:0,y:0},rotation=0,ink='#111',...options}={}){
  if(!result?.rich)return'';
  const parts=[];
  for(const fragment of result.fragments){
   const fill=color(fragment.style.color,ink,options),skew=Math.tan(fragment.style.oblique*Math.PI/180),scale=fragment.height/100;
   if(!/^[\u00a0\u202f]+$/u.test(fragment.text))parts.push('<text x="0" y="0" xml:space="preserve" font-family="'+(result.font||font)+'" font-size="100" text-anchor="start" fill="'+esc(fill)+'" transform="translate('+fragment.x+' '+(fragment.baseline-result.verticalOffset)+') matrix('+fragment.style.width+' 0 '+(-skew)+' 1 0 0) scale('+scale+')">'+esc(fragment.text)+'</text>');
   for(const line of decorations(fragment))parts.push('<path d="M '+line.x1+' '+(line.y-result.verticalOffset)+' L '+line.x2+' '+(line.y-result.verticalOffset)+'" fill="none" stroke="'+esc(fill)+'" stroke-width="'+line.weight+'"/>');
  }
  for(const rule of result.rules||[])parts.push('<path data-mtext-stack-rule="1" d="M '+rule.x1+' '+(rule.y1-result.verticalOffset)+' L '+rule.x2+' '+(rule.y2-result.verticalOffset)+'" fill="none" stroke="'+esc(color(rule.color,ink,options))+'" stroke-width="'+rule.weight+'"/>');
  return'<g data-mtext-rich="1" transform="translate('+point.x+' '+(-point.y)+') rotate('+(-rotation)+')">'+parts.join('')+'</g>';
 }
 function draw(ctx,result,{ink='#111',...options}={}){
  if(!result?.rich)return false;
  for(const fragment of result.fragments){
   const fill=color(fragment.style.color,ink,options),skew=Math.tan(fragment.style.oblique*Math.PI/180),scale=fragment.height/100;
   ctx.save();
   try{ctx.translate(fragment.x,fragment.baseline-result.verticalOffset);ctx.transform(fragment.style.width,0,-skew,1,0,0);ctx.scale(scale,scale);ctx.fillStyle=fill;ctx.font='100px '+(result.font||font);ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(fragment.text,0,0);}finally{ctx.restore();}
   const lines=decorations(fragment);
   if(lines.length){ctx.save();try{ctx.strokeStyle=fill;ctx.setLineDash?.([]);for(const line of lines){ctx.lineWidth=line.weight;ctx.beginPath();ctx.moveTo(line.x1,line.y-result.verticalOffset);ctx.lineTo(line.x2,line.y-result.verticalOffset);ctx.stroke();}}finally{ctx.restore();}}
  }
  for(const line of result.rules||[]){ctx.save();try{ctx.strokeStyle=color(line.color,ink,options);ctx.setLineDash?.([]);ctx.lineWidth=line.weight;ctx.beginPath();ctx.moveTo(line.x1,line.y1-result.verticalOffset);ctx.lineTo(line.x2,line.y2-result.verticalOffset);ctx.stroke();}finally{ctx.restore();}}
  return true;
 }
 function options(object,ink,{paper=false,adaptiveInk=ink,forceInk=false}={}){
  const adaptive=paper?'#111':adaptiveInk,parent=context(object);
  const valid=value=>typeof value==='string'&&/^#[0-9a-f]{3,8}$/i.test(value)?value:null;
  return{forceInk,adaptiveInk:adaptive,color:value=>{
   if(value.kind==='rgb')return'#'+value.value.toString(16).padStart(6,'0');
   if(value.value===7)return adaptive;
   if(value.value===0)return parent?(parent.adaptiveColor?adaptive:valid(parent.color)||adaptive):ink;
   if(value.value===256){
    const owner=M.cadNativeColor?M.cadNativeColor.clear(object):{...object},layer=M.cadBlocks?.appearance({...owner,color:'BYLAYER'});
    return layer?.adaptiveColor?adaptive:valid(layer?.color)||ink;
   }
   return M.architecturalDxf.aci(value.value);
  }};
 }
 function spaceMarkup(text,height,measure){
  text=String(text);if(!text.includes('\u202f'))return esc(text);
  const regular=Number(measure(' ').width),narrow=Number(measure('\u202f').width),size=Number(height)*narrow/regular;
  if(!Number.isFinite(size)||size<=0||!Number.isFinite(regular)||regular<=0)throw Error('unsupported-narrow-space-metrics');
  return text.split('\u202f').map((part,i)=>(i?'<tspan data-cad-narrow-space="1" xml:space="preserve" font-size="'+size+'"> </tspan>':'')+esc(part)).join('');
 }
 function worldMarkup(object,result,ink='#111',settings={}){
  if(!result?.rich)return'';
  const text=object.affine?.original||object,m=object.affine?.matrix,body=markup(result,{point:text.point,rotation:text.rotation||0,ink,...options(object,ink,{paper:true,...settings})});
  return m?'<g transform="matrix('+m.a+' '+(-m.b)+' '+(-m.c)+' '+m.d+' '+m.tx+' '+(-m.ty)+')">'+body+'</g>':body;
 }
 M.cadMtextRichLayout=Object.freeze({font,profile,parse,layout,decorations,markup,draw,note,context,inherit,options,spaceMarkup,worldMarkup});
})();

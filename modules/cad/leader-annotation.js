/* Owned LEADER/MTEXT exchange. External text owners are never implicitly consumed. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},tag='PIENIPLAN_LEADER_TEXT',capability='cad.leader.annotation.v1',blockCapability='cad.leader.block-caption.v1',clone=v=>JSON.parse(JSON.stringify(v)),first=(r,c,d=null)=>r?.find(p=>p[0]===c)?.[1]??d;
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=1e12&&Math.abs(p.y)<=1e12;
 const mirrored=o=>Boolean(o.textOverrides?.backwards||o.textOverrides?.upsideDown);
 const rawValid=(r,type)=>Array.isArray(r)&&r.length<=500000&&first(r,0)===type&&r.every(p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&['string','number'].includes(typeof p[1])&&(typeof p[1]!=='number'||Number.isFinite(p[1])));
 function validate(o){if(o?.type!=='cadLeader'||!Array.isArray(o.points)||o.points.length<2||!o.points.every(point)||typeof o.text!=='string'||o.text.length>100000||o.text.includes('\0'))throw Error('invalid-leader-annotation');for(const k of ['height','width','lineSpacing'])if(o[k]!=null&&(!Number.isFinite(o[k])||o[k]<(k==='width'?0:Number.MIN_VALUE)))throw Error('invalid-leader-annotation-'+k);M.cadTextStyles?.validateOverrides(o);const p=o.dxf?.leaderAnnotation107;if(p!=null&&(![1,2].includes(p.version)||Object.keys(p).some(k=>!(p.version===2?['version','raw','unitFactor','glyphRaw','blockName']:['version','raw','unitFactor']).includes(k))||!Number.isFinite(p.unitFactor)||p.unitFactor<=0||!rawValid(p.raw,p.version===2?'INSERT':'MTEXT')||p.version===2&&(!rawValid(p.glyphRaw,'MTEXT')||typeof p.blockName!=='string'||!p.blockName||first(p.raw,2)!==p.blockName||!owner(p.glyphRaw))))throw Error('invalid-leader-annotation-profile');if(p){const r=o.dxf.raw,h=String(first(p.raw,5,'')).toUpperCase();if(first(r,0)!=='LEADER'||!h||String(first(r,340,'')).toUpperCase()!==h||owner(r)!==owner(p.raw)||owner(r)==null)throw Error('invalid-leader-annotation-profile-ownership');}return true;}
 const required=objects=>objects.some(o=>o.dxf?.leaderAnnotation107!=null);
 const blockRequired=objects=>objects.some(o=>o.dxf?.leaderAnnotation107?.version===2);
 const arrowCapability='cad.leader.arrow-visibility.v1';
 const arrowRequired=objects=>objects.some(o=>Object.hasOwn(o,'leaderArrow'));
 function rawArrowField(raw=[]){
  let depth=0,flag=-1,insert=raw.length;
  for(let i=0;i<raw.length;i++){
   const[c,v]=raw[i];
   if(c===102){if(String(v).startsWith('{'))depth++;else if(v==='}'&&depth)depth--;continue;}
   if(depth)continue;
   if(c===1001){insert=Math.min(insert,i);break;}
   if(c===3||c===72||c===10)insert=Math.min(insert,c===3?i+1:i);
   if(c===71){flag=i;break;}
  }
  return {flag,insert};
 }
 function rawArrowVisible(o){
  const raw=o.dxf?.raw||[],{flag}=rawArrowField(raw);
  const value=flag===-1?1:Number(raw[flag][1]);
  if(![0,1].includes(value))throw Error('unsupported-leader-arrowhead-flag');
  return value===1;
 }
 function arrowVisible(o){return typeof o.leaderArrow==='boolean'?o.leaderArrow:rawArrowVisible(o);}
 function arrowEditable(o){return captionEditable(o)&&!o.affine&&!o.approximation&&!o.planRole&&!o.floorId&&(!o.dxf?.raw||first(o.dxf.raw,0)==='LEADER');}
 function validateArrow(o){
  if(typeof o.leaderArrow!=='boolean')throw Error('invalid-leader-arrow');
  if(!arrowEditable(o))throw Error('leader-arrow-unsupported-geometry');
  return o.leaderArrow;
 }
 function withArrow(o,visible){
  if(typeof visible!=='boolean')throw Error('invalid-leader-arrow');
  if(!arrowEditable(o))throw Error('leader-arrow-unsupported-geometry');
  const baseline=rawArrowVisible(o);
  if(visible!==baseline)return o.leaderArrow===visible?o:{...o,leaderArrow:visible};
  if(!Object.hasOwn(o,'leaderArrow'))return o;
  const next={...o};delete next.leaderArrow;return next;
 }
 function writeRawArrow(raw,visible){
  const {flag,insert}=rawArrowField(raw),pair=[71,visible?1:0];
  if(flag===-1)raw.splice(insert,0,pair);
  else raw[flag]=pair;
 }
 function captionEditable(object){return object?.type==='cadLeader'&&(!first(object.dxf?.raw,340)||object.dxf?.leaderAnnotation107!=null);}
 function lineSpacing(object) {
  const value = object.lineSpacing ?? 1.2;
  if (!Number.isFinite(value) || value <= 0) throw Error('invalid-leader-annotation-lineSpacing');
  return value;
 }
 function nativeLineSpacing(object) {
  const factor = lineSpacing(object) * 3 / 5;
  if (factor < .25 || factor > 4) throw Error('unsupported-leader-line-spacing');
  return factor;
 }
 function owner(r){let depth=0;for(const[c,v]of r||[]){if(c===102)depth+=String(v).startsWith('{')?1:v==='}'?-1:0;if(c===330&&!depth)return String(v).toUpperCase();}return null;}
 // Native scalar witnesses are exact; XDATA and extension/reactor brackets are
 // deliberately separate preservation domains, not text interpretation input.
 function witness(raw){const out=[];let depth=0;for(const[c,v]of raw){if(c===102){depth+=String(v).startsWith('{')?1:v==='}'?-1:0;continue;}if(depth||c>=1000||c===999)continue;out.push([c,[0,1,2,3,5,6,7,8,100,105,330,340].includes(c)?String(v):Number(v)]);}return out;}
 function textObject(o,id=o.id+'/owned-leader-text',{native=false,local=false}={}){validate(o);const profile=o.dxf?.leaderAnnotation107,q={id,type:'cadText',cadLayer:o.cadLayer||'0',point:local?{x:0,y:0}:{...o.points.at(-1)},text:o.text,height:o.height??140,width:o.width||1200,lineSpacing:lineSpacing(o),mtext:true,alignment:'left',verticalAlignment:0,rotation:0,textStyle:o.textStyle||'Standard',source:'PieniPlan',__leaderCaption107:true};for(const k of ['color','colorIndex','colorSource100','adaptiveColor','linetype','lineweight','linetypeScale','transparency98'])if(o[k]!=null)q[k]=clone(o[k]);if(Object.hasOwn(o,'textOverrides'))q.textOverrides=clone(o.textOverrides);if(native&&q.textOverrides){delete q.textOverrides.backwards;delete q.textOverrides.upsideDown;}if(profile)q.dxf={raw:clone(profile.version===2?profile.glyphRaw:profile.raw),ownerId:profile.version===2||o.dxf.ownerId&&o.dxf.ownerId!==o.id?'__original-leader-annotation':id};return q;}
 function data(o,leader,annotation,f,block=null){validate(o);const payload={version:block?2:1,unitFactor:f,text:o.text,height:o.height??140,width:o.width??0,lineSpacing:o.lineSpacing??1.2,textStyle:o.textStyle||'Standard',...(Object.hasOwn(o,'textOverrides')?{textOverrides:clone(o.textOverrides)}:{}),leaderWitness:witness(leader),annotationWitness:witness(annotation),...(block?{blockName:block.name,glyphWitness:witness(block.glyph)}:{})},text=JSON.stringify(payload);if(text.length>500000)throw Error('leader-annotation-metadata-budget');return[[1001,tag],...M.cadPolylineFit.chunks(text).map(s=>[1000,s])];}
 function payload(raw,external){const marks=raw.filter(p=>p[0]===1001&&p[1]===tag);if(marks.length>1||marks.length&&external)return null;let text=external||'';if(marks.length){const i=raw.findIndex(p=>p===marks[0]);for(let n=i+1;n<raw.length&&raw[n][0]===1000;n++)text+=raw[n][1];}if(!text||text.length>500000)return null;try{return JSON.parse(text);}catch{return null;}}
 function nativeText(text){return text.replace(/\\/g,'\\\\').replace(/[{}]/g,v=>'\\'+v).replace(/\^/g,'^ ').replace(/%/g,'{%}').replace(/\r?\n/g,'\\P');}
 function captionMatches(q,raw){const text=raw.filter(p=>p[0]===1||p[0]===3).map(p=>String(p[1])).join(''),literal=nativeText(q.text);if(!q.textOverrides)return text===literal;const wrapper=text.match(/^\{\\W([0-9.e+-]+);\\Q([0-9.e+-]+);([\s\S]*)\}$/);return Boolean(wrapper&&wrapper[3]===literal&&!q.textOverrides.backwards&&!q.textOverrides.upsideDown&&(q.textOverrides.widthFactor==null||Number(wrapper[1])===q.textOverrides.widthFactor)&&(q.textOverrides.oblique==null||Number(wrapper[2])===q.textOverrides.oblique));}
 function scene(o){const ps=o.points||[],out=ps.slice(1).map((p,i)=>({id:o.id+'/leader-line-'+i,type:'cadLine',cadLayer:o.cadLayer||'0',a:{...ps[i]},b:{...p}}));if(o.closed&&ps.length>2)out.push({id:o.id+'/leader-close',type:'cadLine',cadLayer:o.cadLayer||'0',a:{...ps.at(-1)},b:{...ps[0]}});if(ps.length&&String(o.text||'').trim()){const label={...o,id:o.id+'/leader-label',type:'cadText',__leaderCaption107:true,point:{...ps.at(-1)},rotation:0,width:Math.max(0,Number(o.width)||1200),height:Math.max(1,Number(o.height)||140),lineSpacing:lineSpacing(o)};for(const key of ['points','segments','closed'])delete label[key];out.push(label);}return out;}
 function reconnect(scope,{factor,metadata=()=>null,signature,warn=()=>{},blocks=[]}){const handles=new Map(),refs=new Map(),used=new Set();for(const o of scope){const raw=o.dxf?.raw||o.rawGroups||[],h=first(raw,5);if(h){const key=String(h).toUpperCase();handles.set(key,handles.has(key)?null:o);}for(const[c,v]of raw)if(c>=340&&c<=369||c===1005){const h=String(v).toUpperCase();refs.set(h,(refs.get(h)||0)+1);}}
  for(const o of scope){const r=o.dxf?.raw;if(o.type!=='cadLeader'||!r)continue;const external=metadata(o),has=r.some(p=>p[0]===1001&&p[1]===tag)||external;if(!has)continue;const q=payload(r,external),h=String(first(r,340,'')).toUpperCase(),child=handles.get(h),a=child?.dxf?.raw;
   const block=q?.version===2,keys=['version','unitFactor','text','height','width','lineSpacing','textStyle','textOverrides','leaderWitness','annotationWitness',...(block?['blockName','glyphWitness']:[])],ok=q&&[1,2].includes(q.version)&&q.unitFactor===factor&&[keys.length-1,keys.length].includes(Object.keys(q).length)&&Object.keys(q).every(k=>keys.includes(k))&&(block?child?.type==='cadInsert'&&first(a,0)==='INSERT':child?.type==='cadText'&&child.mtext&&first(a,0)==='MTEXT')&&refs.get(h)===1&&!used.has(child.id)&&handles.get(String(first(r,5,'')).toUpperCase())===o&&owner(r)===owner(a)&&owner(r)!=null&&Number(first(r,73))===(block?2:0)&&Number(first(r,72,0))===0&&Number(first(r,75,0))===0&&JSON.stringify(q.leaderWitness)===JSON.stringify(witness(r))&&JSON.stringify(q.annotationWitness)===JSON.stringify(witness(a));
   let glyph=a,frame=true;if(ok&&block){const candidates=blocks.filter(b=>b.name===q.blockName),b=candidates[0];glyph=b?.rawRecords?.[0];const m=child.matrix,p=o.points.at(-1),close=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<=1e-8*Math.max(1,Math.abs(y));frame=candidates.length===1&&b.rawRecords.length===1&&b.base.x===0&&b.base.y===0&&first(glyph,0)==='MTEXT'&&owner(glyph)===owner(b.rawHeader)&&owner(glyph)!=null&&child.blockName===q.blockName&&mirrored(q)&&close(m.a,q.textOverrides.backwards?-1:1)&&close(m.b,0)&&close(m.c,0)&&close(m.d,q.textOverrides.upsideDown?-1:1)&&close(m.tx,p.x)&&close(m.ty,p.y)&&Number(first(glyph,10))===0&&Number(first(glyph,20))===0&&Number(first(glyph,30,0))===0&&JSON.stringify(q.glyphWitness)===JSON.stringify(witness(glyph));}
   const plain=block?{...q,textOverrides:q.textOverrides?{...q.textOverrides,backwards:false,upsideDown:false}:q.textOverrides}:q,height=Number(first(glyph,40))*factor,width=Number(first(glyph,41))*factor,spacingFactor=(q?.lineSpacing??1.2)*3/5,consistent=ok&&frame&&Number.isFinite(spacingFactor)&&spacingFactor>=.25&&spacingFactor<=4&&Number(first(glyph,73))===2&&Math.abs(Number(first(glyph,44))-spacingFactor)<=1e-12&&typeof q.text==='string'&&captionMatches(plain,glyph)&&Math.abs(height-q.height)<=1e-8*Math.max(1,height)&&Math.abs(width-(q.width||1200))<=1e-8*Math.max(1,width)&&String(first(glyph,7,'Standard'))===q.textStyle;
   if(!consistent){warn('Owned leader annotation was not recombined: stale, ambiguous or unsupported native witnesses.');continue;}
   const next={...o,text:q.text,height:q.height,width:q.width,lineSpacing:q.lineSpacing,textStyle:q.textStyle,...(Object.hasOwn(q,'textOverrides')?{textOverrides:clone(q.textOverrides)}:{}),dxf:{...o.dxf,leaderAnnotation107:{version:block?2:1,raw:clone(a),unitFactor:factor,...(block?{blockName:q.blockName,glyphRaw:clone(glyph)}:{})}}};try{validate(next);}catch{warn('Invalid owned leader annotation payload retained as separate native owners.');continue;}
   Object.assign(o,next);o.dxf.signature=signature(o);used.add(child.id);
  }
  for(let i=scope.length-1;i>=0;i--)if(used.has(scope[i].id))scope.splice(i,1);
 }
 M.cadLeaderAnnotation=Object.freeze({tag,capability,blockCapability,arrowCapability,required,blockRequired,arrowRequired,mirrored,arrowVisible,arrowEditable,validateArrow,withArrow,writeRawArrow,captionEditable,lineSpacing,nativeLineSpacing,validate,owner,witness,textObject,nativeText,data,reconnect,scene});
})();

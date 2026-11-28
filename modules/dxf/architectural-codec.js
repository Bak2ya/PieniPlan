/* Native 2D DXF interchange. Specification-derived; no third-party runtime dependency.
 * Unsupported records are retained read-only, with explicit diagnostics. Import is pure. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=v=>JSON.parse(JSON.stringify(v)),finite=Number.isFinite,rad=v=>v*Math.PI/180;
 const first=(pairs,c,d=null)=>pairs.find(p=>p[0]===c)?.[1]??d,num=(p,c,d=0)=>Number(first(p,c,d)),point=(p,c=10,f=1)=>({x:num(p,c)*f,y:num(p,c+10)*f}),all=(p,c)=>p.filter(q=>q[0]===c).map(q=>q[1]);
 function pairs(text){if(text.startsWith('AutoCAD Binary DXF'))throw Error('binary-dxf-not-supported');const lines=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);while(lines.length&&!lines.at(-1).trim())lines.pop();if(lines.length%2)throw Error('invalid-dxf-pair-count');const out=[];for(let i=0;i<lines.length;i+=2){const c=Number(lines[i].trim());if(!Number.isInteger(c)||c<0||c>1071)throw Error('invalid-dxf-group-code');out.push([c,lines[i+1]]);}return out;}
 function sections(data){const out=[];for(let i=0;i<data.length;i++)if(data[i][0]===0&&data[i][1].trim()==='SECTION'){if(data[i+1]?.[0]!==2)throw Error('invalid-dxf-section');const name=data[++i][1].trim(),body=[];while(++i<data.length&&!(data[i][0]===0&&data[i][1].trim()==='ENDSEC'))body.push(data[i]);if(i===data.length)throw Error('unterminated-dxf-section');out.push({name,pairs:body});}return out;}
 function records(data){const out=[];let current=null;for(const p of data){if(p[0]===0){current=[];out.push(current);}if(current)current.push(p);}const grouped=[];for(let i=0;i<out.length;i++){const r=out[i],type=first(r,0);if(type==='POLYLINE'){const q=r.slice();while(i+1<out.length&&['VERTEX','SEQEND'].includes(first(out[i+1],0))){const next=out[++i];q.push(...next);if(first(next,0)==='SEQEND')break;}grouped.push(q);}else if(type==='INSERT'&&num(nativeEntityFields(r),66)===1){const q=r.slice();while(i+1<out.length&&['ATTRIB','SEQEND'].includes(first(out[i+1],0))){const next=out[++i];q.push(...next);if(first(next,0)==='SEQEND')break;}grouped.push(q);}else grouped.push(r);}return grouped;}
 function decode(buffer){const bytes=new Uint8Array(buffer),ascii=new TextDecoder('windows-1252').decode(bytes),ver=ascii.match(/\$ACADVER\s*\n\s*1\s*\n\s*(AC\d+)/)?.[1]||'AC1009',cp=ascii.match(/\$DWGCODEPAGE\s*\n\s*3\s*\n\s*([^\r\n]+)/)?.[1]?.trim(),encoding=Number(ver.slice(2))>=1021?'utf-8':/949|KOREAN/i.test(cp||'')?'euc-kr':/932/i.test(cp||'')?'shift_jis':/936/i.test(cp||'')?'gbk':/950/i.test(cp||'')?'big5':'windows-1252';return new TextDecoder(encoding).decode(bytes);}
 function textValue(value,mtext=false){if(mtext)try{return root.cadTextStyles.mtextContentTokens(String(value||'')).map(token=>token.text).join('');}catch{}let s=String(value||'').replace(/\\U\+([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/%%d/gi,'°').replace(/%%p/gi,'±').replace(/%%c/gi,'Ø');if(mtext)s=s.replace(/\\\\/g,'\uE000').replace(/\\\{/g,'\uE001').replace(/\\\}/g,'\uE002').replace(/\\P/g,'\n').replace(/\\~/g,' ').replace(/\\[ACFHQTWacfhqtw][^;]*;/g,'').replace(/\\S([^;]+);/g,(_,v)=>v.replace(/[\^#]/g,'/')).replace(/[{}]/g,'').replace(/\\[LlOoKk]/g,'').replace(/\uE000/g,'\\').replace(/\uE001/g,'{').replace(/\uE002/g,'}');return s;}
 function aci(index){const base=['#000000','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','#111111','#808080','#c0c0c0'];if(index<10)return base[Math.abs(index)]||'#111111';if(index>=250){const v=[51,80,105,130,190,255][Math.min(5,index-250)];return'#'+v.toString(16).padStart(2,'0').repeat(3);}const h=Math.floor((index-10)/10)*15/60,v=[1,1,.65,.65,.5,.5,.3,.3,.15,.15][(index-10)%10],s=index%2?.5:1,k=n=>(n+h*2)%12,f=n=>v-v*s*Math.max(0,Math.min(k(n)-3,9-k(n),1)),rgb=[f(0),f(8),f(4)];return'#'+rgb.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
 function properties(r){const color=num(r,62,256),trueColor=first(r,420),weight=num(r,370,-1);return{...root.cadTransparency?.fromEntity(r),...(first(r,48)!=null&&num(r,48)>0?{linetypeScale:num(r,48)}:{}),cadLayer:first(r,8,'0'),colorIndex:color,color:trueColor!=null?'#'+Number(trueColor).toString(16).padStart(6,'0'):color===0?'BYBLOCK':Math.abs(color)===256?'BYLAYER':aci(Math.abs(color)),linetype:first(r,6,'BYLAYER'),lineweight:weight===-3?'DEFAULT':weight===-2?'BYBLOCK':weight<0?'BYLAYER':weight/100};}
 function signature(o){const q={...o};delete q.id;delete q.dxf;delete q.blockOwnerId;delete q.selected;delete q.array104;delete q.paperTextHeight120;delete q.paperDimensionScale120;delete q.paperVisibilityScales120;return JSON.stringify(q);}
 const visibilityCache=new WeakMap();
 function visibilityPair(record){
  if(!Array.isArray(record)||!record.length)return null;
  const cached=visibilityCache.get(record);
  if(cached!==undefined)return cached;
  let depth=0,subclass=false,common=false,pair=null,count=0;
  for(let i=0;i<record.length;i++){
   const [code,value]=record[i];
   if((i&&code===0)||(!depth&&code>=1000))break;
   if(code===102){if(String(value).startsWith('{'))depth++;else if(value==='}'&&depth)depth--;continue;}
   if(depth)continue;
   if(code===100){
    if(common)break;
    subclass=true;
    if(value==='AcDbEntity'){common=true;pair=null;count=0;}
   }else if(code===60&&(!subclass||common)){
    count++;
    if(/^[01]$/.test(String(value).trim()))pair=record[i];
   }
  }
  // A subclass-free R12 record uses top-level common fields.
  const result=count===1&&(!subclass||common)?pair:null;
  visibilityCache.set(record,result);
  return result;
 }
 function isInvisible(o){
  if(o?.dxfInvisible!=null)return Boolean(o.dxfInvisible);
  return Number(visibilityPair(o?.dxf?.raw||o?.rawGroups)?.[1])===1;
 }
 function* fieldsOutsideAppData(record){
  let depth=0;
  for(const pair of record){const [code,value]=pair;
   if(code===102){if(String(value).startsWith('{'))depth++;else if(value==='}'&&depth)depth--;continue;}
   if(!depth)yield pair;
  }
 }
 function nativeEntityFields(record){
  const result=[];
  for(const pair of fieldsOutsideAppData(record)){
   if(pair[0]>=1000)break;
   result.push(pair);
  }
  return result;
 }
 function nativeEntityHeader(record){
  const next=record.findIndex(([code],i)=>i>0&&code===0);
  return nativeEntityFields(next<0?record:record.slice(0,next));
 }
 function insertBlockName(record){
  if(!record?.length||record[0][0]!==0||record[0][1]!=='INSERT')return null;
  return String(first(nativeEntityHeader(record),2,'')).trim()||null;
 }
 function dimensionPictureName(record){
  const [code,type]=record?.[0]||[];
  if(code!==0||!['DIMENSION','ARC_DIMENSION','LARGE_RADIAL_DIMENSION'].includes(type))return null;
  return String(first(nativeEntityHeader(record),2,'')).trim()||null;
 }
 function planarAttributeEntity(fields){
  return num(fields,67)===0&&num(fields,210)===0&&num(fields,220)===0&&num(fields,230,1)===1&&num(fields,30)===0;
 }
 function embeddedAttributeLabel(fields,embedded,f){
  const content=embedded.filter(([code])=>code===1);
  const attachment=num(embedded,71,1),width=num(embedded,41)*f,height=num(embedded,40)*f;
  const insertion=point(embedded,10,f),direction=first(embedded,11)!=null;
  const rotationIndex=embedded.findLastIndex(([code])=>code===50);
  const directionIndex=embedded.findLastIndex(([code])=>code===11);
  const rotation=direction&&directionIndex>rotationIndex?
   Math.atan2(num(embedded,21),num(embedded,11))/rad(1):Number(embedded[rotationIndex]?.[1]??0);
  if(content.length!==1||![1,2,3,4,5,6,7,8,9].includes(attachment)||
    ![1,5].includes(num(embedded,72,1))||!planarAttributeEntity(embedded)||
    first(embedded,10)==null||first(embedded,20)==null||
    direction&&num(embedded,31)!==0||
    ![insertion.x,insertion.y,width,height,rotation].every(finite)||height<=0||width<0)return null;
  const native=[...all(embedded,3),content[0][1]].join(''),text=textValue(native,true);
  let lineSpacing;
  try{lineSpacing=root.cadTextStyles.exactLineSpacingFromDxf(embedded);}catch{return null;}
  const label={type:'cadText',...properties(fields),point:insertion,text,height,rotation,
   alignment:['left','center','right'][(attachment-1)%3],verticalAlignment:Math.floor((attachment-1)/3),
   textStyle:first(embedded,7,'Standard'),mtext:true,width,...(lineSpacing!=null?{lineSpacing}:{})};
  // Reuse the native MTEXT layout with the embedded object's own scoped groups.
  return {...label,dxf:{raw:[[0,'MTEXT'],...embedded],signature:signature(label)}};
 }
 function blockAttribute(record,f,definition=false){
  const fields=nativeEntityFields(record),embedded=fields.findIndex(p=>p[0]===101&&p[1]==='Embedded Object');
  const main=embedded<0?fields:fields.slice(0,embedded);
  const tag=String(first(main,2,'')).trim().toUpperCase();
  if(!tag)return null;
  const kind=definition?'AcDbAttributeDefinition':'AcDbAttribute';
  const subgroup=main.findIndex(p=>p[0]===100&&p[1]===kind);
  const end=main.findIndex((p,i)=>i>subgroup&&p[0]===100);
  const attributes=subgroup>=0?main.slice(subgroup+1,end<0?undefined:end):main;
  const flags=num(attributes,70),vertical=num(attributes,74),display={tag,constant:Boolean(flags&2),label:null};
  if(!planarAttributeEntity(main)||flags&1||Number(visibilityPair(record)?.[1])===1||definition&&!display.constant)return display;
  const textStart=main.findIndex(p=>p[0]===100&&p[1]==='AcDbText');
  const textFields=textStart>=0?main.slice(textStart+1,subgroup>=0?subgroup:undefined):main;
  if(embedded>=0){
   const body=fields.slice(embedded+1);
   if(subgroup<0||!(num(attributes,71)&(definition?4:2))||body.some(([code])=>code===100||code===101))return display;
   const label=embeddedAttributeLabel(main,body,f);
   if(!label)return display;
   if(label.text)display.label=label;
   if(!definition&&!display.constant&&textStart>=0&&!main.some(([code,value])=>code===100&&value==='AcDbXrecord')){
    const fallback=textFields.filter(([code])=>code===1),content=body.filter(([code])=>code===3||code===1);
    if(fallback.length===1&&content.at(-1)?.[0]===1&&!fallback[0][1].includes('%<')){
     const native=content.map(([,part])=>part).join('');
     try{
      if(root.cadTextStyles.mtextContentTokens(native).map(token=>token.text).join('')===label.text)
       display.editor={pair:fallback[0],text:label.text,layer:label.cadLayer,embedded:{native,content}};
     }catch{/* Unknown content remains visible and is kept in native storage. */}
    }
   }
   return display;
  }
  if(main.some(p=>p[0]===100&&['AcDbXrecord','AcDbMText'].includes(p[1]))||num(attributes,71)&6&&subgroup>=0)return display;
  const alignment=num(textFields,72);
  if(![0,1,2,3,4,5].includes(alignment)||![0,1,2,3].includes(vertical))return display;
  const fit=alignment===3||alignment===5,anchor=!fit&&(alignment||vertical)?11:10;
  if(fit&&(vertical||first(textFields,11)==null||first(textFields,21)==null||num(textFields,31)!==0))return display;
  if(first(textFields,anchor)==null||first(textFields,anchor+10)==null||num(textFields,anchor+20)!==0)return display;
  const value=textFields.filter(([code])=>code===1),native=value[0]?.[1]??'',text=textValue(native);
  const insertion=point(textFields,anchor,f),height=num(textFields,40)*f;
  let fitSpan,rotation=num(textFields,50);
  if(fit){
   const end=point(textFields,11,f),x=end.x-insertion.x,y=end.y-insertion.y,span=Math.hypot(x,y);
   if(!finite(span)||span<=0)return display;
   fitSpan={span,uniform:alignment===3,end};
   rotation=Math.atan2(y,x)/rad(1);
  }
  if(![insertion.x,insertion.y,height,rotation].every(finite)||height<=0)return display;
  const mirror=num(textFields,71),textOverrides={};
  if(first(textFields,41)!=null)textOverrides.widthFactor=num(textFields,41);
  if(first(textFields,51)!=null)textOverrides.oblique=num(textFields,51);
  if(mirror&2)textOverrides.backwards=true;
  if(mirror&4)textOverrides.upsideDown=true;
  if(Object.keys(textOverrides).length){try{root.cadTextStyles.validateOverrides({textOverrides});}catch{return display;}}
  const displayProps=properties(main);
  if(text)display.label={type:'cadText',...displayProps,point:insertion,text,height,rotation,
    alignment:alignment===4?'center':fit?'left':['left','center','right'][alignment],verticalAlignment:alignment===4?2:vertical,
    textStyle:first(textFields,7,'Standard'),...(fitSpan?{fitSpan}:{}),
    ...(Object.keys(textOverrides).length?{textOverrides}:{})};
  if(!definition&&!display.constant&&value.length===1&&!native.includes('%<'))
   display.editor={pair:value[0],text,layer:displayProps.cadLayer};
  return display;
 }
 function insertAttributes(record,body,f){
  if(body<0)return null;
  const children=records(record.slice(body));
  if(children.length<2||first(children.at(-1),0)!=='SEQEND'||children.slice(0,-1).some(r=>first(r,0)!=='ATTRIB'))return null;
  return children.slice(0,-1).map(r=>blockAttribute(r,f)).filter(Boolean);
 }
 function attributedInsert(record,f){
  const body=record.findIndex(([code],i)=>i>0&&code===0);
  if(body<0)return null;
  const head=nativeEntityFields(record.slice(0,body)),blockName=String(first(head,2,'')).trim();
  if(!blockName||num(head,66)!==1||num(head,70,1)!==1||num(head,71,1)!==1||!planarAttributeEntity(head))return null;
  const matrix=root.cadBlocks.matrix(point(head,10,f),num(head,50),num(head,41,1),num(head,42,1));
  if(!root.cadBlocks.matrixValid(matrix))return null;
  const attributes=insertAttributes(record,body,f);
  return attributes?{blockName,matrix,attributes}:null;
 }
 function arrayInsert(record,f){
  const body=record.findIndex(([code],i)=>i>0&&code===0);
  const head=nativeEntityFields(body<0?record:record.slice(0,body));
  const blockName=String(first(head,2,'')).trim(),flag=num(head,66);
  const columns=num(head,70,1),rows=num(head,71,1),rotation=num(head,50);
  if(!blockName||!planarAttributeEntity(head)||![0,1].includes(flag)||
   ![columns,rows].every(n=>Number.isInteger(n)&&n>=1&&n<=32767)||columns*rows===1)return null;
  const widths=[num(head,44)*f,num(head,45)*f];
  if(!widths.every(Number.isFinite))return null;
  const [columnWidth,rowHeight]=widths,columnCount=columnWidth===0?1:columns,rowCount=rowHeight===0?1:rows;
  if(columnCount*rowCount>100000||!Number.isFinite((columnCount-1)*Math.abs(columnWidth)+(rowCount-1)*Math.abs(rowHeight)))return null;
  const matrix=root.cadBlocks.matrix(point(head,10,f),rotation,num(head,41,1),num(head,42,1));
  if(!root.cadBlocks.matrixValid(matrix))return null;
  const attributes=flag?insertAttributes(record,body,f):body<0?[]:null;
  if(!attributes)return null;
  const cos=Math.cos(rad(rotation)),sin=Math.sin(rad(rotation));
  const column={x:columnWidth*cos,y:columnWidth*sin},row={x:-rowHeight*sin,y:rowHeight*cos};
  for(const x of [0,columnCount-1])for(const y of [0,rowCount-1]){
   if(!finite(matrix.tx+x*column.x+y*row.x)||!finite(matrix.ty+x*column.y+y*row.y))return null;
  }
  return {blockName,matrix,attributes,hasAttributes:flag===1,grid:{columns:columnCount,rows:rowCount,column,row}};
 }
 const flatArrayGroups=new Set([0,2,5,6,8,10,20,30,41,42,43,44,45,48,50,60,62,66,67,70,71,100,210,220,230,330,370,410,420,430,440]);
 function canFlattenArray(raw,array){
  return Boolean(array?.grid&&!array.hasAttributes&&raw.every(([code])=>flatArrayGroups.has(code))&&
   all(raw,5).length===1&&all(raw,330).length===1&&all(raw,100).length===2&&first(raw,100)==='AcDbEntity'&&
   ['AcDbBlockReference','AcDbMInsertBlock'].includes(all(raw,100)[1]));
 }
 function* arrayOffsets(grid){
  for(let row=0;row<grid.rows;row++)for(let column=0;column<grid.columns;column++)yield {
   x:row*grid.row.x+column*grid.column.x,y:row*grid.row.y+column*grid.column.y
  };
 }
 function blockRecordTable(archive){
  const section=archive?.sections?.find(s=>s.name==='TABLES'),pairs=section?.pairs||[];
  const start=pairs.findIndex(([code,value],i)=>code===0&&value==='TABLE'&&
   pairs[i+1]?.[0]===2&&pairs[i+1][1]==='BLOCK_RECORD');
  if(start<0)return null;
  const end=pairs.findIndex(([code,value],i)=>i>start&&code===0&&value==='ENDTAB');
  if(end<0)return null;
  const [header=[],...body]=records(pairs.slice(start,end));
  const owner=recordHandle(header);
  return /^[1-9A-F][0-9A-F]*$/.test(owner)?{section,pairs,end,body,owner}:null;
 }
 function applyAddedBlockRecords(archive,additions,inverse){
  const table=blockRecordTable(archive);
  if(!table)throw Error('missing-native-block-table');
  const {section,pairs,end,body,owner}=table;
  const name=record=>String(first(record,2)).toUpperCase();
  const select=new Map(additions.map(r=>[name(r),r]));
  if(select.size!==additions.length)throw Error('duplicate-native-block-record');
  const keys=new Set(additions.map(recordHandle));
  const existing=body.filter(r=>select.has(name(r))||keys.has(recordHandle(r)));
  if(additions.some(r=>first(r,0)!=='BLOCK_RECORD'||objectOwner(r)!==owner)||
   (inverse?existing.length!==additions.length||existing.some(r=>JSON.stringify(r)!==JSON.stringify(select.get(name(r)))):
    existing.length!==0))throw Error('stale-native-block-record');
  const removed=inverse?new Set(existing.flat()):null;
  const next=inverse?pairs.filter(p=>!removed.has(p)):pairs.slice(0,end).concat(additions.flat(),pairs.slice(end));
  return {...archive,sections:archive.sections.map(s=>s===section?{...s,pairs:next}:s)};
 }
 function attributeCarrierShared(instance,definition,{objects,definitions,archive}){
  const key=definition.name.toUpperCase(),table=blockRecordTable(archive);
  const symbol=table?.body.find(r=>String(first(r,2)).toUpperCase()===key);
  const symbolHandle=recordHandle(symbol||[]);
  if(!symbolHandle&&recordHandle(definition.dxfHeader))return true;
  const handles=new Set([symbolHandle,recordHandle(definition.dxfHeader),recordHandle(definition.dxfEnd||[]),
   ...definition.objects.flatMap(o=>all(o.rawGroups||[],5).map(nativeHandle))].filter(Boolean));
  const referenced=raw=>(raw||[]).some(([code,value])=>
   ((code===2||code===3)&&String(value).trim().toUpperCase()===key)||
   (handlePointer(code)&&handles.has(nativeHandle(value))));
  const instanceUses=o=>o.blockName?.toUpperCase()===key||referenced(o.rawGroups||o.dxf?.raw);
  if(objects.some(o=>o!==instance&&instanceUses(o))||
   definitions.some(d=>d!==definition&&d.objects.some(o=>o!==instance&&instanceUses(o)))||
   archive.preservedBlocks?.some(d=>d.rawRecords.some(referenced)))return true;
  return archive.sections.some(section=>section.name==='TABLES'?
   records(section.pairs).some(record=>symbolHandle&&first(record,0)==='BLOCK_RECORD'&&recordHandle(record)===symbolHandle?
    record.some(([code])=>code===102||code===340||code===360):referenced(record)):referenced(section.pairs));
 }
 function attributedInsertLifter({objects,definitions,archive,preview=false,keepAffine=false,factorShear=false}){
  const table=archive?.sections?.find(s=>s.name==='TABLES');
  const model=records(table?.pairs||[]).filter(r=>first(r,0)==='BLOCK_RECORD'&&
   String(first(r,2)).toUpperCase()==='*MODEL_SPACE');
  const modelOwner=model.length===1?recordHandle(model[0]):'';
  let occupied=null,next=1n;
  function fresh(){
   if(!occupied){
    occupied=new Set();
    const scan=raw=>{
     for(const [group,value] of raw||[]){
      if(group!==5&&group!==105&&!handlePointer(group))continue;
      const key=nativeHandle(value);
      occupied.add(key);
      if((group===5||group===105)&&/^[0-9A-F]{1,16}$/.test(key)){
       const number=BigInt('0x'+key);
       if(number>=next)next=number+1n;
      }
     }
    };
    for(const s of archive.sections)scan(s.pairs);
    for(const d of [...definitions,...archive.preservedBlocks||[]]){
     scan(d.dxfHeader||d.rawHeader);scan(d.dxfEnd||d.rawEnd);
     for(const r of d.rawRecords||[])scan(r);
    }
    for(const o of [...objects,...definitions.flatMap(d=>d.objects)]){
     scan(o.rawGroups||o.dxf?.raw);scan(o.dxf?.leaderAnnotation107?.raw);scan(o.dxf?.leaderAnnotation107?.glyphRaw);
    }
   }
   let handle;
   do{
    if(next>=BigInt(Number.MAX_SAFE_INTEGER))throw Error('block-content-readonly');
    handle=(next++).toString(16).toUpperCase();
   }while(occupied.has(handle));
   occupied.add(handle);return handle;
  }
  const generated=[],blockRecords=[];
  let names=null,sequence=0;
  function carrierName(){
   names??=new Set([...definitions,...(archive?.preservedBlocks||[])].map(d=>d.name.toUpperCase())
    .concat((blockRecordTable(archive)?.body||[]).map(r=>String(first(r,2)).toUpperCase())));
   let name;
   do{name='*U'+(++sequence);}while(names.has(name));
   names.add(name);
   return name;
  }
  const anonymous=definition=>/^\*U\d+$/i.test(definition.name)&&definition.objects.length===1&&
   num(definition.dxfHeader||[],70)===1;
  function wrap(member,factors,appearance,invisible){
   const name=carrierName();
   const nested={...member,id:name+'/insert',matrix:factors.inner};
   if(member.dxf)nested.dxf={...member.dxf,ownerId:member.dxf.ownerId||member.id};
   generated.push({name,base:{x:0,y:0},dxfHeader:[[70,'1']],objects:[nested]});
   return {type:'cadInsert',blockName:name,matrix:factors.outer,...appearance,...(invisible?{dxfInvisible:true}:{})};
  }
  function wrapInsert(member,combined,appearance,invisible,definition){
   if(anonymous(definition)||member.dxf?.raw?.some(([code,value])=>
    code===102||code>=1011&&code<=1042||handlePointer(code)&&code!==330&&nativeHandle(value)!=='0'))
    throw Error('sheared-insert-cannot-export');
   return wrap(member,root.cadBlocks.factorNativeInsert(combined),appearance,invisible);
  }
  function lift(object,frame,appearance,invisible,container=null,placement=null){
   const fail=()=>{throw Error('block-content-readonly');};
   const raw=object.rawGroups,factor=archive?.unitFactor;
   if(!/^[1-9A-F][0-9A-F]*$/.test(modelOwner)||!finite(factor)||factor<=0)fail();
   const array=arrayInsert(raw,factor);
   const input=array??attributedInsert(raw,factor);
   if(!input)fail();
   const determinant=frame.a*frame.d-frame.b*frame.c;
   const mirrorGrid=placement?.mirror&&!placement.wrap;
   if(placement?.mirror&&raw.some(([code])=>code>=1011&&code<=1042))fail();
   // A native attributed INSERT needs a wrapper to retain exact affine glyphs.
   const affine=!mirrorGrid&&(container?.keepAttributeFrame||!root.cadBlocks.similarity(frame,32*Number.EPSILON)||determinant<=0);
   const table=affine&&keepAffine?blockRecordTable(archive):null;
   if(affine&&(!table||!container||!root.cadBlocks.matrixValid(frame)))fail();
   const needsFactors=affine&&!root.cadBlocks.nativeInsert(frame);
   if(needsFactors&&!factorShear)fail();
   const factors=needsFactors?root.cadBlocks.factorNativeInsert(container.matrix):null;
   if(affine&&!container.keepAttributeFrame&&!container.preserveNested&&anonymous(container.definition))fail();
   const length=Math.hypot(frame.a,frame.b),scale=Math.abs(length-1)<8*Number.EPSILON?1:length;
   const angle=Math.atan2(frame.b,frame.a)/rad(1);
   const parts=[];
   for(const pair of raw){if(pair[0]===0)parts.push([]);parts.at(-1)?.push(pair.slice());}
   if(!parts.length||parts[0][0][1]!=='INSERT'||(parts.length===1?!array:parts.at(-1)[0][1]!=='SEQEND'))fail();
   const sourceOwner=objectOwner(parts[0]),insertHandle=recordHandle(parts[0]);
   const validHandle=h=>/^[1-9A-F][0-9A-F]*$/.test(h);
   const handles=parts.map(recordHandle);
   if(!validHandle(sourceOwner)||handles.some(h=>!validHandle(h))||new Set(handles).size!==handles.length||
    placement&&sourceOwner!==modelOwner)fail();
   const allowedSubclasses=[
    ['AcDbEntity','AcDbBlockReference'],
    ['AcDbEntity','AcDbText','AcDbAttribute'],
    ['AcDbEntity']
   ];
   function boundary(r,start){
    const end=r.findIndex(([code],i)=>i>start&&(code===100||code===101||code>=1000));
    return end<0?r.length:end;
   }
   function set(r,group,value,start,end){
    const found=[];
    for(let i=start+1;i<end;i++)if(r[i][0]===group)found.push(i);
    if(found.length>1||typeof value==='number'&&!finite(value))fail();
    if(found.length)r[found[0]][1]=String(value);
    else r.splice(end,0,[group,String(value)]);
   }
   function coordinate(r,start,group,{vector=false}={}){
    const end=boundary(r,start),fields=r.slice(start+1,end);
    const x=first(fields,group),y=first(fields,group+10),z=num(fields,group+20);
    if(x==null&&y==null)return;
    if(x==null||y==null||z!==0)fail();
    const u=Number(x),v=Number(y);
    if(![u,v].every(finite))fail();
    const px=(frame.a*u+frame.c*v)/(vector?scale:1)+(vector?0:frame.tx/factor);
    const py=(frame.b*u+frame.d*v)/(vector?scale:1)+(vector?0:frame.ty/factor);
    set(r,group,px,start,end);set(r,group+10,py,start,end);
   }
   function scaled(r,start,group,fallback=null){
    const end=boundary(r,start),v=first(r.slice(start+1,end),group,fallback);
    if(v!=null&&scale!==1)set(r,group,Number(v)*scale,start,end);
   }
   function rotate(r,start){
    if(angle===0)return;
    const end=boundary(r,start);
    const a=num(r.slice(start+1,end),50)+angle;
    set(r,50,(a%360+360)%360,start,end);
   }
   function scaleEmbeddedContent(r,start){
    const end=boundary(r,start),fields=r.slice(start+1,end);
    const entries=fields.filter(([group])=>group===1||group===3);
    const content=entries.map(([,value])=>value).join('');
    if(!placement?.allowScale){
     if(/\\(?:[Hh][^;]*?(?<![xX]);|p)/.test(content))fail();
     return;
    }
    if(entries.at(-1)?.[0]!==1||entries.slice(0,-1).some(([group])=>group!==3))fail();
    const text=root.cadTextStyles;
    let tokens;
    try{tokens=text.mtextContentTokens(content);}catch{fail();}
    const scaledContent=tokens.map(({raw})=>{
     if(!/^\\[Hh]/.test(raw))return raw;
     const height=raw.match(/^\\([Hh])(\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)([xX]?);$/);
     if(!height)fail();
     const value=Number(height[2])*(height[3]?1:scale);
     if(!finite(value)||value<=0)fail();
     return height[3]?raw:'\\'+height[1]+String(value)+';';
    }).join('');
    if(scaledContent===content)return;
    const member=new Set(entries),updated=text.mtextDxfPairs(scaledContent);
    r.splice(start+1,end-start-1,...fields.flatMap(pair=>member.has(pair)?pair[0]===1?updated:[]:[pair]));
   }
   function scaleText(r,start,embedded){
    coordinate(r,start,10);
    if(embedded){
     const fields=r.slice(start+1,boundary(r,start));
     if(scale!==1)scaleEmbeddedContent(r,start);
     coordinate(r,start,11,{vector:true});
     if(first(fields,50)!=null||first(fields,11)==null)rotate(r,start);
     for(const group of [40,41,42,43,46])scaled(r,start,group);
    }else{
     coordinate(r,start,11);
     rotate(r,start);
     for(const group of [39,40])scaled(r,start,group);
    }
   }
   for(const [i,r] of parts.entries()){
    const type=first(r,0),isInsert=i===0,isEnd=!isInsert&&i===parts.length-1;
    if(type!==(isInsert?'INSERT':isEnd?'SEQEND':'ATTRIB'))fail();
    const holder=objectOwner(r);
    if(isInsert?holder!==sourceOwner:holder!==sourceOwner&&holder!==insertHandle)fail();
    const names=all(r,100),allowed=isInsert&&array&&names[1]==='AcDbMInsertBlock'?
     ['AcDbEntity','AcDbMInsertBlock']:allowedSubclasses[isInsert?0:isEnd?2:1];
    if(names.length!==allowed.length||names.some((name,index)=>name!==allowed[index]))fail();
    if(r.some(([code,value])=>code===102||code===105||!affine&&code>=1011&&code<=1042||
     handlePointer(code)&&code!==330&&nativeHandle(value)!=='0'||
     (code===1||code===3)&&String(value).includes('%<')))fail();
    if(all(r,5).length!==1||all(r,330).length!==1)fail();
    if(isEnd||affine)continue;
    const body=r.findIndex(([g,v])=>g===100&&v===allowed[1]);
    if(!planarAttributeEntity(nativeEntityFields(r)))fail();
    if(isInsert){
     coordinate(r,body,10);
     if(mirrorGrid){
      const end=boundary(r,body),fields=r.slice(body+1,end);
      // Reflect the rotated grid frame and flip its row axis and shape Y scale.
      set(r,50,((angle-num(fields,50))%360+360)%360,body,boundary(r,body));
      set(r,42,-num(fields,42,1),body,boundary(r,body));
      if(first(fields,45)!=null)set(r,45,-num(fields,45),body,boundary(r,body));
     }else{
      rotate(r,body);
      for(const group of [41,42,43])scaled(r,body,group,1);
      for(const group of [44,45])scaled(r,body,group);
     }
    }else{
     scaleText(r,body,false);
     const attribute=r.findIndex(([g,v])=>g===100&&v==='AcDbAttribute');
     coordinate(r,attribute,11);
     const embedded=r.findIndex(([g,v])=>g===101&&v==='Embedded Object');
     if(r.some(([g],index)=>g===101&&index!==embedded))fail();
     if(embedded>=0){
      const fields=r.slice(embedded+1,boundary(r,embedded));
      if(!embeddedAttributeLabel(nativeEntityFields(r),fields,factor))fail();
      scaleText(r,embedded,true);
     }
    }
   }
   const insert=parts[0];
   const owner=affine&&!preview?fresh():modelOwner;
   const newHandles=preview||placement&&!placement.copy?handles:parts.map(fresh);
   for(const [i,r] of parts.entries()){
    r.find(([group])=>group===5)[1]=newHandles[i];
    const parent=r.find(([group])=>group===330);
    parent[1]=nativeHandle(parent[1])===insertHandle?newHandles[0]:owner;
   }
   const rawGroups=parts.flat();
   if(array||placement?.allowScale&&scale!==1){
    const reconstructed=array?arrayInsert(rawGroups,factor):attributedInsert(rawGroups,factor);
    if(!reconstructed||array&&(reconstructed.grid.columns!==array.grid.columns||reconstructed.grid.rows!==array.grid.rows)||
     reconstructed.attributes.length!==input.attributes.length||input.attributes.some((old,index)=>{
      const current=reconstructed.attributes[index];
      return old.tag!==current.tag||Boolean(old.label)!==Boolean(current.label)||old.label?.text!==current.label?.text;
     }))fail();
   }
   if(placement&&!placement.wrap)return {...object,rawGroups,preview:[]};
   if(affine){
    const name=carrierName(),base=container.definition.dxfBase||{x:0,y:0};
    const header=[[0,'BLOCK'],[330,owner],[100,'AcDbEntity'],[8,'0'],[100,'AcDbBlockBegin'],
     [2,name],[70,'1'],[10,String(base.x/factor)],[20,String(base.y/factor)],[30,'0'],[3,name],[1,'']];
    generated.push({name,base:{x:0,y:0},dxfBase:{...base},dxfHeader:header,objects:[
     {...object,id:name+'/attrib-insert',rawGroups,preview:[]}
    ]});
    if(!preview)blockRecords.push([[0,'BLOCK_RECORD'],[5,owner],[330,table.owner],[100,'AcDbSymbolTableRecord'],
     [100,'AcDbBlockTableRecord'],[2,name],[70,'0'],[280,'1'],[281,'0']]);
    if(factors){
     const neutral={type:'cadInsert',blockName:name,cadLayer:'0',color:'BYBLOCK',linetype:'BYBLOCK',lineweight:'BYBLOCK'};
     if(container.appearance.transparency98!=null)neutral.transparency98='BYBLOCK';
     return wrap(neutral,factors,container.appearance,container.invisible);
    }
    return {type:'cadInsert',blockName:name,matrix:{...container.matrix},...container.appearance,
     ...(container.invisible?{dxfInvisible:true}:{})};
   }
   const common=insert.findIndex(([g,v])=>g===100&&v==='AcDbEntity');
   const inherited=(group,value)=>set(insert,group,value,common,boundary(insert,common));
   if(first(insert,8,'0')==='0'&&appearance.cadLayer!=='0')inherited(8,appearance.cadLayer);
   if(invisible)inherited(60,1);
   if(num(insert,62,256)===0&&first(insert,420)==null){
    const color=appearance.colorSource100;
    if(color?.kind==='aci')inherited(62,color.value);
    else if(color?.kind==='truecolor'){
     inherited(420,color.value);
     if(color.name)inherited(430,color.name);
    }else if(appearance.adaptiveColor)inherited(62,7);
    else if(/^#[0-9a-f]{6}$/i.test(appearance.color||''))inherited(420,parseInt(appearance.color.slice(1),16));
    else inherited(62,7);
   }
   if(String(first(insert,6)).toUpperCase()==='BYBLOCK')inherited(6,appearance.linetype);
   if(num(insert,370)===-2)inherited(370,typeof appearance.lineweight==='number'?Math.round(appearance.lineweight*100):-3);
   if(root.cadTransparency?.decode(first(insert,440))==='BYBLOCK')
    inherited(440,root.cadTransparency.encode(appearance.transparency98??0));
   return {...object,...properties(insert),...(invisible?{dxfInvisible:true}:{}),rawGroups:parts.flat(),preview:[]};
  }
  let placementIndex;
  function modelPlacement(object,frame,{copy=false,allowScale=false,allowMirror=false}={}){
   if(object?.type!=='cadDxfRecord'||object.recordType!=='INSERT'||isInvisible(object))return null;
   const B=root.cadBlocks;
   if(!B.matrixValid(frame))return null;
   const size=Math.hypot(frame.a,frame.b);
   const mirror=frame.a*frame.d-frame.b*frame.c<0;
   const tolerance=32*Number.EPSILON*(allowScale&&!mirror?size:1),sign=mirror?-1:1;
   if(((!allowScale||mirror)&&Math.abs(size-1)>tolerance)||
    Math.abs(frame.a-sign*frame.d)>tolerance||Math.abs(frame.b+sign*frame.c)>tolerance||mirror&&!allowMirror)return null;
   const array=mirror?arrayInsert(object.rawGroups||[],archive?.unitFactor):null;
   if(mirror&&!array)return null;
   if(!placementIndex){
    const references=new Map(),identities=new Map();
    function add(map,key,source){
     if(key&&key!=='0')map.set(key,map.has(key)&&map.get(key)!==source?null:source);
    }
    function scan(raw,source,owns=true){
     for(const [code,value] of raw||[]){
      if(handlePointer(code))add(references,nativeHandle(value),source);
      else if(owns&&(code===5||code===105))add(identities,nativeHandle(value),source);
     }
    }
    function scanObject(o){
     scan(o.rawGroups||o.dxf?.raw,o,!o.dxf?.ownerId||o.dxf.ownerId===o.id);
     // A leader can refer to more native records than its principal entity.
     scan(o.dxf?.leaderAnnotation107?.raw,o);scan(o.dxf?.leaderAnnotation107?.glyphRaw,o);
    }
    for(const s of archive?.sections||[])scan(s.pairs,null);
    for(const o of objects)scanObject(o);
    for(const d of definitions){
     scan(d.dxfHeader,null);scan(d.dxfEnd,null);
     for(const o of d.objects)scanObject(o);
    }
    for(const d of archive?.preservedBlocks||[]){
     scan(d.rawHeader,null);scan(d.rawEnd,null);
     for(const r of d.rawRecords||[])scan(r,null);
    }
    placementIndex={references,identities,modelObjects:new Set(objects)};
   }
   const {references,identities,modelObjects}=placementIndex;
   if(!modelObjects.has(object)||!object.rawGroups?.length||all(object.rawGroups,5).some(value=>{
    const handle=nativeHandle(value);
    return identities.get(handle)!==object||references.has(handle)&&references.get(handle)!==object;
   }))return null;
   try{
    const wrap=Boolean(mirror&&array.hasAttributes);
    const appearance=wrap?{cadLayer:object.cadLayer||'0',...(object.drawOrder!=null?{drawOrder:object.drawOrder}:{})}:null;
    // The array packet remains in the original world frame under an exact reflected INSERT.
    const container=wrap?{definition:{dxfBase:{x:0,y:0}},matrix:frame,appearance,keepAttributeFrame:true}:null;
    const placed=lift(object,frame,appearance,false,container,{copy,allowScale,mirror,wrap});
    const transformed=wrap?{...placed,id:object.id}:placed;
    return !copy&&frame.a===1&&frame.b===0&&frame.c===0&&frame.d===1&&frame.tx===0&&frame.ty===0?object:transformed;
   }catch(error){
    if(error.message==='block-content-readonly')return null;
    throw error;
   }
  }
  function explodableArray(object){
   if(object?.type!=='cadDxfRecord'||object.recordType!=='INSERT'||!object.rawGroups?.length)return null;
   const array=arrayInsert(object.rawGroups,archive?.unitFactor);
   if(!array)return null;
   const definition=definitions.find(d=>d.name.toUpperCase()===array.blockName.toUpperCase());
   return definition&&!definition.readonly&&modelPlacement(object,root.cadBlocks.matrix())?array:null;
  }
  function modelArrayPieces(object,uid){
   const array=explodableArray(object);
   if(!array)throw Error('block-content-readonly');
   const B=root.cadBlocks,factor=archive.unitFactor;
   B.previewBudget(object);
   const result=[];
   for(const offset of arrayOffsets(array.grid)){
    const moved=lift(object,B.matrix(offset),null,false,null,{copy:true});
    const end=moved.rawGroups.findIndex(([code],i)=>i>0&&code===0);
    const head=(end<0?moved.rawGroups:moved.rawGroups.slice(0,end))
     .filter(([code])=>![44,45,70,71].includes(code))
     .map(pair=>pair[0]===100&&pair[1]==='AcDbMInsertBlock'?[100,'AcDbBlockReference']:pair);
    if(end>=0){
     const rawGroups=head.concat(moved.rawGroups.slice(end));
     if(!attributedInsert(rawGroups,factor))throw Error('block-content-readonly');
     result.push({...moved,id:uid('cadDxfRecord'),rawGroups});
    }else{
     const {recordType,readonly,rawGroups,preview:picture,reason,...appearance}=moved;
     const matrix={...array.matrix,tx:array.matrix.tx+offset.x,ty:array.matrix.ty+offset.y};
     const insert={...appearance,id:uid('cadInsert'),type:'cadInsert',blockName:array.blockName,matrix};
     insert.dxf={ownerId:insert.id,signature:signature(insert),raw:head};
     result.push(insert);
    }
   }
   return result;
  }
  return Object.assign(lift,{definitions:generated,blockRecords,wrapInsert,modelPlacement,explodableArray,modelArrayPieces});
 }
 function currentTextStyleName(styles,name){
  if(typeof name!=='string'||!name.trim())return undefined;
  const key=name.toUpperCase(),matches=styles.filter(style=>style.name.toUpperCase()===key);
  if(matches.length===1)return matches[0].name;
  return matches.length===0&&key==='STANDARD'?'Standard':undefined;
 }
 function uniqueHeaderValue(header,name,group){
  const starts=header.flatMap(([code,value],index)=>code===9&&value===name?[index]:[]);
  if(starts.length!==1)return undefined;
  const [index]=starts,next=header[index+1],tail=header[index+2];
  if(next?.[0]===group&&(!tail||tail[0]===9))return next[1];
 }
 const currentTextStyleHeader=header=>uniqueHeaderValue(header,'$TEXTSTYLE',7);
 const lengthPrecisionHeader=header=>root.cadUnits?.parseLengthPrecision(uniqueHeaderValue(header,'$LUPREC',70));
 function attributeEditors(object,f){
  if(object?.type!=='cadDxfRecord'||object.recordType!=='INSERT'||!object.rawGroups?.length||isInvisible(object))return [];
  const insertion=attributedInsert(object.rawGroups,f)??arrayInsert(object.rawGroups,f);
  if(!insertion)return [];
  const repeats=insertion.grid?insertion.grid.columns*insertion.grid.rows:1;
  const positions=new Map(object.rawGroups.map((pair,index)=>[pair,index]));
  return insertion.attributes.flatMap(({tag,editor})=>editor?
   [{...editor,index:positions.get(editor.pair),tag,layer:editor.layer==='0'?object.cadLayer||'0':editor.layer,repeats}]:[]);
 }
 function attributeValues(object,f){
  return attributeEditors(object,f).map(({index,tag,text,layer,embedded,repeats})=>
   ({index,tag,text,layer,multiline:Boolean(embedded),...(repeats>1?{repeats}:{})}));
 }
 function rewriteEmbeddedAttribute(field,text,replacements){
  const {native,content}=field.embedded;
  let written;
  try{written=root.cadTextStyles.rewriteMtextParagraphs(native,field.text,text);}
  catch{throw Error('invalid-block-attribute-format-edit');}
  const oldFirst=field.text.split('\n',1)[0],newFirst=text.split('\n',1)[0];
  if(newFirst!==oldFirst){
   if(textValue(field.pair[1])!==oldFirst||textValue(newFirst)!==newFirst)throw Error('invalid-block-attribute-format-edit');
   replacements.set(field.pair,[[1,newFirst]]);
  }
  const groups=root.cadTextStyles.mtextDxfPairs(written);
  for(const [i,pair] of content.entries())
   replacements.set(pair,i===content.length-1?groups.slice(i):groups.slice(i,i+1));
 }
 function planAttributeValues(object,f,changes,allowedLayer){
  const fields=new Map(attributeEditors(object,f).map(field=>[field.index,field])),seen=new Set(),replacements=new Map();
  for(const [index,text] of changes){
   const field=fields.get(index);
   if(!field||!allowedLayer(field.layer)||seen.has(index))throw Error('target-not-modifiable');
   seen.add(index);
   if(text===field.text)continue;
   if(typeof text!=='string'||/[\x00-\x09\x0b-\x1f\x7f\u2028\u2029]|%</u.test(text)||
     !field.embedded&&(text.includes('\n')||textValue(text)!==text))
    throw Error('invalid-block-attribute-value');
   if(field.embedded)rewriteEmbeddedAttribute(field,text,replacements);
   else replacements.set(field.pair,[[1,text]]);
  }
  if(!replacements.size)return null;
  return {...object,rawGroups:object.rawGroups.flatMap(pair=>replacements.get(pair)??[pair])};
 }
 function parse(text){const ss=sections(pairs(text)),header=ss.find(s=>s.name==='HEADER')?.pairs||[],getHeader=(name,d)=>{const i=header.findIndex(p=>p[0]===9&&p[1]===name);return i<0?d:header[i+1]?.[1]??d;},unitCode=Number(getHeader('$INSUNITS',0)),f=root.cadBlocks.coordinateUnitFactor(unitCode);if(!f)throw Error('unsupported-dxf-units');let seq=0;const uid=type=>type+'-dxf-'+(++seq),diagnostics=[],warnings=new Set(),tables=records(ss.find(s=>s.name==='TABLES')?.pairs||[]),layerDefinitions=[],dimensionStyles=[],textStyles=[],blockDefinitions=[],rawBlocks=[],model=records(ss.find(s=>s.name==='ENTITIES')?.pairs||[]),counts={};
  const layerNames=new Map();
  for(const record of tables){
   if(first(record,0)!=='LAYER')continue;
   const name=first(record,2,'0'),key=name.toUpperCase();
   // An ambiguous source table does not authorize merging conflicting definitions.
   if(!layerNames.has(key))layerNames.set(key,name);
   else if(layerNames.get(key)!==name)layerNames.set(key,null);
  }
  const layerName=name=>layerNames.get(name.toUpperCase())??name;
  function entityProperties(record){
   const result=properties(first(record,0)==='INSERT'?nativeEntityHeader(record):record);
   result.cadLayer=layerName(result.cadLayer);
   if(Number(visibilityPair(record)?.[1])===1)result.dxfInvisible=true;
   return result;
  }
  const warn=(type,reason)=>{diagnostics.push({type,reason,handling:'read-only-preserved'});};
  const raw=(r,reason,preview=[])=>{const type=first(r,0);warn(type,reason);return{id:uid('cadDxfRecord'),type:'cadDxfRecord',...entityProperties(r),readonly:true,recordType:type,rawGroups:clone(r),preview,reason};};
  function rawDimensionWithPicture(record,reason,props){
   const name=dimensionPictureName(record);
   const source=name&&rawBlocks.find(b=>b.name.toUpperCase()===name.toUpperCase());
   const preview=source?[{id:uid('dimension-picture'),type:'cadInsert',...props,blockName:name,
    matrix:root.cadBlocks.matrix(source.base)}]:[];
   return raw(record,reason,preview);
  }
  const dimensionColor=value=>Number(value)===0?'BYBLOCK':Number(value)===256?'BYLAYER':aci(Number(value));
  for(const r of tables){const type=first(r,0);if(type==='LAYER'){const props=properties(r),flags=num(r,70);layerDefinitions.push({...root.cadTransparency?.fromLayer(r),name:first(r,2,'0'),colorIndex:Math.abs(num(r,62,7)),color:props.color==='BYLAYER'?aci(Math.abs(num(r,62,7))):props.color,linetype:first(r,6,'CONTINUOUS'),lineweight:num(r,370,-1)<0?'DEFAULT':num(r,370)/100,locked:Boolean(flags&4),printable:num(r,290,1)!==0,visible:num(r,62,7)>=0,...(flags&1?{frozen:true}:{}),dxf:{raw:clone(r)}});}else if(type==='DIMSTYLE'){dimensionStyles.push({name:first(r,2,'Standard'),textHeight:num(r,140,2.5)*f,arrowSize:num(r,41,2.5)*f,extensionOffset:num(r,42,.625)*f,extensionBeyond:num(r,44,1.25)*f,textGap:num(r,147,.625)*f,overallScale:num(r,40,1)||1,precision:num(r,271,2),units:f===25.4?'in':f===304.8?'ft':f===1000?'m':f===10?'cm':'mm',lengthFactor:num(r,144,1)||1,arrow:num(r,142)?'tick':'closed',textPosition:num(r,77)?'above':'center',textOrientation:num(r,73)||num(r,74)?'horizontal':'aligned',dimensionColorIndex:num(r,176,0),extensionColorIndex:num(r,177,0),textColorIndex:num(r,178,0),dimensionColor:dimensionColor(num(r,176,0)),extensionColor:dimensionColor(num(r,177,0)),textColor:dimensionColor(num(r,178,0)),format:first(r,3,'<>'),dxf:{raw:clone(r)}});}}
  for(const r of tables.filter(r=>first(r,0)==='STYLE')){const style={name:first(r,2,'Standard'),font:first(r,3,'txt'),height:num(r,40)*f,widthFactor:num(r,41,1),oblique:num(r,50),managed:Boolean(root.cadTextStyles.packagedFace(first(r,3))&&!num(r,70)&&!num(r,71)),dxf:{raw:clone(r)}};try{root.cadTextStyles.validate([style]);textStyles.push(style);}catch{/* Original table remains archived even when native style fields cannot represent it. */}}
  const styleNamesByHandle=new Map(tables.filter(r=>first(r,0)==='STYLE').map(r=>[first(r,5),first(r,2)])),blockNamesByHandle=new Map(tables.filter(r=>first(r,0)==='BLOCK_RECORD').map(r=>[first(r,5),first(r,2)]));
  for(const d of dimensionStyles){if(first(d.dxf.raw,50)!=null&&num(d.dxf.raw,50)>=5&&num(d.dxf.raw,50)<=90)d.jogAngle98=num(d.dxf.raw,50);if(first(d.dxf.raw,43)!=null&&num(d.dxf.raw,43)>=0)d.baselineSpacing98=num(d.dxf.raw,43)*f;const angular=root.cadDimensionAngular?.fromDxf(d.dxf.raw);if(angular)d.angular98=angular;const fit=root.cadDimensionFit?.fromDxf(d.dxf.raw);if(fit)d.fit98=fit;const notation=root.cadDimensionNotation?.fromDxf(d.dxf.raw);if(notation)d.notation96=notation;const primary=root.cadPrimaryUnits?.fromDxf(d.dxf.raw);if(primary)d.primaryUnits100=primary;d.readonly=d.name.includes('|');const r=d.dxf.raw;const suffix=String(first(r,3,'')).replace(/\\X/g,'').match(/\s(mm|cm|m|in|ft)$/);if(suffix){d.units=suffix[1];d.showUnit=true;d.format=String(first(r,3)).replace(/\\X/g,'').slice(0,-suffix[0].length);d.lengthFactor=(num(r,144,1)||1)*({mm:1,cm:10,m:1000,in:25.4,ft:304.8}[d.units])/f;}else{d.showUnit=false;if(d.notation96?.alternatePlacement==='below')d.format=d.format.replace(/\\X/g,'');}d.textStyle=styleNamesByHandle.get(first(r,340))||'Standard';d.arrowBlock=blockNamesByHandle.get(first(r,342));d.arrowBlock1=num(r,173)?blockNamesByHandle.get(first(r,343)):undefined;d.arrowBlock2=num(r,173)?blockNamesByHandle.get(first(r,344)):undefined;if([d.arrowBlock,d.arrowBlock1,d.arrowBlock2].some(n=>/ARCHTICK|OBLIQUE/i.test(n||'')))d.arrow='tick';if([d.arrowBlock,d.arrowBlock1,d.arrowBlock2].some(n=>/^_OPEN|PP_DIM_OPEN_ARROW/i.test(n||'')))d.arrow='open';if(!num(r,142)&&!num(r,41))d.arrow='none';if(num(r,142))d.arrowSize=num(r,142)*f;if(num(r,277)===3||num(r,277)===4){d.units='ft-in';d.lengthFactor=num(r,144,1)*25.4/f;}}
  function dstyleStart(r){let app=null;for(let i=0;i<r.length;i++){if(r[i][0]===1001)app=r[i][1];else if(app==='ACAD'&&r[i][0]===1000&&r[i][1]==='DSTYLE')return i;}return-1;}
  function nativeHorizontalAngularRotation(r){
   // Group 53 is relative. Only a proven horizontal default maps directly to
   // the model's absolute text angle, regardless of text fit or placement.
   const angles=r.filter(([code])=>code===53);
   if(angles.length!==1||String(angles[0][1]).trim()===''||!Number.isFinite(Number(angles[0][1]))||num(r,51)!==0)return null;
   const style=dimensionStyles.find(d=>d.name.toUpperCase()===String(first(r,3,'Standard')).toUpperCase()),raw=style?.dxf?.raw||[];
   const flags=new Map([73,74].map(code=>[code,num(raw,code)])),overridden=new Set();
   const start=dstyleStart(r);
   if(start>=0){
    if(r[start+1]?.[0]!==1002||r[start+1][1]!=='{')return null;
    let closed=false;
    for(let i=start+2;i<r.length;i+=2){
     const [code,key]=r[i],value=r[i+1];
     if(code===1002&&key==='}'){closed=true;break;}
     if(code!==1070||!value||value[0]<1000||value[0]===1001||value[0]===1002)return null;
     const flag=Number(key);
     if(!flags.has(flag))continue;
     if(overridden.has(flag)||value[0]!==1070||!['0','1'].includes(String(value[1])))return null;
     overridden.add(flag);flags.set(flag,Number(value[1]));
    }
    if(!closed)return null;
   }
   return flags.get(73)===1&&flags.get(74)===1?Number(angles[0][1]):null;
  }
  let angularPictureIndex;
  const angularPictureGraphics=new Set(['LINE','ARC','CIRCLE','SOLID','TRACE','POINT',
   'LWPOLYLINE','POLYLINE','VERTEX','SEQEND']);
  function angularPictureGraphicsDepth(name,ancestors){
   if(!name||ancestors.has(name))return Infinity;
   const {blocks,graphicDepths}=angularPictureIndex,block=blocks.get(name),known=graphicDepths.get(name);
   if(known!=null)return known;
   if(ancestors.size>=32)return null;
   if(!block||num(block.rawHeader,70)&(4|8|16|32))return Infinity;
   const next=new Set(ancestors);next.add(name);
   let height=0;
   for(const entity of block.rawRecords){
    const type=first(entity,0);
    if(angularPictureGraphics.has(type))continue;
    if(type!=='INSERT'||num(entity,66))return Infinity;
    const depth=angularPictureGraphicsDepth(String(first(entity,2,'')).toUpperCase(),next);
    if(depth==null)return null;
    height=Math.max(height,depth+1);
   }
   graphicDepths.set(name,height);
   return height;
  }
  function angularPictureRotation(r){
   // The saved picture supplies an absolute orientation only when its label
   // is identifiable as this dimension's single centered model-space label.
   const native=r.filter(([code])=>code===53);
   if(native.length!==1||String(native[0][1]).trim()===''||!Number.isFinite(Number(native[0][1]))||
      !(num(r,70)&32)||num(r,67))return null;
   const key=dimensionPictureName(r)?.toUpperCase();
   if(!key)return null;
   if(!angularPictureIndex){
    const blocks=new Map(),references=new Map();
    for(const block of rawBlocks){
     const name=block.name.toUpperCase();
     blocks.set(name,blocks.has(name)?null:block);
    }
    const count=records=>{
     for(const entity of records){
      if(first(entity,0)!=='DIMENSION')continue;
      const name=dimensionPictureName(entity)?.toUpperCase();
      if(name)references.set(name,(references.get(name)||0)+1);
     }
    };
    count(model);
    for(const block of rawBlocks)count(block.rawRecords);
    angularPictureIndex={blocks,references,graphicDepths:new Map()};
   }
   const block=angularPictureIndex.blocks.get(key);
   if(!block||angularPictureIndex.references.get(key)!==1||block.base.x||block.base.y||num(block.rawHeader,30)||
      num(block.rawHeader,70)&(4|8|16|32))return null;
   const labels=[];
   for(const entity of block.rawRecords){
    const type=first(entity,0);
    if(type==='TEXT'||type==='MTEXT')labels.push(entity);
    else if(!angularPictureGraphics.has(type)){
     if(type!=='INSERT'||num(entity,66))return null;
     const depth=angularPictureGraphicsDepth(String(first(entity,2,'')).toUpperCase(),new Set([key]));
     if(depth==null||depth>=32)return null;
    }
   }
   if(labels.length!==1)return null;
   const label=labels[0],mtext=first(label,0)==='MTEXT';
   if(num(label,210)||num(label,220)||num(label,230,1)!==1||num(label,30)||num(label,31))return null;
   const coord=(record,code)=>{
    const tags=record.filter(([k])=>k===code);
    return tags.length===1&&String(tags[0][1]).trim()!==''?Number(tags[0][1]):NaN;
   };
   const x=coord(r,11),y=coord(r,21),px=coord(label,mtext?10:11),py=coord(label,mtext?20:21);
   if(![x,y,px,py].every(Number.isFinite)||Math.hypot(x-px,y-py)*f>1e-6)return null;
   if(mtext){
    if(num(label,71)!==5||num(label,72,1)!==1||num(label,75)||first(label,50)!=null)return null;
    if(first(label,11)==null&&first(label,21)==null)return 0;
    const dx=coord(label,11),dy=coord(label,21);
    return Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>1e-8?Math.atan2(dy,dx)*180/Math.PI:null;
   }
   const h=num(label,72),v=num(label,73);
   if(num(label,71)||!(h===1&&v===2||h===4&&v===0))return null;
   if(first(label,50)==null)return 0;
   const angle=coord(label,50);
   return Number.isFinite(angle)?angle:null;
  }
  function dimensionOverrides(r){const start=dstyleStart(r);if(start<0)return null;const out={},m={43:'baselineSpacing98',40:'overallScale',41:'arrowSize',42:'extensionOffset',44:'extensionBeyond',140:'textHeight',147:'textGap',271:'precision'};for(let i=start+1;i<r.length;i++){if(r[i][0]===1001||r[i][0]===1002&&r[i][1]==='}')break;if(r[i][0]!==1070||!r[i+1])continue;const c=Number(r[i][1]),v=r[++i][1];if(m[c])out[m[c]]=Number(v)*([41,42,43,44,140,147].includes(c)?f:1);else if(c===50&&Number(v)*180/Math.PI>=5-1e-9&&Number(v)*180/Math.PI<=90+1e-9)out.jogAngle98=Math.max(5,Math.min(90,Number(v)*180/Math.PI));else if(c===142&&Number(v)){out.arrow='tick';out.arrowSize=Number(v)*f;}else if(c===77)out.textPosition=Number(v)?'above':'center';else if(c===73||c===74)out.textOrientation=Number(v)?'horizontal':'aligned';else if(c===176||c===177||c===178){const key={176:'dimensionColor',177:'extensionColor',178:'textColor'}[c];out[key]=dimensionColor(v);out[key+'Index']=Number(v);}else if(c===340)out.textStyle=styleNamesByHandle.get(v)||'Standard';else if(c===342||c===343||c===344)out[{342:'arrowBlock',343:'arrowBlock1',344:'arrowBlock2'}[c]]=blockNamesByHandle.get(v);else if(c===3){const parent=dimensionStyles.find(s=>s.name.toUpperCase()===String(first(r,3,'Standard')).toUpperCase()),suffix=parent?.showUnit&&parent.units!=='ft-in'?' '+parent.units:'';out.format=String(v).replace(/\\X/g,'');if(suffix&&out.format.endsWith(suffix))out.format=out.format.slice(0,-suffix.length);}else if(c===144){const style=dimensionStyles.find(s=>s.name.toUpperCase()===String(first(r,3,'Standard')).toUpperCase()),unit=root.cadDimensionStyles?.unitFactor(style?.units||'mm')||1;out.lengthFactor=Number(v)*unit/f;}}
   const parent=dimensionStyles.find(s=>s.name.toUpperCase()===String(first(r,3,'Standard')).toUpperCase()),primary=root.cadPrimaryUnits?.fromDxf(r,{base:parent?.primaryUnits100||{version:1,format:parent?.units==='ft-in'?3:2,fraction:0},overrides:true});if(primary){out.primaryUnits100=primary;if([3,4].includes(primary.format)){const native=root.cadPrimaryUnits.nativeValues(r,{overrides:true});out.units='ft-in';out.lengthFactor=Number(native.get(144)??num(parent?.dxf?.raw||[],144,1))*25.4/f;}}const notation=root.cadDimensionNotation?.fromDxf(r,{base:parent?.notation96,overrides:true});if(notation)out.notation96=notation;const angular=root.cadDimensionAngular?.fromDxf(r,{base:parent?.angular98,overrides:true});if(angular)out.angular98=angular;const fit=root.cadDimensionFit?.fromDxf(r,{base:parent?.fit98,overrides:true});if(fit)out.fit98=fit;if([out.arrowBlock,out.arrowBlock1,out.arrowBlock2].some(n=>/ARCHTICK|OBLIQUE/i.test(n||'')))out.arrow='tick';return out;
  }
  let dimensionCurrent;const currentDimName=String(getHeader('$DIMSTYLE','')),currentDimStyle=dimensionStyles.find(d=>d.name.toUpperCase()===currentDimName.toUpperCase()&&!d.readonly);
  if(root.cadDimensionCurrent&&currentDimStyle){
   const entries=['DIMAUNIT','DIMADEC','DIMAZIN','DIMDEC','DIMFRAC','DIMJOGANG','DIMATFIT','DIMTMOVE','DIMTIX','DIMSOXD','DIMTOFL','DIMUPT',...root.cadDimensionCurrent.realIds,...root.cadDimensionCurrent.notationIds].filter(id=>getHeader('$'+id,null)!==null).map(id=>['$'+id,id==='DIMJOGANG'?40:root.cadDimensionCurrent.headerCode(id),root.cadDimensionCurrent.notationTextVariable(id)?String(getHeader('$'+id)):Number(getHeader('$'+id))]);
   if(root.cadDimensionCurrent.conflictingTolerance(entries))diagnostics.push({type:'HEADER',reason:'unsupported-current-dimension-tolerance-state',handling:'raw-preserved'});
   for(const e of entries)if(root.cadDimensionCurrent.managedVariable(e[0].slice(1)))try{if(e[0]==='$DIMSCALE'&&!root.cadDimensionCurrent.supportsScale(currentDimStyle))throw Error('unsupported-annotative-dimension-scale');root.cadDimensionCurrent.setting(e[0].slice(1),root.cadDimensionCurrent.notationTextVariable(e[0].slice(1))?root.cadDimensionCurrent.decodeHeader(e[0].slice(1),e[2]):e[2]*(root.cadDimensionCurrent.sizeVariable(e[0].slice(1))?f:1));}catch{diagnostics.push({type:'HEADER',variable:e[0],reason:root.cadDimensionCurrent.notationVariable(e[0].slice(1))?'unsupported-current-dimension-notation':'unsupported-current-dimension-size',handling:'raw-preserved'});}
   try{dimensionCurrent={styleName:currentDimStyle.name,overrides:root.cadDimensionCurrent.fromHeaders(dimensionStyles,currentDimName,entries,{unitFactor:f})};}
   catch{
    const fraction=entries.find(e=>e[0]==='$DIMFRAC');
    if(fraction&&(!Number.isInteger(fraction[2])||fraction[2]<0||fraction[2]>2)){
     try{dimensionCurrent={styleName:currentDimStyle.name,overrides:root.cadDimensionCurrent.fromHeaders(dimensionStyles,currentDimName,entries.filter(e=>e[0]!=='$DIMFRAC'),{unitFactor:f})};}catch{/* Other unsupported variables retain the strict diagnostic path. */}
    }
    diagnostics.push({type:'HEADER',reason:'unsupported-current-dimension-variables',handling:'raw-preserved'});
   }
  }
  for(const d of [...layerDefinitions,...dimensionStyles])d.dxf.signature=signature(d);
  let geometryRecords=null;
  function geometryMetadata(raw,key){let dictHandle=null,inside=false;for(const p of raw){if(p[0]===0&&p[1]==='VERTEX')break;if(p[0]===102)inside=p[1]==='{ACAD_XDICTIONARY';else if(inside&&p[0]===360)dictHandle=String(p[1]).toUpperCase();}if(!dictHandle)return null;if(!geometryRecords)geometryRecords=new Map(records(ss.find(s=>s.name==='OBJECTS')?.pairs||[]).filter(r=>first(r,5)).map(r=>[String(first(r,5)).toUpperCase(),r]));const d=geometryRecords.get(dictHandle);if(!d||first(d,0)!=='DICTIONARY'||key===root.cadLeaderAnnotation?.tag&&root.cadLeaderAnnotation.owner(d)!==String(first(raw,5)).toUpperCase())return null;const at=d.findIndex(p=>p[0]===3&&p[1]===key),pair=d[at+1];if(at<0||![350,360].includes(pair?.[0]))return null;const r=geometryRecords.get(String(pair[1]).toUpperCase());if(!r||first(r,0)!=='XRECORD'||String(first(r,330)).toUpperCase()!==dictHandle)return null;return all(r,1).join('');}
  function entity(r){const type=first(r,0),props=entityProperties(r),make=(kind,data)=>{for(const key of ['a','b','point','center'])if(data[key]&&![data[key].x,data[key].y].every(finite))throw Error('non-finite-coordinate');for(const ps of [data.vertices,data.points,...(data.loops||[])])if(ps&&(!Array.isArray(ps)||!ps.every(p=>finite(p.x)&&finite(p.y))))throw Error('non-finite-coordinate');if(['cadXline','cadRay'].includes(kind)&&Math.hypot(data.b.x-data.a.x,data.b.y-data.a.y)<1e-9)throw Error('zero-construction-direction');if(data.radius!=null&&(!finite(data.radius)||data.radius<=0))throw Error('invalid-radius');if(data.height!=null&&(!finite(data.height)||data.height<=0))throw Error('invalid-text-height');const o={id:uid(kind),type:kind,...props,...data,source:'DXF'};o.dxf={raw:clone(r),ownerId:o.id,...(kind==='cadHatch'?{unitFactor:f}:{})};if(kind==='cadHatch'&&root.cadHatchPatterns?.available(o)){const candidate={...o,patternSource93:'dxf'};try{root.cadHatchPatterns.validate(candidate);o.patternSource93='dxf';}catch{warnings.add('HATCH source pattern is preserved; display density/parameters exceed the supported pattern budget.');}}o.dxf.signature=signature(o);return o;};
   if(num(r,67)!==0)return raw(r,'paper-space-not-editable');
   const normalZ=num(r,230,1),mirroredHatch=type==='HATCH'&&normalZ===-1;
   if(num(r,210)!==0||num(r,220)!==0||(normalZ!==1&&!mirroredHatch)||
      [30,31,32,33,34,35,36,38,39].some(c=>Math.abs(num(r,c))>1e-7)||
      (mirroredHatch&&num(r,30)!==0))return raw(r,'non-planar-ocs-or-elevation');
   try{
    if(type==='SOLID'||type==='TRACE'){if([10,11,12,13].some(c=>first(r,c)==null))return raw(r,'missing-planar-fill-corner');const corners=[point(r,10,f),point(r,11,f),point(r,13,f),point(r,12,f)],near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-9,points=corners.filter((p,i)=>!i||!near(p,corners[i-1]));if(points.length>2&&near(points[0],points.at(-1)))points.pop();if(points.length<3||!points.every(p=>finite(p.x)&&finite(p.y)))return raw(r,'degenerate-planar-fill');const origin=points[0],area=points.reduce((n,p,i)=>{const q=points[(i+1)%points.length];return n+(p.x-origin.x)*(q.y-origin.y)-(p.y-origin.y)*(q.x-origin.x);},0);if(!Number.isFinite(area)||Math.abs(area)<1e-12)return raw(r,'degenerate-planar-fill');if(points.length===4){const es=points.map((a,i)=>({type:'cadLine',a,b:points[(i+1)%4]}));if(root.geometryQuery.intersections(es[0],es[2]).length||root.geometryQuery.intersections(es[1],es[3]).length)return raw(r,'self-crossing-planar-fill');}return make('cadHatch',{points,pattern:'SOLID',opacity:1,sourceBoundaryId:null});}
    if(type==='POINT')return make('cadPoint',{point:point(r,10,f)});
    if(type==='LINE'){const o=make('cadLine',{a:point(r,10,f),b:point(r,11,f)}),cells=[o.a.x,o.a.y,o.b.x,o.b.y].map(v=>Math.floor(v/1000)),n=(Math.abs(cells[0]-cells[2])+1)*(Math.abs(cells[1]-cells[3])+1);return cells.some(v=>!Number.isSafeInteger(v))||n>100000?raw(r,'line-grid-budget-preserved',[o]):o;}
    if(type==='XLINE'||type==='RAY'){const a=point(r,10,f),v=point(r,11,f);return make(type==='XLINE'?'cadXline':'cadRay',{a,b:{x:a.x+v.x,y:a.y+v.y},mode:type==='XLINE'?'line':'ray'});}
    if(type==='ELLIPSE'){const a=num(r,41),b=num(r,42,Math.PI*2),s=((b-a)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)||Math.PI*2;try{const q=make('cadEllipse',{center:point(r,10,f),major:point(r,11,f),ratio:num(r,40),startParam:a,sweepParam:s});root.cadEllipse.validate(q);return q;}catch{return raw(r,'invalid-or-unsupported-ellipse');}}
    if(type==='CIRCLE')return make('cadCircle',{center:point(r,10,f),radius:num(r,40)*f});
    if(type==='ARC'){const a=num(r,50),s=((num(r,51)-a)%360+360)%360;return make('cadArc',{center:point(r,10,f),radius:num(r,40)*f,startAngle:a,sweep:s||360});}
    if(type==='TEXT'||type==='MTEXT'){const m=type==='MTEXT',attach=num(r,71,1),h=num(r,72),v=num(r,73),anchor=!m&&(h||v)&&first(r,11)!=null?point(r,11,f):point(r,10,f),alignment=m?[1,4,7].includes(attach)?'left':[2,5,8].includes(attach)?'center':'right':h===1?'center':h===2?'right':'left';if(!m&&[3,4,5].includes(h))warnings.add('TEXT fit/aligned uses a visual approximation; original record is retained.');if((first(r,7,'Standard').toUpperCase()!=='STANDARD'||!m&&(num(r,41,1)!==1||num(r,51)||num(r,71)))&&!(textStyles.some(s=>s.managed&&s.name.toUpperCase()===first(r,7,'Standard').toUpperCase()&&(m||Math.abs(num(r,41,1)-s.widthFactor)<1e-9&&Math.abs(num(r,51)-s.oblique)<1e-9&&!num(r,71)))&&!/\\[WQfFHCATS]/.test(first(r,1,''))))warnings.add('TEXT/MTEXT uses the bundled display font; source font, width-factor, oblique/mirror and rich formatting are retained in DXF records, with visual approximations.');const rotation=first(r,50)!=null?num(r,50):m&&first(r,11)!=null?Math.atan2(num(r,21),num(r,11))*180/Math.PI:0;return make('cadText',{point:anchor,text:textValue(m?[...all(r,3),first(r,1,'')].join(''):first(r,1,''),m),height:num(r,40,2.5)*f,rotation,alignment,width:m?Math.max(0,num(r,41)*f):0,...(m&&root.cadTextStyles.exactLineSpacingFromDxf(r)!=null?{lineSpacing:root.cadTextStyles.exactLineSpacingFromDxf(r)}:{}),mtext:m,verticalAlignment:m?Math.floor((attach-1)/3):v,textStyle:first(r,7,'Standard'),...(()=>{const style=textStyles.find(s=>s.managed&&s.name.toUpperCase()===first(r,7,'Standard').toUpperCase()),w=num(r,41,1),q=num(r,51),flags=num(r,71),mt=m?first(r,1,'').match(/^\{\\W([0-9.e+-]+);\\Q([0-9.e+-]+);/):null,v={};if(!m){if(Math.abs(w-(style?.widthFactor||1))>1e-10)v.widthFactor=w;if(Math.abs(q-(style?.oblique||0))>1e-10)v.oblique=q;if(flags&2)v.backwards=true;if(flags&4)v.upsideDown=true;}else if(mt){v.widthFactor=Number(mt[1]);v.oblique=Number(mt[2]);}if(!Object.keys(v).length)return{};const out={textOverrides:v,mtext:m};try{root.cadTextStyles.validateOverrides(out);return{textOverrides:v};}catch{return{};}})()});}
    if(type==='SPLINE'){
      const exact=root.cadPolylineFit?.fromDxf(r,f,geometryMetadata(r,'PIENIPLAN_FIT'));
      if(exact?.curveFit?.knots){for(const v of exact.vertices){v.id=uid('cadVertex');if(v.outgoing)v.outgoing.id=uid('cadEdge');}try{const o=make('cadPolyline',exact);root.cadPolyline.validate(o);root.cadPolyline.get(o);return o;}catch{return raw(r,'invalid-exact-spline-frame');}}
      const degree=num(r,71),knots=r.filter(p=>p[0]===40).map(p=>Number(p[1])),weights=r.filter(p=>p[0]===41).map(p=>Number(p[1]));let vertices=[],last=null,nonplanar=false;
      for(const [code,value]of r){if(code===10){last={id:uid('cadVertex'),x:Number(value)*f,y:0,outgoing:{id:uid('cadEdge'),bulge:0}};vertices.push(last);}else if(code===20&&last)last.y=Number(value)*f;else if(code===30&&Math.abs(Number(value))>1e-9)nonplanar=true;}
      const closed=!!(num(r,70)&1);if(!closed&&vertices.length)delete vertices.at(-1).outgoing;
      if(![2,3].includes(degree)||nonplanar||weights.some(n=>!Number.isFinite(n)||Math.abs(n-1)>1e-12)||num(r,73)!==vertices.length||num(r,72)!==knots.length)return raw(r,'unsupported-rational-degree-or-planar-spline');
      try{const o=make('cadPolyline',{closed,vertices,curveFit:{kind:'spline',degree,knots}});root.cadPolyline.validate(o);const es=root.cadPolyline.get(o).edges;if(!es.length||closed&&Math.hypot(es[0].controls[0].x-es.at(-1).controls.at(-1).x,es[0].controls[0].y-es.at(-1).controls.at(-1).y)>1e-6)return raw(r,'nonclosed-spline-domain');if(r.some(p=>p[0]===1001&&p[1]==='PIENIPLAN_FIT'))warnings.add('Stale spline metadata ignored; native SPLINE controls and knots are authoritative.');return o;}catch{return raw(r,'invalid-spline-controls-or-knots');}
    }
    if(type==='POLYLINE'&&num(r,70)&(2|4)){const data=root.cadPolylineFit?.fromDxf(r,f,geometryMetadata(r,'PIENIPLAN_FIT'));if(data){for(const v of data.vertices){v.id=uid('cadVertex');if(v.outgoing)v.outgoing.id=uid('cadEdge');}const o=make('cadPolyline',{...data,...(num(r,70)&128?{linetypeGeneration:true}:{})});root.cadPolyline.validate(o);return o;}warnings.add('External fitted POLYLINE retained read-only: exact frame/refit semantics unavailable or XDATA is stale.');return raw(r,'external-fitted-polyline-preserved');}
    if(type==='LWPOLYLINE'||type==='POLYLINE'){let vertices=[],closed=Boolean(num(r,70)&1);if(type==='POLYLINE'){if(num(r,70)&(8|16|64))return raw(r,'3d-or-mesh-polyline');const start=r.findIndex((p,i)=>i&&p[0]===0&&p[1]==='VERTEX'),head=r.slice(0,start),rs=records(r.slice(start)),startWidth=num(head,40),endWidth=num(head,41);vertices=rs.filter(q=>first(q,0)==='VERTEX').map(q=>({id:uid('cadVertex'),...point(q,10,f),outgoing:{id:uid('cadEdge'),bulge:num(q,42),...(num(q,40,startWidth)*f?{startWidth:num(q,40,startWidth)*f}:{}),...(num(q,41,endWidth)*f?{endWidth:num(q,41,endWidth)*f}:{})}}));if(num(r,70)&(2|4))warnings.add('Legacy fitted POLYLINE control vertices are preserved; native editing uses stored segments.');}else{let current;for(const[c,v]of r){if(c===10){current={id:uid('cadVertex'),x:Number(v)*f,y:0,outgoing:{id:uid('cadEdge'),bulge:0,...(num(r,43)*f?{startWidth:num(r,43)*f,endWidth:num(r,43)*f}:{})}};vertices.push(current);}else if(current&&c===20)current.y=Number(v)*f;else if(current&&c===42)current.outgoing.bulge=Number(v);else if(current&&c===40){if(Number(v)===0)delete current.outgoing.startWidth;else current.outgoing.startWidth=Number(v)*f;}else if(current&&c===41){if(Number(v)===0)delete current.outgoing.endWidth;else current.outgoing.endWidth=Number(v)*f;}}}if(!closed&&vertices.length)delete vertices.at(-1).outgoing;const o=make('cadPolyline',{vertices,closed,...(num(r,70)&128?{linetypeGeneration:true}:{})});try{root.cadPolyline.validate(o);}catch(e){const edges=[];for(let i=0;i<vertices.length-(closed?0:1);i++){const a=vertices[i],b=vertices[(i+1)%vertices.length];if(Math.hypot(a.x-b.x,a.y-b.y)<1e-7)continue;const edge=root.cadPolyline.deriveEdge(a,b,a.outgoing?.bulge||0);edges.push({...edge,id:uid('cadPreview'),cadLayer:props.cadLayer});}return raw(r,'polyline-topology-preserved:'+e.message,edges);}return o;}
    if(type==='INSERT'){
     const fields=nativeEntityHeader(r);
     if(num(fields,66)||num(fields,70,1)!==1||num(fields,71,1)!==1)return raw(r,'attributes-or-array-insert-preserved');
     return make('cadInsert',{blockName:first(fields,2,''),matrix:root.cadBlocks.matrix(point(fields,10,f),num(fields,50),num(fields,41,1),num(fields,42,1))});
    }
    if(type==='LARGE_RADIAL_DIMENSION'){
     const J=root.cadJoggedRadius,at=r.findIndex(p=>p[0]===100&&p[1]==='AcDbRadialDimensionLarge'),body=at<0?[]:r.slice(at+1);
     const preserved=reason=>rawDimensionWithPicture(r,reason,props);
     if(!J||at<0)return preserved('missing-jogged-dimension-subclass');if((num(r,70)&15)!==9||(num(r,70)&~169)!==0)return preserved('unsupported-jogged-dimension-type');if(num(body,40)!==0)return preserved('unsupported-jogged-dimension-field40');
     if([10,20,11,21].some(c=>first(r,c)==null)||[13,23,14,24,15,25].some(c=>first(body,c)==null))return preserved('missing-jogged-dimension-point');
     const center=point(r,10,f),chordPoint=point(body,15,f),radius=Math.hypot(chordPoint.x-center.x,chordPoint.y-center.y),extensionAt=r.findIndex(p=>p[0]===1001&&p[1]==='ACAD_DSTYLE_DIMRADIAL_EXTENSION');let sourceArc=null;
     if(extensionAt>=0){let end=extensionAt+1;while(end<r.length&&r[end][0]>=1000&&r[end][0]!==1001)end++;const ext=r.slice(extensionAt+1,end),values=new Map();if(ext.length!==6)return preserved('unsupported-jogged-radial-extension');for(let i=0;i<ext.length;i+=2){const key=Number(ext[i][1]);if(ext[i][0]!==1070||![387,388,390].includes(key)||values.has(key)||ext[i+1][0]!== (key===387?1070:1040))return preserved('unsupported-jogged-radial-extension');values.set(key,Number(ext[i+1][1]));}if(values.get(387)!==1||[...values.keys()].some(c=>![387,388,390].includes(c)))return preserved('unsupported-jogged-radial-extension');const start=values.get(388),finish=values.get(390);if(!Number.isFinite(start)||!Number.isFinite(finish))return preserved('invalid-jogged-radial-extension');if(start!==0||finish!==0){const norm=a=>(a%360+360)%360,sweep=norm((finish-start)*180/Math.PI);if(sweep<1e-9)return preserved('ambiguous-jogged-radial-extension');sourceArc={startAngle:start*180/Math.PI,sweep};}}
     if(first(r,42)!=null&&Math.abs(num(r,42)*f-radius)>1e-7*Math.max(1,radius))return preserved('inconsistent-jogged-measurement');
     const dstyleAt=dstyleStart(r);if(dstyleAt>=0){for(let i=dstyleAt+1;i<r.length;i++){if(r[i][0]===1001||r[i][0]===1002&&r[i][1]==='}')break;if(r[i][0]===1070&&Number(r[i][1])===50){const angle=Number(r[i+1]?.[1])*180/Math.PI;if(!Number.isFinite(angle)||angle<5-1e-9||angle>90+1e-9)return preserved('unsupported-jog-angle');break;}}}
     const overrides=dimensionOverrides(r),style=dimensionStyles.find(d=>d.name.toUpperCase()===String(first(r,3,'Standard')).toUpperCase()),data={kind:'joggedRadius',center,radius,chordPoint,centerOverride:point(body,13,f),jogPoint:point(body,14,f),labelPoint:point(r,11,f),...(sourceArc?{sourceArc}:{}),...(first(r,53)!=null?{textAngle:num(r,53)}:{})};if(overrides?.jogAngle98==null&&first(style?.dxf?.raw||[],50)!=null&&style?.jogAngle98==null)return preserved('unsupported-jog-angle');try{J.validate(data);}catch{return preserved('invalid-jogged-dimension');}
     const o=make('cadDimension',{...data,styleName:first(r,3,'Standard'),textOverride:textValue(first(r,1,'<>')),styleOverrides:overrides,dxfPresentation:dimensionPictureName(r)}),g=J.geometry(o,{jogAngle:overrides?.jogAngle98??style?.jogAngle98??45,movement:overrides?.fit98?.textMovement??style?.fit98?.textMovement??0});if(!g)return preserved('invalid-jogged-dimension-geometry');o.segments=g.segments;o.dxf.signature=signature(o);o.dxf.geometryKey=root.cadDimensionStyles?.geometryKey(o);return o;
    }
    if(type==='ARC_DIMENSION'){
     const preserved=reason=>rawDimensionWithPicture(r,reason,props);
     if(!root.cadArcLength)return preserved('arc-length-codec-required');
     const at=r.findIndex(p=>p[0]===100&&p[1]==='AcDbArcDimension');
     if(at<0)return preserved('missing-arc-dimension-subclass');
     const body=r.slice(at+1);
     if(num(body,70)!==0)return preserved('native-partial-arc-dimension-preserved');
     const center=point(body,15,f),a=point(body,13,f),b=point(body,14,f),arcPoint=point(r,10,f);
     const radius=Math.hypot(a.x-center.x,a.y-center.y),endRadius=Math.hypot(b.x-center.x,b.y-center.y);
     if(radius<=1e-8||Math.abs(endRadius-radius)>1e-7*Math.max(1,radius))return preserved('noncircular-arc-dimension');
     const angle=p=>Math.atan2(p.y-center.y,p.x-center.x)*180/Math.PI,norm=n=>(n%360+360)%360;
     const startAngle=angle(a),ccw=norm(angle(b)-startAngle),sweep=norm(angle(arcPoint)-startAngle)<=ccw+1e-7?ccw:ccw-360;
     const style=dimensionStyles.find(d=>d.name===first(r,3,'Standard'));
     let arcSymbol=num(style?.dxf?.raw||[],90,0);
     for(let i=0;i<r.length-1;i++)if(r[i][0]===1070&&Number(r[i][1])===90&&r[i+1][0]===1070)arcSymbol=Number(r[i+1][1]);
     const data={kind:'arcLength',center,radius,startAngle,sweep,arcPoint,arcSymbol,
      ...(num(body,71)?{leader:true,leaderPoints:[point(body,16,f),point(body,17,f)]}:{}),
      ...(first(r,53)!=null?{textAngle:num(r,53)}:{})};
     try{root.cadArcLength.validate(data);}catch{return preserved('invalid-arc-length-dimension');}
     const o=make('cadDimension',{...data,styleName:first(r,3,'Standard'),textOverride:textValue(first(r,1,'<>')),
      styleOverrides:dimensionOverrides(r),dxfPresentation:dimensionPictureName(r)});
     o.segments=root.cadAnnotation2.segments(o);
     if(!o.segments.length)return preserved('invalid-arc-length-geometry');
     o.dxf.signature=signature(o);
     o.dxf.geometryKey=root.cadDimensionStyles?.geometryKey(o);
     return o;
    }
    if(type==='DIMENSION'){const kind=num(r,70)&15,definition=point(r,10,f),p1=point(r,13,f),p2=point(r,14,f),label=first(r,11)!=null?point(r,11,f):null;let data;
     if(kind===0||kind===1){const a=kind===0?num(r,50):Math.atan2(p2.y-p1.y,p2.x-p1.x)*180/Math.PI,n={x:-Math.sin(rad(a)),y:Math.cos(rad(a))};data={kind:kind===0?'linear':'aligned',p1,p2,offset:(definition.x-p1.x)*n.x+(definition.y-p1.y)*n.y,...(kind===0?{dimensionAngle:a}:{})};}
     else if(kind===3||kind===4){const edge=point(r,15,f),center=kind===4?definition:{x:(definition.x+edge.x)/2,y:(definition.y+edge.y)/2};data={kind:kind===3?'diameter':'radius',center,radius:Math.hypot(edge.x-center.x,edge.y-center.y),labelPoint:label||edge};if(label&&data.radius>1e-8){const a=Math.atan2(edge.y-center.y,edge.x-center.x),b=Math.atan2(label.y-center.y,label.x-center.x);if((num(r,70)&128)||Math.hypot(Math.cos(a)-Math.cos(b),Math.sin(a)-Math.sin(b))>1e-8)data.radialDirection105={version:1,angle:a*180/Math.PI};}try{if(root.cadRadialPlacement.readHomeDxf(r,f))data.radialDirection105={version:1,angle:Math.atan2(edge.y-center.y,edge.x-center.x)*180/Math.PI,home:true};}catch{return raw(r,'invalid-radial-home-metadata');}}
     else if(kind===6){if(!root.cadOrdinate)return raw(r,'ordinate-codec-required');const axis=(num(r,70)&64)?'x':'y',a=-num(r,51);data={kind:'ordinate',datum:definition,feature:p1,leaderEnd:p2,ordinateAxis:axis,ordinateAngle:a,...(first(r,53)!=null?{textAngle:a+(axis==='x'?90:180)+num(r,53)}:{})};}
     else if(kind===5){const vertex=point(r,15,f);data=root.cadAngularPlacement?.fromNativeThreePoint({vertex,ray1:p1,ray2:p2,arcPoint:definition,labelPoint:label,manualText:Boolean(num(r,70)&128),...(first(r,53)!=null?{textAngle:num(r,53)}:{})})||{kind:'angular',vertex,ray1:p1,ray2:p2,radius:Math.hypot(definition.x-vertex.x,definition.y-vertex.y),...(label?{labelPoint:label}:{})};}
     else if(kind===2){
      const q=point(r,15,f),arc=point(r,16,f);
      const hasLocation=[10,13,14,15,16].every(code=>first(r,code)!=null&&first(r,code+10)!=null);
      // The stored arc point chooses the sector, independent of the endpoint directions.
      const textAngle=first(r,53)==null?undefined:nativeHorizontalAngularRotation(r)??angularPictureRotation(r);
      if(hasLocation)data=root.cadAngularPlacement?.fromNativeTwoLine({
       first:{a:p1,b:p2},second:{a:q,b:definition},arcPoint:arc,labelPoint:label,textAngle,manualText:Boolean(num(r,70)&128),
      });
      if(!data){
       const vertex=root.geometryQuery.intersections({a:p1,b:p2,mode:'line'},{a:definition,b:q,mode:'line'})[0];
       if(!vertex)return raw(r,'parallel-angular-dimension');
       data={kind:'angular',vertex:{x:vertex.x,y:vertex.y},ray1:Math.hypot(p2.x-vertex.x,p2.y-vertex.y)>1e-7?p2:p1,
        ray2:Math.hypot(q.x-vertex.x,q.y-vertex.y)>1e-7?q:definition,radius:Math.hypot(arc.x-vertex.x,arc.y-vertex.y),
        ...(label?{labelPoint:label}:{})};
      }
     }
     else return raw(r,'unsupported-dimension-type-'+kind);
     if((kind===0||kind===1)&&r.some(p=>p[0]===52)){const values=r.filter(p=>p[0]===52);if(values.length!==1||String(values[0][1]).trim()===''||!Number.isFinite(Number(values[0][1]))||!root.cadDimensionOblique)return raw(r,'invalid-dimension-oblique');const a=root.cadDimensionOblique.relative(Number(values[0][1]));if(a!==90)data.oblique104={version:1,angle:a};}
     if((kind===3||kind===4)&&first(r,53)!=null)data.radialOptions99={version:1,textAngle:num(r,53)};
     if((kind===0||kind===1)&&!(num(r,70)&128)&&first(r,53)!=null)data.linearOptions99={version:1,textAngle:num(r,53)};
     if((kind===0||kind===1)&&label&&(num(r,70)&128)){if(!root.cadDimensionText)return raw(r,'dimension-text-codec-required');const style=dimensionStyles.find(d=>d.name===first(r,3,'Standard'));data.dimText96={version:1,point:label,leader:root.cadDimensionText.nativeMove(r,num(style?.dxf?.raw||[],279,2))===1,...(first(r,53)!=null?{rotation:num(r,53)}:{})};}
     const o=make('cadDimension',{...data,styleName:first(r,3,'Standard'),textOverride:textValue(first(r,1,'<>')),styleOverrides:dimensionOverrides(r),dxfPresentation:data.radialDirection105?.home?null:dimensionPictureName(r)});o.segments=root.cadAnnotation2.segments(o);if(!o.segments.length)return raw(r,'invalid-dimension-geometry');o.dxf.signature=signature(o);o.dxf.geometryKey=root.cadDimensionStyles?.geometryKey(o);return o;
    }
    if(type==='HATCH'){
     if(mirroredHatch){
      if(num(r,450))return raw(r,'unsupported-mirrored-hatch-pattern');
      const paths=root.cadHatchBoundaries?.nativePaths(r,f);
      if(!paths?.every(p=>p.boundary))return raw(r,'unsupported-mirrored-hatch-boundary');
      // For a flat -Z OCS, the arbitrary-axis frame reflects model X only.
      // Apply it to both the native outline and the unmodified PAT definition.
      const mirror={a:-1,b:0,c:0,d:1,tx:0,ty:0},radians=num(r,52,45)*Math.PI/180;
      const reflect=boundary=>root.cadTransformOperations.transform(boundary,mirror);
      const boundaryCurves=paths.map(({boundary})=>boundary.type==='cadBoundaryLoop'?
       {...boundary,edges:boundary.edges.map(edge=>edge.type==='cadBezier'?
        {...edge,controls:edge.controls.map(p=>root.cadBlocks.point(mirror,p))}:reflect(edge))}:reflect(boundary));
      if(boundaryCurves.some(boundary=>!boundary||boundary.edges?.some(edge=>!edge)))return raw(r,'unsupported-mirrored-hatch-boundary');
      const o=make('cadHatch',{boundaryCurves,
       hatchPatternTransform:mirror,sourceBoundaryId:null,opacity:num(r,70)?1:.14,pattern:first(r,2,'SOLID'),
       angle:Math.atan2(Math.sin(radians),-Math.cos(radians))*180/Math.PI,patternScale:num(r,41,1),spacingPx:16});
      if(o.pattern!=='SOLID'&&o.patternSource93!=='dxf')return raw(r,'unsupported-mirrored-hatch-pattern');
      root.cadHatchCurves.validate(o);
      return o;
     }
     const data=root.cadHatchCurves?.fromDxf(r,f,geometryMetadata(r,'PIENIPLAN_HATCH'));if(data){const o=make('cadHatch',{...data,pattern:first(r,2,'SOLID'),angle:num(r,52,45),patternScale:num(r,41,1),spacingPx:16});root.cadHatchCurves.validate(o);return o;}const native=root.cadHatchBoundaries?.nativePaths(r,f);if(native?.every(p=>p.boundary)){const o=make('cadHatch',{boundaryCurves:native.map(p=>p.boundary),sourceBoundaryId:null,opacity:num(r,70)?1:.14,pattern:first(r,2,'SOLID'),angle:num(r,52,45),patternScale:num(r,41,1),spacingPx:16});root.cadHatchCurves.validate(o);return o;}const loops=[];let i=r.findIndex(p=>p[0]===91);const n=num(r,91);if(i<0||n<1||n>10000)return raw(r,'invalid-hatch-boundary');for(let j=0;j<n;j++){while(++i<r.length&&r[i][0]!==92){}if(i===r.length)return raw(r,'invalid-hatch-path');const flags=Number(r[i][1]);let count=0,loop=[],current=null;
      if(flags&2){while(++i<r.length&&r[i][0]!==97){const[c,v]=r[i];if(c===93)count=Number(v);if(c===10){current={x:Number(v)*f,y:0};loop.push(current);}else if(c===20&&current)current.y=Number(v)*f;else if(c===42&&Number(v)!==0)return raw(r,'curved-hatch-boundary-preserved');}if(loop.length!==count||loop.length<3)return raw(r,'invalid-hatch-loop');}
      else{const edges=[];let edge=[];while(++i<r.length&&r[i][0]!==97){if(r[i][0]===93)count=Number(r[i][1]);else if(r[i][0]===72){if(edge.length)edges.push(edge);edge=[r[i]];}else if(edge.length)edge.push(r[i]);}if(edge.length)edges.push(edge);if(edges.length!==count||edges.some(e=>Number(first(e,72))!==1))return raw(r,'curved-hatch-edge-boundary-preserved');for(const e of edges){const a=point(e,10,f),b=point(e,11,f);if(loop.length&&Math.hypot(loop.at(-1).x-a.x,loop.at(-1).y-a.y)>1e-6)return raw(r,'unordered-hatch-edge-boundary-preserved');if(!loop.length)loop.push(a);loop.push(b);}if(loop.length>1&&Math.hypot(loop[0].x-loop.at(-1).x,loop[0].y-loop.at(-1).y)<1e-6)loop.pop();if(loop.length<3)return raw(r,'invalid-hatch-edge-loop');}
      const sources=Number(r[i]?.[1]||0);i+=sources;loops.push(loop);}const o=make('cadHatch',{points:loops[0],loops,pattern:first(r,2,'SOLID'),angle:num(r,52,45),patternScale:num(r,41,1),spacingPx:16,sourceBoundaryId:null,opacity:num(r,70)?1:.14});if(o.pattern!=='SOLID'&&o.patternSource93!=='dxf')warnings.add('HATCH source pattern is preserved; unsupported or dense pattern uses the existing basic display.');return o;}
    if(type==='LEADER'){const ps=[];let q;for(const[c,v]of r){if(c===10){q={x:Number(v)*f,y:0};ps.push(q);}else if(c===20&&q)q.y=Number(v)*f;}if(ps.length<2)return raw(r,'invalid-leader');if(![0,1].includes(num(r,71,1)))return raw(r,'unsupported-leader-arrowhead-flag');return make('cadLeader',{points:ps,text:'',height:num(r,40,2.5)*f,styleName:String(first(r,3,'Standard'))});}
    return raw(r,'unsupported-entity');
   }catch(e){return raw(r,'invalid-or-unrepresentable-'+type+':'+e.message);}
  }
  const paperTextRegistered=tables.some(r=>first(r,0)==='APPID'&&String(first(r,2,'')).toUpperCase()===root.cadTextStyles?.paperTextTag);
  const sheetScaleRegistered=tables.some(r=>first(r,0)==='APPID'&&String(first(r,2,'')).toUpperCase()===root.cadDimensionStyles?.sheetScaleTag);
  const plotScalesRegistered=tables.some(r=>first(r,0)==='APPID'&&String(first(r,2,'')).toUpperCase()===root.cadPlotAnnotationScales?.tag);
  const annotationWarning=message=>warnings.add(message);
  const restoreAnnotationModes=scope=>{
   for(const o of scope){
    root.cadTextStyles?.readPaperTextDxf?.(o,paperTextRegistered,annotationWarning);
    root.cadDimensionStyles?.readSheetScaleDxf?.(o,sheetScaleRegistered,annotationWarning);
    root.cadPlotAnnotationScales?.readDxf(o,plotScalesRegistered,annotationWarning);
   }
  };
  const physicalBlockMembers=new Map();
  let block=null;for(const r of records(ss.find(s=>s.name==='BLOCKS')?.pairs||[])){const type=first(r,0);if(type==='BLOCK'){block={name:first(r,2,''),base:point(r,10,f),rawHeader:clone(r),rawRecords:[]};rawBlocks.push(block);}else if(type==='ENDBLK'){if(block)block.rawEnd=clone(r);block=null;}else if(block)block.rawRecords.push(r);}
  for(const b of rawBlocks){if(/^\*MODEL_SPACE$|^\*PAPER_SPACE/i.test(b.name))continue;try{const members=b.rawRecords.map(entity);root.cadLeaderAnnotation?.reconnect(members,{factor:f,metadata:o=>geometryMetadata(o.dxf.raw,root.cadLeaderAnnotation.tag),signature,blocks:rawBlocks,warn:message=>warnings.add(message)});restoreAnnotationModes(members);const def={name:b.name,base:{x:0,y:0},dxfBase:b.base,dxfHeader:b.rawHeader,dxfEnd:b.rawEnd,readonly:b.name.includes('|')||Boolean(num(b.rawHeader,70)&(4|8|16|32)),objects:members.map(o=>root.cadBlocks.transformLeaf(o,root.cadBlocks.matrix({x:-b.base.x,y:-b.base.y}),{approximate:true}))};blockDefinitions.push(def);if(!def.readonly&&members.some(o=>o.type==='cadDimension'))physicalBlockMembers.set(def,members);}catch(e){b.invalid=String(e.message);warn('BLOCK',b.name+':'+e.message);}}
  for(const d of blockDefinitions){const record=tables.find(r=>first(r,0)==='BLOCK_RECORD'&&String(first(r,2,'')).toUpperCase()===d.name.toUpperCase());if(record&&first(record,70)!=null){const code=num(record,70);if(root.cadBlocks.unitCode(code))d.insertionUnits95={version:1,unitCode:code,coordinateFactor:f};else warnings.add('Unsupported block insertion units retained in archived table: '+d.name);}}
  // Remove invalid dependency graphs independently; keep their source records for export.
  const dependencyMap=new Map(blockDefinitions.map(d=>[d.name.toUpperCase(),d])),invalid=new Set(),costs=new Map(),heights=new Map();
  function visit(name,path=new Set(),depth=0){const k=name.toUpperCase(),d=dependencyMap.get(k);if(!d||path.has(k)||depth>32||invalid.has(k))throw Error('invalid-block-graph');if(costs.has(k)){if(depth+heights.get(k)>32)throw Error('deep-block-graph');return costs.get(k);}const next=new Set(path);next.add(k);let total=0,h=0;for(const o of d.objects){total+=o.type==='cadInsert'?(root.cadBlocks.matrixValid(o.matrix)?visit(o.blockName,next,depth+1):(()=>{throw Error('invalid-block-matrix');})()):root.cadBlocks.memberCost(o);if(o.type==='cadInsert')h=Math.max(h,1+heights.get(o.blockName.toUpperCase()));if(total>100000)throw Error('block-expansion-budget');}heights.set(k,h);costs.set(k,total);return total;}
  for(const d of blockDefinitions)try{visit(d.name);}catch(e){invalid.add(d.name.toUpperCase());warn('BLOCK',d.name+':'+e.message);}
  for(let i=blockDefinitions.length-1;i>=0;i--)if(invalid.has(blockDefinitions[i].name.toUpperCase()))blockDefinitions.splice(i,1);

  const objects=model.map(r=>{counts[first(r,0)]=(counts[first(r,0)]||0)+1;const o=entity(r);if(o.type==='cadInsert'&&!blockDefinitions.some(d=>d.name.toUpperCase()===o.blockName.toUpperCase()))return raw(r,'unavailable-block-definition');return o;}),validNames=new Set(blockDefinitions.map(d=>d.name.toUpperCase())),preservedBlocks=rawBlocks.filter(b=>!validNames.has(b.name.toUpperCase())&&!/^\*MODEL_SPACE$|^\*PAPER_SPACE/i.test(b.name));
  root.cadLeaderAnnotation?.reconnect(objects,{factor:f,metadata:o=>geometryMetadata(o.dxf.raw,root.cadLeaderAnnotation.tag),signature,blocks:rawBlocks,warn:message=>warnings.add(message)});
  restoreAnnotationModes(objects);
  // Expand only finite native dimension pictures into read-only display geometry.
  const pictureBlocks=new Map(blockDefinitions.map(d=>[d.name.toUpperCase(),d]));
  function nativePicturePreview(instance){
   const leaves=[];
   let budget=0;
   function walk(instance,path=new Set(),depth=0){
    const key=instance.blockName.toUpperCase(),definition=pictureBlocks.get(key);
    if(!definition||path.has(key)||depth>32)throw Error('unsafe-native-picture');
    const next=new Set(path);
    next.add(key);
    for(const child of definition.objects){
     if(child.type==='cadInsert'){
      walk({...child,matrix:root.cadBlocks.multiply(instance.matrix,child.matrix)},next,depth+1);
     }else{
      if(['cadDxfRecord','cadDimension'].includes(child.type))throw Error('opaque-native-picture');
      budget+=root.cadBlocks.memberCost(child);
      if(budget>100000)throw Error('native-picture-budget');
      leaves.push(root.cadBlocks.transformLeaf(child,instance.matrix,{approximate:true}));
     }
    }
   }
   try{walk(instance);return leaves;}catch{return [];}
  }
  for(const o of [...objects,...blockDefinitions.flatMap(d=>d.objects)]){
   if(o.type==='cadDxfRecord'&&['LARGE_RADIAL_DIMENSION','ARC_DIMENSION'].includes(o.recordType)&&o.preview[0]?.type==='cadInsert')
    o.preview=nativePicturePreview(o.preview[0]);
  }
  // Resolve source handles only within their model/block owner scope, after all
  // records exist. Foreign, stale, missing or ambiguous links stay detached.
  if(root.cadHatchBoundaries)for(const scope of [objects,...blockDefinitions.map(d=>d.objects)]){
    const handles=new Map();for(const o of scope){const h=first(o.dxf?.raw||o.rawGroups||[],5);if(h){const key=String(h).toUpperCase();handles.set(key,handles.has(key)?null:o);}}
    for(let i=0;i<scope.length;i++){const o=scope[i],r=o.dxf?.raw;if(!root.cadHatchCurves.is(o)||!num(r||[],71))continue;const paths=root.cadHatchBoundaries.nativePaths(r,f);if(!paths||paths.length!==o.boundaryCurves.length||paths.some(p=>!p.handles.length))continue;const groups=paths.map(p=>p.handles.map(h=>handles.get(h)));if(groups.some(g=>g.some(q=>!q||q.id===o.id)))continue;
      const B=root.cadHatchBoundaries,actual=root.cadHatchCurves.loops(o),links=groups.map((g,j)=>{
        const id=o.boundaryCurves[j].id,expected=B.fromEdges(actual[j],id);
        if(!expected)return null;
        const whole=B.assemble(g,id);
        if(whole&&B.equivalent(whole,expected))return{boundary:whole,walk:null};
        const linked=B.resolvePartial(g,id,{expected,includeExteriors:j>0});
        return linked?{...linked,boundary:o.boundaryTransform?expected:o.boundaryCurves[j]}:null;
      });
      if(links.some(link=>!link)){warnings.add('Stale HATCH boundary association left detached: '+o.id);continue;}
      const ids=groups.map(g=>g.map(q=>q.id)),partial=links.some(link=>link.walk);
      const simple=!partial&&groups.every(g=>g.length===1&&root.cadHatchCurves.closed(g[0]));
      const after={...o,boundaryCurves:links.map(link=>link.boundary),sourceBoundaryId:ids[0][0],...(simple?{sourceBoundaryIds:ids.map(g=>g[0])}:{boundarySourceGroups95:ids}),...(partial?{boundaryFace120:links.map(link=>link.walk)}:{})};
      delete after.boundaryTransform;after.dxf={...o.dxf};after.dxf.signature=signature(after);scope[i]=after;
    }
  }
  for(const o of [...objects,...blockDefinitions.flatMap(d=>d.objects)])if(o.type==='cadDimension'&&!dimensionStyles.some(d=>d.name.toUpperCase()===o.styleName.toUpperCase())){const style=root.cadDimensionStyles?root.cadDimensionStyles.defaults(o.styleName):{name:o.styleName,textHeight:2.5,arrowSize:2.5,overallScale:100,precision:0,units:'mm',lengthFactor:1,arrow:'closed'};dimensionStyles.push(style);warnings.add('Missing DIMSTYLE preserved through a fallback: '+o.styleName);}
  const nativeBlockScopes=blockDefinitions.filter(d=>physicalBlockMembers.has(d));
  const nativeDimensions104=root.cadDimensionAssociation?.nativeDxf.readScopes([
    {objects},...nativeBlockScopes.map(d=>({objects:physicalBlockMembers.get(d),blockHeader:d.dxfHeader}))
  ],records(ss.find(s=>s.name==='OBJECTS')?.pairs||[]),f);
  for(const warning of nativeDimensions104?.warnings||[])warnings.add(warning);
  for(const d of nativeBlockScopes){
    const linked=new Map(physicalBlockMembers.get(d).filter(o=>o.type==='cadDimension'&&o.association).map(o=>[o.id,o]));
    if(linked.size){
      const matrix=root.cadBlocks.matrix({x:-d.dxfBase.x,y:-d.dxfBase.y});
      d.objects=d.objects.map(o=>linked.has(o.id)?root.cadBlocks.transformLeaf(linked.get(o.id),matrix,{approximate:true}):o);
    }
  }
  const appearanceDefaults={version:1};if(root.dxfAppearanceVariables)for(const name of root.cadCreationAppearance.ids)try{const value=root.dxfAppearanceVariables.read(records(ss.find(s=>s.name==='OBJECTS')?.pairs||[]),name);if(value!==undefined)appearanceDefaults[root.cadCreationAppearance.slot(name)]=value;}catch(error){warnings.add('Opaque '+name+' dictionary retained: '+error.message);}
  const currentStrokeRows=header.map((p,i)=>p[0]===9&&p[1]==='$CELTSCALE'?i:-1).filter(i=>i>=0),currentStrokePair=currentStrokeRows.length===1?header[currentStrokeRows[0]+1]:null,currentLinetypeScale=currentStrokePair?.[0]===40?Number(currentStrokePair[1]):NaN,currentStrokeValid=Number.isFinite(currentLinetypeScale)&&currentLinetypeScale>0&&currentLinetypeScale<=1e9;if(currentStrokeRows.length&&!currentStrokeValid){warn('HEADER:$CELTSCALE','unsupported-current-stroke');warnings.add('Current object linetype scale was not activated; original header retained.');}
  const generationRows=header.map((p,i)=>p[0]===9&&p[1]==='$PLINEGEN'?i:-1).filter(i=>i>=0),generationPair=generationRows.length===1?header[generationRows[0]+1]:null,polylineGeneration=generationPair?.[0]===70&&String(generationPair[1]).trim()!==''?Number(generationPair[1]):NaN,generationValid=[0,1].includes(polylineGeneration);if(generationRows.length&&!generationValid){warn('HEADER:$PLINEGEN','unsupported-current-polyline-generation');warnings.add('Current polyline generation was not activated; original header retained.');}
  const ucs96=root.cadUcsDxf?.read(header,tables,f);for(const warning of ucs96?.warnings||[])warnings.add(warning);
  root.cadBlocks.validate(blockDefinitions,objects);const archive={...(nativeDimensions104?.provenance?{dimensionAssociations104:nativeDimensions104.provenance}:{}),...(ucs96?.opaqueCurrent?{ucsOpaqueCurrent96:true}:{}),version:getHeader('$ACADVER','AC1009'),unitCode,unitFactor:f,sections:ss.filter(s=>!['BLOCKS','ENTITIES'].includes(s.name)),preservedBlocks,sourceObjectCount:model.length,hatchHandles95:[...new Set([...model,...rawBlocks.flatMap(b=>b.rawRecords)].filter(r=>first(r,0)==='HATCH').map(r=>String(first(r,5,'')).toUpperCase()).filter(Boolean))],diagnostics:clone(diagnostics),warnings:[...warnings]};let dimassoc96=Number(getHeader('$DIMASSOC',NaN));try{const value=root.dxfDimensionVariable?.read(records(ss.find(s=>s.name==='OBJECTS')?.pairs||[]));if(value!==undefined)dimassoc96=value;}catch(error){warnings.add('Opaque DIMASSOC dictionary retained: '+error.message);}const baseIndex96=header.findIndex(p=>p[0]===9&&p[1]==='$INSBASE');let insertionBase96={x:0,y:0};if(baseIndex96>=0){let end=baseIndex96+1;while(end<header.length&&header[end][0]!==9)end++;const data=header.slice(baseIndex96+1,end);insertionBase96=point(data,10,f);if(!finite(insertionBase96.x)||!finite(insertionBase96.y))throw Error('invalid-block-base');}return{...(generationValid?{polylineGeneration}:{}),...(currentStrokeValid?{currentLinetypeScale}:{}),...(Object.keys(appearanceDefaults).length>1?{appearanceDefaults}:{}),...(Number.isFinite(Number(getHeader('$DIMDLI',NaN)))&&Number(getHeader('$DIMDLI',-1))>=0?{dimdli:Number(getHeader('$DIMDLI'))*f}:{}),...([0,1,2].includes(dimassoc96)?{dimassoc:dimassoc96}:{}),...(Number(getHeader('$SNAPSTYL',0))===1?{isoplane:['left','top','right'][Number(getHeader('$SNAPISOPAIR',0))]||'left'}:{}),...(dimensionCurrent?{dimensionCurrent}:{}),insertionBase:insertionBase96,...(ucs96?.profile?{ucs:ucs96.profile}:{}),...(Number.isFinite(Number(getHeader('$PLINEWID',NaN)))&&Number(getHeader('$PLINEWID',-1))>=0?{polylineWidth:Number(getHeader('$PLINEWID',0))*f}:{}),currentLayer:layerName(String(getHeader('$CLAYER','0'))),currentTextStyle:currentTextStyleName(textStyles,currentTextStyleHeader(header)),cadLengthPrecision:lengthPrecisionHeader(header),linetypeScale:Number(getHeader('$LTSCALE',1))>0?Number(getHeader('$LTSCALE',1)):1,objects,blockDefinitions,dimensionStyles,textStyles,layerDefinitions,archive,diagnostics,warnings:[...warnings],counts,nextId:seq+1,unitFactor:f};
 }
 function nativePolylineIdentity(o,factor=1){
  const raw=o?.dxf?.raw;
  if(o?.type!=='cadPolyline'||o.curveFit||!raw?.length||o.dxf.ownerId!==o.id||first(raw,0)!=='POLYLINE')return null;
  const split=raw.findIndex(([code],index)=>index>0&&code===0);
  if(split<0)return null;
  const head=raw.slice(0,split);
  if(![0,1,128,129].includes(num(head,70))||[10,20,30,38,39,210,220].some(code=>num(head,code)!==0)||num(head,230,1)!==1)return null;
  let original;
  try{original=JSON.parse(o.dxf.signature);}catch{return null;}
  if(original?.type!=='cadPolyline'||original.curveFit||!Array.isArray(original.vertices))return null;
  const children=records(raw.slice(split)),end=children.pop();
  if(!end||first(end,0)!=='SEQEND'||children.length!==original.vertices.length)return null;
  const handle=record=>String(first(record,5,'')).toUpperCase();
  const ids=[handle(head),...children.map(handle),handle(end)];
  if(ids.some(id=>!/^[1-9A-F][0-9A-F]*$/.test(id))||new Set(ids).size!==ids.length)return null;
  const plain=(record,codes)=>record.every(([code])=>codes.includes(code));
  const layer=first(head,8,'0');
  if(!plain(end,[0,5,8,100,330])||first(end,8,layer)!==layer)return null;
  const vertices=new Map();
  for(const [index,record] of children.entries()){
   const vertex=original.vertices[index],p=point(record,10,factor);
   if(first(record,0)!=='VERTEX'||first(record,8,layer)!==layer||!plain(record,[0,5,8,10,20,30,40,41,42,70,100,330])||
      record.some(([code,value])=>code===100&&!['AcDbEntity','AcDbVertex','AcDb2dVertex'].includes(value))||
      num(record,70)!==0||num(record,30)!==0||p.x!==vertex?.x||p.y!==vertex?.y||
      typeof vertex?.id!=='string'||vertices.has(vertex.id))return null;
   vertices.set(vertex.id,ids[index+1]);
  }
  return {vertices,seqend:handle(end)};
 }
 function nativePolylineRetainedHandles(source,next){
  if(!source||next?.type!=='cadPolyline'||next.curveFit)return new Set();
  return new Set([source.seqend,...next.vertices.map(vertex=>source.vertices.get(vertex.id)).filter(Boolean)]);
 }
 const foreignRaw=object=>object.dxf?.raw||object.rawGroups||[];
 const ownsForeignRaw=object=>!object.dxf?.ownerId||object.dxf.ownerId===object.id;
 function hasRestorationHandleConflict(restored,objects,blockDefinitions){
  const handles=new Set();
  function* ownedHandles(object){
   if(!ownsForeignRaw(object))return;
   for(const [code,value] of foreignRaw(object)){
    if(code!==5&&code!==105)continue;
    const handle=nativeHandle(value);
    if(handle&&handle!=='0')yield handle;
   }
  }
  for(const object of restored)for(const handle of ownedHandles(object)){
   if(handles.has(handle))return true;
   handles.add(handle);
  }
  if(!handles.size)return false;
  const overlaps=object=>{for(const handle of ownedHandles(object))if(handles.has(handle))return true;return false;};
  return objects.some(overlaps)||blockDefinitions.some(definition=>definition.objects.some(overlaps));
 }
 function* foreignDxfTargets(objects,blockDefinitions,archive,excluded=new Set()){
  const dictionaries=new Set();
  function* inspectEntity(raw,owned,managedArcSpan=false){
   let inDictionary=false;
   const pointer=managedArcSpan?root.cadArcLength?.readDxfSpan(raw)?.pointer:null;
   for(const pair of raw){
    const [code,value]=pair;
    if(code===1005&&pair!==pointer)yield nativeHandle(value);
    if(!owned)continue;
    if(code===102)inDictionary=String(value).trim()==='{ACAD_XDICTIONARY';
    else if(inDictionary&&code===360)dictionaries.add(nativeHandle(value));
   }
  }
  for(const scope of [objects,...blockDefinitions.map(definition=>definition.objects)]){
   for(const object of scope){
    if(scope===objects&&excluded.has(object.id))continue;
    yield* inspectEntity(foreignRaw(object),ownsForeignRaw(object),object.type==='cadDimension'&&object.kind==='arcLength');
   }
  }
  for(const definition of archive?.preservedBlocks||[]){
   for(const raw of definition.rawRecords||[])yield* inspectEntity(raw,true);
  }
  if(!dictionaries.size)return;
  const objectSection=archive?.sections?.find(section=>section.name==='OBJECTS');
  const archived=new Map(records(objectSection?.pairs||[]).map(record=>[nativeHandle(first(record,5)),record]));
  const visited=new Set();
  for(const key of dictionaries){
   if(visited.has(key))continue;
   visited.add(key);
   const record=archived.get(key);
   if(!record)continue;
   const kind=first(record,0);
   if(kind==='DICTIONARY'||kind==='ACDBDICTIONARYWDFLT'){
    for(let i=1;i<record.length;i++){
     const [code,value]=record[i];
     if((code===350||code===360)&&record[i-1][0]===3){
      const entry=nativeHandle(value);
      if(!visited.has(entry))dictionaries.add(entry);
     }
    }
   }else if(kind==='XRECORD'){
    const body=record.findIndex(([code,value])=>code===100&&value==='AcDbXrecord');
    if(body<0)continue;
    for(let i=body+1;i<record.length;i++){
     const [code,value]=record[i];
     if(code===1005||code>=330&&code<=369)yield nativeHandle(value);
    }
   }
  }
 }
 function hasOpaqueDimensionTarget(archive,handles){
  const section=archive?.sections?.find(section=>section.name==='OBJECTS');
  if(!handles.size||!section)return false;
  const managed=new Set((archive.dimensionAssociations104?.managed||[]).map(([, ,handle])=>nativeHandle(handle)));
  for(const record of records(section.pairs)){
   if(first(record,0)!=='DIMASSOC'||managed.has(nativeHandle(first(record,5))))continue;
   let body=false;
   for(const [code,value] of fieldsOutsideAppData(record)){
    if(code===100&&value==='AcDbDimAssoc')body=true;
    // The 330 in the subclass is the dimension; the header 330 is its dictionary.
    if((code===331||code===332||body&&code===330)&&handles.has(nativeHandle(value)))return true;
   }
  }
  return false;
 }
 function hasForeignEraseDependency(changes,objects,blockDefinitions,archive,additionalHandles=[]){
  const removedIds=new Set(),removedHandles=new Set(additionalHandles.map(nativeHandle).filter(handle=>handle&&handle!=='0'));
  for(const {before,after} of changes){
   if(!before||after)continue;
   removedIds.add(before.id);
   if(!ownsForeignRaw(before))continue;
   for(const [code,value] of foreignRaw(before))if(code===5){
    const key=nativeHandle(value);
    if(key&&key!=='0')removedHandles.add(key);
   }
  }
  if(!removedHandles.size)return false;
  if(hasOpaqueDimensionTarget(archive,removedHandles))return true;
  for(const target of foreignDxfTargets(objects,blockDefinitions,archive,removedIds))if(removedHandles.has(target))return true;
  return false;
 }
 const nativeHandle=value=>String(value??'').trim().toUpperCase();
 const recordHandle=record=>nativeHandle(first(record,5));
 function dimensionPacketHandles(objectRecords){
  return new Set(objectRecords.filter(record=>first(record,0)==='DIMASSOC').map(recordHandle).filter(Boolean));
 }
 function withoutRetiredReactors(raw,retired){
  if(!retired.size)return raw;
  const result=[];
  let changed=false,depth=0;
  for(let i=0;i<raw.length;i++){
   const pair=raw[i],[code,value]=pair;
   if(code===102&&depth===0&&value==='{ACAD_REACTORS'){
    const end=raw.findIndex(([c],index)=>index>i&&c===102);
    if(end>=0&&raw[end][1]==='}'){
     const group=raw.slice(i+1,end),retained=group.filter(([c,v])=>c!==330||!retired.has(nativeHandle(v)));
     if(retained.length!==group.length){
      changed=true;
      if(retained.length)result.push(pair,...retained,raw[end]);
      i=end;
      continue;
     }
    }
   }
   if(code===102){
    if(String(value).startsWith('{'))depth++;
    else if(value==='}'&&depth)depth--;
   }
   result.push(pair);
  }
  return changed?result:raw;
 }
 const handlePointer=code=>code===1005||(code>=320&&code<=369);
 function extensionOwners(raw){
  let owner='';
  const extensions=[];
  for(let i=0;i<raw.length;i++){
   const [code,value]=raw[i];
   if(code===0)owner='';
   else if(code===5)owner=nativeHandle(value);
   else if(owner&&code===102&&value==='{ACAD_XDICTIONARY'&&raw[i+1]?.[0]===360&&
      raw[i+2]?.[0]===102&&raw[i+2][1]==='}')extensions.push([owner,nativeHandle(raw[i+1][1])]);
  }
  return extensions;
 }
 function objectOwner(record){
  let depth=0;
  for(const [code,value] of record){
   if(code===100)break;
   if(code===102){if(String(value).startsWith('{'))depth++;else if(value==='}')depth--;}
   if(code===330&&!depth)return nativeHandle(value);
  }
  return '';
 }
 function planErasedExtensions(changes,objects,blockDefinitions,archive,{blockMembers=false,dimensionPackets}={}){
  const removed=new Set(),roots=[];
  for(const {before,after} of changes){
   if(!before||after)continue;
   removed.add(before.id);
   if(before.dxf?.ownerId&&before.dxf.ownerId!==before.id)continue;
   const raw=before.dxf?.raw||[];
   roots.push(...extensionOwners(raw));
  }
  if(!roots.length)return null;
  const unproven=blockMembers?{blocked:true}:null;
  const section=archive?.sections?.find(item=>item.name==='OBJECTS');
  if(!section?.pairs.length||new Set(roots.map(([,key])=>key)).size!==roots.length)return unproven;
  const ordered=records(section.pairs),byHandle=new Map();
  ordered.forEach((record,index)=>{
   const key=recordHandle(record);
   if(key)byHandle.set(key,byHandle.has(key)?null:{key,index,record});
  });
  const trees=[];
  for(const [owner,key] of roots){
   const tree=new Map(), pending=[[owner,key]];
   let complete=true;
   while(pending.length&&complete){
    const [parent,id]=pending.pop(), item=byHandle.get(id);
    if(!item||tree.has(id)||objectOwner(item.record)!==parent){complete=false;break;}
    const kind=first(item.record,0), subclass=first(item.record,100);
    if(kind==='DICTIONARY'&&subclass==='AcDbDictionary'){
     for(let i=1;i<item.record.length;i++){
      const [code,value]=item.record[i];
      if(code===3&&![350,360].includes(item.record[i+1]?.[0])){complete=false;break;}
      if((code===350||code===360)&&item.record[i-1][0]===3)pending.push([id,nativeHandle(value)]);
     }
    }else if(kind==='DIMASSOC'&&subclass==='AcDbDimAssoc'&&blockMembers&&dimensionPackets?.get(id)===parent){
     // The native dimension planner verified the whole packet and prepared its source reactor changes.
    }else if(kind!=='XRECORD'||subclass!=='AcDbXrecord'){complete=false;break;}
    tree.set(id,item);
   }
   if(complete)trees.push(tree);
  }
  if(!trees.length||blockMembers&&trees.length!==roots.length)return unproven;
  const entries=trees.flatMap(tree=>[...tree.values()]).sort((a,b)=>a.index-b.index);
  const candidates=new Set(entries.map(item=>item.key));
  if(candidates.size!==entries.length)return unproven;
  const inbound=raw=>raw?.some(([code,value])=>handlePointer(code)&&candidates.has(nativeHandle(value)));
  const inspect=object=>inbound(object.dxf?.raw||object.rawGroups)||inbound(object.dxf?.leaderAnnotation107?.raw)||
   inbound(object.dxf?.leaderAnnotation107?.glyphRaw);
  if(objects.some(object=>(blockMembers||!removed.has(object.id))&&inspect(object)))return {blocked:true};
  for(const definition of blockDefinitions){
   if(inbound(definition.dxfHeader)||inbound(definition.dxfEnd)||definition.objects.some(inspect))return {blocked:true};
  }
  for(const definition of archive.preservedBlocks||[]){
   if(inbound(definition.rawHeader)||inbound(definition.rawEnd)||definition.rawRecords?.some(inbound))return {blocked:true};
  }
  if(archive.sections.some(item=>item!==section&&inbound(item.pairs))||
    ordered.some(record=>!candidates.has(recordHandle(record))&&inbound(record)))return {blocked:true};
  return {entries};
 }
 function applyErasedExtensions(archive,entries,restore){
  const sections=archive?.sections, index=sections?.findIndex(item=>item.name==='OBJECTS')??-1;
  if(index<0)throw Error('stale-dxf-erase-records');
  const section=sections[index],ordered=records(section.pairs),positions=new Map(),duplicates=new Set();
  ordered.forEach((record,i)=>{
   const handle=recordHandle(record);
   if(positions.has(handle))duplicates.add(handle);
   positions.set(handle,i);
  });
  if(entries.some(item=>duplicates.has(item.key)||(restore?positions.has(item.key):
      JSON.stringify(ordered[positions.get(item.key)])!==JSON.stringify(item.record))))throw Error('stale-dxf-erase-records');
  const removed=new Set(entries.map(item=>item.key));
  const next=restore?ordered.slice():ordered.filter(record=>!removed.has(recordHandle(record)));
  if(restore)for(const item of entries)next.splice(Math.min(item.index,next.length),0,item.record);
  const start=section.pairs.findIndex(([code])=>code===0), nextSections=sections.slice();
  nextSections[index]={...section,pairs:(start<0?section.pairs:section.pairs.slice(0,start)).concat(next.flat())};
  return {...archive,sections:nextSections};
 }
 root.architecturalDxf=Object.freeze({capability:'cad.dxf.roundtrip.v1',decode,parse,pairs,sections,records,first,num,point,currentTextStyleName,currentTextStyleHeader,lengthPrecisionHeader,signature,aci,properties,visibilityPair,isInvisible,fieldsOutsideAppData,insertBlockName,dimensionPictureName,attributedInsert,arrayInsert,arrayOffsets,canFlattenArray,attributedInsertLifter,applyAddedBlockRecords,attributeCarrierShared,blockAttribute,attributeValues,planAttributeValues,nativePolylineIdentity,nativePolylineRetainedHandles,foreignDxfTargets,hasOpaqueDimensionTarget,hasForeignEraseDependency,hasRestorationHandleConflict,dimensionPacketHandles,withoutRetiredReactors,planErasedExtensions,applyErasedExtensions});
})();

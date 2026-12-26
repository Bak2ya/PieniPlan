/* Local, bounded raster line extraction and authoring-only provenance. No network or model mutation. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},capability='plan.recognition.reference.v1';
 const fail=code=>{throw Error('reference-recognition:'+code);},point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),positive=n=>Number.isFinite(n)&&n>0;
 const abort=signal=>{if(signal?.aborted){const error=Error('Reference recognition cancelled');error.name='AbortError';throw error;}};
 const required=objects=>(objects||[]).some(o=>Object.hasOwn(o,'recognitionReference110'));
 function validateProfile(p){
  if(!p||p.version!==1||p.method!=='orthogonal-raster-v1'||typeof p.referenceId!=='string'||!p.referenceId||p.referenceId.length>255||!['image','pdf'].includes(p.inputKind)||!Number.isInteger(p.page)||p.page<1||!/^[a-f0-9]{64}$/.test(p.sourceHash||''))fail('profile');
  if(!positive(p.scale)||!point(p.origin)||!positive(p.sourceSize?.width)||!positive(p.sourceSize?.height)||!positive(p.knownLengthMm)||!Array.isArray(p.localCalibration)||p.localCalibration.length!==2||!p.localCalibration.every(point))fail('calibration');
  if(![p.rasterSize?.width,p.rasterSize?.height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096)||p.rasterSize.width*p.rasterSize.height>4_000_000)fail('raster-size');
  const [a,b]=p.localCalibration,expected=Math.hypot(a.x-b.x,a.y-b.y)*p.scale;
  if(!positive(expected)||Math.abs(expected-p.knownLengthMm)>Math.max(.001,p.knownLengthMm*1e-8))fail('calibration-mismatch');
  if(p.clip&&![p.clip.minx,p.clip.miny,p.clip.maxx,p.clip.maxy].every(Number.isFinite))fail('clip');
  if(p.clip&&(p.clip.minx>=p.clip.maxx||p.clip.miny>=p.clip.maxy))fail('clip');
  return p;
 }
 function validateOwner(o){if(Object.hasOwn(o,'recognitionReference110'))validateProfile(o.recognitionReference110);return o;}
 function threshold(histogram,total){let sum=0;for(let i=0;i<256;i++)sum+=histogram[i]*i;let before=0,weight=0,score=-1,pick=127;for(let i=0;i<255;i++){weight+=histogram[i];if(!weight)continue;const remaining=total-weight;if(!remaining)break;before+=i*histogram[i];const delta=before/weight-(sum-before)/remaining,variance=weight*remaining*delta*delta;if(variance>score){score=variance;pick=i;}}return Math.max(25,Math.min(220,pick));}
 // The page renderer supplies a display list, not a CAD model. Use only stroked
 // straight subpaths, in the final viewport, and require visible pixel support later.
 function strokeGuide(ops,lib,viewport){
  const O=lib.OPS,stack=[],lines=[];let m=viewport.transform,dash=false,mixed=false,budget=700000;
  if(ops.fnArray.length>180000)return null;
  const apply=(x,y)=>({x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]});
  const push=(a,b)=>{if(a&&b&&point(a)&&point(b)&&Math.hypot(a.x-b.x,a.y-b.y)>=5)lines.push({a,b});};
  for(let j=0;j<ops.fnArray.length;j++){
   const op=ops.fnArray[j],args=ops.argsArray[j];
   if(op===O.save||op===O.paintFormXObjectBegin){
    stack.push([m,dash]);if(stack.length>128)return null;
    if(op===O.paintFormXObjectBegin&&args[0])m=lib.Util.transform(m,args[0]);
   }else if(op===O.restore||op===O.paintFormXObjectEnd){
    if(!stack.length)return null;[m,dash]=stack.pop();
   }else if(op===O.transform)m=lib.Util.transform(m,args);
   else if(op===O.setDash)dash=!!args[0]?.length;
   else if([O.paintImageXObject,O.paintInlineImageXObject,O.paintImageMaskXObject,O.paintImageXObjectRepeat,O.paintInlineImageXObjectGroup].includes(op))mixed=true;
   else if(op===O.constructPath&&[O.fill,O.eoFill].includes(args[0])){
    // Long filled strips may be walls even on an otherwise stroked page.
    const bounds=args[2];
    if(bounds){
     const [x,y,u,v]=bounds,a=apply(x,y),b=apply(u,y),c=apply(u,v);
     const w=Math.hypot(a.x-b.x,a.y-b.y),h=Math.hypot(c.x-b.x,c.y-b.y);
     if(Math.max(w,h)>=30&&Math.max(w,h)>5*Math.min(w,h))mixed=true;
    }
   }
   else if(op===O.beginGroup||op===O.endGroup)return null;
   else if(op===O.constructPath&&!dash&&[O.stroke,O.closeStroke,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke].includes(args[0])){
    const buf=args[1]?.[0];if(!ArrayBuffer.isView(buf)||(budget-=buf.length)<0)return null;
    let start,last;for(let i=0;i<buf.length;){
     const cmd=buf[i++];
     if(cmd===0||cmd===1){const p=apply(buf[i++],buf[i++]);if(cmd===0)start=p;else push(last,p);last=p;}
     else if(cmd===4){push(last,start);last=start;}
     else if(cmd===2||cmd===3){i+=cmd===2?4:2;last=apply(buf[i++],buf[i++]);}
     else return null;
     if(lines.length>32000)return null;
    }
    if([O.closeStroke,O.closeFillStroke,O.closeEOFillStroke].includes(args[0]))push(last,start);
   }
  }
  return lines.length&&!stack.length?{lines,mixed,width:Math.ceil(viewport.width),height:Math.ceil(viewport.height)}:null;
 }

 function visibleGuides(guide,gray,w,h,cutoff,min,clip){
  if(!guide?.lines?.length)return [];
  const out=new Map(),X=w/guide.width,Y=h/guide.height;
  let budget=4000000;
  for(const l of guide.lines){
   const ax=l.a.x*X,ay=l.a.y*Y,dx=l.b.x*X-ax,dy=l.b.y*Y-ay,L=Math.hypot(dx,dy);
   if(!(L>=min))continue;
   let lo=0,hi=1;
   for(const [p,q] of [[-dx,ax-clip.left],[dx,clip.right-ax],[-dy,ay-clip.top],[dy,clip.bottom-ay]]){
    if(!p){if(q<0)hi=-1;}else if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);
   }
   if(!(L*(hi-lo)>=min))continue;
   const n=Math.ceil(L*(hi-lo));if((budget-=n)<0) return [];
   const at=u=>({x:ax+dx*(lo+(hi-lo)*u),y:ay+dy*(lo+(hi-lo)*u)});
   let first=-1;
   for(let i=0;i<=n;i++){
    let ink=false;
    if(i<n){
     const p=at((i+.5)/n);
     for(const t of [0,-.52,.52]){
      const x=Math.floor(p.x-t*dy/L),y=Math.floor(p.y+t*dx/L);
      if(x>=0&&y>=0&&x<w&&y<h&&gray[y*w+x]<=cutoff){ink=true;break;}
     }
    }
    if(ink&&first<0)first=i;
    if(!ink&&first>=0){
     if((i-first)/n*L*(hi-lo)>=min){
      let a=at(first/n),b=at(i/n);if(a.x>b.x||a.x===b.x&&a.y>b.y)[a,b]=[b,a];
      out.set([a.x,a.y,b.x,b.y].map(v=>Math.round(v*10)).join('/'),{a,b});
     }
     first=-1;
    }
   }
  }
  return [...out.values()];
 }
 // Estimate small scanner roll from the concentration of sustained horizontal
 // and vertical runs. Returning the endpoints to page space keeps calibration intact.
 function scanFrame(mask,w,h){
  if(Math.max(w,h)<420)return 0;
  const samples=[],step=Math.max(1,Math.floor(w*h/450000));
  for(let row=2;row<h-2;row++)for(let col=2+row%step;col<w-2;col+=step){
   const i=row*w+col;
   if(!mask[i])continue;
   const horizontal=mask[i-2]&&mask[i+2]&&!mask[i-w],vertical=mask[i-2*w]&&mask[i+2*w]&&!mask[i-1];
   if(horizontal||vertical)samples.push(i%w,Math.floor(i/w),horizontal?1:0);
  }
  if(samples.length<480)return 0;
  const f=new Uint32Array((w+h)*3+4),stride=3*Math.max(1,Math.ceil(samples.length/60000));
  let best=0,score=0,origin=0;
  for(let i=-25;i<=25;i++){
   const t=Math.tan(i*Math.PI/1800);let s=0;f.fill(0);
   for(let j=0;j<samples.length;j+=stride){
    const x=samples[j],y=samples[j+1],k=Math.round(samples[j+2]?y-t*x+(w+h)*.25:x+t*y+(w+h)*1.25);s+=f[k]++;
   }
   if(!i)origin=s;if(s>score){score=s;best=i;}
  }
  // Below a few tenths of a degree, resampling a single-pixel line can
  // fragment it more than scanning in the original pixel frame.
  return Math.abs(best)>=3&&score>origin*1.06?best/10:0;
 }
 function paper(image,gray,box){
  const {width:w,height:h,data}=image,hist=new Uint32Array(256),mode=new Uint32Array(4096);
  let total=0,peak=0,idx=0;
  for(let y=box.top;y<box.bottom;y++)for(let x=box.left;x<box.right;x++){
   const i=y*w+x,j=i*4;total++;hist[gray[i]]++;
   if(data[j+3]<240)continue;
   const k=(data[j]>>4)*256+(data[j+1]>>4)*16+(data[j+2]>>4);
   if(++mode[k]>peak){peak=mode[k];idx=j;}
  }
  if(!total)fail('clip');
  const dark=peak>total*.43&&gray[idx/4]<116;
  const cutoff=threshold(hist,total),mask=new Uint8Array(w*h);
  // A local mean suppresses folds and discoloured paper without darkening blank pages.
  let integral;
  if(!dark&&w*h>100000){
   integral=new Uint32Array((w+1)*(h+1));
   for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++){
    const a=(y+1)*(w+1)+x+1;s+=gray[y*w+x];integral[a]=integral[a-w-1]+s;
   }}
  }
  let ink=0;
  for(let y=box.top;y<box.bottom;y++)for(let x=box.left;x<box.right;x++){
   const i=y*w+x,j=i*4;
   let marked;
   if(dark){
    marked=data[j+3]>=128&&Math.max(Math.abs(data[j]-data[idx]),Math.abs(data[j+1]-data[idx+1]),Math.abs(data[j+2]-data[idx+2]))>=43;
   }else if(integral){
    const l=Math.max(box.left,x-12),r=Math.min(box.right,x+13),a=Math.max(box.top,y-12),b=Math.min(box.bottom,y+13),s=w+1;
    const mean=(integral[b*s+r]-integral[a*s+r]-integral[b*s+l]+integral[a*s+l])/((b-a)*(r-l));
    marked=gray[i]<=Math.min(Math.max(cutoff+12,95),mean-19)||gray[i]<60;
   }else marked=gray[i]<=cutoff;
   if(marked){mask[i]=1;ink++;}
  }
  return {dark,cutoff,mask,ink,total};
 }
 function rotateMask(mask,w,h,angle){
  if(!angle)return {mask,back:p=>p};
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180),rotated=new Uint8Array(mask.length);
  const back=p=>({x:(p.x-w/2)*c-(p.y-h/2)*s+w/2,y:(p.y-h/2)*c+(p.x-w/2)*s+h/2});
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=Math.floor((x+.5-w/2)*c-(y+.5-h/2)*s+w/2),v=Math.floor((y+.5-h/2)*c+(x+.5-w/2)*s+h/2);
   if(u>=0&&u<w&&v>=0&&v<h)rotated[y*w+x]=mask[v*w+u];
  }
  return {mask:rotated,back};
 }

 // Reject diagonal "rails" assembled from unrelated pixels in lettering or
 // orthogonal grids. Suppress a line inside a *repeated* screen/hatch pattern,
 // never a lone pair of faces. Bound work by sampling at most 72 positions.
 function minDiagonalPixels(mm){return Math.min(44,Math.max(23,1180/mm));}
 function clearRuns(lines,mask,width,height,mm,stats){
  if(!mm||Math.max(width,height)<500)return lines;
  const keep=[];
  const sample=(x,y)=>x>=0&&y>=0&&x<width&&y<height?mask[Math.floor(y)*width+Math.floor(x)]:0;
  for(const line of lines){
   const {a,b}=line,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),u=dx/len,v=dy/len,diag=dx!==0&&dy!==0;
   const n=Math.min(72,Math.floor(len)),run=off=>{
    let hits=0;
    for(let k=0;k<n;k++){
     const f=(k+.5)/n;
     hits+=sample(a.x+f*dx-v*off,a.y+f*dy+u*off);
    }
    return hits/n;
   };
   if(diag&&(len<minDiagonalPixels(mm)||Math.max(run(.38),run(-.38),run(.98),run(-.98))<.75)){stats.sparse++;continue;}
   // Parallel crossings have a stable normal offset even when their endpoints
   // are staggered. Find four or more repetitions with a common pitch.
   const score=new Map();
   function strength(i){
    if(!score.has(i))score.set(i,run(i*(diag?Math.SQRT1_2:1)+.26));return score.get(i);
   }
   let screen=false;
   for(let step=diag?5:4;step<=(diag?26:19);step++){
    const supported=i=>Math.max(strength(i),strength(i-1),strength(i+1))>.65;
    for(const sign of [1,-1]){
     const k=sign*step;
     if(!supported(k)||!supported(2*k))continue;
     if((supported(-k)&&supported(-2*k))||(supported(3*k)&&(supported(-k)||supported(4*k)))){screen=true;break;}
    }
    if(screen)break;
   }
   if(screen){stats.pattern++;continue;}
   keep.push(line);
  }
  // A long stroke often produces a comb of one-pixel side fragments after
  // scanning. Only discard shorter, contained fragments touching that stroke.
  const rails=[new Map(),new Map()];
  const unique=[];
  for(const l of keep.sort((a,b)=>Math.hypot(b.b.x-b.a.x,b.b.y-b.a.y)-Math.hypot(a.b.x-a.a.x,a.b.y-a.a.y))){
   const v=l.a.x===l.b.x;
   if(!v&&l.a.y!==l.b.y){unique.push(l);continue;}
   const r=rails[+v],k=2*(v?l.a.x:l.a.y),lo=v?l.a.y:l.a.x,hi=v?l.b.y:l.b.x;
   let alias=false;
   for(let d=-2;d<=2;d++)if(r.get(k+d)?.some(o=>o.hi-o.lo>=1.5*(hi-lo)&&o.lo<=lo+1&&o.hi>=hi-1)){alias=true;break;}
   if(alias){stats.fringe=(stats.fringe||0)+1;continue;}
   if(!r.has(k))r.set(k,[]);
   r.get(k).push({lo,hi});unique.push(l);
  }
  return unique;
 }


 async function extract(image,{signal,guide=null,crop=null,mmPerPixel=0,minLengthPixels=24,maxSegments=6000,onProgress=()=>{},yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
  abort(signal);const {width,height,data}=image||{};
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096)||width*height>4_000_000||!ArrayBuffer.isView(data)||data.length!==width*height*4)fail('raster-size');
  if(!Number.isInteger(minLengthPixels)||minLengthPixels<8||minLengthPixels>4096||!Number.isInteger(maxSegments)||maxSegments<1||maxSegments>12000)fail('options');
  const gray=new Uint8Array(width*height);
  for(let y=0;y<height;y++){
   for(let x=0;x<width;x++){const at=y*width+x,k=at*4,alpha=data[k+3]/255,value=Math.round(((77*data[k]+150*data[k+1]+29*data[k+2])/256)*alpha+255*(1-alpha));gray[at]=value;}
   if(y%128===0){onProgress(y/height*.2);await yieldControl();abort(signal);}
  }
  const box=crop||{left:0,top:0,right:width,bottom:height};
  if(![box.left,box.top,box.right,box.bottom].every(Number.isInteger)||box.left<0||box.top<0||box.right>width||box.bottom>height||box.left>=box.right||box.top>=box.bottom)fail('clip');
  const {cutoff,mask:inkMask,dark,ink,total}=paper(image,gray,box);
  const foregroundRatio=ink/total;if(foregroundRatio>.35)fail('dense-image');
  const guides=dark?[]:visibleGuides(guide,gray,width,height,Math.min(249,Math.max(212,cutoff+20)),minLengthPixels,box);
  const native=guides.length>=2&&!guide?.mixed;
  const skew=native||dark?0:scanFrame(inkMask,width,height);
  const {mask,back}=rotateMask(inkMask,width,height,skew);
  const diagnostics={route:native?'vector':guides.length?'mixed':dark?'dark':'paper',skew,guideCount:guides.length};
  if(native){
   if(guides.length>maxSegments)fail('segment-limit');
   onProgress(1);abort(signal);
   return {lines:guides,width,height,threshold:cutoff,foregroundRatio,diagnostics,method:'orthogonal-raster-v1'};
  }
  if(mmPerPixel>0&&Math.max(width,height)>=500){
   minLengthPixels=Math.max(minLengthPixels,Math.ceil(Math.min(38,Math.max(15,770/mmPerPixel))));
  }
  await yieldControl();abort(signal);
  const lines=[],emit=band=>{
   const span=band.hi-band.lo+1,thickness=band.last-band.first+1;if(span<minLengthPixels||span/Math.max(1,thickness)<6)return;
   const offsets=thickness>=3?[band.first,band.last+1]:[(band.first+band.last+1)/2];
   for(const n of offsets){const a=band.vertical?{x:n,y:band.lo}:{x:band.lo,y:n},b=band.vertical?{x:n,y:band.hi+1}:{x:band.hi+1,y:n};lines.push({a,b});if(lines.length>maxSegments)fail('segment-limit');}
  };
  for(const vertical of [false,true]){
   const rows=vertical?width:height,columns=vertical?height:width;let active=[];
   for(let row=0;row<rows;row++){
    const spans=[];let lo=-1,last=-1;
    for(let col=0;col<=columns;col++){
     const dark=col<columns&&mask[vertical?col*width+row:row*width+col];
     if(dark){if(lo<0)lo=col;last=col;}
     if(lo>=0&&(!dark&&(col-last>1||col===columns))){if(last-lo+1>=minLengthPixels)spans.push({lo,hi:last});lo=-1;}
    }
    const next=[],used=new Set();for(const span of spans){let best=-1,cost=Infinity;for(let i=0;i<active.length;i++){if(used.has(i))continue;const candidate=active[i],d=Math.abs(candidate.lo-span.lo)+Math.abs(candidate.hi-span.hi);if(Math.abs(candidate.lo-span.lo)<=2&&Math.abs(candidate.hi-span.hi)<=2&&d<cost){best=i;cost=d;}}
     if(best>=0){const band=active[best];used.add(best);next.push({...band,lo:Math.min(band.lo,span.lo),hi:Math.max(band.hi,span.hi),last:row});}else next.push({...span,first:row,last:row,vertical});}
    for(let i=0;i<active.length;i++)if(!used.has(i))emit(active[i]);active=next;
    if(row%64===0){onProgress(.2+(vertical?.2:0)+.2*row/rows);await yieldControl();abort(signal);}
   }
   for(const band of active)emit(band);
  }
  // Direct lattice diagonals add the common 45/135 degree architectural frame
  // without rotating/resampling the source or inventing arbitrary deskew angles.
  // Clip first. A short diagonal that clearRuns will unconditionally reject
  // should not use a slot reserved for a usable trace on a busy floor plan.
  // Keep an independent bound on rejected ribbons and count them in sparse.
  const minDiagonal=mmPerPixel>0&&Math.max(width,height)>=500?minDiagonalPixels(mmPerPixel):0;
  let shortDiagonals=0;
  const emitDiagonal=band=>{
   const counts=[...band.proofCounts.values()],minimum=Math.max(8,Math.max(...counts)*.25),witnesses=[...band.proofCounts].filter(([,count])=>count>=minimum).map(([offset])=>offset);if(!witnesses.length)return;const proofMin=Math.min(...witnesses),proofMax=Math.max(...witnesses);
   const span=(band.hiU-band.loU)/Math.SQRT2,thickness=(proofMax-proofMin+1)/Math.SQRT2;
   if(span<minLengthPixels||span/Math.max(1,thickness)<6)return;
   const offsets=thickness>=3?[proofMin-.5,proofMax+.5]:[(proofMin+proofMax)/2];
   for(const offset of offsets){
    const point=u=>band.rising?{x:(u-offset)/2,y:(u+offset)/2}:{x:(u+offset)/2,y:(offset-u)/2};const a=point(band.loU),b=point(band.hiU);
    // A diagonal ribbon at a raster boundary may have virtual face endpoints
    // outside the page. Clip to the original pixel extent; never stretch it.
    const dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;
    for(const [p,q]of [[-dx,a.x],[dx,width-a.x],[-dy,a.y],[dy,height-a.y]]){if(Math.abs(p)<1e-12){if(q<0){hi=-1;break;}continue;}const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);}
    if(hi<=lo)continue;
    const line={a:{x:a.x+lo*dx,y:a.y+lo*dy},b:{x:a.x+hi*dx,y:a.y+hi*dy}};
    if(minDiagonal&&line.a.x!==line.b.x&&line.a.y!==line.b.y&&Math.hypot(line.b.x-line.a.x,line.b.y-line.a.y)<minDiagonal){
     if(++shortDiagonals>maxSegments)fail('segment-limit');
     continue;
    }
    lines.push(line);if(lines.length>maxSegments)fail('segment-limit');
   }
  };
  for(const rising of [true,false]){
   const first=rising?1-width:0,last=rising?height-1:width+height-2,rows=last-first+1,support=rising?[[0,0],[-1,1],[1,-1],[-1,0],[0,1],[1,0],[0,-1]]:[[0,0],[-1,-1],[1,1],[-1,0],[0,1],[1,0],[0,-1]];let active=[];
   for(let offset=first;offset<=last;offset++){
    const start=Math.max(0,rising?-offset:offset-height+1),end=Math.min(width-1,rising?height-1-offset:offset),spans=[];let lo=-1,proofCounts=new Map();
    // Inspect a narrow normal cross section to tolerate rasterized stair steps.
    // Tangential diagonal neighbors are excluded: a blank longitudinal gap
    // cannot borrow ink from the next step. Face offsets use real ink witnesses,
    // never the expanded support stencil's outer extent.
    for(let x=start;x<=end+1;x++){
     const y=rising?x+offset:offset-x;let dark=false;
     if(x<=end)for(const [dx,dy]of support){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=width||Y>=height||!mask[Y*width+X])continue;dark=true;const actual=rising?Y-X:Y+X;proofCounts.set(actual,(proofCounts.get(actual)||0)+1);}
     if(dark&&lo<0)lo=x;
     if(!dark&&lo>=0){if((x-1-lo)*Math.SQRT2>=minLengthPixels)spans.push({lo,hi:x-1,loU:rising?2*lo+offset+1:2*lo-offset,hiU:rising?2*(x-1)+offset+1:2*(x-1)-offset,proofCounts});lo=-1;proofCounts=new Map();}
    }
    const next=[],used=new Set();for(const span of spans){let best=-1,cost=Infinity;for(let i=0;i<active.length;i++){if(used.has(i))continue;const candidate=active[i],d=Math.abs(candidate.lastLo-span.lo)+Math.abs(candidate.lastHi-span.hi);if(Math.abs(candidate.lastLo-span.lo)<=2&&Math.abs(candidate.lastHi-span.hi)<=2&&d<cost){best=i;cost=d;}}
     if(best>=0){const band=active[best];used.add(best);for(const [key,count]of span.proofCounts)band.proofCounts.set(key,(band.proofCounts.get(key)||0)+count);next.push({...band,loU:Math.max(band.loU,span.loU),hiU:Math.min(band.hiU,span.hiU),lastLo:span.lo,lastHi:span.hi,last:offset});}else next.push({...span,lastLo:span.lo,lastHi:span.hi,first:offset,last:offset,rising});}
    for(let i=0;i<active.length;i++)if(!used.has(i))emitDiagonal(active[i]);active=next;
    if((offset-first)%64===0){onProgress(.6+(rising?0:.2)+.2*(offset-first)/rows);await yieldControl();abort(signal);}
   }
   for(const band of active)emitDiagonal(band);
  }
  abort(signal);const distinct=new Map();
  // Keep any over-limit recovery separate from the normal path. Only a
  // corroborated architectural network may replace a too-dense refusal.
  if(lines.length+shortDiagonals>maxSegments)diagnostics.denseReview=true;
  diagnostics.pattern=0;diagnostics.sparse=shortDiagonals;for(const item of clearRuns(lines,mask,width,height,mmPerPixel,diagnostics)){
   const line={a:back(item.a),b:back(item.b)};
   if([line.a,line.b].some(p=>p.x<0||p.x>width||p.y<0||p.y>height))continue;
   distinct.set([line.a.x,line.a.y,line.b.x,line.b.y].join(','),line);
  }
  if(guides.length){
   // A mixed page has both bitmap evidence and real strokes. Do not pair
   // a vector stroke with the raster trace of that very same stroke.
   if(guides.length*distinct.size<=1500000)for(const [id,l] of distinct){
    const dx=l.b.x-l.a.x,dy=l.b.y-l.a.y,len=Math.hypot(dx,dy);
    if(guides.some(q=>{
      const ux=q.b.x-q.a.x,uy=q.b.y-q.a.y,n=Math.hypot(ux,uy);
      if(Math.abs(ux*dy-uy*dx)>.006*n*len)return false;
      return [l.a,l.b].every(p=>{
       const x=p.x-q.a.x,y=p.y-q.a.y,t=(x*ux+y*uy)/n;
       return t>=-1.5&&t<=n+1.5&&Math.abs(ux*y-uy*x)<=1.5*n;
      });
    }))distinct.delete(id);
   }
   for(const l of guides)distinct.set([l.a.x,l.a.y,l.b.x,l.b.y].join(','),l);
  }
  if(distinct.size>maxSegments)fail('segment-limit');
  const result=[...distinct.values()].sort((a,b)=>a.a.y-b.a.y||a.a.x-b.a.x||a.b.y-b.b.y||a.b.x-b.b.x);onProgress(1);return{lines:result,width,height,threshold:cutoff,foregroundRatio,diagnostics,method:'orthogonal-raster-v1'};
 }
 function project(result,profile){
  validateProfile(profile);if(result.width!==profile.rasterSize.width||result.height!==profile.rasterSize.height)fail('raster-size');
  const local=p=>({x:p.x/result.width*profile.sourceSize.width,y:(1-p.y/result.height)*profile.sourceSize.height}),world=p=>({x:profile.origin.x+p.x*profile.scale,y:profile.origin.y+p.y*profile.scale});
  const crop=(a,b)=>{if(!profile.clip)return[a,b];const r=profile.clip,dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;for(const [p,q]of [[-dx,a.x-r.minx],[dx,r.maxx-a.x],[-dy,a.y-r.miny],[dy,r.maxy-a.y]]){if(Math.abs(p)<1e-12){if(q<0)return null;continue;}const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return null;}if(hi-lo<1e-10)return null;return[{x:a.x+lo*dx,y:a.y+lo*dy},{x:a.x+hi*dx,y:a.y+hi*dy}];};
  if(typeof M.planDrawings?.hash!=='function')fail('hash-module');const projected=[];
  for(const line of result.lines){const points=crop(local(line.a),local(line.b));if(!points)continue;const id='scan-'+M.planDrawings.hash({referenceId:profile.referenceId,sourceHash:profile.sourceHash,localLine:points});const a=world(points[0]),b=world(points[1]);if(!point(a)||!point(b))fail('world-range');projected.push({id,type:'cadLine',cadLayer:'0',a,b});}
  return projected;
 }
 M.rasterRecognition=Object.freeze({capability,required,validateProfile,validateOwner,extract,project,strokeGuide});
})();

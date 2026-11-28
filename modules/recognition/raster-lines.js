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
 async function extract(image,{signal,minLengthPixels=24,maxSegments=6000,onProgress=()=>{},yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
  abort(signal);const {width,height,data}=image||{};
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096)||width*height>4_000_000||!ArrayBuffer.isView(data)||data.length!==width*height*4)fail('raster-size');
  if(!Number.isInteger(minLengthPixels)||minLengthPixels<8||minLengthPixels>4096||!Number.isInteger(maxSegments)||maxSegments<1||maxSegments>12000)fail('options');
  const gray=new Uint8Array(width*height),hist=new Uint32Array(256);
  for(let y=0;y<height;y++){
   for(let x=0;x<width;x++){const at=y*width+x,k=at*4,alpha=data[k+3]/255,value=Math.round(((77*data[k]+150*data[k+1]+29*data[k+2])/256)*alpha+255*(1-alpha));gray[at]=value;hist[value]++;}
   if(y%128===0){onProgress(y/height*.2);await yieldControl();abort(signal);}
  }
  const cutoff=threshold(hist,width*height),mask=new Uint8Array(width*height);let ink=0;
  for(let i=0;i<gray.length;i++)if(gray[i]<=cutoff){mask[i]=1;ink++;}
  const foregroundRatio=ink/mask.length;if(foregroundRatio>.35)fail('dense-image');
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
    lines.push({a:{x:a.x+lo*dx,y:a.y+lo*dy},b:{x:a.x+hi*dx,y:a.y+hi*dy}});if(lines.length>maxSegments)fail('segment-limit');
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
  abort(signal);const distinct=new Map();for(const line of lines)distinct.set([line.a.x,line.a.y,line.b.x,line.b.y].join(','),line);
  const result=[...distinct.values()].sort((a,b)=>a.a.y-b.a.y||a.a.x-b.a.x||a.b.y-b.b.y||a.b.x-b.b.x);onProgress(1);return{lines:result,width,height,threshold:cutoff,foregroundRatio,method:'orthogonal-raster-v1'};
 }
 function project(result,profile){
  validateProfile(profile);if(result.width!==profile.rasterSize.width||result.height!==profile.rasterSize.height)fail('raster-size');
  const local=p=>({x:p.x/result.width*profile.sourceSize.width,y:(1-p.y/result.height)*profile.sourceSize.height}),world=p=>({x:profile.origin.x+p.x*profile.scale,y:profile.origin.y+p.y*profile.scale});
  const crop=(a,b)=>{if(!profile.clip)return[a,b];const r=profile.clip,dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;for(const [p,q]of [[-dx,a.x-r.minx],[dx,r.maxx-a.x],[-dy,a.y-r.miny],[dy,r.maxy-a.y]]){if(Math.abs(p)<1e-12){if(q<0)return null;continue;}const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return null;}if(hi-lo<1e-10)return null;return[{x:a.x+lo*dx,y:a.y+lo*dy},{x:a.x+hi*dx,y:a.y+hi*dy}];};
  if(typeof M.planDrawings?.hash!=='function')fail('hash-module');const projected=[];
  for(const line of result.lines){const points=crop(local(line.a),local(line.b));if(!points)continue;const id='scan-'+M.planDrawings.hash({referenceId:profile.referenceId,sourceHash:profile.sourceHash,localLine:points});const a=world(points[0]),b=world(points[1]);if(!point(a)||!point(b))fail('world-range');projected.push({id,type:'cadLine',cadLayer:'0',a,b});}
  return projected;
 }
 M.rasterRecognition=Object.freeze({capability,required,validateProfile,validateOwner,extract,project});
})();

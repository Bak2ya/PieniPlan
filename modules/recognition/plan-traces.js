/* Evidence in the reference image only. No access to project objects, filenames or training plans. */
(() => {
 'use strict';
 const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 const DEG=Math.PI/180;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const separation=(a,b,period=180)=>Math.abs(((a-b+period*1.5)%period)-period*.5);
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const median=a=>a.slice().sort((a,b)=>a-b)[a.length>>1];
 const point=(frame,u,n)=>({x:frame.x+u*frame.c-n*frame.s,y:frame.y+u*frame.s+n*frame.c});
 const along=(frame,p)=>(p.x-frame.x)*frame.c+(p.y-frame.y)*frame.s;
 const across=(frame,p)=>(p.y-frame.y)*frame.c-(p.x-frame.x)*frame.s;
 // Repeated two-line room labels can sit directly on a wall. A text frame
 // has three matching, evenly spaced rules and short returns in the same
 // pen, with different ink inside. Exclude confirmed short rules, never the original pixels or a host.
 function labelFrames(image,ink,box,mm){
  const {width:w,height:h,data}=image,stride=data.length/(w*h);
  const {x0,x1,y0,y1}=box,runs=[],pens=new Uint8Array(ink.length);
  for(let y=y0;y<y1;y++){
   let pen=0,start;
   for(let x=x0;x<=x1;x++){
    const i=y*w+x,j=i*stride;
    let k=0;
    if(x<x1&&ink[i]){
     const r=data[j],g=data[j+1],b=data[j+2],m=Math.max(r,g,b),d=m-Math.min(r,g,b);
     if(d>75)k=1+Math.round(2*(m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4)+12)%12;
     pens[i]=k;
    }
    if(k===pen)continue;
    const span=x-start;
    if(pen&&span>=14&&span*mm>=920&&span*mm<=6900){
     if(runs.length>=2800)return [];
     runs.push({pen,x:start,y,span});
    }
    start=x;pen=k;
   }
  }
  const frames=[];let budget=1200000;
  for(let i=0;i<runs.length;i++){
   const {x,y,pen,span:L}=runs[i];
   const ends=(r)=>r.pen===pen&&Math.abs(x-r.x)<3&&Math.abs(L-r.span)<3;
   for(let j=i+1;j<runs.length;j++){
    if(--budget<0)return [];
    const b=runs[j],dy=b.y-y;
    if(dy>L*.52)break;
    if(dy<5||dy<L*.13||!ends(b))continue;
    let bottom;
    for(let t=j+1;t<runs.length;t++){
     if(--budget<0)return [];
     const c=runs[t];
     if(c.y>b.y+dy+2)break;
     if(Math.abs(c.y-b.y-dy)<=2&&ends(c)){bottom=c;break;}
    }
    if(!bottom)continue;
    let left=0,right=0,inside=0;
    for(let row=y;row<=bottom.y;row++){
     const a=row*w+x;
     for(const u of [a,a+L-1])if(pens[u]===pen||(u%w>0&&pens[u-1]===pen)||(u%w<w-1&&pens[u+1]===pen)){
      if(u===a)left++;else right++;
     }
     for(let u=a+2;u<a+L-2;u++)if(ink[u]&&pens[u]!==pen)inside++;
    }
    if(Math.min(left,right)<(bottom.y-y)*.7||inside<L*.28)continue;
    frames.push({x,y,pen,L,H:bottom.y-y});break;
   }
  }
  return frames.filter(a=>frames.some(b=>b.pen===a.pen&&Math.abs(b.L-a.L)<a.L*.18&&Math.abs(b.H-a.H)<a.H*.18&&
     (Math.abs(a.x-b.x)>a.L*.7||Math.abs(a.y-b.y)>a.H*.7)));
 }
 function withinLabel(w,frames,mm,hMm,height){
  if(!frames.length||!(w.support<.13&&w.other>.55))return false;
  const x=(w.a.x+w.b.x)*.5/mm,y=height-(w.a.y+w.b.y)*.5/hMm;
  return frames.some(f=>x>=f.x-3&&x<=f.x+f.L+3&&y>=f.y-3&&y<=f.y+f.H+3&&
    dist(w.a,w.b)<1.65*f.L*mm&&Math.abs(w.b.y-w.a.y)<.16*f.H*hMm);
 }

 // On paper scans the title and number of a room often share a ruled box.
 // Read only repeated, closed two-row frames with marks in both cells.
 function paperTags(pixels,w,box,mm){
  const {x0,x1,y0,y1}=box;
  const rows=[],frames=[];
  const min=Math.max(26,900/mm),max=Math.min(264,6900/mm);
  for(let y=y0;y<y1;y++){
   const k=y*w;
   for(let x=x0;x<x1;x++){
    if(!pixels[k+x])continue;
    const l=x;
    while(x<x1&&pixels[k+x])x++;
    if(x-l<min||x-l>max||l===x0||x===x1)continue;
    rows.push({l,r:x-1,y});
    if(rows.length>24000)return [];
   }
  }
  let budget=2000000;
  for(let i=0;i<rows.length;i++){
   const {l,r,y}=rows[i],L=r-l,tol=clamp(Math.round(L*.035),2,5);
   for(let j=i+1;j<rows.length;j++){
    if(--budget<0)return [];
    const b=rows[j],H=b.y-y;
    if(H>L*.82)break;
    if(H<Math.max(18,L*.36)||Math.abs(b.l-l)>tol||Math.abs(b.r-r)>tol)continue;
    if(frames.some(t=>Math.abs(l-t.l)<tol+1&&Math.abs(y-t.y)<tol+1))continue;
    budget-=3*H+L*3;
    let left=0,right=0;
    for(let d=y;d<=b.y;d++){
     const a=d*w+l,c=d*w+r;
     if(pixels[a-1]||pixels[a]||pixels[a+1]||pixels[a+2])left++;
     if(pixels[c+1]||pixels[c]||pixels[c-1]||pixels[c-2])right++;
    }
    if(Math.min(left,right)<H*.875)continue;
    let middle=0;
    for(let k=Math.ceil(H*.45);k<=H*.55;k++){
     let n=0;
     for(let j=l;j<=r;j++)n+=pixels[(y+k)*w+j];
     middle=Math.max(middle,n);
    }
    if(middle<L*.88)continue;
    let text=0;
    for(const h of [.25,.75]){
     const t=Math.ceil(y+H*(h-.137)),u=Math.floor(y+H*(h+.137));
     let n=0,starts=0,low=1,high=0;
     for(let dy=t;dy<=u;dy++){
      let q=0;
      for(let dx=l+3;dx<=r-3;dx++){
       const index=dy*w+dx;
       q+=pixels[index];if(pixels[index]&&!pixels[index-1])starts++;
      }
      low=Math.min(low,q/(L-5));high=Math.max(high,q/(L-5));n+=q;
     }
     const portion=n/(L-5)/(u-t+1);
     budget-=(u-t+1)*L;
     if(portion>.06&&portion<.71&&high-low>.075&&starts>2*(u-t+1))text++;
    }
    if(text!==2)continue;
    frames.push({l,r,y,L,H});
    if(frames.length>420)return [];
    break;
   }
  }
  for(const a of frames){
   a.witnesses=frames.filter(b=>Math.abs(a.L-b.L)<a.L*.11&&Math.abs(a.H-b.H)<a.H*.115&&
    (Math.abs(a.l-b.l)>.7*a.L||Math.abs(a.y-b.y)>.7*a.H)).length;
  }
  return frames.filter(a=>a.witnesses>0);
 }

 // A room tag can pair with a character stroke or with a floor joint.
 // A nearby wall alone is not a reason to discard either face. Confirm a
 // printed half-row, or a through-grid in two directions at the other face.
 function tagAssociations(pixels,w,h,box,mm,sy,walls,doors,windows,frames=paperTags(pixels,w,box,mm)){
  const weak=new Set();
  if(!frames.length)return weak;
  const hosts=new Set([...doors,...windows].map(o=>o.key));
  const lattice=f=>{
   const {l,r,y,L,H}=f;
   // Fit equal pitch across a tag. The same pitch must be present along
   // the other axis. A stair flight or a single hatched wall is insufficient.
   const cx=[],cy=[],d=Math.ceil(.5*H);
   for(const axis of [0,1]){
    const items=axis?cy:cx,start=axis?y:l,end=axis?y+H:r;
    let left=null;
    for(let v=start-d;v<=end+d+1;v++){
     let count=0;
     if(axis?v>=box.y0&&v<box.y1:v>=box.x0&&v<box.x1){
      if(axis){for(let x=l+3;x<=r-3;x++)count+=pixels[v*w+x];}
      else{for(let j=y+3;j<=y+H-3;j++)count+=pixels[j*w+v];}
     }
     if(count>=.82*((axis?L:H)-5)&&v<=end+d){
      if(left===null)left=v;
     }else if(left!==null){
      if(v-left<=H*.14)items.push((left+v-1)/2);
      left=null;
     }
    }
   }
   const xs=new Set(),ys=new Set();
   const fit=(items,base,step)=>{
    let seq=[base];
    for(let i=1;i<=10;i++){
     const e=base+step*i,u=items.find(k=>Math.abs(k-e)<=Math.max(1.6,.115*step));
     if(u===undefined)break;
     seq.push(u);
    }
    return seq;
   };
   if(cx.length<=24&&cy.length<=18)for(const u of cx)for(const v of cx){
    const d=v-u;if(d<Math.max(6,.19*H)||d>.49*H)continue;
    const x=fit(cx,u,d);if(x.length<4)continue;
    const step=(x[x.length-1]-x[0])/(x.length-1);
    for(const j of cy){
     const z=fit(cy,j,step);if(z.length<3)continue;
     x.forEach(q=>xs.add(q));z.forEach(q=>ys.add(q));
    }
   }
   return {xs:[...xs],ys:[...ys]};
  };
  for(const g of walls){
   if(g.key===undefined||hosts.has(g.key)||g.outerProfile||g.projectedPiers||g.from!==undefined)continue;
   const x=(g.a.x+g.b.x)*.5/mm,y=h-(g.a.y+g.b.y)*.5/sy;
   const dx=Math.abs(g.b.x-g.a.x)/mm,dy=Math.abs(g.b.y-g.a.y)/sy,hor=dx>dy;
   if(Math.min(dx,dy)>Math.min(3,Math.max(dx,dy)*.028))continue;
   const half=g.thickness*.5/(hor?sy:mm);
   for(const f of frames){
    const {l,r,L,H}=f,X=x-l,Y=y-f.y;
    const span=hor?L:H,size=hor?dx:dy,center=hor?X:Y;
    const match=Math.min(span,center+size*.5)-Math.max(0,center-size*.5);
    if(match<.62*span||match<.485*size||X<-.15*L||X>1.15*L||Y<-.2*H||Y>1.2*H)continue;
    for(const sign of [-1,1]){
     const edge=(hor?Y:X)+sign*half;
     const err=Math.min(...(hor?[0,H*.5,H]:[0,L]).map(q=>Math.abs(edge-q)));
     if(err>clamp(H*.06,1.7,3.2))continue;
     const other=(hor?Y:X)-sign*half;
     if(hor&&f.witnesses>=2&&Y>=0&&Y<=H&&other>3&&other<H-3&&match>=.64*dx&&err<=2.2){
      // The opposite "face" breaks into glyphs. Check a small band in
      // case the real face is displaced slightly by the scan.
      let best=0,broken=0;
      for(let z=-2;z<=2;z++){
       const k=w*Math.round(f.y+other+z);
       let count=0,starts=0;
       for(let u=l+3;u<=r-3;u++){
        count+=pixels[k+u];if(pixels[k+u]&&!pixels[k+u-1])starts++;
       }
       best=Math.max(best,count/(L-5));
       if(starts>=4&&count>=.1*(L-5))broken++;
      }
      if(broken>=2&&best<.76){weak.add(g.key);break;}
     }
     const grid=f.grid||(f.grid=lattice(f)),lines=hor?grid.ys:grid.xs;
     if(lines.some(v=>Math.abs(v-other-(hor?f.y:l))<2.45)&&
        !lines.some(v=>Math.abs(v-edge-(hor?f.y:l))<1.7)){weak.add(g.key);break;}
    }
    if(weak.has(g.key))break;
   }
  }
  return weak;
 }

 // A widening at a facade can interrupt both faces of a partition.
 // Measure the empty inside of the head, its closed outside, its returns,
 // and both continuous rails back to the partition before inferring contact.
 function pierHead(ink,half,outer,gap,mm){
  const hi=Math.min(60,Math.ceil(1400/mm));
  const row=(y,lo,high,r)=>{
   let hits=0;
   for(let x=lo;x<=high;x++)for(let j=-r;j<=r;j++)if(ink(x,y+j)){hits++;break;}
   return hits/(high-lo+1);
  };
  const run=y=>{
   if(ink(0,y))return;
   let a=-1,b=1;
   while(a>=-hi&&!ink(a,y))a--;
   while(b<=hi&&!ink(b,y))b++;
   if(a< -hi||b>hi||Math.min(-a,b)<half*1.35||b-a<Math.max(half*3.8,340/mm))return;
   return {a,b,y};
  };
  const lines=[];
  for(let y=-Math.ceil(outer*2+3);y<=Math.min(36,Math.ceil(720/mm));y++){
   const r=run(y);
   if(r)lines.push(r);
  }
  const first=lines.find(r=>r.y>=outer*.5&&r.y<outer+2);
  if(!first)return;
  const strip=lines.filter(r=>Math.abs(r.a-first.a)<=2&&Math.abs(r.b-first.b)<=2);
  if(strip.length<6)return;
  const high=strip.at(-1).y+1;
  const a=median(strip.map(t=>t.a)),b=median(strip.map(t=>t.b));
  let lo=-1;
  while(lo> -outer*2-2&&row(lo,a,b,0)<.9)lo--;
  if(lo<= -outer*2-2||lo> -outer*.5||high<outer+2||strip.filter(o=>o.y>=1).length<.79*(high-1)||high-gap>3||
     row(lo,a,b,1)<.9||row(high,a,Math.floor(-half),1)<.75||row(high,Math.ceil(half),b,1)<.75)return;
  const end=Math.ceil(gap+Math.max(8,Math.min(30,460/mm)));
  let hits=0,missing=0,voids=0,blank=0;
  for(let y=high+1;y<=end;y++){
   const side=s=>ink(s,y)||ink(s+1,y)||ink(s-1,y);
   if(side(half)&&side(-half)){hits++;missing=0;}
   else voids=Math.max(voids,++missing);
   if(!ink(0,y)||!ink(1,y)||!ink(-1,y))blank++;
  }
  if(hits<.88*(end-high)||voids>2||blank<.73*(end-high))return;
  // Keep dimensions tied to measured strokes. Indeterminate pen widths
  // may still prove a junction but cannot define an optional section.
  const widthAt=(n,y,sign)=>{
   let r=0;
   while(r<=6&&ink(n+sign*r,y))r++;
   return r;
  };
  const face=strip.filter(u=>u.y>outer+1);
  if(face.length<3)return;
  const side=(key,s)=>median(face.map(u=>widthAt(u[key],u.y,s)));
  const left=side('a',-1),right=side('b',1);
  let back=1,front=1;
  const low=a< -b?a:Math.ceil(half),top=a< -b?-Math.ceil(half):b;
  while(back<=6&&row(lo-back,a,b,0)>.82)back++;
  while(front<=6&&row(high+front,low,top,0)>.82)front++;
  const outline=Math.max(back,front,left,right)>6?null:
    [a-(left-1)*.5,b+(right-1)*.5,lo-(back-1)*.5,high+(front-1)*.5];
  return {a,b,lo,high,outline};
 }
 function returnSection148(ink,alongCap,mm,width,tip){
  // Look for a four-sided stop at the actual interruption. The return
  // can enter off-centre, so sample parallel slices rather than mirroring.
  const limit=Math.min(70,Math.ceil(1400/mm));
  const run=(fn,x0,min,max)=>{
   if(fn(x0))return;
   let a=x0,b=x0;
   while(a>min&&!fn(a))a--;
   while(b<max&&!fn(b))b++;
   if(a===min||b===max)return;
   return [a,b];
  };
  const lines=[];
  for(let y=-Math.floor(280/mm);y<=Math.ceil(tip+260/mm);y++){
   const pair=run(x=>ink(x,y),-Math.round(width),-limit,limit);
   if(!pair||pair[1]<width*.24||pair[1]-pair[0]<Math.max(2.1*width,335/mm))continue;
   lines.push({a:pair[0],b:pair[1],y});
  }
  if(lines.length<5)return;
  const left=median(lines.map(r=>r.a)),right=median(lines.map(r=>r.b));
  const core=lines.filter(r=>Math.abs(r.a-left)<2.1&&Math.abs(r.b-right)<2.1);
  if(core.length<5)return;
  const centerY=median(core.map(r=>r.y));
  const cross=[];
  for(let x=left+2;x<=right-2;x++){
   const pair=run(y=>ink(x,y),centerY,-limit,limit);
   if(pair)cross.push({x,a:pair[0],b:pair[1]});
  }
  if(cross.length<.65*(right-left))return;
  const top=median(cross.map(r=>r.a)),bottom=median(cross.map(r=>r.b));
  const clean=cross.filter(r=>Math.abs(r.a-top)<2.1&&Math.abs(r.b-bottom)<2.1);

  const continuous=x=>{
   let ok=0,solid=0;
   for(let y=top+1;y<bottom;y++){
    if(ink(x-1,y)||ink(x,y)||ink(x+1,y))ok++;
    if(ink(x+(x===left?3:-3),y))solid++;
   }
   return ok>=.89*(bottom-top-1)&&solid<=.35*(bottom-top-1);
  };
  if(clean.length<.68*(right-left)||!continuous(left)||!continuous(right)||
    top>=-1||bottom<tip-2||bottom-tip>width*1.4||
    Math.min(right-left,bottom-top)*mm<235||Math.max(right-left,bottom-top)*mm>1300)return;
  const trace=(rows,fn,k,sign)=>{
   const widths=[];
   for(const row of rows){
    let extent=0;
    while(extent<=6&&fn(row,row[k]+sign*extent))extent++;
    widths.push(extent);
   }
   const pen=median(widths);
   if(!pen||pen>6)return NaN;
   return median(rows.map(r=>r[k]))+sign*(pen-1)*.5;
  };
  const lr=(r,x)=>ink(x,r.y),tb=(r,y)=>ink(r.x,y);
  const l=trace(core,lr,'a',-1),r=trace(core,lr,'b',1),t=trace(clean,tb,'a',-1),b=trace(clean,tb,'b',1);

  if(![l,r,t,b].every(Number.isFinite))return;
  return [alongCap(l,t),alongCap(r,t),alongCap(r,b),alongCap(l,b)];
 }
 // A tile joint can be mistaken for a continuation of a partition.
 // Require a regular, two-direction pattern which actually crosses
 // the interior of the proposed stroke. A row of treads is not enough.
 function crossingTiles148(ink,length,width,mm){
  const runs=(lo,hi,test)=>{
   const lines=[];
   let left=null;
   for(let x=Math.ceil(lo);x<=Math.floor(hi)+1;x++){
    if(x<=hi&&test(x)){
     if(left===null)left=x;
    }else if(left!==null){
     if(x-left<=Math.max(3,Math.min(7,140/mm)))lines.push((x+left-1)/2);
     left=null;
    }
   }
   return lines;
  };
  const half=Math.floor(Math.max(15,width*1.85)),core=Math.max(1,Math.floor(width*.41));
  const ys=runs(5,length-4,y=>{
   for(let x=-core;x<=core;x++)if(!ink(x,y))return false;
   // Stitched sheets can shift a course slightly at the seam.
   // Insist on ink through the core and on each side independently.
   const shift=Math.min(3,Math.floor(width*.29));
   for(const d of [-1,1]){
    let best=0;
    for(let s=-shift;s<=shift;s++){
     let q=0;
     for(let i=core+1;i<=half;i++)if(ink(i*d,y+s))q++;
     best=Math.max(best,q);
    }
    if(best<.8*(half-core))return false;
   }
   return true;
  });
  if(ys.length<3||ys.length>12)return;
  const pitch=(ys.at(-1)-ys[0])/(ys.length-1);
  if(pitch<Math.max(9,width*1.21)||pitch>44||pitch*mm<200||pitch*mm>850||
     ys[0]>pitch*1.31||length-ys.at(-1)>pitch*1.42||
     ys.some((y,i)=>Math.abs(y-ys[0]-i*pitch)>Math.max(1.8,pitch*.11)))return;
  const xs=runs(-3.68*pitch,3.68*pitch,x=>{
   let n=0;
   for(let y=6;y<length-6;y++)if(ink(x,y))n++;
   return n>=.82*(length-12);
  });
  if(xs.length<5||xs.length>16)return;
  const left=xs.filter(x=>x<-.5*width),right=xs.filter(x=>x>.5*width);
  const fitted=row=>row.some(x=>[1,2].every(i=>row.some(u=>Math.abs(u-x-i*pitch)<Math.max(2.2,pitch*.16))));
  if(!fitted(left)||!fitted(right))return;
  const rail=offset=>{
   let gap=0,worst=0,marks=0;
   for(let y=6;y<length-6;y++){
    if([-.85,0,.85].some(z=>ink(offset+z,y))){gap=0;marks++;}
    else worst=Math.max(worst,++gap);
   }
   return {worst,coverage:marks/(Math.ceil(length)-12)};
  };
  const tracks=[rail(-width*.5),rail(width*.5)];
  const diverge=ys.length>=4&&[left.slice().reverse(),right].every(row=>row.length>=4&&
   Math.abs(row[0])-width*.5>1.1&&Math.abs(row[0])<pitch*.53&&
   row.slice(1,4).every((x,i)=>Math.abs(Math.abs(x-row[0])-pitch*(i+1))<pitch*.12));
  if(!diverge&&!tracks.some(r=>r.worst>=Math.max(3,Math.round(pitch*.16))&&r.coverage<.93))return;
  return {pitch,xs,ys,tracks};
 }

 function tiledPassages148(scan,walls,doors,windows,origin){
  const mm=scan.traceMm,items=[];
  if(!scan.pixel||!scan.inside||scan.axial||!(mm>=9&&mm<=54)||walls.length>260)return items;
  const ports=doors.concat(windows),hosts=new Set(ports.map(o=>o.wallCandidateId));
  const frames=walls.filter(w=>!w.frameOnly&&w.geometry!=='arc'&&dist(w.a,w.b)>600).map(w=>{
   const {a,b}=w,d=dist(a,b);
   return {w,d,x:a.x,y:a.y,c:(b.x-a.x)/d,s:(b.y-a.y)/d,t:w.thickness/mm};
  });
  for(const a of frames){
   if(!hosts.has(a.w.id)||!doors.some(o=>o.wallCandidateId===a.w.id&&o.doorType==='hingedSingle'))continue;
   for(const f of frames){
    if(hosts.has(f.w.id)||f.t<4||f.t>16||Math.abs(f.c*a.c+f.s*a.s)>.022)continue;
    const cross=(g,axis)=>{
     const at=-across(g,axis)/(g.c*axis.s-g.s*axis.c);
     return {u:at,v:along(g,point(axis,at,0))};
    };
    const {u,v}=cross(a,f);
    if(u< -f.w.thickness||u>f.d+f.w.thickness||v< -mm||v>a.d+mm||Math.min(v,a.d-v)>f.w.thickness*.91)continue;
    const start=point(f,u,0);
    for(const sign of [-1,1]){
     const near=(sign===1?u:f.d-u)/mm,far=f.d/mm-near;
     if(far<36||near>8&&near<=58)continue;
     const local=(x,y)=>{
      const q=point(f,u+sign*y*mm,x*mm);
      return {x:q.x-origin.x,y:q.y-origin.y};
     };
     const ink=(x,y)=>!!scan.pixel(local(x,y));
     const touching=frames.flatMap(g=>{
      if(g===a||Math.abs(g.c*f.c+g.s*f.s)>.02)return [];
      const p=cross(g,f),span=(p.u-u)*sign/mm;
      if(p.v< -mm||p.v>g.d+mm||span<=a.t||span>far+1)return [];
      return [{g,span,position:p.v}];
     }).sort((r,s)=>r.span-s.span);
     if(!touching.length)continue;
     const {g,span,position}=touching[0];
     const head=near>58&&far-span<=Math.max(g.t*1.85,315/mm);
     const back=Math.abs(near)<Math.max(a.t,6)&&far-span>54;
     if(!head&&!back||span<40||span>190||span*mm<1100||span*mm>4500)continue;
     if(ports.some(o=>o.wallCandidateId===g.w.id&&Math.abs(o.t*g.d-position)<o.width*.5+f.w.thickness*.5+50||
        o.wallCandidateId===a.w.id&&Math.abs(o.t*a.d-v)<o.width*.5+f.w.thickness*.5+50))continue;
     // An oblique branch through the gap is an independent joint.
     if(frames.some(j=>{
      const det=f.s*j.c-f.c*j.s;
      if(j===a||j===g||Math.abs(det)<.03)return false;
      const p=cross(j,f),s=(p.u-u)*sign/mm;
      return s>a.t&&s<span-g.t&&p.v>=-mm&&p.v<=j.d+mm;
     }))continue;
     const intact=(x0,y0)=>{
      let ok=0,all=0;
      for(let y=8;y<=44;y++){
       if(ink(x0,y0+y*(head?-1:1)))ok++;
       all++;
      }
      return ok/all;
     };
     const edge=t=>Math.max(...[-1,0,1].map(x=>intact(t*f.t/2+x,head?0:span)));
     if(!scan.inside(local(0,head?-44:span+44))||edge(1)<.66||edge(-1)<.66)continue;
     const grid=crossingTiles148(ink,span,f.t,mm);
     if(!grid)continue;
     const end=(sign===1)===head?'b':'a',corner=head?start:point(f,u+sign*span*mm,0);
     // A short competing pair can share the broken face and use the
     // next floor ruling as its outer face. Keep the original for review.
     const echoes=frames.filter(t=>{
      if(t===f||hosts.has(t.w.id)||Math.abs(t.c*f.s-f.c*t.s)>.01)return false;
      const [low,high]=[t.w.a,t.w.b].map(q=>(along(f,q)-u)*sign/mm).sort((a,b)=>a-b);
      if(low>1||high<span-1||low< -grid.pitch*2||high>span+grid.pitch*2)return false;
      const z=across(f,t)/mm,b=Math.abs(z)+t.t/2;
      const side=grid.tracks[z>0?1:0];
      if(side.worst<3||side.coverage>=.93||Math.abs(Math.abs(z)-(f.t+t.t)/2)>1.3)return false;
      return [0,1,2].every(i=>grid.xs.some(x=>Math.abs(x*Math.sign(z)-b-i*grid.pitch)<Math.max(2,.13*grid.pitch)));
     });
     if(echoes.length>1)continue;
     items.push({w:f.w,end,corner,shadow:echoes[0]?.w,farSide:head?g.w:a.w,pitch:grid.pitch});
    }
   }
  }
  const agree=(r,s)=>r.end===s.end&&dist(r.corner,s.corner)<1&&r.shadow===s.shadow&&r.farSide===s.farSide;
  return items.filter((r,i)=>!items.some((s,j)=>r.w===s.w&&(j<i||!agree(r,s))||
    r.shadow&&(r.shadow===s.w||j!==i&&r.shadow===s.shadow&&r.w!==s.w)));
 }
 function inkReturn148(ink,ix,iy,t,u){
  // The seam must turn around a light core: one long face, two outer
  // returns, a shoulder and the original opposite face below the shoulder.
  const rate=(a,b,check)=>{
   let matches=0,n=0;
   for(let i=Math.ceil(a);i<=b;i++){if(check(i))matches++;n++;}
   return matches/Math.max(1,n);
  };
  const best=(a,b,check)=>{
   let high=0;
   for(let n=Math.ceil(a);n<=b;n++)high=Math.max(high,check(n));
   return high;
  };
  const row=(y,l,r)=>rate(l,r,x=>ink(x,y));
  const col=(x,a,b)=>rate(a,b,y=>ink(x,y));
  const inner=iy*.7,outer=ix+.6*u;
  if(best(-.81*u,-.3*u,x=>col(x,0,iy+19))<.87||
     best(.25*u,.79*u,x=>col(x,iy+t+2,iy+23))<.85||
     best(-t*1.04,-t*.22,y=>row(y,-.55*u,outer))<.9||
     best(ix+u*.22,ix+u*.82,x=>col(x,-t*.31,iy+.55*t))<.88||
     best(iy,iy+.97*t,y=>row(y,u*.43,ix+.54*u))<.88)return false;
  const blank=(a,b,test)=>rate(a,b,i=>test(i)<=.2);
  return blank(1,inner,y=>row(y,-.24*u,ix+.14*u))>=.82&&
    blank(iy+5,iy+19,y=>row(y,-.28*u,.12*u))>=.82&&
    blank(iy+1.25*t,iy+2*t,y=>row(y,ix+.14*u,ix+.55*u))>=.65;
 }

 // At a change of direction in the grid a jogged wall can stop each
 // fitted axis just shy of the actual corner. Accept a closed return
 // beyond the two short ends, not an inferred connection across a door.
 function tiledReturn148(cut,scan,walls,ports,origin){
  const a=cut.farSide,mm=scan.traceMm;
  if(!a||!mm||!scan.pixel||!scan.inside)return;
  const rail=[a.a,a.b].sort((p,q)=>dist(p,cut.w[cut.end])-dist(q,cut.w[cut.end]));
  if(dist(rail[0],cut.w[cut.end])>mm*8)return;
  const length=dist(...rail),X={x:(rail[1].x-rail[0].x)/length,y:(rail[1].y-rail[0].y)/length};
  const projected=p=>(p.x-rail[0].x)*X.x+(p.y-rail[0].y)*X.y;
  const candidates=[];
  for(const b of walls){
   if(b===a||b===cut.w||b===cut.shadow||b.geometry==='arc'||b.frameOnly)continue;
   const stem=[b.a,b.b].sort((p,q)=>dist(p,rail[0])-dist(q,rail[0]));
   if(dist(stem[0],rail[0])>mm*22)continue;
   const height=dist(...stem),Y={x:(stem[1].x-stem[0].x)/height,y:(stem[1].y-stem[0].y)/height};
   if(height<mm*53||length<mm*53||Math.abs(X.x*Y.x+X.y*Y.y)>.018)continue;
   const alongY=((stem[0].x-rail[0].x)*X.y-(stem[0].y-rail[0].y)*X.x)/(Y.x*X.y-Y.y*X.x);
   const corner={x:stem[0].x-Y.x*alongY,y:stem[0].y-Y.y*alongY};
   const ix=-projected(corner)/mm,iy=alongY/mm,t=a.thickness/mm,u=b.thickness/mm;
   if(Math.min(t,u)<5||Math.max(t,u)>13||ix<u*.5||ix>u*1.22||iy<t*.51||iy>t*1.36)continue;
   if((corner.x-cut.corner.x)*Y.x+(corner.y-cut.corner.y)*Y.y<=mm*38)continue;
   if(walls.some(w=>{
    if(w===a||w===b||w===cut.w||w===cut.shadow)return false;
    const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y;
    const z=clamp(((corner.x-w.a.x)*dx+(corner.y-w.a.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1);
    return dist({x:w.a.x+z*dx,y:w.a.y+z*dy},corner)<mm*Math.max(t,u)*1.35;
   }))continue;
   const local=(x,y)=>({x:corner.x-origin.x+mm*(X.x*x+Y.x*y),y:corner.y-origin.y+mm*(X.y*x+Y.y*y)});
   if(![[-u,-t],[u*1.8,-t],[u*1.8,iy+t*2],[-u,iy+28]].every(([x,y])=>scan.inside(local(x,y))))continue;
   if(!inkReturn148((x,y)=>!!scan.pixel(local(x,y)),ix,iy,t,u))continue;
   const revisions=[],openings=[];
   for(const [w,start,len] of [[a,rail[0],length],[b,stem[0],height]]){
    const side=start===w.a?'a':'b',extra=dist(start,corner);
    revisions.push({w,next:{...w,[side]:corner}});
    for(const o of ports)if(o.wallCandidateId===w.id){
     if(!Number.isFinite(o.t)||Math.min(o.t,1-o.t)*len<o.width*.5-1e-5||
       (side==='a'?o.t:1-o.t)*len<o.width*.5+mm*(t+u))return;
     openings.push({o,next:{...o,t:(o.t*len+(side==='a'?extra:0))/(len+extra)}});
    }
   }
   candidates.push({revisions,openings,corner});
  }
  return candidates.length===1?candidates[0]:null;
 }
 // A short return on the other side of the hall can be obscured by
 // a grid. Require a real jamb across two rails and a clear reveal
 // beyond it. A door label or the other floor alone cannot define it.
 function jambEnd148(frame,ports,left,go,scan,pitch){
  const mm=scan.traceMm;
  const rails=frame.filter(r=>Math.abs(r.dy)<.015&&Math.abs(r.mid)<pitch*.28&&
    r.stop<left.X-pitch*2.5&&r.stop>left.X-pitch*6.2&&r.stop-r.start>pitch*4);
  if(rails.length!==1)return;
  const r=rails[0],w=r.w,u=w.thickness/mm;
  if(u<7||u>16||ports.some(o=>o.wallCandidateId===w.id))return;
  const stem=frame.filter(q=>Math.abs(q.dx)<.019&&Math.abs(q.X-r.stop)<u&&q.lo<r.mid+u&&q.hi>r.mid+pitch*1.65);
  if(!stem.length||stem.length>2||frame.some(q=>q!==left&&q!==r&&!stem.includes(q)&&
    q.stop>r.stop+u&&q.start<left.X-3&&q.hi>=r.mid-.6*u&&q.lo<=r.mid+.6*u))return;
  const end=r.dx>0?'b':'a',len=dist(w.a,w.b);
  const t0=r.mid+(r.stop-r.start)*.5*r.dy/r.dx,slope=r.dy/r.dx;
  const sample=(x,y)=>go(x+r.stop,t0+y+x*slope);
  const D=left.X-r.stop;
  if(![sample(-3,-u),sample(-3,u),sample(D,-u),sample(D,u)].every(scan.inside))return;
  const ink=(i,j)=>!!scan.pixel(sample(i,j));
  // The visible rails have to stop together. A continuous top stroke
  // may be a lintel or ruling, so never extend through the clear span.
  const edges=[];
  for(const off of [0,.5*u]){
   let best=0;
   for(let dy=-1.5;dy<=1.6;dy+=.5){
    let run=0;
    for(let i=1;i<D-u;i++){
     if(ink(i,off+dy))run=i;
     if(i-run>2)break;
    }
    best=Math.max(run,best);
   }
   edges.push(best);
  }
  const run=Math.min(...edges),gap=D-run;
  if(Math.abs(edges[0]-edges[1])>2||run<1.55*pitch||run>4*pitch||gap*mm<540||gap*mm>1330)return;
  const count=(a,b,test)=>{
   let n=0,all=0;
   for(let i=Math.ceil(a);i<=b;i++){if(test(i))n++;all++;}
   return n/Math.max(1,all);
  };
  const cap=at=>[0,-1,1,-2,2].some(d=>count(-.45*u,.51*u,j=>ink(at+d,j))>.89);
  if(!cap(run)||!cap(D-left.w.thickness/mm*.5)||
     count(run+3,D-left.w.thickness/mm*.5-3,i=>count(-.21*u,.4*u,j=>ink(i,j))<.15)<.85||
     count(3,run-3,i=>count(.18*u,.28*u,j=>ink(i,j))===0)<.76||
     ![-.5,-.4,-.6].some(y=>count(1,run-2,i=>ink(i,y*u))>.86))return;
  const v=run*mm/Math.abs(r.dx)*(r.dx>0?1:-1)/len;
  const q={x:w[end].x+v*(w.b.x-w.a.x),y:w[end].y+v*(w.b.y-w.a.y)};
  return {w,next:{...w,[end]:q}};
 }
 // A through passage can turn at the far end. A dashed threshold and the
 // next tile row can masquerade as *two* cross walls across that passage.
 function throughBend148(cut,scan,walls,ports,origin){
  if(!cut.shadow||!cut.pitch)return;
  const a=cut.farSide,mm=scan.traceMm,pitch=cut.pitch;
  const dir=(p,b)=>{
   const length=dist(p,b);
   return {x:p.x,y:p.y,c:(b.x-p.x)/length,s:(b.y-p.y)/length,length};
  };
  const p0=cut.w[cut.end],p1=cut.w[cut.end==='a'?'b':'a'];
  const end=dist(a.a,p0)<dist(a.b,p0)?'a':'b';
  const x=dir(a[end],a[end==='a'?'b':'a']),y=dir(p1,p0);
  const z=along(x,p0)/mm;
  if(z< -1||z>1.28*pitch||Math.abs(across(x,p0))>pitch*mm)return;
  const O=point(x,z*mm,0),base=point(x,0,0),go=(X,Y)=>({x:O.x+mm*(X*x.c+Y*y.c)-origin.x,y:O.y+mm*(X*x.s+Y*y.s)-origin.y});
  const pos=q=>({x:along(x,q)/mm-z,y:Math.sign(x.c*y.s-x.s*y.c)*across(x,q)/mm});
  const frame=walls.filter(t=>t!==a&&t!==cut.w&&t!==cut.shadow&&!t.frameOnly&&t.geometry!=='arc').map(w=>{
   const a=pos(w.a),b=pos(w.b),l=dist(a,b),dx=(b.x-a.x)/l,dy=(b.y-a.y)/l;
   const X=a.x-a.y*dx/dy;
   return {w,X,dx,dy,lo:Math.min(a.y,b.y),hi:Math.max(a.y,b.y),start:Math.min(a.x,b.x),stop:Math.max(a.x,b.x),mid:(a.y+b.y)/2};
  });
  const stops=frame.filter(r=>Math.abs(r.dx)<.022&&Math.abs(r.lo)<pitch*.72&&r.hi>pitch*3);
  const right=stops.filter(r=>r.X>pitch*2.98&&r.X<pitch*6.05);
  const left=stops.filter(r=>r.X<0&&r.X>-.8*pitch);
  if(right.length!==1||left.length!==1)return;
  const b=right[0],D=b.X,l=left[0];
  if((z+l.X)*mm>l.w.thickness*1.2||x.length/mm-z-D<pitch*2.6)return;
  const parallel=frame.filter(r=>Math.abs(r.dy)<.022&&r.start>=-3&&r.start<pitch&&
    Math.abs(r.stop-D)<4&&r.mid>pitch*.32&&r.mid<pitch*.86);
  if(parallel.length!==1||ports.some(o=>o.wallCandidateId===parallel[0].w.id))return;
  if(frame.some(r=>r!==parallel[0]&&r!==b&&r!==l&&r.stop>1&&r.start<D-1&&r.lo<pitch&&r.hi>-.4*pitch))return;
  if(![go(0,-pitch*1.6),go(D,-pitch*1.6),go(D,pitch*2.2),go(0,pitch*2.2)].every(scan.inside))return;
  const ink=(u,v)=>!!scan.pixel(go(u,v)),step=parallel[0].mid;
  const runs=[];
  for(let i=5;i<D-3;i++){
   let marks=0,center=true;
   for(let j=-Math.ceil(pitch);j<=Math.ceil(1.7*pitch);j++){
    const on=ink(i,j);
    if(on)marks++;
    else if(j>=-3&&j<=step+3)center=false;
   }
   if(center&&marks>pitch*2.42){
    if(!runs.length||runs.at(-1).end+1!==i)runs.push({begin:i});
    runs.at(-1).end=i;
   }
  }
  if(runs.length<3||runs.length>7||runs.some(r=>r.end-r.begin+1>pitch*.32))return;
  const xs=runs.map(r=>(r.begin+r.end)/2);
  if(xs[0]>pitch*1.3||D-xs.at(-1)>pitch*1.52||xs.slice(1).some((x,i)=>Math.abs(x-xs[i]-pitch)>pitch*.14))return;
  const support=j=>{
   let count=0;
   for(let i=7;i<D-5;i++)if(ink(i,j))count++;
   return count/(Math.ceil(D)-12);
  };
  const line=(low,high)=>{
   let best=0;
   for(let j=Math.ceil(low);j<=high;j++)best=Math.max(best,support(j));
   return best;
  };
  const dash=line(step*.25,step*.8);
  if(dash<.39||dash>.93||line(-pitch*.62,0)<.9||line(.55*pitch,pitch)<.88||line(1.53*pitch,2.12*pitch)<.88)return;
  // The unbroken part of the far wall is witnessed on both flanks.
  const at=position=>{let high=0;
   for(let i=-1;i<=1;i++){
    let solid=0;
    for(let j=7;j<=33;j++)if(ink(D+j,position+i))solid++;
    high=Math.max(high,solid/27);
   }
   return high;
  };
  if(at(-a.thickness/mm*.5)<.72||at(a.thickness/mm*.5)<.72)return;
  const joint=point(x,(D+z)*mm,0),delta=dist(base,joint);
  const openings=[];
  for(const o of ports)if(o.wallCandidateId===a.id){
   const previous=(end==='a'?o.t:1-o.t)*x.length;
   if(previous-o.width*.5<delta+b.w.thickness*.5||previous+o.width*.5>x.length+.001)return;
   openings.push({o,next:{...o,t:(o.t*x.length-(end==='a'?delta:0))/(x.length-delta)}});
  }
  return {w:a,next:{...a,[end]:joint},openings,shadow:parallel[0].w,left:l.w,jamb:jambEnd148(frame,ports,l,go,scan,pitch)};
 }
 function settleTileEnds148(scan,walls,doors,windows,origin,held){
  const picks=tiledPassages148(scan,walls,doors,windows,origin);
  if(!picks.length)return;
  const ports=doors.concat(windows),reserved=new Set(picks.flatMap(p=>[p.w,p.shadow]));
  const turns=[];
  for(const cut of picks){
   const turn=throughBend148(cut,scan,walls,ports,origin);
   if(!turn)continue;
   const corner=tiledReturn148(cut,scan,walls,ports,origin);
   // Preserve a measured reveal on the far side without re-closing
   // the passage. Do not join two walls across an unconfirmed return.
   const stem=corner?.revisions.find(r=>r.w===turn.left);
   if(stem)turn.openings.push(...corner.openings.filter(r=>r.o.wallCandidateId===turn.left.id));
   turns.push({...turn,stem,affected:[turn.w,turn.left,turn.shadow,...(turn.jamb?[turn.jamb.w]:[])]});
  }
  for(const q of picks){
   walls[walls.indexOf(q.w)]={...q.w,[q.end]:q.corner};
   if(q.shadow)held.push(...walls.splice(walls.indexOf(q.shadow),1));
  }
  for(const turn of turns){
   if(turn.affected.some(w=>reserved.has(w)||turns.some(t=>t!==turn&&t.affected.includes(w))))continue;
   if(turn.jamb)walls[walls.indexOf(turn.jamb.w)]=turn.jamb.next;
   if(turn.stem)walls[walls.indexOf(turn.left)]=turn.stem.next;
   walls[walls.indexOf(turn.w)]=turn.next;
   held.push(...walls.splice(walls.indexOf(turn.shadow),1));
   for(const r of turn.openings){
    const list=doors.includes(r.o)?doors:windows;
    list[list.indexOf(r.o)]=r.next;
   }
  }
 }

 // A tiled corridor can supply a stronger second line than the actual
 // outer face at a short return. Work in a frame attached to the hinge.
 // A partition between two bays can end on a shallow recess. Its
 // light core must terminate at the back of that recess, not across it.
 function recessProfile148(ink,bound,mm,t,span,missing){
  if(![[-bound,0],[bound,0],[bound,span],[-bound,span]].every(p=>ink.inside(...p)))return;
  const ratio=(lo,hi,test)=>{
   let n=0,k=0;
   for(let i=Math.ceil(lo);i<=hi;i++){if(test(i))k++;n++;}
   return k/Math.max(1,n);
  };
  const row=(u,v,y)=>ratio(u,v,i=>ink(i,y));
  const col=(u,v,x)=>ratio(u,v,i=>ink(x,i));
  const runs=(a,b,hit)=>{
   const out=[];
   for(let i=Math.ceil(a);i<=b;i++)if(hit(i)){
    if(!out.length||out.at(-1)[1]<i-1)out.push([i,i]);
    else out.at(-1)[1]=i;
   }
   return out;
  };
  // A pair of dark vertical faces must flank a clear core all the
  // way down to the cap. No bridge over a door in the partition.
  const hi=span-t,mid=Math.floor(missing);
  const real=(u,v)=>col(u,v,0)<.14&&[-1,1].every(s=>[-1,0,1].some(d=>col(u,v,t*.5*s+d)>.85));
  if(!real(mid,hi))return;
  const cross=runs(Math.max(t*1.8,290/mm),missing-3,y=>row(-t*2.25,t*2.25,y)>.88).filter(([lo,hi])=>(hi-lo+1)*mm>=65);
  if(cross.length!==1)return;
  const [a,b]=cross[0],deep=(a+b)/2,bar=b-a+1;
  if(bar<2||bar>t*1.4||deep*mm>2200||bar*mm>330||bar*mm<65||
     !real(b+1,mid)||col(a-5,a-1,0)>.3)return;
  const lower=t*.88,upper=a-2;
  if(upper-lower<14)return;
  // A continuous paired wall within the rectangle rules out a recess.
  if([-1,1].every(s=>[-1,0,1].some(d=>col(lower,upper,t*.5*s+d)>.78)))return;
  const sides=[];
  for(const sign of [-1,1]){
   // Search outwards from the center. Each inner face needs an
   // uninterrupted gutter on the inside and its own external rail.
   const vertical=(u,v,x)=>col(u,v,sign*x);
   const candidates=[];
   const line=runs(Math.max(t*1.5,deep*.55),bound,i=>vertical(lower,upper,i)>.86);
   for(let i=1;i<line.length;i++){
    const v=line[i-1],w=line[i];
    let r=v[1]+1,s=w[0]-1;
    if(vertical(lower,upper,r)>.18)r++;
    if(vertical(lower,upper,s)>.18)s--;
    const mid=(r+s)/2;
    if(s<r||s-r>t||v[1]-v[0]>t*.66||w[1]-w[0]>t||
       vertical(lower,upper,r)>.18||vertical(lower,upper,s)>.18)continue;
    const x1=(v[1]+v[0])/2,x2=w[0]+Math.min(1,(w[1]-w[0])/2);
    const width=x2-x1;
    if(width*mm<90||width*mm>410||mid>deep*1.68||
       ratio(v[0]-Math.max(4,t*.52),v[0]-1,j=>vertical(lower,upper,j)<.23)<.76||
       vertical(t*.6,deep,x1)<.86||vertical(t*.3,deep,x2)<.86)continue;
    const run=(y,u,z)=>ratio(u,z,j=>ink(sign*j,y));
    if(ratio(a,b,y=>run(y,t*.67,v[0])>.92)<.62||
      ratio(a-6,a-1,y=>run(y,t*.7,v[0]-1)<.28)<.5||
      !runs(0,t*.79,y=>run(y,t*.5,v[0])>.9).length)continue;
    candidates.push({at:mid*sign,width});
   }
   if(candidates.length!==1)return;
   sides.push(candidates[0]);
  }
  const [left,right]=sides;
  if(Math.abs(left.at+right.at)>t*.62||Math.abs(left.width-right.width)>t*.51)return;
  const reach=Math.min(right.at,-left.at);
  if(reach*mm<400||reach*mm>2200)return;
  return {deep,bar,left,right};
 }
 function measureRecess148(scan,walls,ports,origin,extra=[]){
  const mm=scan.traceMm,picks=[];
  if(!scan.pixel||!scan.inside||scan.axial||!(mm>=9&&mm<=43)||walls.length>260)return picks;
  const frame=walls.filter(w=>!w.frameOnly&&w.geometry!=='arc'&&dist(w.a,w.b)>1900).map(w=>{
   const {a,b}=w,d=dist(a,b);
   return {w,d,x:a.x,y:a.y,c:(b.x-a.x)/d,s:(b.y-a.y)/d,t:w.thickness/mm};
  });
  const hosted=r=>ports.filter(o=>o.wallCandidateId===r.w.id);
  for(const f of frame){
   if(f.t<5||f.t>16||hosted(f).length||f.d<mm*58)continue;
   const crosses=[];
   for(const g of frame){
    if(Math.abs(f.s*g.s+f.c*g.c)>.014||g.d<3600)continue;
    const u=-across(g,f)/(g.c*f.s-g.s*f.c);
    const v=along(g,point(f,u,0));
    if(v>=900&&v<=g.d-900)crosses.push({g,u,v});
   }
   for(const sign of [-1,1]){
    const fr=r=>sign>0?r.u:f.d-r.u;
    const near=crosses.filter(r=>Math.abs(fr(r))<f.w.thickness*1.45);
    const far=crosses.filter(r=>fr(r)-f.d>=550&&fr(r)-f.d<=2900);
    if(near.length!==1||far.length!==1)continue;
    const n=near[0],m=far[0];
    if(crosses.some(r=>r!==n&&r!==m&&fr(r)>fr(n)&&fr(r)<fr(m)))continue;
    const span=(fr(m)-fr(n))/mm,missing=(fr(m)-f.d)/mm;
    if(span<84||missing>span*.52)continue;
    // Two other partitions on opposite sides must reach both crossbars.
    const bracket=frame.flatMap(g=>{
     if(f===g||Math.abs(f.s*g.c-f.c*g.s)>.02)return [];
     const j=across(f,g)/mm,u=along(f,g);
     if(Math.abs(j)<missing*.92||Math.abs(j)>span*1.35)return [];
     const v=along(f,g.w.b),lo=Math.min(n.u,m.u),hi=Math.max(n.u,m.u);
     if(Math.min(u,v)>lo+mm*3||Math.max(u,v)<hi-mm*3)return [];
     if([n,m].some(r=>{const x=along(r.g,point(f,r.u,j*mm));return x<0||x>r.g.d;}))return [];
     return [j];
    });
    if(!bracket.some(k=>k<0)||!bracket.some(k=>k>0))continue;
    const bound=Math.floor(Math.min(...bracket.map(Math.abs),2400/mm,missing*1.45)-2);
    if(bound<20)continue;
    const loc=(x,y)=>point(f,m.u-mm*y*sign,x*mm);
    const local=(x,y)=>{const q=loc(x,y);return {x:q.x-origin.x,y:q.y-origin.y};};
    const ink=(x,y)=>!!scan.pixel(local(x,y));
    ink.inside=(x,y)=>scan.inside(local(x,y));
    const profile=recessProfile148(ink,bound,mm,f.t,span,missing);
    if(!profile)continue;
    const {left,right,bar,deep}=profile;
    const gap=Math.max(-left.at+left.width/2,right.at+right.width/2);
    if(hosted(m.g).some(o=>Math.abs(o.t*m.g.d-m.v)<o.width*.5+gap*mm+80)||
       hosted(n.g).some(o=>Math.abs(o.t*n.g.d-n.v)<o.width*.5+f.w.thickness*.5+80))continue;
    const entry=point(f,n.u,0),toe=loc(0,deep);
    const room=sign>0?{a:entry,b:toe}:{b:entry,a:toe};
    const rails=[left,right].map(v=>{
     const a=loc(v.at,deep),b=loc(v.at,0);
     const u=along(m.g,b);
     return {a,b:point(m.g,u,0),thickness:v.width*mm};
    });
    const cap={a:rails[0].a,b:rails[1].a,thickness:bar*mm};
    const intrudes=w=>{
     if(w===f.w||w===m.g.w||w===n.g.w)return false;
     const tw=w.thickness*.5/mm+1;
     const x=[w.a,w.b].map(q=>across(f,q)/mm),y=[w.a,w.b].map(q=>(m.u-along(f,q))*sign/mm);
     const intersects=(l,r,b,t)=>Math.max(...x)>l-tw&&Math.min(...x)<r+tw&&Math.max(...y)>b-tw&&Math.min(...y)<t+tw;
     return intersects(-gap,gap,0,deep+bar/2)||intersects(-f.t*.5,f.t*.5,deep,span)||intersects(-gap-f.t,gap+f.t,deep,missing+f.t);
    };
    if(walls.some(intrudes)||extra.some(intrudes))continue;
    picks.push({w:f.w,room,add:[cap,...rails],intrudes});
   }
  }
  return picks.filter(q=>!picks.some(r=>r!==q&&(q.w===r.w||r.add.some(q.intrudes)||q.add.some(r.intrudes))));
 }
 function measureCornerBays(scan,walls,doors,windows,origin){
  const mm=scan.traceMm;
  if(!scan.pixel||!scan.inside||scan.axial||!(mm>=9&&mm<=54)||walls.length>260)return [];
  const ports=doors.concat(windows),attached=w=>ports.filter(o=>o.wallCandidateId===w.id);
  const proposals=[];
  for(const door of doors){
   const w=walls.find(t=>t.id===door.wallCandidateId);
   if(!w||w.frameOnly||door.doorType!=='hingedSingle'||attached(w).length!==1)continue;
   const hand=door.hinge==='end'?-1:1,d=dist(w.a,w.b),R=door.width/mm;
   const u={x:(w.b.x-w.a.x)*hand/d,y:(w.b.y-w.a.y)*hand/d},n={x:-u.y*door.swing,y:u.x*door.swing};
   const A=w[hand===1?'a':'b'],hinge=(hand===1?door.t:1-door.t)*d-door.width*.5;
   if(R<23||R>92||hinge<.3*door.width||hinge>1.8*door.width||d-hinge<1.65*door.width||d-hinge>4.8*door.width)continue;
   const x=A.x+u.x*hinge,y=A.y+u.y*hinge;
   const local=p=>({x:((p.x-x)*u.x+(p.y-y)*u.y)/mm,y:((p.x-x)*n.x+(p.y-y)*n.y)/mm});
   const at=(i,j)=>({x:x+mm*(i*u.x+j*n.x),y:y+mm*(i*u.y+j*n.y)});
   const ink=(i,j)=>{
    const p=at(i,j);return !!scan.pixel({x:p.x-origin.x,y:p.y-origin.y});
   };
   const frame=walls.filter(s=>s!==w&&s.geometry!=='arc'&&!s.frameOnly).map(s=>{
    const a=local(s.a),b=local(s.b),len=dist(a,b),ex=(b.x-a.x)/len,ey=(b.y-a.y)/len;
    const lo=a.y<b.y?a:b,hi=lo===a?b:a;
    return {w:s,a,b,ex,ey,lo,hi,len,width:s.thickness/mm,X:j=>a.x+ex*(j-a.y)/ey,Y:i=>a.y+ey*(i-a.x)/ex};
   });
   const rate=(lo,hi,fn)=>{
    let count=0;const m=Math.max(6,Math.ceil(hi-lo));
    for(let j=0;j<m;j++)if(fn(lo+(hi-lo)*(j+.5)/m))count++;
    return count/m;
   };
   const cross=frame.filter(f=>Math.abs(f.ex)<.04&&f.lo.y<=R*.5&&f.hi.y>R*2.8&&f.X(0)<-.2*R&&f.X(0)>-R*1.4);
   const strong=f=>{
    const r=off=>rate(.52*R,Math.min(f.hi.y,R*3.9),j=>ink(f.X(j)+off,j));
    const flank=s=>Math.max(...[-.8,0,.8].map(dx=>r(s*f.width*.5+dx)));
    return f.width>3&&flank(1)>.72&&flank(-1)>.72&&r(0)<.33;
   };
   const side=cross.filter(strong);
   const diagonals=frame.filter(f=>Math.abs(f.ex*f.ey)>.476&&f.ex*f.ey>0&&f.lo.y>-.45*R&&f.lo.y<.75*R&&
    f.len>1.38*R&&f.X(0)>1.67*R&&f.X(0)<3.65*R&&f.hi.y>R&&f.hi.x<5.6*R);

   if(side.length!==1||diagonals.length!==1)continue;
   const s=side[0],ret=diagonals[0];
   if(attached(ret.w).length||s.X(0)+s.width*.5>-.30*R)continue;
   const near=s.X(0)+s.width*.5+1.5,far=Math.min(1.8*R,ret.X(0)-3);
   if(near>-.19*R||far<1.54*R)continue;
   const strokes=[];
   for(let j=-Math.floor(.4*R);j<.57*R;j+=.5){
    const support=Math.min(rate(near,-.11*R,i=>ink(i,j)),rate(R*1.14,far,i=>ink(i,j)));
    if(support<.72)continue;
    const gap=rate(.2*R,.8*R,i=>ink(i,j));
    let group=strokes.at(-1);
    if(!group||group.hi<j-.52){group={lo:j,hi:j,gap,support};strokes.push(group);}
    group.hi=j;group.gap=Math.max(group.gap,gap);group.y=(j+group.lo)*.5;
   }
   const pairs=[];
   for(let i=1;i<strokes.length;i++){
    const outer=strokes[i-1],inner=strokes[i],t=inner.y-outer.y;
    if(t<3.8||t*mm<96||t*mm>285||t>.28*R||inner.lo-outer.hi<1.5||outer.gap<.72||inner.gap>.42)continue;
    const mid=(inner.y+outer.y)*.5;
    if(rate(near,-.11*R,i=>ink(i,mid))>.3||rate(R*1.14,far,i=>ink(i,mid))>.3)continue;
    pairs.push({mid,t});
   }

   if(pairs.length!==1)continue;
   const {mid,t}=pairs[0];
   const brow=frame.filter(q=>q!==ret&&q.len>2*R&&q.ex*q.ey<-.476&&Math.abs(q.ex*ret.ex+q.ey*ret.ey)<.07&&
    q.lo.x>ret.hi.x-R&&q.hi.x<ret.hi.x-R);
   const ex=(ret.hi.x-ret.lo.x)/ret.len,ey=(ret.hi.y-ret.lo.y)/ret.len;
   const stops=[];
   for(const q of brow){
    const gap=(q.X(ret.hi.y)-ret.hi.x)/(ex-q.ex*ey/q.ey);
    const v=ret.hi.y+ey*gap,ux=q.X(v);
    if(gap<1||gap*mm>Math.min(ret.w.thickness*1.7,325)||v<q.lo.y||v>q.hi.y)continue;
    const coords=(i,j)=>[ux+i*ey-j*ex,v-i*ex-j*ey];
    const locate=(i,j)=>at(...coords(i,j));
    const cap=returnSection148((i,j)=>ink(...coords(i,j)),locate,mm,ret.width,gap);
    if(cap&&!attached(q.w).some(o=>{const s=q.a.y+o.t*(q.b.y-q.a.y);return Math.abs(v-s)*mm<o.width*.5+ret.w.thickness;})&&cap.every(p=>scan.inside({x:p.x-origin.x,y:p.y-origin.y})))stops.push({cap,joint:at(ux,v),roof:q});
   }
   if(stops.length!==1)continue;
   const sideCandidates=frame.filter(f=>Math.abs(f.ex)<.04&&f.lo.y<=R*1.15&&f.hi.y>R*2.8&&f.X(0)<-.19*R&&f.X(0)>-R*1.4);
   const shadow=sideCandidates.filter(f=>{
    if(f===s||f.lo.y<s.lo.y-1||f.hi.y>s.hi.y+1)return false;
    if(Math.abs((f.X(mid)-s.X(mid))-(f.width+s.width)*.5)>1.5)return false;
    const reach=off=>rate(Math.max(f.lo.y,.53*R),f.hi.y,i=>ink(f.X(i)+off,i));
    const track=Math.max(...[-.8,0,.8].map(dx=>reach(.5*f.width+dx)));

    return track<.79;
   });
   const jamb=(u,end)=>{
    const good=[];
    for(let i=u-R*.13;i<=u+R*.13;i+=.5){
     const line=rate(mid-2,mid+t*.5+1.5,y=>ink(i,y));
     const post=rate(mid+t*.5,mid+.77*R,y=>ink(i,y));
     if(line>.75&&(end?post<.72:post>.72))good.push(i);
    }
    if(!good.length||good.at(-1)-good[0]>.16*R||good.length*.5<.8*(good.at(-1)-good[0]))return;
    return (good.at(-1)+good[0])*.5;
   };
   const pivot=jamb(0,false),stop=jamb(R,true);

   if(!Number.isFinite(pivot+stop)||Math.abs(stop-pivot-R)>.1*R)continue;
   // Both jambs, a leaf and its quarter swing must agree. A threshold
   // alone is also common where tile fills end at an ordinary wall.
   const arc=rate(.14*R,1.38*R,a=>{
    for(let z=stop-pivot-3;z<=stop-pivot+3;z++)if(ink(pivot+Math.cos(a/R)*z,mid+Math.sin(a/R)*z))return true;
    return false;
   });
   if(attached(s.w).some(o=>Math.abs(s.a.y+o.t*(s.b.y-s.a.y)-mid)*mm<o.width*.5+w.thickness*.5))continue;
   if(arc<.88||mid<.09*R||mid>.49*R||t>=w.thickness/mm*.79||shadow.length!==1)continue;
   const sh=shadow[0],extra=attached(sh.w);
   if(extra.length>1)continue;
   if(extra.length){
    // A second genuine opening at the corner must survive. Reject an
    // echo only on a weak parallel track, not on a measured leaf host.
    const other=extra[0];
    if(other.doorType!=='hingedSingle'||Math.abs(other.width-door.width)>.24*door.width)continue;
    const sign=other.hinge==='end'?-1:1,base=other.t-sign*other.width*.5/(sh.len*mm);
    const a=sh.a.x+(sh.b.x-sh.a.x)*base,b=sh.a.y+(sh.b.y-sh.a.y)*base;
    if(sh.ey*sign<.995||other.swing*door.swing!==-1||Math.abs(b-mid)>.24*R||a>-.18*R||a<-.49*R)continue;
   }
   // Check both flanks even when a second leaf was not detected.
   const acrossLeaf=sign=>{
    let missing=0,widest=0;
    const coverage=rate(mid+.12*R,mid+1.13*R,v=>{
     const hit=[-.75,0,.75].some(dx=>ink(s.X(v)+sign*s.width*.5+dx,v));
     missing=hit?0:missing+1;widest=Math.max(widest,missing);return hit;
    });
    return coverage>=.86&&widest<=Math.min(s.width*.8,140/mm);
   };
   if(!acrossLeaf(-1)||!acrossLeaf(1))continue;
   const first=s.X(mid),last=ret.X(mid),thickness=Math.round(t*mm/5)*5;
   const {cap,joint,roof}=stops[0];
   if(![at(first,mid),at(last,mid),joint].every(q=>scan.inside({x:q.x-origin.x,y:q.y-origin.y})))continue;
   // Require the original returning wall on both sides, all the way to
   // its stop. Do not bridge an opening or follow a single guide stroke.
   const start={x:last,y:mid},run=dist(start,ret.hi);
   const track=off=>rate(3,run-5,q=>ink(start.x+q*ex+off*ey,start.y+q*ey-off*ex));
   const edge=sign=>Math.max(...[-.75,0,.75].map(x=>track(sign*ret.width*.5+x)));
   if(run<R||edge(1)<.75||edge(-1)<.75||track(0)>.34)continue;
   const source=[w,s.w,sh.w,ret.w,roof.w];
   const unchanged=frame.filter(f=>!source.includes(f.w));
   if(unchanged.some(f=>{
    if(Math.abs(f.ey)<.06)return false;
    const u0=f.X(0),u1=f.X(mid);
    // A transverse wall entering from the corridor and still reaching
    // the new centreline keeps its junction. The crossing stays outside
    // the door and the short end remains inside the wall faces.
    if(f.lo.y<0&&f.hi.y>=mid&&f.hi.y<=mid+t*.5&&u0>stop+f.width&&u1<last&&u0<d/mm-hinge/mm&&Math.abs(f.ex)<.05&&!attached(f.w).length)return false;
    return f.lo.y<mid+1&&f.hi.y>-1&&[u0,u1].some(x=>x>=first-2&&x<=last+2);
   }))continue;
   const fraction=((pivot+stop)/2-first)/(last-first);
   const corner=at(last,mid),foot=at(first,mid);
   const adjusted={...door,width:(stop-pivot)*mm,t:hand===1?fraction:1-fraction};
   const partition={...w,thickness,a:hand===1?foot:corner,b:hand===1?corner:foot};
   const back={...ret.w,a:ret.lo===ret.a?corner:joint,b:ret.lo===ret.a?joint:corner};
   // Stop the diagonal at its return only if the portion beyond the
   // measured stop is unhosted, clear of other walls and lacks paired ink.
   let trimmed=null;
   const tail=dist(roof.lo,local(joint));
   if(tail*mm<1150&&tail>roof.width*.5&&!attached(roof.w).length){
    const end=local(joint),tx=(roof.lo.x-end.x)/tail,ty=(roof.lo.y-end.y)/tail;
    const edge=Math.max(...cap.map(p=>{const b=local(p);return (b.x-end.x)*tx+(b.y-end.y)*ty;}));
    const room=tail-edge;
    const touches=unchanged.some(f=>{
      const pad=f.width*.5+1;
      const a=(f.a.x-end.x)*tx+(f.a.y-end.y)*ty,b=(f.b.x-end.x)*tx+(f.b.y-end.y)*ty;
      const c=(f.a.x-end.x)*ty-(f.a.y-end.y)*tx,d=(f.b.x-end.x)*ty-(f.b.y-end.y)*tx;
      if(Math.max(a,b)<edge-pad||Math.min(a,b)>tail+pad)return false;
      if(c*d<=0&&c!==d){const x=a+c/(c-d)*(b-a);if(x>=edge-pad&&x<=tail+pad)return true;}
      return (Math.abs(c)<=pad&&a>=edge-pad&&a<=tail+pad)||(Math.abs(d)<=pad&&b>=edge-pad&&b<=tail+pad);
    });
    const trace=off=>rate(edge+2,tail,z=>ink(end.x+tx*z+ty*off,end.y+ty*z-tx*off));
    const mark=sign=>Math.max(...[-1,0,1].map(x=>trace(sign*roof.width*.5+x)));
    let blank=0,peak=0;
    for(let i=Math.ceil(edge+1.5);i<=tail;i++){
     let any=false;
     for(let z=-Math.floor(roof.width*.5);z<=roof.width*.5;z++)if(ink(end.x+tx*i+ty*z,end.y+ty*i-tx*z)){any=true;break;}
     blank=any?0:blank+1;peak=Math.max(peak,blank);
    }
    if(!touches&&room>=roof.width&&peak>=Math.max(4,90/mm)&&Math.max(mark(1),mark(-1))<.56&&trace(0)<.4)
      trimmed={...roof.w,[roof.a===roof.lo?'a':'b']:joint};
   }
   proposals.push({w,source,roof:roof.w,trimmed,back,partition,other:ret.w,door,adjusted,shadow:sh.w,echo:extra[0],cap});
  }
  return proposals.filter(p=>!proposals.some(t=>t!==p&&t.source.some(w=>p.source.includes(w))));
 }

 function pierContacts(scan,walls,ports,origin){
  const mm=scan.traceMm;
  if(!scan.pixel||!scan.inside||scan.axial||!(mm>=10&&mm<=48)||walls.length>=280)return [];
  const picks=[],hosts=new Set(ports.map(o=>o.wallCandidateId));
  const axes=walls.map(w=>{
   const d=dist(w.a,w.b),c=(w.b.x-w.a.x)/d,s=(w.b.y-w.a.y)/d;
   return {w,x:w.a.x,y:w.a.y,c,s,d};
  });
  const targets=axes.filter(t=>t.d>=6500&&ports.filter(o=>o.wallCandidateId===t.w.id&&!o.doorType).length>=2);
  if(!targets.length)return [];
  for(const r of axes){
   const w=r.w,half=w.thickness/mm*.5;
   if(hosts.has(w.id)||r.d<1840||half<2||half>9||w.frameOnly)continue;
   for(const [name,toward]of [['a',1],['b',-1]]){
    const head=w[name],foot=w[name==='a'?'b':'a'];
    const target=targets.filter(t=>{
     if(Math.abs(t.c*r.c+t.s*r.s)>.012)return false;
     const u=along(t,head),v=across(t,head);
     const d=v*toward*(r.s*t.c-r.c*t.s);
     return u>800&&u<t.d-800&&d>Math.min(t.w.thickness*.8,155)&&d<Math.min(2860,1.25*r.d);
    });
    if(target.length!==1)continue;
    const t=target[0];
    const gap=across(t,head)/(toward*(r.s*t.c-r.c*t.s));
    const pt={x:head.x-r.c*toward*gap,y:head.y-r.s*toward*gap};
    const base=along(t,pt),outer=t.w.thickness*.5/mm;
    if(ports.some(o=>o.wallCandidateId===t.w.id&&Math.abs(o.t*t.d-base)<o.width*.5+w.thickness*.5+45))continue;
    const cross=axes.filter(k=>k!==t&&Math.abs(k.c*r.c+k.s*r.s)<.035&&k.d>=3100&&
     Math.abs(across(k,foot))<=k.w.thickness*.5+90+((r.s*k.c-r.c*k.s)*toward*across(k,foot)>0?285:0)&&along(k,foot)>0&&along(k,foot)<k.d);
    if(!cross.length||cross.some(k=>ports.some(o=>o.wallCandidateId===k.w.id&&Math.abs(o.t*k.d-along(k,foot))<o.width*.5+w.thickness*.5)))continue;
    const flip=Math.sign((r.s*t.c-r.c*t.s)*toward);
    const xy=(x,y)=>({x:pt.x+mm*(x*t.c-y*t.s*flip)-origin.x,y:pt.y+mm*(x*t.s+y*t.c*flip)-origin.y});
    const cap=pierHead((x,y)=>scan.pixel(xy(x,y)),half,outer,gap/mm,mm);
    if(!cap||ports.some(o=>o.wallCandidateId===t.w.id&&
     o.t*t.d+o.width*.5>=base+mm*cap.a&&o.t*t.d-o.width*.5<=base+mm*cap.b))continue;
    if(!scan.inside(xy(0,0))||axes.some(e=>{
     if(e===r||e===t)return false;
     const den=e.s*r.c-e.c*r.s;
     if(Math.abs(den)<.07)return false;
     const step=across(e,pt)/den*toward;
     if(step<1||step>gap-1)return false;
     const u=along(e,pt)+(e.c*r.c+e.s*r.s)*toward*step;
     return u>=-30&&u<=e.d+30;
    }))continue;
    picks.push({r,w,name,t,pt,cap,xy});
   }
  }
  // Independent, similarly sized contacts on the very same wall only.
  const pair=picks.filter(o=>picks.some(q=>o!==q&&o.t===q.t&&dist(o.pt,q.pt)>1480&&
   Math.abs((o.cap.b-o.cap.a)-(q.cap.b-q.cap.a))<=Math.max(2,(q.cap.b-q.cap.a)*.14)&&
   Math.abs(o.cap.high-q.cap.high)+Math.abs(o.cap.lo-q.cap.lo)<=Math.max(3,.22*(q.cap.high-q.cap.lo))));
  return pair.filter(o=>!pair.some(q=>o!==q&&(o.w===q.w||dist(o.pt,q.pt)<850)));
 }

 // A vertical rule can mimic a second partition by sharing a rail with
 // the proven one. Do not hide a return supported beyond the title box.
 function pierShadows(contact,walls,tags,scan,origin,mm,sy,h,shadow){
  const {pt,w,cap,t}=contact;
  if(Math.abs(t.s)>.015)return;
  for(const g of walls){
   if(g===w||g.frameOnly||Math.abs(g.thickness-w.thickness)>2*mm)continue;
   const q=relative(g,w),half=(w.thickness+g.thickness)*.5;
   if(!q.parallel||q.cover<.69||Math.abs(q.offset-half)>mm*1.2)continue;
   const [p,b]=[g.a,g.b].sort((a,b)=>dist(a,pt)-dist(b,pt));
   const X=(p.x-origin.x)/mm,Y=h-(p.y-origin.y)/sy;
   if(!tags.some(f=>Math.min(Math.abs(Y-f.y),Math.abs(Y-f.y-f.H))<4&&Math.min(Math.abs(X-f.l),Math.abs(X-f.r))<3&&Math.abs(p.y-b.y)>sy*f.H))continue;
   const side=Math.sign(p.x-pt.x);
   const offset=(half+g.thickness*.5)*side,span=Math.abs(p.y-pt.y)/sy;
   if(span-cap.high<12)continue;
   let count=0,total=0;
   for(let y=cap.high+3;y<span-2;y++){
    const base={x:pt.x-origin.x+offset,y:pt.y-origin.y+y*sy*Math.sign(p.y-pt.y)};
    if(!scan.inside(base)){total=0;break;}
    total++;
    if([-1,0,1].some(k=>scan.pixel({x:base.x+k*mm,y:base.y})))count++;
   }
   if(total>=8&&count<total*.2)shadow.add(g.id);
  }
 }

 // Reconcile independent wall measurements. The coarse raster pass can
 // overstate a face width near cross-hatching; only its extent is evidence.
 function corroborate(scan,legacy,kept,review){
  const len=w=>dist(w.a,w.b);
  const matches=(a,b)=>{
   const q=relative(a,b);
   return q.parallel&&q.offset<=142&&q.overlap>.66;
  };
  const hosts=new Set([...scan.doors,...scan.windows].map(o=>o.key));
  const supported=w=>w.quality>=.67&&w.proof>=.84&&w.ink>.91&&!w.repeat&&w.support===undefined;
  const items=[];
  for(const g of [...scan.held,...review]){
   if(!supported(g)||len(g)<1850||g.thickness>350||g.background>.325||!legacy.some(w=>matches(g,w)))continue;
   if(len(g)<3000&&g.quality<.70)continue;
   if(kept.some(w=>{const q=relative(g,w);return q.parallel&&q.overlap>.27&&q.offset<360;}))continue;
   kept.push(g);items.push(g);
  }
  for(const g of kept){
   if(g.support!==undefined||g.quality<.58||g.proof<.66||g.repeat||hosts.has(g.key))continue;
   const L=len(g);if(L<1730)continue;
   const ux=(g.b.x-g.a.x)/L,uy=(g.b.y-g.a.y)/L;
   const options=legacy.map(w=>relative(w,g)).filter(q=>q.parallel&&q.offset<=145&&q.overlap>.48);
   for(const [end,sign]of [['a',-1],['b',1]]){
    const delta=Math.max(0,...options.map(q=>end==='a'?-q.lo:q.hi-L));
    if(delta<50||delta>Math.min(L*.45,2700))continue;
    const pt={x:g[end].x+sign*ux*delta,y:g[end].y+sign*uy*delta};
    if(scan.inside&&!scan.inside(pt))continue;
    const e={a:g[end],b:pt};
    if(kept.some(w=>w!==g&&((q)=>q.parallel&&q.offset<310&&q.cover>.05)(relative(e,w))))continue;
    // Check both physical faces, down to the last short span.
    if(!scan.hasFaces||!scan.hasFaces(e,g.thickness))continue;
    g[end]=pt;
   }
  }
  for(const g of items){const i=review.indexOf(g);if(i>=0)review.splice(i,1);}
 }
 function faceCheck(pixels,w,h,mm,hMm){
  return (e,t,endCap=false)=>{
   const L=dist(e.a,e.b),nx=-(e.b.y-e.a.y)/L,ny=(e.b.x-e.a.x)/L;
   if(endCap){
    // A column interrupts the faces. A transverse inked cap must close
    // the wall at its measured end, not somewhere inside the missing span.
    for(let k=-2;k<=2;k++){
     let n=0;
     for(let i=-4;i<=4;i++){
      const x=Math.floor((e.a.x+k*mm*ny+i*nx*t/8)/mm),y=Math.floor(h-(e.a.y-k*mm*nx+i*ny*t/8)/hMm);
      if(x>=0&&x<w&&y>=0&&y<h&&pixels[y*w+x])n++;
     }
     if(n>=7)return true;
    }
    return false;
   }
   const n=Math.max(8,Math.ceil(L/Math.max(mm,30)));let good=0,run=0;
   for(let i=0;i<n;i++){
    const d=L*(i+.5)/n;
    const hit=side=>{
     const x=Math.floor((e.a.x+d*ny+side*nx*t*.5)/mm),y=Math.floor(h-(e.a.y-d*nx+side*ny*t*.5)/hMm);
     if(x<=0||x+1>=w||y<=0||y+1>=h)return false;
     const j=y*w+x;
     if(pixels[j]||pixels[j+1]||pixels[j-1]||pixels[j-w]||pixels[j+w])return true;
     const step=Math.abs(nx)>.71?1:w;
     return t>165&&mm<37&&(pixels[j-step*2]||pixels[j+step*2]||pixels[j-step*3]||pixels[j+step*3]);
    };
    if(hit(1)&&hit(-1)){good++;run=0;}
    else if(++run>Math.max(2,155/mm))return false;
   }
   return good>=n*.60;
  };
 }


 // Repeated inset frames. Trace transitions along an already measured wall.
 // A run of ink by itself, a dimension string, or a single coloured edge
 // cannot create an opening. Positions are in the source, never a sheet grid.
 function reveals(image,walls,mm,sy,dark,clip){
  const {width:W,height:H,data}=image,stride=data.length/(W*H),out=[];
  if(mm>72||mm<12||walls.length>500)return out;
  let budget=180000;
  for(const w of walls){
   const len=dist(w.a,w.b),n=Math.floor(len/mm);
   // A continuous four-line frame alone does not establish separate sashes.
   if(w.outerProfile||w.key===undefined||len<3800||n<62||w.thickness>470||w.thickness<104)continue;
   if((budget-=n)<0)break;
   const dx=(w.b.x-w.a.x)/len,dy=(w.b.y-w.a.y)/len;
   const pos=u=>({x:w.a.x+dx*u*mm,y:w.a.y+dy*u*mm});
   const half=Math.min(19,Math.ceil(390/mm)),size=2*half+1;
   const buf=new Uint8Array(n*size);
   for(let u=0;u<n;u++){
    const pt=pos(u);
    for(let i=-half;i<=half;i++){
     const x=Math.floor((pt.x-dy*i*mm)/mm),y=Math.floor(H-(pt.y+dx*i*mm)/sy);
     if(x<clip.x0||x>=clip.x1||y<clip.y0||y>=clip.y1)continue;
     const j=(y*W+x)*stride,r=data[j],g=data[j+1],b=data[j+2];
     if(stride===4&&data[j+3]<162)continue;
     const max=Math.max(r,g,b),min=Math.min(r,g,b);
     buf[u*size+half+i]=dark?(min>=138&&max-min<68?2:max-min>76?1:0):(r+g+b<550?1:0);
    }
   }
   const at=(u,j)=>buf[u*size+j+half]||0;
   const candidates=[];
   const interval=(a,b,tilt,kind,peak,axis)=>{
    const width=(b-a)*mm;
    if(width<480||width>3300||a<1||b>=n-1||peak<.73)return;
    if(kind==='pale'){
     if(width>1900)return;
     for(const s of [a,b]){
      let post=0;
      for(let x=s-2;x<=s+2;x++){
       let hits=0;
       for(let y=-5;y<=5;y++)if(at(x,y)===1)hits++;
       post=Math.max(post,hits);
      }
      if(post<4)return;
     }
    }
    candidates.push({a,b,axis,tilt,kind,width,peak,mid:(a+b)*.5});
   };
   const collect=(list,side,kind,axis)=>{
    let begin=-1,end=0,yes=0;
    for(let i=0;i<=n+3;i++){
     if(list[i]){
      if(begin<0)begin=i;
      end=i+1;yes++;
     }else if(begin>=0&&i-end>=Math.min(3,Math.floor(65/mm))){
      interval(begin,end,side,kind,yes/(end-begin),axis);begin=-1;yes=0;
     }
    }
   };
   if(dark){
    const pale=new Uint8Array(n);
    for(let u=0;u<n;u++){
     for(let j=-Math.min(3,half);j<=Math.min(3,half);j++)if(at(u,j)===2)pale[u]=1;
    }
    collect(pale,0,'pale',0);
   }else{
    const maxTilt=Math.min(half-1,Math.floor(222/mm));
    for(let axis=-maxTilt;axis<=maxTilt;axis++)for(const side of [-1,1]){
     const flange=new Uint8Array(n),minBold=Math.max(4,Math.ceil(112/mm));
     for(let u=0;u<n;u++){
      if(!at(u,axis)||!at(u,axis+side))continue;
      let t=axis-side;
      while(Math.abs(t)<=half&&at(u,t))t-=side;
      let j=axis+side;
      while(Math.abs(j)<=half&&at(u,j))j+=side;
      const width=Math.abs(j-t)-1;
      if(width<minBold||width*mm>224||Math.abs(t)>half||Math.abs(j)>half)continue;
      // Secondary rail across a clear channel; never a single thick fill.
      let gap=0;
      while(Math.abs(j)<=half&&!at(u,j)){gap++;j+=side;}
      if(gap>=1&&gap*mm<=147&&Math.abs(j)<=half&&Math.abs(j-t)*mm>=147)flange[u]=1;
     }
     collect(flange,side,'rebate',axis);
    }
   }
   // On prints with narrow glazing, dark jamb returns close the thicker
   // edges on each end. A thinner, continuous insert spans the clear bay.
   const caps=[];
   if(!dark&&mm<38&&len>=6600){
    const extent=Math.min(half,Math.ceil(210/mm)),zones=[],center=[];
    let last=-900;
    for(let u=0;u<n;u++){
     const pt=pos(u);let t=0,peak=0,un=0,middle=0;
     for(let j=-extent;j<=extent;j++){
      const x=Math.floor((pt.x-dy*j*mm)/mm),y=Math.floor(H-(pt.y+dx*j*mm)/sy);
      if(x<clip.x0||x>=clip.x1||y<clip.y0||y>=clip.y1)continue;
      const a=(y*W+x)*stride;
      const gray=(data[a]+2*data[a+1]+data[a+2])/4;
      if(gray<156&&(stride!==4||data[a+3]>=180)){
       peak=Math.max(peak,++t);un++;if(Math.abs(j)*mm<70)middle++;
      }else t=0;
     }
     center.push({un,middle,peak});
     if(peak*mm>=188){
      if((u-last)*mm>109)zones.push([u,u]);
      zones.at(-1)[1]=last=u;
     }
    }
    for(let j=1;j<zones.length;j++){
     const a=zones[j-1][1],b=zones[j][0],r=b-a;
     if(r*mm<600||r*mm>2730||a<5||b>n-6)continue;
     let mid=0,bold=0,ink=0;
     for(let i=a+2;i<b-1;i++){
      const q=center[i];if(q.middle>=2)mid++;
      if(q.peak*mm>=56)bold++;
      ink+=q.un;
     }
     if(mid/(r-3)<.69||bold/(r-3)<.51)continue;
     const flank=(x,d)=>{
      let t=0;for(let i=1;i<=6;i++)t+=center[x+i*d]?.un||0;return t/6;
     };
     const width=ink/(r-3);
     if(width*mm<70||width*mm>211||Math.max(flank(a,-1),flank(b,1))<width+1)continue;
     caps.push({a,b,width:r*mm,mid:(a+b)*.5,kind:'insert'});
    }
    const consistent=caps.filter(c=>c.width>=855&&caps.filter(b=>Math.abs(b.width-c.width)<Math.max(110,c.width*.125)).length>=3);
    const maxWide=Math.max(0,...consistent.map(c=>c.width));
    for(const c of consistent){
     if(c.width<maxWide*.835)continue;
     if(caps.filter(b=>Math.abs(b.width-c.width)<Math.max(180,c.width*.2)).length<3)continue;
     const center=pos(c.mid);
     if(!out.some(o=>dist(o.center,center)<(o.width+c.width)*.5))
      out.push({key:w.key,center,width:c.width,kind:c.kind});
    }
   }


   const groups=[];
   for(const c of candidates.sort((a,b)=>b.width*b.peak-a.width*a.peak)){
    const g=groups.find(g=>Math.abs(c.mid-g.mid)<.29*(g.b-g.a));
    if(g){g.votes++;continue;}
    groups.push({...c,votes:1});
   }
   for(const a of groups){
    if(a.kind==='rebate'&&(a.votes<2||a.width>1900||out.some(o=>o.key===w.key&&o.kind==='insert')))continue;
    if(!dark&&w.thickness>290)continue;
    if(!dark){
     // Reject dense continuous mullion strips split by incidental grid lines.
     const sideInk=(start,dir)=>{
      let bold=0,n=0;
      for(let u=start;u>=0&&u<buf.length/size&&n<Math.ceil(255/mm);u+=dir,n++){
       let t=0;for(let j=-half;j<=half;j++)if(at(u,j))t++;
       if(t*mm>185)bold++;
      }
      return n&&bold/n;
     };
     if(a.width>805&&sideInk(a.a-1,-1)>.78&&sideInk(a.b,1)>.78)continue;
    }
    const others=groups.filter(b=>a!==b&&a.kind===b.kind&&Math.abs(a.axis-b.axis)*mm<=121&&
     a.tilt===b.tilt&&Math.abs(a.mid-b.mid)*mm>(a.width+b.width)*.5+250&&
     Math.abs(a.width-b.width)<Math.max(135,.22*a.width));
    if(!others.length||(!dark&&groups.length<3))continue;
    if(!dark&&Math.abs(dy)>.09&&Math.abs(dx)>.09&&a.width<680)continue;
    if(!dark&&others.length<2&&a.width>1820)continue;
    const center=pos(a.mid);
    if(out.some(o=>dist(o.center,center)<(o.width+a.width)*.5))continue;
    out.push({key:w.key,center,width:a.width,kind:a.kind});
   }
   if(!dark)profileMatches(w,buf,n,half,mm,out,pos);
  }
  return out;
 }


 // Work in each measured wall's own orientation. Faint hatch lines and
 // dimension circles may intersect the arc: compare radial samples on
 // the stroke and on either side, not the density of the entire sector.
 // Search a host-centred strip for two mirrored swing arcs. Both
 // jambs, both leaves and a common meeting point must be present.
 function pairedSwings(image,mm,sy,box,dark,result){
  if(mm<13||mm>59||result.walls.length>260)return;
  const W=image.width,H=image.height,src=image.data,pitch=src.length/(W*H);
  const u0=Math.ceil(695/mm),u1=Math.floor(1150/mm);
  const angles=Array.from({length:18},(_,i)=>[Math.cos((i*4.8+4)*DEG),Math.sin((i*4.8+4)*DEG)]);
  const proposals=[];
  let cost=0,iterations=0;
  for(const w of result.walls){
   const len=dist(w.a,w.b);
   if(len<1480||w.thickness<80||w.thickness>470)continue;
   const dx=(w.b.x-w.a.x)/len,dy=(w.b.y-w.a.y)/len;
   const at=(x,y=0)=>({x:w.a.x+(dx*x-dy*y)*mm,y:w.a.y+(dy*x+dx*y)*mm});
   let lo=0,hi=len/mm;
   // Extending a run is permissible only up to a witnessed
   // perpendicular junction, with the new span covered by both arcs.
   for(const b of result.walls){
    const L=dist(b.a,b.b),vx=(b.b.x-b.a.x)/L,vy=(b.b.y-b.a.y)/L;
    const den=dx*vy-dy*vx;
    if(Math.abs(den)<.98)continue;
    const x=b.a.x-w.a.x,y=b.a.y-w.a.y;
    const k=(x*vy-y*vx)/den,t=(x*dy-y*dx)/den;
    if(k<-(2300+w.thickness)||k>len+2300+w.thickness||t<-155||t>L+155)continue;
    lo=Math.min(lo,k/mm);hi=Math.max(hi,k/mm);
   }
   if((hi-lo)<2*u0-1)continue;
   const offset=Math.max(2,Math.ceil((w.thickness/2+60)/mm)),mid=u1+offset+6;
   const x0=Math.floor(lo)-4,n=Math.ceil(hi)-x0+6;
   if(n>5800||(cost+=n*(mid*2+1))>6500000)break;
   const buf=new Uint8Array(n*(mid*2+1));
   for(let j=-mid;j<=mid;j++){
    for(let i=x0,k=(mid+j)*n;i<x0+n;i++,k++){
     const x=Math.floor(w.a.x/mm+i*dx-j*dy),y=Math.floor(H-(w.a.y+(i*dy+j*dx)*mm)/sy);
     if(x<box.x0||x>=box.x1||y<box.y0||y>=box.y1)continue;
     const a=pitch*(x+W*y),r=src[a],g=src[a+1],b=src[a+2];
     if(pitch===4&&src[a+3]<180)continue;
     if(dark?Math.max(r,g,b)-Math.min(r,g,b)>90:r*2+g*3+b<845)buf[k]=1;
    }
   }
   const bit=(x,y)=>buf[(Math.round(y)+mid)*n+Math.round(x)-x0]||0;
   const near=(x,y)=>{const i=(Math.round(y)+mid)*n+Math.round(x)-x0;return buf[i]?2:buf[i-1]||buf[i+1]||buf[i-n]||buf[i+n]?1:0};
   for(const s of [-1,1]){
    const rails=[];
    for(let x=Math.ceil(lo)-2;x<=hi+2;x++){
     let count=0;
     for(let i=2;i<=12;i++)count+=bit(x,s*Math.round(u0*i/13));
     if(count>=8)rails.push(x);
    }
    if(rails.length>.28*n)continue;
    const arc=(x,v,r,dir)=>{
     let hits=0,sharp=0,adj=0,leaf=0,fill=0;
     for(const [c,t]of angles){
      const a=x+dir*r*c,b=v+s*r*t,h=near(a,b);
      if(h)hits++;if(h===2)sharp++;
      const q=Math.max(2,.16*r);
      adj+=bit(a-dir*c*q,b-s*t*q)+bit(a+dir*c*q,b+s*t*q);
     }
     if(hits<13||sharp<6||adj>20)return null;
     for(let j=2;j<15;j++){
      leaf+=bit(x,v+s*r*j/15);
      fill+=bit(x+dir*r*j/18,v+s*r*.4)+bit(x+dir*r*j/18,v+s*r*.53);
     }
     if((!dark&&leaf<9)||fill>15)return null;
     return {hits,sharp,leaf,adj,fill,value:hits+sharp*.64+leaf*.5-adj*.46-fill*.35};
    };
    const spans=new Set();
    for(let i=0;i<rails.length;i++)for(let j=i+1;j<rails.length;j++){
     if(rails[j]-rails[i]>2*u1+1)break;
     spans.add(rails[i]+','+rails[j]);
    }
    // Dark exports sometimes omit the lower leaf at a stair or
    // junction. An end extension must still be bounded by a return.
    if(dark)for(const u of rails)for(let k=2*u0;k<=2*u1;k++){
     if(lo<0&&u<1&&u+k<=hi+1)spans.add(u+','+(u+k));
     if(hi>len/mm&&u>len/mm&&u-k>=lo-1)spans.add((u-k)+','+u);
    }
    for(const span of spans){
     const [l,h]=span.split(',').map(Number),r=(h-l)/2,x=l+r;
     if(r<u0-.5)continue;if(r>u1+.5)continue;
     if(++iterations>44000)return;
     if(l<0&&Math.abs(l-lo)*mm>160||h*mm>len&&Math.abs(h-hi)*mm>160)continue;
     for(let v=-offset;v<=offset;v++){
      const a=arc(l,v,r,1);if(!a)continue;
      const b=arc(h,v,r,-1);if(!b)continue;
      const score=a.value+b.value;
      const atReturn=(l<=0&&lo<0||h>=len/mm&&hi>len/mm||Math.min(Math.abs(l),Math.abs(h-len/mm))*mm<=405);
      if(Math.min(a.leaf,b.leaf)<9&&(!atReturn||Math.min(a.hits,b.hits)<15||a.sharp+b.sharp<19||a.adj+b.adj>9))continue;
      if(score<43||Math.min(a.value,b.value)<17)continue;
      if(Math.max(a.leaf,b.leaf)<11||a.hits+b.hits<30||a.adj+b.adj>18||score<(atReturn?47.5:54))continue;
      let partition=0;
      for(let t=3;t<=13;t++)partition+=bit(x,v+s*r*t/14);
      if(partition>=8)continue;
      // A wide pen and intersecting hatch strokes can bias the best
      // arc fit towards the inner edge of each open leaf. On paper
      // measure the continuous envelope of the two leaves separately.
      // Never extrapolate through a blank pixel or past a host end.
      let left=l,right=h;
      if(!dark&&Math.min(a.leaf,b.leaf)>=10){
       const envelope=(start,d)=>{
        let edge=start;
        for(let j=0;j<=Math.min(5,Math.floor(125/mm));j++){
         const u=start+d*j;
         if(u<lo||u>hi)break;
         let hits=0,run=0,gap=0;
         for(let i=2;i<=16;i++){
          if(bit(u,v+s*r*i/18)){hits++;run=0;}
          else gap=Math.max(gap,++run);
         }
         if(hits<12||gap>2)break;
         edge=u;
        }
        return edge;
       };
       const L=envelope(l,-1),R=envelope(h,1);
       if(R-L<=2*u1&&R-L<=2.16*r){
        left=L;right=R;
       }
      }
      if(!dark&&(left!==l||right!==h)&&w.thickness/mm>=5&&r>=18){
       // A tile line inside a double leaf can outscore the jamb. A
       // genuine reveal closes across the wall and is separated from
       // the hatch by a gap. Require the two arcs to meet again at the
       // midpoint of the proposed wider opening, with a common pivot line.
       const cap=(x,dir)=>{
        const half=Math.min(offset-1,Math.round(w.thickness*.33/mm));
        const ink=u=>{
         let count=0;
         for(let z=-half;z<=half;z++)count+=bit(u,z);
         return count/(2*half+1);
        };
        let blank=0;
        for(let j=1;j<=Math.min(Math.floor(270/mm),r*.36);j++){
         const u=x+j*dir;
         if(u<=lo||u>=hi)return x;
         if(ink(u)<.58){blank++;continue;}
         if(blank<2||ink(u)<.74||ink(u+dir)<.74||!bit(u,0)||!bit(u+dir,0))continue;
         let beyond=0;
         for(let i=0;i<9;i++)beyond+=bit(u,s*Math.round(r*(.44+i*.052)));
         if(beyond>5||ink(u+4*dir)>.7)continue;
         const count=ink(u+2*dir)<.74?2:ink(u+3*dir)<.74?3:4;
         return u+dir*(count-1)/2;
        }
        return x;
       };
       const L=cap(left,-1),R=cap(right,1),radius=(R-L)/2;
       if((L<left)!==(R>right)&&L>=lo&&R<=hi&&radius<=u1&&radius<=1.21*r){
        for(let z=0;z<=offset;z++){
         let both=0,exact=0,least=18,sharp=18;
         for(const dir of [-1,1]){
          let hits=0,hard=0;
          for(const [c,t]of angles){
           const hit=near((dir>0?L:R)+dir*radius*c,s*(z+radius*t));
           if(hit)hits++;if(hit===2)hard++;
          }
          least=Math.min(least,hits);sharp=Math.min(sharp,hard);
          both+=hits;exact+=hard;
         }
         if(least>=16&&sharp>=10&&both>=34&&exact>=26){left=L;right=R;break;}
        }
       }
      }
      if(left!==l||right!==h){
       let divider=0;
       for(let i=3;i<=13;i++)divider+=bit((left+right)/2,v+s*(right-left)*i/28);
       if(divider>=8){left=l;right=h;}
      }
      proposals.push({w,l:left,h:right,x:(left+right)/2,r:(right-left)/2,v,s,at,score,a,b,len,lo,hi});
     }
    }
   }
  }
  for(const g of proposals.sort((a,b)=>b.score-a.score)){
   const {w,r,x,s,l,h,at,len,lo,hi,score}=g;
   const center=at(x),width=2*r*mm;
   const a=l<0?at(Math.min(l,lo)):w.a,b=h*mm>len?at(Math.max(h,hi)):w.b;
   if(!result.inside(a)||!result.inside(b))continue;
   if(result.windows.some(o=>w.key===o.key&&dist(o.center,center)<(width+o.width)/2))continue;
   const conflict=result.doors.filter(o=>dist(o.center,center)<(width+o.width)*.49);
   if(conflict.some(o=>o.key===w.key&&(o.double||Math.abs(dist(o.center,center)-width/4)>160||Math.abs(o.width-width*.5)>165||o.side!==-s||o.sign*(dist(w.a,o.center)-x*mm)>0)))continue;
   if(result.doors.some(o=>o.double&&dist(o.center,center)<width*.75))continue;
   if((a!==w.a||b!==w.b)&&result.walls.some(z=>z!==w&&relative(z,{a,b}).parallel&&relative(z,{a,b}).offset<275&&relative(z,{a,b}).overlap>.12))continue;
   result.doors=result.doors.filter(o=>!(o.key===w.key&&conflict.includes(o)));
   result.walls=result.walls.map(z=>z!==w?z:{...w,a,b,from:undefined});
   result.doors.push({key:w.key,center,width,sign:1,side:-s,score:90+score,double:true});
  }
 }

 // Build reversible, local suggestions. Never feed them to room finding
 // unless the user explicitly chooses this group in the reference review.
 // An edge of a fixture can share a face with the partition beside it.
 // Keep the longer paired run, but never demote a host, a real stagger
 // or a separate parallel wall. Keep rejected outlines available for review.
 // A recessed leaf belongs to the line between the two jambs, not
 // to the long corridor rail. Only split an empty interval when both
 // returns, a coloured blade, its own quarter arc and a blank sill agree.
 function recessedLeaves(image,mm,sy,box,result){
  if(mm<18||mm>61||result.walls.length>210)return;
  const {width:W,height:H,data}=image,stride=data.length/(W*H);
  const xy=(w,x,y)=>({x:w.a.x+x*w.dx-y*w.dy,y:w.a.y+x*w.dy+y*w.dx});
  const pixel=p=>{
   const x=Math.floor(p.x/mm),y=Math.floor(H-p.y/sy);
   if(x<box.x0||x>=box.x1||y<box.y0||y>=box.y1)return -1;
   const i=(x+y*W)*stride;
   if(stride===4&&data[i+3]<180)return -1;
   const a=data[i],b=data[i+1],c=data[i+2],u=Math.max(a,b,c),v=Math.min(a,b,c);
   return u-v<92?0:1+Math.round(4*((a===u?(b-c)/(u-v):b===u?2+(c-a)/(u-v):4+(a-b)/(u-v))+6))%24;
  };
  const same=(a,b)=>a>0&&b>0&&(Math.abs(a-b)<3||Math.abs(a-b)>21);
  const rails=result.walls.map(w=>{
   const L=dist(w.a,w.b);
   return {a:w.a,b:w.b,L,dx:(w.b.x-w.a.x)/L,dy:(w.b.y-w.a.y)/L,w};
  });
  const output=[];
  const ports=[...result.doors,...result.windows];let proposals=0;
  for(const h of rails){
   const push=()=>output.push(h.w);
   if(h.L<3600||h.w.from!==undefined){push();continue;}
   const ux=p=>(p.x-h.a.x)*h.dx+(p.y-h.a.y)*h.dy;
   const ny=p=>(p.y-h.a.y)*h.dx-(p.x-h.a.x)*h.dy;
   const marks=[];
   for(const j of rails){
    if(j.L<770||j.L>2450||Math.abs(j.dx*h.dx+j.dy*h.dy)>.05||!(j.w.support>=.46))continue;
    const [x,y]=Math.abs(ny(j.a))<Math.abs(ny(j.b))?[j.a,j.b]:[j.b,j.a];
    const pos=ux(x);
    if(pos<340||pos>h.L-340||Math.abs(ny(x))>320||Math.abs(ny(y))<855)continue;
    marks.push({pos,depth:Math.abs(ny(y)),s:Math.sign(ny(y)),end:ny(x),j});
   }
   const cuts=[];
   marks.sort((a,b)=>a.pos-b.pos);
   for(let i=0;i<marks.length;i++)for(let k=i+1;k<marks.length;k++){
    const a=marks[i],b=marks[k],len=b.pos-a.pos,mid=(a.pos+b.pos)*.5,s=a.s;
    if(len<765||len>1410||s!==b.s||Math.abs(a.depth-b.depth)>210||Math.max(a.end*s,b.end*s)>55)continue;
    if(marks.slice(i+1,k).some(g=>Math.min(g.pos-a.pos,b.pos-g.pos)>165))continue;
    if(ports.some(o=>o.key===h.w.key&&Math.abs(ux(o.center)-mid)<len*.5+o.width*.5+90))continue;
    if(++proposals>84)continue;
    const point=(x,y)=>xy(h,mid+x,s*y),at=(x,y)=>pixel(point(x,y));
    let best;
    for(const hand of [-1,1])for(let n=1;n<=4;n++){
     const x=hand*(len*.5-n*mm*.65),pen=at(x,(a.depth+b.depth)*.31);
     if(!pen||pen<0)continue;
     const test=(u,v)=>same(pen,at(u,v));
     let end=0,start=Infinity,run=0;
     for(let t=0;t<Math.max(a.depth,b.depth)+180;t+=mm*.5){
      if(test(x,t)){end=t;start=Math.min(start,t);run++;}
     }
     const R=end-start,edge=x-hand*R;
     if(R<670||R>1180||R>len||run*mm*.5<R*.83||start<215||start>825||Math.abs(edge+hand*len*.5)>173)continue;
     let arc=0,core=0,clutter=0,hole=0;
     for(let z=0;z<21;z++){
      const alpha=(z+1)*Math.PI/44,dx=-hand*Math.cos(alpha),dy=Math.sin(alpha);
      const ink=d=>test(x+dx*d,start+dy*d);
      if(ink(R))core++;
      if(ink(R)||ink(R-mm)||ink(R+mm))arc++;
      if(ink(R*.57)||ink(R*1.37))clutter++;
      if(at((z-10)*len/31,0)===0&&at((z-10)*len/31,start)===0)hole++;
     }
     if(arc<17||core<6||clutter>6||hole<16)continue;
     const score=core+arc-clutter;
     if(!best||score>best.score)best={left:a.pos,right:b.pos,depth:s*start,R,s,hand,score};
    }
    if(best&&ports.every(o=>o.key!==h.w.key||ux(o.center)>=0&&ux(o.center)<=h.L)&&!cuts.some(c=>c.right>best.left-160))cuts.push(best);
   }
   if(!cuts.length){push();continue;}
   let previous=0;
   const pieces=[],add=(lo,hi,y=0)=>{
    const w={...h.w,key:'recess-'+h.w.key+'-'+pieces.length,a:xy(h,lo,y),b:xy(h,hi,y)};
    pieces.push({lo,hi,w});return w;
   };
   for(const c of cuts){
    add(previous,c.left);
    const w=add(c.left,c.right,c.depth);
    const center=xy(h,(c.left+c.right)/2,c.depth);
    result.doors.push({key:w.key,center,width:c.R,sign:-c.hand,side:-c.s,score:71,recessed:true});
    previous=c.right;
   }
   add(previous,h.L);
   for(const o of ports)if(o.key===h.w.key){
    const u=ux(o.center);o.key=pieces.find(p=>p.lo<=u&&u<=p.hi)?.w.key??h.w.key;
   }
   output.push(...pieces.map(p=>p.w));
  }
  result.walls=output;
 }

 function separateInk(result){
  if(result.walls.length>300)return;
  const ports=new Set([...result.doors,...result.windows].map(o=>o.key));
  const size=a=>dist(a.a,a.b);
  const weaker=new Set();
  for(const w of result.walls){
   if(ports.has(w.key)||!(w.support>.58)||w.projectedPiers||size(w)>4750)continue;
   for(const a of result.walls){
    if(!(a.support>.72)||a===w||size(a)<size(w)*1.3||a.quality<w.quality+.045||a.thickness*1.21>w.thickness)continue;
    const r=relative(w,a);
    if(!r.parallel||r.cover<.965||r.offset>(a.thickness+w.thickness)/2+25||r.offset<46)continue;
    if(Math.min(dist(a.a,w.a),dist(a.b,w.a),dist(a.a,w.b),dist(a.b,w.b))>225&&w.quality>.72)continue;
    weaker.add(w);break;
   }
  }
  if(weaker.size){
   result.walls=result.walls.filter(w=>!weaker.has(w));
   result.held=result.held.concat([...weaker]);
  }
 }
 // Occasionally a hatch or tag breaks a good pair just before a corner.
 // Require both a matching continuation and a transverse end return.
 function flankSpans(result){
  const selected=[],length=w=>dist(w.a,w.b);
  if(result.walls.length>210||!result.inkTest)return selected;
  for(const w of result.held){
   if(w.quality<.8||!(w.ink>.91)||w.support!==undefined||w.thickness>315||length(w)<2280||length(w)>6400)continue;
   if(result.walls.some(g=>{const r=relative(w,g);return r.parallel&&r.offset<325&&r.overlap>.15;}))continue;
   for(const [p,q] of [[w.a,w.b],[w.b,w.a]]){
    const axis=result.walls.find(g=>{
     const r=relative(w,g);
     return r.parallel&&r.offset<=118&&Math.abs(g.thickness-w.thickness)<65&&Math.min(dist(g.a,p),dist(g.b,p))<1350&&length(g)>1950;
    });
    if(!axis)continue;
    const corner=result.walls.find(g=>!relative(g,w).parallel&&length(g)>3900&&Math.min(dist(g.a,q),dist(g.b,q))<1080);
    if(corner){selected.push(w);break;}
   }
  }
  return selected;
 }

 // A partition may end at a short box against a corridor, rather
 // than continuing straight through a shaft or the text inside it.
 function boxedReturn(pixel,t,w,q,nearPort,mm){
  const p=t.p,D=dist(p,q);
  if(D<1190||D>2320||mm<12||mm>38||dist(w.a,w.b)<4250||dist(t.w.a,t.w.b)<2390||
     dist(w.a,q)<1450||dist(w.b,q)<1450||((q.x-p.x)*t.dx+(q.y-p.y)*t.dy)<D*.998)return;
  const dx=(q.x-p.x)/D,dy=(q.y-p.y)/D;
  const at=(x,y)=>({x:q.x-dx*y+dy*x,y:q.y-dy*y-dx*x});
  const ink=(u,v)=>pixel(at(u,v));
  const sample=(fn,n=21)=>{
   let count=0;for(let i=0;i<n;i++)count+=fn((i+.5)/n)?1:0;return count/n;
  };
  // Two distinct, parallel strokes on each return. Neither a hatch
  // intersection nor the rectangular frame around a room tag suffices.
  const side=(u,v)=>sample(f=>ink(u,150+f*(v-320)));
  const find=sign=>{
   let best;
   for(let i=Math.ceil(560/mm);i<=1200/mm;i++){
    const x=i*sign*mm;
    if(side(x,715)<.9||side(x-sign*mm*3.4,725)>.32)continue;
    for(let d=Math.ceil(95/mm);d<=245/mm;d++){
     const y=x+d*sign*mm;
     if(side(y,715)<.92||side((x+y)*.5,715)>.30)continue;
     const rank=side(x,915)+side(y,915)-side((x+y)*.5,915);
     if(!best||rank>best.rank)best={x:(x+y)*.5,rank};
    }
   }
   return best;
  };
  const a=find(-1),b=find(1);
  if(!a||!b||Math.abs(a.x+b.x)>160||nearPort(at(a.x,0),w)||nearPort(at(b.x,0),w))return;
  let depth=0,score=0;
  for(let d=Math.ceil(650/mm)*mm;d<=Math.min(D-205,1410);d+=mm){
   const across=v=>sample(f=>ink((a.x+(b.x-a.x)*f)*.81,v),32);
   const solid=across(d),spare=across(d-174);
   if(solid<.92||spare>.28||solid-spare<=score)continue;
   depth=d;score=solid-spare;
  }
  if(!depth||sample(f=>ink(-t.w.thickness*.36,depth+f*(D-depth))||ink(t.w.thickness*.36,depth+f*(D-depth)))<.78)return;
  const center=at(0,depth),left=at(a.x,depth),right=at(b.x,depth);
  return [[p,center],[left,right],[left,at(a.x,0)],[right,at(b.x,0)]];
 }

 // In a low resolution colour print, a half-tone tile can touch a
 // real wall end. Trace a coherent bright stroke between endpoints,
 // not a chain of unrelated dark fill pixels. Keep these as review
 // links only; neither source geometry nor detected hosts are moved.
 function returnStroke(image,box,mm,sy){
  const {width:W,height:H,data}=image,pitch=data.length/(W*H);
  const sample=(x,y)=>{
   x=Math.floor(x);y=Math.floor(y);
   if(x<box.x0||x>=box.x1||y<box.y0||y>=box.y1)return 0;
   const i=(x+y*W)*pitch,r=data[i],g=data[i+1],b=data[i+2];
   if(pitch===4&&data[i+3]<180)return 0;
   const m=Math.max(r,g,b);
   if(m<162)return 0;
   return Math.max(r,g,b)-Math.min(r,g,b)<26?1:1+(r>.65*m?1:0)+(g>.65*m?2:0)+(b>.65*m?4:0);
  };
  return (a,b)=>{
   const D=dist(a,b),dx=(b.x-a.x)/D,dy=(b.y-a.y)/D;
   const n=clamp(Math.round(D/mm),5,72),limit=Math.ceil(145/mm);
   let peak=0;
   for(let offset=-limit;offset<=limit;offset++){
    const count=new Uint16Array(9);
    let hit=0,sharp=0,gap=0,run=0;
    for(let i=0;i<n;i++){
     const L=D*(i+.5)/n,x=(a.x+dx*L)/mm-dy*offset,y=H-(a.y+dy*L)/sy-dx*offset;
     const c=sample(x,y),t=c||sample(x-dy,y-dx)||sample(x+dy,y+dx)||sample(x+.5*dx,y-.5*dy)||sample(x-.5*dx,y+.5*dy);
     if(t){hit++;sharp+=!!c;count[t]++;run=0;}else gap=Math.max(gap,++run);
    }
    if(gap>Math.max(2,n*.16))continue;
    peak=Math.max(peak,(hit*.58+sharp*.21+Math.max(...count)*.21)/n);
   }
   return peak;
  };
 }
 // On a colour raster a tread touching an arc can be mistaken for a
 // longer leaf. Work in the native pixel grid, before axis resampling.
 function penEdges(image,box,mm,sy){
  const {width:W,height:H,data}=image,stride=data.length/(W*H);
  if(![3,4].includes(stride)||mm<31||mm>63||Math.abs(sy/mm-1)>.015)return;
  let used=0;
  return {mm,strip(o,dx,dy,side,lo,hi,bottom,top,withFaces=false,withShade=false){
   const at=(u,v)=>({x:o.x+(dx*u-side*dy*v)*mm,y:o.y+(dy*u+side*dx*v)*mm});
   const rect=[at(lo,bottom),at(hi,bottom),at(hi,top),at(lo,top)];
   const xs=rect.map(p=>p.x/mm),ys=rect.map(p=>H-p.y/sy);
   const x0=Math.max(box.x0,Math.floor(Math.min(...xs))),x1=Math.min(box.x1,Math.ceil(Math.max(...xs)));
   const y0=Math.max(box.y0,Math.floor(Math.min(...ys))),y1=Math.min(box.y1,Math.ceil(Math.max(...ys)));
   if(x0>=x1||y0>=y1||(used+=(x1-x0)*(y1-y0))>480000)return;
   const hues=Array.from({length:7},()=>[]),faces=[],shade=[];
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const j=(y*W+x)*stride,r=data[j],g=data[j+1],b=data[j+2],h=Math.max(r,g,b);
    const light=withFaces&&Math.min(r,g,b)>200&&h-Math.min(r,g,b)<26;
    const screen=withShade&&h>=66&&h<172&&h-Math.min(r,g,b)<12;
    if(stride===4&&data[j+3]<180||!screen&&(h<172||!light&&h-Math.min(r,g,b)<100))continue;
    const a=x+.5-o.x/mm,t=((H-y-.5)*sy-o.y)/mm;
    const u=a*dx+t*dy,v=(t*dx-a*dy)*side;
    if(u<lo||u>hi||v<bottom||v>top)continue;
    if(screen){shade.push({u,v,tone:h});continue;}
    if(light){faces.push({u,v});continue;}
    const m=+(r>=h*.7)+2*(g>=h*.7)+4*(b>=h*.7);
    if(m&&m<7)hues[m].push({u,v});
   }
   return {hues,at,faces,shade};
  }};
 }
 // Each portion of the arc needs its own ink. A label, a chamfer and
 // two tile lines through the ends do not establish a swept leaf.
 function bow148(dots,x,y,r){
  const bins=new Float64Array(16).fill(2.4);
  let near=0,sse=0,used=0;
  for(const q of dots){
   const a=q.u-x,b=q.v-y;
   if(a<.3||b<.3||a>r+4||b>r+4)continue;
   const gap=Math.abs(Math.hypot(a,b)-r);
   if(gap>1.15){
    if(gap>1.85&&gap<3.45&&a>2.6&&b>2.6)near++;
    continue;
   }
   sse+=gap*gap;used++;
   const i=Math.min(15,Math.floor(Math.atan2(b,a)*32/Math.PI));
   bins[i]=Math.min(bins[i],gap);
  }
  let loss=0,miss=0;
  for(const q of bins){loss+=q;if(q>1.15)miss++;}
  return {loss:loss*.54+near*.43+8*Math.sqrt(sse/Math.max(1,used)),miss,near};
 }
 // Estimate the circle from the interior of the sweep. Omit both
 // tangents where the jamb and the leaf would bias the radius.
 function solveBow148(dots,U,V,R,anchored){
  let u=U,v=V,r=R;
  for(let pass=0;pass<3;pass++){
   const pts=[];
   let x=0,y=0,d=0;
   for(const p of dots){
    const a=p.u-u,b=p.v-v,z=Math.hypot(a,b);
    if(a<1.4||b<1.4||Math.abs(z-r)>1.15)continue;
    pts.push([a/z,b/z,z]);x+=a/z;y+=b/z;d+=z;
   }
   if(pts.length<.92*r)return;
   x/=pts.length;y/=pts.length;d/=pts.length;
   let xx=0,xy=0,yy=0,xz=0,yz=0;
   for(const [a,b,z]of pts){
    xx+=(a-x)**2;yy+=(b-y)**2;xy+=(a-x)*(b-y);xz+=(a-x)*(z-d);yz+=(b-y)*(z-d);
   }
   // A short quarter arc has a poorly constrained centre. Anchor the
   // normal equations to the straight blade (if present) measured
   // independently of the curved samples.
   const blade=dots.filter(p=>Math.abs(p.u-U)<1.45&&p.v>V+R*.19&&p.v<V+R*.78);
   if(anchored&&blade.length>=R*.36){
    const at=blade.reduce((s,p)=>s+p.u,0)/blade.length;
    xx+=.5;xz+=.5*(at-u);
   }
   const det=xx*yy-xy*xy;
   if(!(det>.02))return;
   const dx=(xz*yy-yz*xy)/det,dy=(yz*xx-xz*xy)/det;
   u+=dx;v+=dy;r=d-x*dx-y*dy;
   if(Math.hypot(u-U,v-V)>2.6||Math.abs(r-R)>2)return;
  }
  return {u,v,r};
 }
 // Only regularize if the isolated arc cannot pin down its centre
 // within one source pixel of the initial measured position.
 function fitBow148(dots,U,V,R){
  const raw=solveBow148(dots,U,V,R,false);
  if(raw&&Math.abs(raw.u-U)<=1&&Math.abs(raw.v-V)<=1)return raw;
  return solveBow148(dots,U,V,R,true);
 }
 // Compare the same arc pixels with the best two tangents and straight
 // bevel. A few staircase pixels on a chamfer can also fit a small circle.
 function chamfer148(dots,x,y,r){
  const ring=[];
  let circle=0;
  for(const p of dots){
   const a=p.u-x,b=p.v-y;
   if(Math.min(a,b)<1.3)continue;
   const d=Math.abs(Math.hypot(a,b)-r);
   if(d>1.42)continue;
   circle+=d;
   ring.push([Math.max(a,b)-r,a+b-r]);
  }
  let straight=Infinity;
  for(let cut=r*.2;cut<=r*.51;cut+=.25){
   let loss=0;
   for(const [end,sum]of ring)loss+=Math.abs(Math.max(end,(sum-cut)*Math.SQRT1_2));
   straight=Math.min(straight,loss);
  }
  return (straight-circle)/Math.max(1,ring.length);
 }
 // Two adjacent lines of a screened floor fill can be paired into a
 // wall that ends in the spurious crossing. Require the two putative
 // faces, two further seams and the same pitch across the full lattice.
 function tileStub148(field,a,b,thickness){
  const L=Math.hypot(a.u-b.u,a.v-b.v),dx=(b.u-a.u)/L,dy=(b.v-a.v)/L;
  const h=thickness*.5;
  if(h<1.85||h>4.5||L<thickness*3.5||L>thickness*8)return false;
  const flat=q=>({x:(q.u-a.u)*dx+(q.v-a.v)*dy,y:(q.v-a.v)*dx-(q.u-a.u)*dy});
  const front=field.faces.concat(...field.hues).map(flat).filter(q=>q.x>=0&&q.x<=L);
  for(const side of [-h,h]){
   const covered=new Set(front.filter(q=>Math.abs(q.y-side)<1.12).map(q=>Math.round(q.x)));
   if(covered.size>L*.31)return false;
  }
  const dots=field.shade.map(q=>({...flat(q),tone:q.tone})).filter(q=>Math.abs(q.y)<h*5.7&&q.x>=-h*2&&q.x<=L);
  const rows=(list,lo,hi)=>{
   const ordered=list.filter(q=>q.x>=lo&&q.x<=hi).sort((a,b)=>a.y-b.y),peaks=[];
   for(let i=0;i<ordered.length;){
    let j=i+1;
    while(j<ordered.length&&ordered[j].y-ordered[i].y<.92)j++;
    const part=ordered.slice(i,j);i=j;
    if(part.length<(hi-lo)*.36)continue;
    const pos=part.map(q=>q.x).sort((a,b)=>a-b);
    if(pos.at(-1)-pos[0]<(hi-lo)*.48)continue;
    // Intersections alone are not a line, even if several projected
    // samples at each intersection land in the same subpixel bin.
    let run=0,span=0;
    for(let k=1;k<pos.length;k++){
     if(pos[k]-pos[k-1]>1.8)run=k;
     span=Math.max(span,pos[k]-pos[run]);
    }
    if(span<(hi-lo)*.25)continue;
    peaks.push({y:median(part.map(q=>q.y)),tone:median(part.map(q=>q.tone))});
   }
   return peaks;
  };
  const tracks=rows(dots,0,L);
  const crosses=rows(dots.map(q=>({x:q.y,y:q.x,tone:q.tone})),-h*3.5,h*5);
  for(const i of [-1,1]){
   const rail=[-1,1,3,5].map(j=>tracks.find(t=>Math.abs(t.y-j*i*h)<.62+Math.abs(j)*.205));
   if(!rail.every(t=>t&&Math.abs(t.tone-rail[0].tone)<=6))continue;
   const yp=rail.map(t=>t.y*i),pitch=(yp[3]-yp[0])/3;
   if(yp.some((y,j)=>j&&Math.abs(y-yp[j-1]-pitch)>.81))continue;
   const across=crosses.filter(q=>Math.abs(q.tone-rail[0].tone)<=6).map(t=>t.y);
   if(across.some(x=>[1,2].every(j=>across.some(y=>Math.abs(y-x-j*pitch)<.88))))return true;
  }
  return false;
 }
 // A long leader can touch a swing arc and fake the second face of
 // a short wall. Require a sweep, its blade, and the same thin ruling
 // continuing past both ends. Never demote an opening host.
 function crossingStrokes148(pen,walls,doors,windows,origin){
  const held=new Set();
  if(!pen||walls.length>280||doors.length>110)return held;
  const {mm}=pen,byId=new Map(walls.map(w=>[w.id,w]));
  const occupied=new Set(doors.concat(windows).map(o=>o.wallCandidateId));
  const possible=walls.filter(w=>!occupied.has(w.id)&&w.geometry==='straight'&&
   !w.frameOnly&&w.thickness>=mm*2.5&&dist(w.a,w.b)<mm*56);
  for(const door of doors){
   const wall=byId.get(door.wallCandidateId),r=door.width/mm;
   if(!wall||door.doorType!=='hingedSingle'||wall.geometry!=='straight'||r<12||r>30)continue;
   const length=dist(wall.a,wall.b),side=door.swing,sign=door.hinge==='start'?1:-1;
   const t=door.t-sign*door.width/(2*length);
   const dx=wall.b.x-wall.a.x,dy=wall.b.y-wall.a.y;
   const f={x:wall.a.x+t*dx,y:wall.a.y+t*dy,c:sign*dx/length,s:sign*dy/length};
   const pos=p=>({u:along(f,p)/mm,v:side*across(f,p)/mm});
   let field;
   for(const w of possible){
    const a=pos(w.a),b=pos(w.b),L=dist(w.a,w.b)/mm;
    if(a.v*b.v>=0||Math.min(Math.abs(a.v),Math.abs(b.v))<Math.max(r*.42,wall.thickness/mm)||
     L>r*2.6||Math.abs(b.v-a.v)<.7*L)continue;
    const x=(b.v*a.u-a.v*b.u)/(b.v-a.v);
    if(x<r*.1||x>r*.9)continue;
    const c=(b.u-a.u)/L,s=(b.v-a.v)/L,h=w.thickness/(2*mm);
    const u=q=>(q.u-a.u)*c+(q.v-a.v)*s,v=q=>(q.v-a.v)*c-(q.u-a.u)*s;
    const margin=r*.65,span=r*3;
    field??=pen.strip({x:f.x-origin.x,y:f.y-origin.y},f.c,f.s,side,-span,span,-span,span,true,true);
    if(!field)break;
    for(const leaf of field.hues){
     if(leaf.length<r*1.4)continue;
     const circle=fitBow148(leaf,0,0,r);
     if(!circle)continue;
     const {u:cx,v:cy,r:R}=circle,foot=u(circle),normal=v(circle),toward=Math.sign(normal);
     if(foot<L*.24||foot>L*.76||Math.abs(Math.abs(normal)+h-R)>1.15)continue;
     const score=bow148(leaf,cx,cy,R);
     if(score.miss>2||score.loss>9.5||chamfer148(leaf,cx,cy,R)<.11)continue;
     const blade=new Set(leaf.filter(q=>Math.abs(q.u-cx)<1.35&&q.v-cy>R*.12&&q.v-cy<R*.94).map(q=>Math.round(q.v-cy)));
     if(blade.size<R*.55)continue;
     const onBow=q=>q.u>cx&&q.v>cy&&Math.abs(Math.hypot(q.u-cx,q.v-cy)-R)<1.2;
     if(leaf.filter(q=>onBow(q)&&Math.abs(toward*v(q)+h)<.95).length<r*.4)continue;
     for(const line of field.hues){
      if(leaf===line||line.length<L+margin)continue;
      const near=line.filter(q=>u(q)>-margin&&u(q)<L+margin&&Math.abs(toward*v(q)-h)<1.18);
      if(near.length<(L+margin*2)*.81)continue;
      const center=median(near.map(v)),xs=near.filter(q=>Math.abs(v(q)-center)<.74).map(u).sort((a,b)=>a-b);
      if(xs.length<(L+margin*2)*.77||xs[0]>-margin+2||xs.at(-1)<L+margin-2||xs.some((x,i)=>i&&x-xs[i-1]>2.3))continue;
      const other=new Set();
      for(const dots of [...field.hues,field.faces])for(const q of dots){
       if(u(q)<0||u(q)>L||Math.abs(toward*v(q)+h)>=1.38||dots===leaf&&onBow(q))continue;
       other.add(Math.round(u(q)));
      }
      if(other.size>L*.33||Array.from(other).filter(d=>Math.abs(d-foot)<r*.4).length>r*.18)continue;
      held.add(w);
      for(const next of possible){
       if(next===w||held.has(next))continue;
       const u=pos(next.a),v=pos(next.b);
       if(u.v*v.v<=0||Math.max(Math.abs(u.v),Math.abs(v.v))>1.4*r)continue;
       const d=q=>Math.min(Math.hypot(q.u-a.u,q.v-a.v),Math.hypot(q.u-b.u,q.v-b.v));
       if(Math.min(d(u),d(v))>r*.3)continue;
       if(tileStub148(field,u,v,next.thickness/mm))held.add(next);
      }
     }
    }
   }
  }
  return held;
 }
 // Inside corner by a recessed single leaf. Require two return faces
 // and a transverse cap traced back to its own measured end. The
 // sweep's tangent does not extend the back edge of the cap.
 function returnCap148(field,centre,height,h){
  const options=[];
  for(const pen of field.hues){
   if(pen.length<42)continue;
   const rail=(vertical,low,high,value,radius,rate=.5)=>{
    const line=vertical?'u':'v',project=vertical?'v':'u';
    const run=pen.filter(d=>d[project]>=low&&d[project]<=high&&Math.abs(d[line]-value)<=radius);
    if(run.length<Math.max(3,(high-low)*rate))return;
    const mid=median(run.map(q=>q[line]));
    const ink=run.filter(q=>Math.abs(q[line]-mid)<=1);
    if(ink.length<(high-low)*rate)return;
    const xs=ink.map(q=>q[project]);
    for(let p=low+1;p<high;p+=1)if(!xs.some(x=>Math.abs(x-p)<2))return;
    return median(ink.map(q=>q[line]));
   };
   const l=rail(true,-2.8,height-1,centre-h,1.7),r=rail(true,-1,height+4,centre+h,1.75);
   if(!(r-l>=3.4&&Math.abs((l+r)*.5-centre)<.92&&r<-1.8))continue;
   const start=rail(false,l-7,l-.1,height,1.6);
   const end=rail(false,l-6,r-.6,height+2*h,2.3);
   if(!(end>start+4.35&&end<start+9.5))continue;
   const stripe=pen.filter(q=>Math.abs(q.v-end)<1.24&&q.u<=r&&q.u>r-26).sort((a,b)=>b.u-a.u);
   let x=r;
   for(const q of stripe){if(x-q.u>2.8)break;x=q.u;}
   const tip=rail(true,start-.1,end+.7,x,.99);
   if(!Number.isFinite(tip)||l-tip<5||r-tip<10||r-tip>23)continue;
   const front=rail(false,tip+.35,l-.1,start,1.2),rear=rail(false,tip+.35,r-.2,end,1.3);
   if(!(rear-front>4.4&&rear-front<9.2&&Math.abs(front-start)<.8&&Math.abs(rear-end)<.75))continue;
   if(pen.some(q=>q.u>tip+1.4&&q.u<r-1.4&&q.v>front+1.2&&q.v<rear-1.2))continue;
   const hole=pen.filter(q=>q.u>r-1&&q.u<r+1&&q.v>=front&&q.v<=rear);
   if(hole.length<3)continue;
   options.push({l,r,tip,front,rear,pen});
  }
  if(options.length===1)return options[0];
 }
 // Do not infer the plane of a leaf from its arc alone. Look for
 // returns on both jambs, and two distinct stops across that reveal.
 function sillStops148(field,section,R,start,lines,h){
  const right=lines.filter(q=>q.a.x>=R+1&&Math.abs(q.a.x-start)<4&&q.a.y<0&&q.a.y>-R*.55&&
   q.b.x-q.a.x>R&&q.b.y-q.a.y<-.19*q.len&&q.b.y-q.a.y>-.66*q.len);
  if(right.length!==1)return;
  const flank=right[0],slope=(flank.b.y-flank.a.y)/(flank.b.x-flank.a.x);
  const rail=section.pen.filter(p=>p.u>=R+.9&&p.u<start+.78&&p.v>-.48*R&&p.v<-.5);
  if(rail.length<5)return;
  const limits=[Math.min(...rail.map(p=>p.v)),Math.max(...rail.map(p=>p.v))];
  const jamb=limits.map(y=>rail.filter(p=>Math.abs(p.v-y)<.94));
  if(jamb.some(group=>group.length<2||Math.max(...group.map(q=>q.u))-Math.min(...group.map(q=>q.u))<1.45))return;
  const [lo,hi]=jamb.map(side=>median(side.map(p=>p.v)));
  if(hi-lo<2.5||hi-lo>h+1||hi>-.65)return;
  const bed=(lo+hi)/2;
  const opposite=section.pen.filter(p=>p.u>=section.r&&p.u<-.65&&p.v<=.2&&p.v>=lo-1.2);
  if(opposite.length<3||![lo,hi].every(z=>opposite.some(q=>Math.abs(q.v-z)<1)))return;
  const stop=flank.a.x+(bed-flank.a.y)/slope;
  if(stop<R+1.4||Math.abs(stop-start)>3||Math.abs(stop-flank.a.x)>4) return;
  const closed=[];
  for(const ink of field.hues){
   if(section.pen===ink||ink.length<1.8*R)continue;
   const bow=fitBow148(ink,0,0,R);
   if(!bow||bow148(ink,bow.u,bow.v,bow.r).miss>2||chamfer148(ink,bow.u,bow.v,bow.r)<.1)continue;
   if(ink.filter(p=>p.v>R*.16&&p.v<R*.85&&Math.abs(p.u-bow.u)<1.35).length<R*.56)continue;
   const pair=[0,R].map(x=>ink.filter(q=>Math.abs(q.u-x)<1.52&&q.v>lo-.55&&q.v<hi+.55));
   if(pair.some(side=>side.length<4||![lo,bed,hi].every(y=>side.some(q=>Math.abs(q.v-y)<.88))))continue;
   const [a,b]=pair.map(side=>median(side.map(q=>q.u)));
   if(Math.abs(a+b-R)>1.1||Math.abs(b-a-R)>2.05||stop-b<1.15)continue;
   closed.push({flank,bed,stop,a,b,depth:hi-lo});
  }
  if(closed.length===1)return closed[0];
 }
 function elbowCluster148(pen,walls,doors,windows,posts,columns,origin,inside,id,canPartition,keep,retained){
  if(!pen||columns.length>=80||walls.length>245||doors.length>110)return;
  const {mm}=pen,hosts=new Set(doors.concat(windows).map(o=>o.wallCandidateId));
  const toLocal=a=>({x:a.x-origin.x,y:a.y-origin.y});
  const free=walls.filter(w=>!hosts.has(w.id)&&w.geometry==='straight'&&!w.frameOnly);
  const occupied=new Set(),count=columns.length;
  for(const door of doors){
   const host=walls.find(w=>w.id===door.wallCandidateId);
   const R=door.width/mm;
   if(!host||host.frameOnly||host.geometry!=='straight'||door.doorType!=='hingedSingle'||R<11||R>29||
    doors.concat(windows).some(o=>o!==door&&o.wallCandidateId===host.id))continue;
   const side=door.swing,sign=door.hinge==='start'?1:-1,L=dist(host.a,host.b);
   const t=door.t-sign*door.width/(2*L),dx=host.b.x-host.a.x,dy=host.b.y-host.a.y;
   const f={x:host.a.x+t*dx,y:host.a.y+t*dy,c:sign*dx/L,s:sign*dy/L};
   const pos=a=>({x:along(f,a)/mm,y:side*across(f,a)/mm});
   const at=(x,y)=>point(f,x*mm,y*mm*side);
   const end=pos(sign===1?host.a:host.b).x,start=pos(sign===1?host.b:host.a).x;
   if(end<-R||end>-R*.23||start>R*1.7)continue;
   const lines=[];
   for(const w of free){
    const a=pos(w.a),b=pos(w.b),len=dist(w.a,w.b)/mm;
    if(len<9||Math.min(Math.hypot(a.x,a.y),Math.hypot(b.x,b.y))>R*2.25)continue;
    lines.push({w,a,b,len,rev:false},{w,a:b,b:a,len,rev:true});
   }
   const cross=lines.filter(q=>Math.abs(q.a.x-q.b.x)<.5&&q.a.y>3&&q.a.y<R&&q.b.y<-R&&
     q.a.x<-.19*R&&q.a.x>end&&q.a.x-end<q.w.thickness/(2*mm));
   if(cross.length!==1)continue;
   const stem=cross[0],sx=stem.a.x;
   const rail=lines.filter(q=>q.a.x>sx-1&&q.a.x<.47*R&&q.b.x<sx-9&&Math.abs(q.a.y-R)<3&&Math.abs(q.a.y-q.b.y)<.55);
   const slants=lines.filter(q=>q.len>2*R&&q.len<11*R&&q.a.x>sx-3&&q.a.x<sx+3&&q.b.x<q.a.x-1.5*R&&
    q.a.y>=stem.a.y&&q.a.y<stem.a.y+7&&q.b.y-q.a.y>.23*q.len&&q.b.y-q.a.y<.68*q.len);
   if(rail.length!==1||slants.length!==1)continue;
   const cap=rail[0],arm=slants[0],family=[stem.w,arm.w,cap.w,host];
   if(family.some(w=>occupied.has(w)))continue;
   const patch=pen.strip(toLocal(f),f.c,f.s,side,sx-30,R+10,-12,R+6);
   if(!patch)continue;
   const section=returnCap148(patch,sx,arm.a.y,stem.w.thickness/(2*mm));
   if(!section)continue;
   const {l,r,tip,front,rear}=section;
   const mid=(front+rear)/2,capWidth=rear-front,span=r-tip;
   if(rear>cap.a.y+1.5||rear<cap.a.y-3||tip<cap.b.x||span*mm>1190||capWidth*mm<230)continue;
   const points=[at(tip,front),at(r,front),at(r,rear),at(tip,rear)];
   const center=at((r+tip)/2,mid),reach=dist(center,points[0]);
   if(!points.every(p=>inside(toLocal(p)))||columns.some(c=>dist(center,c.center)<=reach+c.reach))continue;
   const c=(arm.b.x-arm.a.x)/arm.len,s=(arm.b.y-arm.a.y)/arm.len;
   const axis={c:(arm.b.x-arm.a.x)*f.c/arm.len-side*(arm.b.y-arm.a.y)*f.s/arm.len,
    s:(arm.b.x-arm.a.x)*f.s/arm.len+side*(arm.b.y-arm.a.y)*f.c/arm.len};
   const left=(tip-arm.a.x)/c+3,right=arm.len-10;
   if(right-left<18)continue;
   const beam=pen.strip(toLocal(at(arm.a.x,arm.a.y)),axis.c,axis.s,side,left-1,right+1,-6,6,true);
   if(!beam)continue;
   const view=q=>({x:q.u,y:q.v}),supports=beam.hues.map(g=>bayRail148(g.map(view),beam.faces.map(view),left,right,0,3)).filter(Boolean);
   if(supports.length!==1)continue;
   const {axis:z,width}=supports[0];
   const y0=arm.a.y+c*z,x0=arm.a.x-s*z;
   const nearX=x0+c*(mid-y0)/s;
   if(nearX<=tip||nearX>=l-.9||width*mm<90||width*mm>240)continue;
   const remote=columns.filter(o=>o.inkRow148&&dist(o.center,at(arm.b.x,arm.b.y))<o.reach);
   if(remote.length!==1)continue;
   const anchor=remote[0],farX=pos(anchor.center).x,farY=y0+s*(farX-x0)/c;
   const min=(k)=>Math.min(...anchor.points.map(q=>pos(q)[k])),max=(k)=>Math.max(...anchor.points.map(q=>pos(q)[k]));
   if(farY<min('y')||farY>max('y'))continue;
   const next=walls.filter(w=>anchor.nearWallIds.includes(w.id)&&[w.a,w.b].some(a=>Math.abs(pos(a).x-farX)<1.35));
   if(next.length!==1)continue;
   const line=(obj,a,b,h)=>({...obj.w,...(obj.rev?{a:b,b:a}:{a,b}),thickness:Math.round(h*mm/5)*5});
   const inner=at(sx,mid),bend=at(nearX,mid);
   const jamb=sillStops148(patch,section,R,start,lines,host.thickness/mm);
   const plane=jamb?.bed??0,beyond=jamb?.stop??start;
   const shift=at(sx,plane),outer=at(beyond,plane);
   const head={...host,a:sign===1?shift:outer,b:sign===1?outer:shift};
   if(jamb)head.thickness=Math.round(jamb.depth*mm/5)*5;
   const revised=[
    line(stem,inner,stem.rev?stem.w.a:stem.w.b,stem.w.thickness/mm),
    line(arm,bend,at(farX,farY),width),
    line(cap,inner,bend,capWidth),
    head
   ];
   if(jamb){
    family.push(jamb.flank.w);
    revised.push({...jamb.flank.w,[jamb.flank.rev?'b':'a']:outer});
   }
   // Never rebuild only part of a confirmed threshold. The source ids
   // stay attached even when a component is deliberately deselected.
   const already=keep&&family.some(w=>keep(w));
   if(already)retained.push(...family.flatMap(w=>w.sourceIds));
   if(revised.some(q=>![q.a,q.b].every(a=>inside(toLocal(a)))||dist(q.a,q.b)<q.thickness)||
    !canPartition?.(revised,'setback'))continue;
   const ratio=((jamb?(jamb.a+jamb.b)/2:R/2)-sx)/(beyond-sx);
   if(jamb)door.width=(jamb.b-jamb.a)*mm;
   door.t=sign===1?ratio:1-ratio;
   for(const [index,obj] of family.entries()){
    occupied.add(obj);
    walls[walls.indexOf(obj)]=revised[index];
   }
   columns.push({center,points,reach,size:[span*mm,capWidth*mm],nearWallIds:[stem.w.id,cap.w.id,arm.w.id],
    circle:false,rectangular:true,projected:true,layer:'PLAN-COLUMN',accepted:false,sourceIds:[id('visibleSection',points)]});
  }
  return columns.slice(count);
 }
 // Split a long, weak band crossing an aisle only when facing rows of
 // doors, paired faces on both sides and a break in the two fine lines
 // independently describe the same corridor.
 function aisleDivisions148(scan,walls,doors,windows,columns,origin,id,canPartition,keep,retained){
  const mm=scan.traceMm;
  if(!scan.axial||!scan.pixel||mm<10||mm>39||walls.length>195||doors.length<6)return [];
  const hosted=new Set([...doors,...windows].map(o=>o.wallCandidateId).concat(columns.flatMap(h=>h.nearWallIds||[])));
  const targets=walls.filter(w=>!hosted.has(w.id)&&w.geometry==='straight'&&w.axisEvidence?.origin==='partial-support'&&
   !w.axisEvidence.supportLength&&!w.axisEvidence.referenceIds?.length&&!w.axisEvidence.gridIds?.length&&
   w.thickness>330&&w.sourceIds?.length>=4&&dist(w.a,w.b)>6300);
  if(!targets.length||targets.length>32)return [];
  const buckets=new Map();
  const local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  for(const w of targets){
   const length=dist(w.a,w.b);
   const f={...w.a,c:(w.b.x-w.a.x)/length,s:(w.b.y-w.a.y)/length};
   const cross=[];
   for(const wall of walls){
    if(wall===w||wall.geometry!=='straight'||wall.frameOnly)continue;
    const x=across(f,wall.a),y=across(f,wall.b);
    if(x*y>=0||Math.abs(x-y)<.9994*dist(wall.a,wall.b)||Math.min(Math.abs(x),Math.abs(y))<400)continue;
    const t=x/(x-y),p=along(f,wall.a)*(1-t)+along(f,wall.b)*t;
    if(p<-120||p>length+120)continue;
    cross.push({wall,p,t});
   }
   cross.sort((x,y)=>x.p-y.p);
   if(cross.length!==4||Math.abs(cross[0].p)>55||Math.abs(cross[3].p-length)>55)continue;
   const [outerA,innerA,innerB,outerB]=cross;
   const space=innerB.p-innerA.p;
   if(space<1200||space>3370||Math.min(innerA.p,length-innerB.p)<space*1.25||space<mm*40)continue;
   const rows=(q,sign)=>{
    const h=q.wall,L=dist(h.a,h.b),toward=Math.sign(across(f,h.a))*sign;
    const near=doors.filter(o=>o.wallCandidateId===h.id&&o.doorType==='hingedSingle'&&o.width>595&&o.width<1460&&
     o.swing*(o.hinge==='start'?1:-1)===toward);
    return near.length>=3&&near.some(o=>Math.abs(o.t-q.t)*L<2850);
   };
   if(!rows(innerA,-1)||!rows(innerB,1))continue;
   const raw=(u,v)=>scan.pixel(local(point(f,u*mm,v*mm)))?1:0;
   const radius=Math.ceil(Math.min(21,Math.max(13,w.thickness*.64/mm)));
   const measure=(start,stop)=>{
    const lo=start/mm+17,hi=stop/mm-17;
    if(hi-lo<56)return;
    const frac=[];
    for(let n=-radius;n<=radius;n++){
     let count=0;
     for(let q=lo;q<hi;q+=1.35)count+=raw(q,n);
     frac.push(count/Math.ceil((hi-lo)/1.35));
    }
    const bands=[];
    for(let i=0;i<frac.length;){
     if(frac[i]<.8){i++;continue;}
     let end=i+1;
     while(end<frac.length&&frac[end]>=.8)end++;
     if(end-i>=2)bands.push((i+end-1)*.5-radius);
     i=end;
    }
    const l=bands[0],r=bands.at(-1),width=r-l,off=(r+l)/2;
    if(bands.length<2||bands.length>3||width<6.2||mm*width<115||mm*width>315||Math.abs(off)>width*.84)return;
    if(bands.length===3&&Math.abs(bands[1]-off)>1.55)return;
    if(Math.max(...frac.slice(Math.floor(radius+off)-1,Math.ceil(radius+off)+2))<.7)return;
    return {width,off};
   };
   const a=measure(outerA.p,innerA.p),b=measure(innerB.p,outerB.p);
   if(!a||!b||Math.abs(a.width-b.width)>1.65||Math.abs(a.off-b.off)>1.35*Math.max(a.width,b.width))continue;
   const from=innerA.p/mm,to=innerB.p/mm,margin=Math.max(8,innerA.wall.thickness/(2*mm)+2,innerB.wall.thickness/(2*mm)+2);
   const track=[];
   for(let u=from+margin;u<to-margin;u++){
    const row=[];
    for(let n=-radius;n<=radius;n++)if(raw(u,n))row.push(n);
    track.push(row);
   }
   const n=track.length;
   if(n<29||track.some(row=>row.length>4||row.at(-1)-row[0]>3))continue;
   const blank=track.map((row,i)=>row.length?-1:i).filter(i=>i!==-1);
   if(blank.length<n*.1||blank.length>n*.37||blank[0]<.26*n||blank.at(-1)>.74*n||blank.at(-1)-blank[0]>=blank.length+1)continue;
   const agrees=(row,c)=>row.length&&Math.abs((row[0]+row.at(-1))*.5-c.off)<1.7;
   if(track.filter((row,i)=>agrees(row,i<n*.5?a:b)).length<n*.59)continue;
   const endpoint=(c,wall)=>{
    const da=across(f,wall.a),db=across(f,wall.b),pos=(c.off*mm-da)/(db-da);
    return {x:wall.a.x+(wall.b.x-wall.a.x)*pos,y:wall.a.y+(wall.b.y-wall.a.y)*pos};
   };
   const parts=[a,b].map((c,j)=>{
    const cut=endpoint(c,cross[2*j].wall),stop=endpoint(c,cross[2*j+1].wall);
    const source=id('aisle',[w.sourceIds.slice().sort(),j]);
    return {...w,a:cut,b:stop,id:w.id+'-part'+j,sourceIds:[source],thickness:Math.round(c.width*mm/5)*5};
   });
   if(!parts.every(q=>scan.inside(local(q.a))&&scan.inside(local(q.b))))continue;
   const blocked=cross.some((q,i)=>{
    const part=parts[i<2?0:1],joint=i%2?part.b:part.a;
    return doors.some(o=>o.wallCandidateId===q.wall.id&&Math.abs(dist(q.wall.a,joint)-o.t*dist(q.wall.a,q.wall.b))<o.width/2+part.thickness*.25);
   });
   if(blocked)continue;
   const key=[innerA.wall.id,innerB.wall.id].sort().join('/');
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push({w,parts,cross});
  }
  const proposals=[];
  for(const links of buckets.values()){
   if(links.length<2)continue;
   const parts=links.flatMap(m=>m.parts);
   const prior=links.some(m=>keep?.(m.w)),hasLeg=parts.some(w=>keep?.(w));
   if(prior&&!hasLeg)continue;
   if(!canPartition?.(parts,'setback')||prior){
    if(!hasLeg)continue;
    // A detached side does not authorize replacing two old stops
    // with a new obstacle. Keep the prior group as a whole.
    retained.push(...parts.concat(links.map(m=>m.w)).flatMap(w=>w.sourceIds));
    for(const q of links)proposals.push({w:q.w,parts:[]});
   }else proposals.push(...links);
   for(const row of links[0].cross.slice(1,3)){
    const h=row.wall,L=dist(h.a,h.b),f={...h.a,c:(h.b.x-h.a.x)/L,s:(h.b.y-h.a.y)/L};
    const moves=doors.filter(o=>o.wallCandidateId===h.id&&o.doorType==='hingedSingle');
    const blades=new Set();
    for(const o of moves){
     const hand=o.hinge==='start'?1:-1,hinge=L*o.t-o.width*.5*hand;
     for(const w of walls){
      if(hosted.has(w.id)||w.geometry!=='straight'||w.axisEvidence?.origin!=='paired-faces'||w.frameOnly||
         w.axisEvidence.referenceIds?.length||w.axisEvidence.gridIds?.length||w.thickness>mm*6.4||w.thickness>155)continue;
      const p=[w.a,w.b].map(c=>({along:along(f,c)-hinge,side:across(f,c)*o.swing*hand})).sort((a,b)=>a.side-b.side);
      if(p.some(c=>Math.abs(c.along)>mm*1.8)||Math.abs(p[0].side)>mm*1.7||
         p[1].side<o.width*.97||p[1].side>o.width*1.26||Math.abs(p[0].along-p[1].along)>mm*1.2)continue;
      if(walls.some(x=>x!==w&&x!==h&&[x.a,x.b].some(c=>Math.min(dist(c,w.a),dist(c,w.b))<mm*6)))continue;
      blades.add(w);
     }
    }
    if(blades.size>=2)for(const w of blades){
     if(keep?.(w))retained.push(...w.sourceIds);
     proposals.push({w,parts:[]});
    }
    if(!scan.aisleTone||prior)continue;
    const tone=(x,offset)=>scan.aisleTone(local(point(f,x,offset*mm)));
    // The opposite two rows provide a reference for stroke width. Look
    // for two separate dark face lines across bays outside the doors.
    const faces=(lo,hi,skipDoors)=>{
     const span=hi-lo,step=Math.max(mm,span/96),depth=Math.min(18,Math.ceil(314/mm));
     const profile=new Float64Array(depth*2+1);
     let n=0;
     for(let x=lo;x<hi;x+=step){
      if(skipDoors&&moves.some(o=>Math.abs(x-o.t*L)<o.width*.5+mm*7))continue;
      for(let v=-depth;v<=depth;v++)profile[v+depth]+=tone(x,v);
      n++;
     }
     if(n<16)return;
     const p=Array.from(profile,t=>t/n);
     const lines=[-1,1].map(sign=>{
      const range=[];
      for(let v=3;v<=depth;v++){
       const i=depth+v*sign;
       if(p[i]<.56)continue;
       range.push(v);
      }
      if(range.length<2||range.length>5||range.at(-1)-range[0]!==range.length-1)return;
      const mid=.5*(range[0]+range.at(-1));
      return sign*mid;
     });
     if(!lines.every(Number.isFinite))return;
     const [a,b]=lines,diameter=b-a;
     if(Math.abs(a+b)>2.5||diameter*mm<122||diameter*mm>300)return;
     if(Math.max(...p.slice(0,depth+Math.round(a)-3),...p.slice(depth+Math.round(b)+4))>.47)return;
     const between=p.slice(depth-2,depth+3);
     if(between.reduce((s,c)=>s+c,0)/5>.49)return;
     return diameter*mm;
    };
    const bayEdges=[0,...moves.map(o=>o.t*L).sort((a,b)=>a-b),L];
    const bands=bayEdges.slice(1).map((hi,i)=>faces(bayEdges[i],hi,true));
    const observed=bands.filter(Number.isFinite);
    if(observed.length<Math.max(3,bands.length*.46))continue;
    const medianWidth=median(observed);
    const constant=Math.max(...observed.map(n=>Math.abs(n-medianWidth)))<=1.65*mm;
    if(constant&&h.thickness>medianWidth*1.85&&h.axisEvidence?.origin==='partial-support'&&
       !h.axisEvidence.supportLength&&!h.axisEvidence.referenceIds?.length&&!h.axisEvidence.gridIds?.length&&
       observed.length>=5&&!keep?.(h)){
     const next={...h,thickness:Math.round(medianWidth/5)*5};
     if(canPartition?.([next],'setback'))proposals.push({w:h,parts:[next]});
    }
    // Only withhold a repeated wall-return pattern between a confirmed
    // partition and the latch of the next door. A real central sash,
    // transverse bars or a separate width profile keep the window.
    if(!constant&&Math.abs(h.thickness-medianWidth)>1.65*mm)continue;
    const intervals=[];
    for(const pane of windows){
     if(pane.wallCandidateId!==h.id||pane.width<mm*34)continue;
     const lo=L*pane.t-pane.width*.5,hi=lo+pane.width;
     const measured=faces(lo+7*mm,hi-7*mm,false);
     if(!measured||Math.abs(measured-medianWidth)>mm*1.4)continue;
     let bars=0;
     for(let x=lo+7*mm;x<hi-7*mm;x+=mm){
      if([-3,-2,-1,0,1,2,3].every(u=>tone(x,u)>.57))bars++;
     }
     if(bars>1)continue;
     const latch=moves.find(o=>{
      const hand=o.hinge==='start'?1:-1;
      const gap=(o.t*L-(hand>0?lo:hi))*-hand-o.width*.5;
      return gap>=0&&gap<mm*5;
     });
     if(!latch)continue;
     const sign=latch.hinge==='start'?1:-1,stop=sign>0?hi:lo;
     const fork=parts.concat(walls).some(w=>{
      if(w===h||w.geometry!=='straight'||dist(w.a,w.b)<2600||Math.abs(along(f,w.a)-along(f,w.b))>mm*7||
         Math.abs(w.thickness-measured)>mm*2.1)return false;
      const [c,d]=[w.a,w.b].sort((a,b)=>Math.abs(across(f,a))-Math.abs(across(f,b)));
      return Math.abs(across(f,c))<mm*2&&across(f,d)*sign*latch.swing>0&&Math.abs(along(f,c)-stop)<w.thickness*.5+mm;
     });
     if(fork)intervals.push({pane,latch});
    }
    if(intervals.length>=2&&new Set(intervals.map(s=>s.latch)).size===intervals.length){
     for(const {pane} of intervals){
      const index=windows.indexOf(pane);
      if(index>=0)windows.splice(index,1);
     }
    }
   }
  }
  return proposals;
 }
 function refitGaps(pen,result){
  if(!pen||result.doors.length>110)return;
  const {mm}=pen;
  let work=0;
  for(const d of result.doors){
   if(d.double||d.width<660||d.width>1320)continue;
   const wall=result.walls.find(w=>w.key===d.key);
   if(!wall||wall.thickness<3*mm||wall.thickness>420)continue;
   const L=dist(wall.a,wall.b),r=d.width/mm,n=wall.thickness/mm/2;
   const dx=d.sign*(wall.b.x-wall.a.x)/L,dy=d.sign*(wall.b.y-wall.a.y)/L;
   const o={x:d.center.x-dx*d.width/2,y:d.center.y-dy*d.width/2};
   const field=pen.strip(o,dx,dy,-d.side*d.sign,-12,r+12,-n-2,r+n+5);
   if(!field)continue;
   const {hues,at}=field;
   const picks=[];
   for(const rail of hues){
    const edge=rail.filter(p=>Math.abs(p.v+n)<1.6).map(p=>p.u).sort((a,b)=>a-b);
    for(let i=4;i<=edge.length-4;i++){
     const x=edge[i-1],y=edge[i],w=y-x;
     if(w*mm<640||w*mm>1240||Math.abs(x)>8||Math.abs(y-r)>8)continue;
     const covers=(where,sign)=>[1,2,3,4,5,6,7].filter(dt=>edge.some(u=>Math.abs(u-where-sign*dt)<.86)).length;
     if(covers(x,-1)<5||covers(y,1)<5)continue;
     for(const dots of hues){
      if(dots===rail||dots.length<20||dots.length>540)continue;
      work+=dots.length*5*5*(4*n+4);
      if(work>3500000)return;
      let best;
      for(let a=.25;a<=2.25;a+=.5)for(let b=0;b<=2.25;b+=.5)for(let v=-n;v<=n+1;v+=.5){
       const u=x+a,h=w-a-b;
       if(h*mm<650||h*mm>1190)continue;
       const {miss,near,loss}=bow148(dots,u,v,h);
       if(miss>2||near>6||loss>13||best&&best.loss<=loss)continue;
       best={u,v,h,miss,near,loss};
      }
      if(!best)continue;
      let old=99;
      for(let v=-n;v<=n+1;v+=.5)old=Math.min(old,bow148(dots,0,v,r).loss);
      const {u,v,h}=best;
      const covered=(q,t)=>dots.some(a=>Math.hypot(a.u-q,a.v-t)<=1);
      let low=Infinity,high=-Infinity;
      for(let normal=-n-1;normal<n+1;normal+=.5){
       let n=0;
       for(let j=1;j<=13;j++)n+=+covered(u+h*j/14,normal);
       if(n>=11){low=Math.min(low,normal);high=Math.max(high,normal);}
      }
      let blade=0,hole=0;
      for(let j=2;j<15;j++){
       blade+=+covered(u,v+h*j/16);
       hole+=+covered(u+h*.36,v+h*j/19);
      }
      if(blade<11&&high-low<2.5||hole>2||best.loss>6.5||best.miss>1||old-best.loss<3)continue;
      const fit=fitBow148(dots,u,v,h);
      if(!fit||Math.abs(fit.v)>n+1||Math.abs(fit.r-r)<2.1||fit.r*mm<655||fit.r*mm>1195)continue;
      if(fit.u<x-.3||fit.u>x+3||fit.u+fit.r>y+.3||fit.u+fit.r<y-3)continue;
      const arc=bow148(dots,fit.u,fit.v,fit.r);
      if(arc.miss>1||arc.loss>7||chamfer148(dots,fit.u,fit.v,fit.r)<.08)continue;
      // Suppress sub-pixel translations. The radius can still be several
      // pixels off, even when the centre was already well supported.
      const mid=fit.u+fit.r/2;
      if(Math.abs(mid-r/2)>3.5)continue;
      const center=Math.abs(mid-r/2)<1?d.center:at(mid,0),width=fit.r*mm;
      if(Math.min(dist(center,wall.a),dist(center,wall.b))<width/2+.01)continue;
      if([...result.windows,...result.doors].some(o=>o!==d&&dist(center,o.center)<(width+o.width)/2+30))continue;
      if(result.walls.some(g=>{
       if(g===wall)return false;
       const along=p=>(p.x-center.x)*dx+(p.y-center.y)*dy;
       const normal=p=>(p.y-center.y)*dx-(p.x-center.x)*dy;
       const a=normal(g.a),b=normal(g.b);
       if(Math.min(a,b)>15||Math.max(a,b)<-15)return false;
       if(Math.abs(a-b)<1e-6)return Math.max(along(g.a),along(g.b))>-width*.5&&Math.min(along(g.a),along(g.b))<width*.5;
       const t=clamp(a/(a-b),0,1);
       return Math.abs(along(g.a)*(1-t)+along(g.b)*t)<width*.5-1;
      }))continue;
      picks.push({center,width});
     }
    }
   }
   if(picks.length===1){
    // Refining a measurement must not change which input stroke this is.
    d.sourceStroke148=[d.center,d.width];
    Object.assign(d,picks[0]);
   }
  }
 }
 // An opening at the end of a stair flight sometimes sits on the
 // short transverse return rather than on either of the long walls.
 function stairsReturns(pen,result){
  if(!pen||result.walls.length>185)return;
  const {mm}=pen,found=[],walls=result.walls,ports=[...result.doors,...result.windows];
  let tested=0,work=0;
  for(const w of walls){
   const L=dist(w.a,w.b);
   if(L<1550||w.thickness<95||w.thickness>370)continue;
   for(const [a,b]of [[w.a,w.b],[w.b,w.a]]){
    const ax=(b.x-a.x)/L,ay=(b.y-a.y)/L;
    for(const host of walls){
     const len=dist(host.a,host.b);
     if(w===host||len<2350||host.thickness<100||host.thickness>430)continue;
     const u=(host.b.x-host.a.x)/len,v=(host.b.y-host.a.y)/len;
     if(Math.abs(u*ay-v*ax)>.027)continue;
     const k=(a.x-host.a.x)*u+(a.y-host.a.y)*v;
     if(Math.min(k,len-k)<780)continue;
     const origin={x:host.a.x+u*k,y:host.a.y+v*k};
     const gap=dist(a,origin);
     if(gap<850||gap>2030)continue;
     const dx=(a.x-origin.x)/gap,dy=(a.y-origin.y)/gap;
     const side=Math.sign(dx*ay-dy*ax);
     const lenPx=gap/mm;
     const field=pen.strip(origin,dx,dy,side,-2,lenPx+1,-7,Math.ceil(1590/mm));
     if(!field)continue;
     const {hues,at}=field;
     for(const dots of hues){
      if(dots.length<36||dots.length>300)continue;
      const n=host.thickness/2/mm;
      const measurable=dots.filter(z=>z.u>=n+2&&z.u<=lenPx-1&&z.v>=-2&&z.v<=10);
      if(measurable.length<18)continue;
      work+=dots.length*9*19*(1+480/mm);
      if(++tested>70||work>8400000)return;
      let best;
      for(let j=0;j<=8;j++){
       const x=Math.max(0,n-1)+j*.5;
       for(let y=0;y<=Math.min(9,490/mm);y+=.5){
        for(let width=Math.ceil(660/mm);width<=Math.floor(1140/mm);width++){
         if((lenPx-x-width)*mm<40||(lenPx-x-width)*mm>590)continue;
         const {loss,miss,near}=bow148(dots,x,y,width);
         if(miss>1||loss>7||near>4||best&&best.loss<=loss)continue;
         best={loss,x,y,width};
        }
       }
      }
      if(!best)continue;
      // Here the radial blade is mandatory. Constrain the fit to it.
      const fit=solveBow148(dots,best.x,best.y,best.width,true);
      if(!fit)continue;
      const {u:x,v:y,r}=fit;
      if(Math.abs(x-n)>2.25||y<-.5||y>10||r*mm<650||r*mm>1150||x<=0||x+r>=lenPx)continue;
      const trace=bow148(dots,x,y,r);
      if(trace.miss>1||trace.loss>7)continue;
      const line=(xx,yy,u,v,sw=.88)=>{
       let score=0;
       for(let i=1;i<=14;i++)score+=+dots.some(p=>Math.hypot(p.u-xx-(u-xx)*i/15,p.v-yy-(v-yy)*i/15)<sw);
       return score;
      };
      if(line(x,y,x,y+r,1.25)<12)continue;
      // Require distinct jamb strokes, a clear centre and a closing cap.
      // Limit the inferred host to the visible sill. Never bridge the
      // remaining blank back to the opposite parallel wall.
      const bands=[];
      for(let z=-2;z<=10;z+=.5){
       if(line(x,z,x+r,z)<12)continue;
       const last=bands[bands.length-1];
       if(last&&z-last.hi<=.5)last.hi=z;else bands.push({lo:z,hi:z});
      }
      if(bands.length!==2)continue;
      const [lo,hi]=bands.map(g=>(g.lo+g.hi)/2);
      const thickness=(hi-lo)*mm,mid=(lo+hi)/2;
      if(thickness<90||thickness>280||Math.min(Math.abs(y-lo),Math.abs(y-hi))>1.35||line(x,mid,x+r,mid,.65)>5)continue;
      if(line(x+r,lo,x+r,hi,1.2)<10)continue;
      const a0=at(0,mid),b0=at(x+r,mid),center=at(x+r*.5,mid),width=r*mm;
      if(![a0,b0,center,at(x,y+r)].every(result.inside))continue;
      if(ports.some(o=>dist(o.center,center)<(o.width+width)/2+85||dist(o.center,a0)<o.width/2+85))continue;
      // Stairs, fixtures and disconnected marks must not create a wall
      // over an existing passage. A nearby stroke on its own is not proof.
      const collision=walls.some(q=>{
       if(q===host)return false;
       const axis=p=>(p.x-a0.x)*dx+(p.y-a0.y)*dy;
       const norm=p=>(p.y-a0.y)*dx-(p.x-a0.x)*dy;
       const A=axis(q.a),B=axis(q.b),u=norm(q.a),v=norm(q.b);
       const pad=(q.thickness+thickness)/2+30;
       if(Math.max(A,B)<-pad||Math.min(A,B)>dist(a0,b0)+pad)return false;
       return Math.min(u,v)<pad&&Math.max(u,v)>-pad;
      });
      if(collision||dots.filter(p=>p.u>x+.16*r&&p.u<x+.63*r&&p.v>hi+2&&p.v<y+.59*r).length>3)continue;
      if(chamfer148(dots,x,y,r)<.08)continue;
      found.push({a:a0,b:b0,thickness,center,width,side});
     }
    }
   }
  }
  for(const g of found){
   if(found.some(q=>q!==g&&dist(g.center,q.center)<(g.width+q.width)*.5+100))continue;
   const key='return-'+walls.length;
   walls.push({a:g.a,b:g.b,thickness:g.thickness,key,frameOnly:true});
   result.doors.push({key,center:g.center,width:g.width,sign:1,side:-g.side});
  }
 }

 // Look for the two jambs of a landing door independently of a long
 // carrier wall. Limit the search to native, axis-aligned pens at a
 // detected flight. A dark floor seam alone is never a wall.
 function landingMarks(image,box,mm,sy,result,pen){
  const {width:W,height:H,data}=image,pitch=data.length/(W*H);
  if(!pen||!result.stairs?.length||result.stairs.length>32||result.walls.length>185)return [];
  const visited=new Set(),marks=[],ports=[...result.doors,...result.windows];
  const read=(x,y)=>{
   if(x<box.x0||y<box.y0||x>=box.x1||y>=box.y1)return 0;
   const i=(x+y*W)*pitch,r=data[i],g=data[i+1],b=data[i+2],h=Math.max(r,g,b);
   if(pitch===4&&data[i+3]<180)return 0;
   if(h<19)return -1;
   if(h<172||h-Math.min(r,g,b)<100)return 0;
   return +(r>=h*.7)+2*(g>=h*.7)+4*(b>=h*.7);
  };
  const reach=Math.ceil(1940/mm),min=Math.ceil(635/mm),max=Math.floor(1160/mm);
  let effort=0;
  for(const {polygon}of result.stairs)for(const point of polygon){
   const X=Math.floor(point.x/mm),Y=Math.floor(H-point.y/sy);
   for(let j=Math.max(Y-reach,box.y0);j<=Math.min(Y+reach,box.y1-1);j++)for(let i=Math.max(X-reach,box.x0);i<=Math.min(X+reach,box.x1-1);i++){
    const m=read(i,j),id=i+j*W;
    if(m<=0||visited.has(id))continue;
    if(visited.size>32000)return [];
    visited.add(id);
    for(const [vx,vy]of [[0,-1],[-1,0],[0,1],[1,0]]){
     const x=i+vx,y=j+vy;
     if(read(i-vx,j-vy)!==m)continue;
     let blade=0;
     for(let i=3;i<min;i++)blade+=+(read(x+i*vx,y+i*vy)===m);
     if(blade<.48*min)continue;
     for(const side of [-1,1]){
      const ux=vy*side,uy=-vx*side;
      const bit=(u,v)=>read(x+u*ux+v*vx,y+u*uy+v*vy);
      const at=(u,v)=>({x:(x+.5+u*ux+v*vx)*mm,y:(H-y-.5-u*uy-v*vy)*sy});
      if(ports.some(o=>dist(o.center,at((min+max)/4,0))<o.width/2+390))continue;
      if((effort+=max-min+1)>85000)return [];
      for(let r=min;r<=max;r++){
       if(bit(r,-1)!==m||bit(r,-2)!==m||bit(r,2)!==m&&bit(r-1,2)!==m)continue;
       let extent=0;
       for(let i=2;i<r;i++)extent+=+(bit(0,i)===m);
       if(extent<.59*r||![-1,0,1].some(v=>bit(0,r+v)===m))continue;
       for(let space=Math.max(2,Math.ceil(95/mm));space<=Math.floor(265/mm);space++){
        const count=(l,h,p)=>{
         let n=0;
         for(let i=l;i<=h;i++)n+=+(p(i));
         return n;
        };
        // Either two split returns of the same wall colour, or a
        // pair of narrow seams with their own terminal pier. Measured
        // from different faces, these estimates are mutually exclusive.
        const rails=[-1,1].map(sign=>{
         const u=sign<0?0:r;
         const c=bit(u+sign*3,-space-1);
         if(c<=0||c===m)return 0;
         const n=count(1,7,i=>bit(u+sign*i,-space-1)===c&&bit(u+sign*i,-1)===c);
         return n>=3?c:0;
        });
        const pair=rails[0]&&rails[0]===rails[1]&&count(1,space,i=>bit(r,-i)===m&&bit(0,-i)===m)>=space-1;
        const c=bit(-4,-1);
        const pier=c>0&&c!==m&&count(2,8,i=>bit(-i,-1)===c)>=6&&
         [space-1,space,space+1,space+2].some(t=>count(2,8,i=>bit(-i,-1-t)===c)>=6);
        const seam=pier&&bit(r,-space)===m&&bit(0,-space)===m&&
         [0,-space].every(v=>count(2,r-2,i=>bit(i,v)===-1)>=.70*(r-3)&&count(2,8,i=>bit(r+i,v)===-1)>=5)&&
         count(2,r-2,i=>bit(i,-1)===-1)<=2&&count(2,r-2,i=>bit(i,1)===-1)<=2;
        if(!!pair===!!seam)continue;
        if(count(2,r-2,i=>bit(i,-1)===m||bit(i,-space)===m||pair&&(bit(i,-space-1)===rails[0]||bit(i,-1)===rails[0]))>2)continue;
        const field=pen.strip(at(0,0),ux,-uy,-side,-2,r+5,-2,r+5);
        if(!field)return [];
        const dots=field.hues[m],fit=seam?solveBow148(dots,0,0,r,true):fitBow148(dots,0,0,r);
        if(!fit||Math.abs(fit.u)>1.25||Math.abs(fit.v)>1.25||Math.abs(fit.u+fit.r-r)>1.2)continue;
        const stats=bow148(dots,fit.u,fit.v,fit.r);
        const sep=chamfer148(dots,fit.u,fit.v,fit.r);
        if(stats.miss>1||stats.near>6||stats.loss>6.8||sep<.06)continue;
        if(dots.filter(p=>p.u>2&&p.u<r*.62&&p.v>2&&p.v<r*.57).length>3)continue;
        const mid=seam?-space/2:-space/2-1;
        const railEnd=sign=>{
         let last=0;
         for(let h=1;h<=last+2&&h<=Math.ceil(1030/mm);h++){
          const i=(sign<0?0:r)+h*sign;
          if(bit(i,-space-1)===rails[0]&&bit(i,-1)===rails[0])last=h;
         }
         return last;
        };
        if(marks.length>=90)return [];
        const left=pair?railEnd(-1):0,right=pair?railEnd(1):0;
        if(pair&&(left<3||right<3))continue;
        const start=at(0,mid),end=at(r,mid),span=dist(start,end);
        let lo=-left,hi=r+right,off=0,snap;
        const coord=p=>((p.x-start.x)*ux-(p.y-start.y)*uy)*r/span;
        const gap=p=>((p.x-start.x)*vx-(p.y-start.y)*vy)/(vx?mm:sy);
        const thickness=space*(vx?mm:sy);
        let bad=false,attached=0;
        for(const wall of result.walls){
         const [a,b]=[wall.a,wall.b].sort((a,b)=>coord(a)-coord(b)),A=coord(a),B=coord(b),u=gap(a),v=gap(b);
         const pad=wall.thickness/mm*.5;
         if(A>hi+pad+2||B<lo-pad-2||Math.min(u,v)>pad+space/2||Math.max(u,v)<-pad-space/2)continue;
         if(seam&&Math.abs(v-u)<.015*(B-A)&&Math.abs(v)<1.5&&Math.abs(B)<=1.7&&B-A>=2*r){
          lo=B;off=v;snap=b;attached++;
         }else if(!seam&&Math.abs(B-A)<.015*Math.abs(v-u)&&u*v<=0){
          const k=A+(B-A)*u/(u-v);
          if(k+pad<1&&Math.abs(k-lo)<=pad+1.5){lo=k;attached++;}
          else if(k-pad>r-1&&Math.abs(k-hi)<=pad+1.5){hi=k;attached++;}
          else bad=true;
         }else bad=true;
        }
        if(bad||attached>1)continue;
        const a=snap||at(lo,mid+off),b=at(hi,mid+off);
        // Measure between the visible jambs. A terminating wall can
        // already occupy part of the first jamb. Keep its exact end.
        if(seam&&bit(r+1,-1)===m&&bit(r+1,-space)===m)continue;
        const x0=seam?Math.max(lo,0):Math.max(lo,Math.min(1,fit.u));
        const x1=seam?r:Math.min(hi,Math.max(r-1,fit.u+fit.r));
        const center=at((x0+x1)/2,mid+off),width=span*(x1-x0)/r;
        if(width<645||width>1160||Math.abs(width/mm-fit.r)>1.85)continue;
        if(![a,b,center,at(0,r)].every(result.inside))continue;
        if(ports.some(o=>dist(o.center,center)<(width+o.width)/2+95||dist(o.center,a)<o.width/2+95||dist(o.center,b)<o.width/2+95))continue;
        const score=stats.loss+Math.abs(fit.u+fit.r-r)*.7+Math.abs(fit.v)*.3;
        marks.push({ux,uy,side,a,b,center,width,thickness,score});
       }
      }
     }
    }
   }
  }
  return marks;
 }
 function landingDoors(image,box,mm,sy,result,pen){
  const marks=landingMarks(image,box,mm,sy,result,pen);
  const used=[];
  for(const mark of marks.sort((a,b)=>a.score-b.score)){
   const {a,b,center,width,side,thickness,ux,uy}=mark;
   if(used.some(p=>dist(p,center)<width))continue;
   // Several neighbouring pixels can mark the same physical jamb.
   // Disagreement about the swing, meeting point or direction means
   // there is no unique interpretation for this opening.
   if(marks.some(q=>q!==mark&&dist(q.center,center)<(q.width+width)/2+125&&(
     q.side!==side||q.ux!==ux||q.uy!==uy||dist(q.center,center)>1.7*mm||
     Math.abs(q.width-width)>2*mm||dist(q.a,a)>2*mm||dist(q.b,b)>2*mm)))continue;
   const key='landing-'+result.walls.length;
   result.walls.push({a,b,thickness,frameOnly:true,key});
   result.doors.push({key,center,width,sign:1,side});
   used.push(center);
  }
 }

 // At an offset corner a door may occupy the whole gap: neither of
 // the two straight wall runs alone is long enough to host the leaf.
 // Work in the direction of the return and demand a single coloured
 // pen on BOTH the radial blade and the curved part, not just on the
 // tangents. An inserted host must meet both existing runs exactly.
 function cornerLeaves(image,box,mm,sy,result){
  if(mm<31||mm>63||result.walls.length>170)return;
  const {width:W,height:H,data}=image,pitch=data.length/(W*H);
  const tone=p=>{
   const x=Math.floor(p.x/mm),y=Math.floor(H-p.y/sy);
   if(x<box.x0||x>=box.x1||y<box.y0||y>=box.y1)return 0;
   const j=(y*W+x)*pitch,r=data[j],g=data[j+1],b=data[j+2];
   if(pitch===4&&data[j+3]<180)return 0;
   const high=Math.max(r,g,b);
   if(high<174||high-Math.min(r,g,b)<110)return 0;
   return (r>=high*.7?1:0)+(g>=high*.7?2:0)+(b>=high*.7?4:0);
  };
  const walls=result.walls,ports=result.windows.concat(result.doors);
  const close=(p,w)=>{
   const L=dist(w.a,w.b),t=clamp(((p.x-w.a.x)*(w.b.x-w.a.x)+(p.y-w.a.y)*(w.b.y-w.a.y))/(L*L),0,1);
   return dist(p,{x:w.a.x+t*(w.b.x-w.a.x),y:w.a.y+t*(w.b.y-w.a.y)});
  };
  const probes=[],candidates=[];
  for(const w of walls)for(const [a,b]of [[w.a,w.b],[w.b,w.a]]){
   const L=dist(a,b);
   if(L<2300||walls.some(o=>w!==o&&close(a,o)<95)||ports.some(d=>dist(a,d.center)<d.width/2+185))continue;
   const dx=(a.x-b.x)/L,dy=(a.y-b.y)/L;
   if(Math.abs(dx*dy)<.14)continue;
   const at=(u,n)=>({x:a.x+(dx*u-dy*n)*mm,y:a.y+(dy*u+dx*n)*mm});
   for(const t of walls){
    const D=dist(t.a,t.b);
    const angle=Math.abs((t.b.x-t.a.x)*dx+(t.b.y-t.a.y)*dy)/D;
    if(w===t||D<1050||angle>.45)continue;
    const skew=angle>.035;
    const ux=skew?Math.sign((t.b.y-t.a.y)*dx-(t.b.x-t.a.x)*dy)*(t.b.y-t.a.y)/D:dx;
    const uy=skew?-Math.sign((t.b.y-t.a.y)*dx-(t.b.x-t.a.x)*dy)*(t.b.x-t.a.x)/D:dy;
    const [p,q]=dist(a,t.a)<dist(a,t.b)?[t.a,t.b]:[t.b,t.a];
    const du=(q.x-p.x)*ux+(q.y-p.y)*uy,dn=(q.y-p.y)*ux-(q.x-p.x)*uy;
    const x=(p.x-a.x)*ux+(p.y-a.y)*uy,y=(p.y-a.y)*ux-(p.x-a.x)*uy;
    if(x<790||x>2430||Math.abs(y)>1030)continue;
    if(ports.some(o=>o.key===t.key&&dist(p,o.center)<o.width/2+820))continue;
    probes.push({a,w,t,p,at:skew?(u,n)=>({x:a.x+(ux*u-uy*n)*mm,y:a.y+(uy*u+ux*n)*mm}):at,x,y,du,dn,skew});
   }
  }
  let budget=0;
  const angles=Array.from({length:19},(_,j)=>[Math.cos((6+4.3*j)*DEG),Math.sin((6+4.3*j)*DEG)]);
  outer:for(const {a,w,t,p,at,x,y,du,dn,skew}of probes.slice(0,60)){
   const width=Math.ceil(3400/mm),mid=Math.ceil(1600/mm),pen=new Uint8Array(width*(mid*2+1));
   for(let i=-mid;i<=mid;i++)for(let j=0;j<width;j++)pen[(i+mid)*width+j]=tone(at(j-16,i));
   const bit=(u,v)=>{
    const col=Math.round(u)+16,row=Math.round(v)+mid;
    return col<0||row<0||col>=width||row>2*mid?0:pen[row*width+col];
   };
   const sample=(u,v,m)=>bit(u,v)===m?2:(bit(u-1,v)===m||bit(u+1,v)===m||bit(u,v+1)===m||bit(u,v-1)===m?1:0);
   let best;
   for(const mode of (skew?[0,1]:[0,1,2])){
    const inset=mode===2;
    const sign=inset?1:-1;
    const step=Math.sign(dn);
    if(inset&&y*step<0||!inset&&(y*step>60||Math.abs(y)>690))continue;
    const side=mode===1?step:-step;
    for(let z=inset?Math.max(375,Math.abs(y)):-mm*2;z<=(inset?Math.min(1200,Math.abs(y)+790):2*mm);z+=mm*.5){
     const v=z*step/mm,axis=inset?v:0,f=(axis*mm-y)/dn;
     if(f<0||f>1)continue;
     const end=(x+f*du)/mm;
     for(let u=inset?-Math.min(14,Math.ceil(700/mm)):end-Math.min(2,145/mm);u<=(inset?0:end);u+=.5){
      for(let r=Math.ceil(650/mm);r<=Math.floor(1140/mm);r++){
       if(++budget>86000)break outer;
       if(r>(inset?end-u:u)||inset&&(end-u-r)*mm>1550||!inset&&(end-r)*mm>690)continue;
       const m=bit(u,v+side*r*.6)||bit(u,v+side*r*.74);
       if(!m)continue;
       let blade=0,spine=0;
       for(let i=3;i<=15;i++){
        const s=sample(u,v+side*r*i/16,m);blade+=!!s;spine+=s===2;
       }
       if(blade<11||spine<5)continue;
       let arc=0,hard=0,noise=0,core=0;
       for(const [c,l]of angles){
        const h=sample(u+sign*r*c,v+side*r*l,m);
        arc+=!!h;hard+=h===2;
        for(const dr of [-3,3])noise+=bit(u+sign*(r+dr)*c,v+side*(r+dr)*l)===m;
       }
       if(arc<16||hard<8||noise>6)continue;
       for(let i=3;i<=7;i++)for(let j=2;j<=6;j++)core+=bit(u+sign*r*i/10,v+side*r*j/10)===m;
       if(core>3)continue;
       const score=arc+hard+blade*.5+spine*.6-noise*.7-core;
       if(score<38||best&&score<=best.score)continue;
       const hinge=at(u,axis),start=inset?hinge:a,exit=at(end,axis),foot=inset?at(u,0):null,center=at(u+sign*r*.5,axis);
       if(![start,exit,center].every(result.inside)||ports.some(o=>dist(center,o.center)<(o.width+r*mm)/2+120))continue;
       if(walls.some(o=>o!==t&&o!==w&&(close(center,o)<r*mm*.42||close(hinge,o)<240)))continue;
       if(inset&&result.stroke(foot,hinge)<.64)continue;
       if((Math.abs(end-u)-r)*mm>400&&inset&&result.inkTest(at(u+r,v),exit)<.50)continue;
       best={start,exit,center,foot,width:r*mm,sign,side,score,w,t};
      }
     }
    }
   }
   if(best)candidates.push(best);
  }
  const used=new Set();
  for(const c of candidates.sort((a,b)=>b.score-a.score)){
   if(used.has(c.t)||used.has(c.w))continue;
   // A swing is never permission to draw through another host.
   const axis={a:c.start,b:c.exit};
   const branches=c.foot?[axis,{a:c.foot,b:c.start}]:[axis];
   const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
   if(branches.some(s=>ports.some(o=>close(o.center,s)<o.width/2+30)||
    walls.some(w=>{
     if(c.w===w||c.t===w)return false;
     const rel=relative(s,w);
     if(rel.parallel&&rel.overlap>.1&&rel.offset<210)return true;
     return cross(w.a,w.b,s.a)*cross(w.a,w.b,s.b)<0&&cross(s.a,s.b,w.a)*cross(s.a,s.b,w.b)<0;
    })))continue;
   used.add(c.t);used.add(c.w);
   const add=(a,b)=>{
    const key='cornerLeaf'+walls.length;
    walls.push({a,b,key,thickness:Math.min(c.w.thickness,c.t.thickness)});
    return key;
   };
   const key=add(c.start,c.exit);
   if(c.foot)add(c.foot,c.start);
   result.doors.push({key,center:c.center,width:c.width,sign:c.sign,side:-c.side,score:c.score});
  }
 }


 function closeReturns(scan,items,tips,used,existing,doorways,local,id,project,blocks){
  if(!scan.stroke||!scan.edges?.length||items.length>165)return [];
  const links=[],candidates=[],directions=scan.stat.bearings.flatMap(a=>[a,a+90]).map(a=>({x:Math.cos(a*DEG),y:-Math.sin(a*DEG)}));
  const old=existing.flatMap(g=>g.walls);
  const loose=tips.filter(t=>!used.has(t)&&!old.some(g=>dist(t.p,project(t.p,g))<Math.max(25,t.w.thickness)));
  let probes=0;
  for(const [i,t] of loose.entries()){
   const p=t.p;
   const connection=(q,u,tee)=>{
    const D=dist(p,q);
    if(D<Math.min(125,t.w.thickness*.8)||D>(tee?820:2680))return;
    let best;
    const assess=list=>{
     let sum=0,rank=0;
     for(let j=1;j<list.length;j++){
      const a=list[j-1],b=list[j],L=dist(a,b);
      if(L<65||!scan.inside(local(a))||!scan.inside(local(b)))return;
      if(j===1&&(b.x-a.x)*t.dx+(b.y-a.y)*t.dy<-Math.max(65,L*.38))return;
      if(j===list.length-1&&!tee&&(a.x-b.x)*u.dx+(a.y-b.y)*u.dy<-Math.max(65,L*.38))return;
      const s={a,b};
      if(items.some(w=>{const r=relative(s,w);return r.parallel&&r.overlap>.2&&r.offset<180;}))return;
      if(old.some(w=>blocks(s,w)))return;
      for(const d of doorways){
       if(!blocks(s,d))continue;
       // A return may meet the exact outer jamb at a host end.
       // No contact with the inner span of an opening is allowed.
       const jamb=[d.a,d.b].find(z=>dist(z,a)<.01||dist(z,b)<.01);
       if(!jamb||![t.w,u.w].some(w=>[w.a,w.b].some(z=>dist(z,jamb)<.01)))return;
       if(Math.abs((b.x-a.x)*(d.b.x-d.a.x)+(b.y-a.y)*(d.b.y-d.a.y))>.12*L*dist(d.a,d.b))return;
      }
      if(++probes>2700)return;
      const score=scan.stroke(local(a),local(b));
      if(score<(L<330?.59:L<1100?.66:.76))return;
      sum+=L;rank+=L*(1.14-score);
     }
     if(sum>D*1.72||rank>sum*.4)return;
     rank+=(list.length-2)*68;
     if(!best||rank<best.rank)best={list,rank,t,u,tee};
    };
    if(D<240||directions.some(v=>Math.abs((q.x-p.x)*v.y-(q.y-p.y)*v.x)<Math.min(155,D*.22)))assess([p,q]);
    if(D>=340&&!tee)for(const r of directions)for(const s of directions){
     const cross=r.x*s.y-r.y*s.x;
     if(Math.abs(cross)<.68)continue;
     const f=((q.x-p.x)*s.y-(q.y-p.y)*s.x)/cross;
     const z={x:p.x+r.x*f,y:p.y+r.y*f};
     if(Math.min(Math.abs(f),dist(z,q))<70||Math.abs(f)+dist(z,q)>D*1.72)continue;
     assess([p,z,q]);
    }
    if(best)candidates.push(best);
   };
   for(const u of loose.slice(i+1))if(u.w!==t.w)connection(u.p,u,false);
   for(const w of items){
    if(w===t.w)continue;
    const q=project(p,w);
    if(Math.min(dist(q,w.a),dist(q,w.b))<35){
     if(dist(p,q)>680||!items.some(g=>g!==w&&dist(q,project(q,g))<3))continue;
     connection(q,{p:q,w,dx:0,dy:0},false);
    }else connection(q,{p:q,w},true);
   }
  }
  for(const {list,t,u,tee}of candidates.sort((a,b)=>a.rank-b.rank)){
   if(used.has(t)||used.has(u)||links.length>=36)continue;
   const walls=[];
   for(let i=1;i<list.length;i++){
    const a={...list[i-1]},b={...list[i]};
    walls.push({a,b,id:'proposal146-'+links.length+'-'+i,geometry:'straight',bridge145:true,
     thickness:Math.min(t.w.thickness,u.w.thickness),sourceIds:[id('traceReturn',[a,b])],confidence:.34});
   }
   if(links.some(g=>g.walls.some(h=>walls.some(s=>blocks(h,s)))))continue;
   links.push({walls,requires:[t.w.id,u.w.id],center:list[1]});
   used.add(t);if(!tee)used.add(u);
  }
  return links;
 }


 function returnLinks(scan,items,ports,origin,id){
  if(!scan.inkTest||items.length>210||items.length<3)return [];
  const tips=[],queue=[],used=new Set(),out=[];
  const project=(p,w)=>{
   const x=w.b.x-w.a.x,y=w.b.y-w.a.y;
   const t=clamp(((p.x-w.a.x)*x+(p.y-w.a.y)*y)/(x*x+y*y),0,1);
   return {x:w.a.x+t*x,y:w.a.y+t*y};
  };
  for(const w of items)for(const [p,q]of [[w.a,w.b],[w.b,w.a]]){
   const d=dist(p,q);
   if(d<520||items.some(g=>w!==g&&dist(p,project(p,g))<=18))continue;
   tips.push({p,w,dx:(p.x-q.x)/d,dy:(p.y-q.y)/d});
  }
  const local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  const nearPort=(p,w)=>ports.some(o=>o.wallCandidateId===w.id&&Math.abs(dist(w.a,p)-o.t*dist(w.a,w.b))<o.width/2+30);
  const directions=scan.stat.bearings.flatMap(a=>[a,a+90]).map(a=>({dx:Math.cos(a*DEG),dy:-Math.sin(a*DEG)}));
  const boxes=[];
  for(const [i,t] of tips.entries()){
   const p=t.p;
   for(const u of tips.slice(i+1)){
    if(u.w===t.w)continue;
    const q=u.p,D=dist(p,q);
    if(D>2360||D<70||nearPort(p,t.w)||nearPort(q,u.w))continue;
    const along=(q.x-p.x)*t.dx+(q.y-p.y)*t.dy;
    const back=(p.x-q.x)*u.dx+(p.y-q.y)*u.dy;
    if(along<-245&&back<-245)continue;
    queue.push({p,q,t,u,D});
   }
   for(const w of items){
    if(w===t.w)continue;
    const q=project(p,w),D=dist(p,q);
    if(scan.pixel&&boxes.length<8&&D>1190&&D<=2320&&!nearPort(p,t.w)){
     const pairs=boxedReturn(z=>scan.pixel(local(z)),t,w,q,nearPort,scan.traceMm);
     if(pairs&&pairs.flat().every(v=>scan.inside(local(v)))&&!pairs.some(([a,b])=>items.some(g=>{
      const r=relative({a,b},g);return r.parallel&&r.overlap>.33&&r.offset<185;
     })))boxes.push({pairs,t,w});
    }
    if(D>1890||D<60||dist(q,w.a)<165||dist(q,w.b)<165||nearPort(p,t.w))continue;

    if(nearPort(q,w)){
     const L=dist(w.a,w.b);
     for(const d of ports)if(d.wallCandidateId===w.id&&Math.abs(dist(w.a,q)-d.t*L)<d.width/2+30){
      for(const s of [-1,1]){
       const f=d.t+(d.width/2+45)*s/L;
       if(f<=0||f>=1)continue;
       const b={x:w.a.x+(w.b.x-w.a.x)*f,y:w.a.y+(w.b.y-w.a.y)*f},l=dist(b,p);
       if(l<2050&&!nearPort(b,w))queue.push({p,q:b,t,u:{p:b,w,dx:0,dy:0},D:l,tee:true});
      }
     }
     continue;
    }
    if((q.x-p.x)*t.dx+(q.y-p.y)*t.dy<-D*.3)continue;
    queue.push({p,q,t,u:{p:q,w,dx:0,dy:0},D,tee:true});
   }
  }
  let probes=0;
  const picks=[];
  for(const {p,q,t,u,D,tee}of queue.sort((a,b)=>a.D-b.D).slice(0,300)){
   let best;
   const assess=list=>{
    let sum=0,cost=0;
    for(let j=1;j<list.length;j++){
     const a=list[j-1],b=list[j],L=dist(a,b);
     if(L<65||L>2440||!scan.inside(local(a))||!scan.inside(local(b)))return;
     if(j===1&&(b.x-a.x)*t.dx+(b.y-a.y)*t.dy<-L*.55)return;
     if(j===list.length-1&&(a.x-b.x)*u.dx+(a.y-b.y)*u.dy<-L*.55)return;
     const o={a,b};
     if(items.some(w=>{const r=relative(o,w);return r.parallel&&r.overlap>.24&&r.offset<225;}))return;
     if(++probes>4600)return;
     const score=scan.inkTest(local(a),local(b));
     if(score<.59)return;
     sum+=L;cost+=L*(1-score);
    }
    if(sum>D*1.68||cost>sum*.27)return;
    cost+=sum*.09+(list.length-2)*48;
    if(!best||cost<best.cost)best={list,cost,t,u,tee,D};
   };
   if(D<265||directions.some(({dx,dy})=>Math.abs((q.x-p.x)*dy-(q.y-p.y)*dx)<=Math.min(175,D*.29)))assess([p,q]);
   if(D>=235)for(const a of directions)for(const b of directions){
    const det=a.dx*b.dy-a.dy*b.dx;if(Math.abs(det)<.61)continue;
    const h=((q.x-p.x)*b.dy-(q.y-p.y)*b.dx)/det;
    const r={x:p.x+h*a.dx,y:p.y+h*a.dy};
    if(dist(p,r)+dist(r,q)>D*1.68)continue;
    assess([p,r,q]);
   }
   if(tee&&!best&&D>540){
    for(const a of directions){
     const h=Math.abs(t.dx*a.dy-t.dy*a.dx);
     if(h<.67)continue;
     const along=((q.x-p.x)*a.dy-(q.y-p.y)*a.dx)/(t.dx*a.dy-t.dy*a.dx);
     if(along<120||along>D)continue;
     const r={x:p.x+t.dx*along,y:p.y+t.dy*along};
     assess([p,r,q]);
    }
   }
   if(best)picks.push(best);
  }
  // A parallel return separated by a short pier from the main wall.
  // Trace the offset face to the jamb. A direct shortcut across a closet
  // would include it in the adjoining room, even with a closed perimeter.
  for(const s of scan.held||[]){
   if(!(s.quality>.79&&s.proof>.85&&s.ink>.94)||s.repeat||s.thickness>285||s.other>.75)continue;
   const L=dist(s.a,s.b);
   if(L<2220||L>6700)continue;
   const span={a:{x:s.a.x+origin.x,y:s.a.y+origin.y},b:{x:s.b.x+origin.x,y:s.b.y+origin.y}};
   if(items.some(w=>{const r=relative(span,w);return r.parallel&&r.offset<335&&r.overlap>.22;}))continue;
   let plan;
   for(const [v,z] of [[span.a,span.b],[span.b,span.a]]){
    const dx=(v.x-z.x)/L,dy=(v.y-z.y)/L;
    for(const a of items){
     const r=relative(span,a);
     if(!r.parallel||r.offset<355||r.offset>960||dist(a.a,a.b)<2250)continue;
     const p=project(v,a);
     if(dist(p,v)>r.offset+115||nearPort(p,a)||Math.max((a.a.x-p.x)*dx+(a.a.y-p.y)*dy,(a.b.x-p.x)*dx+(a.b.y-p.y)*dy)<1650)continue;
     const foot=scan.inkTest(local(p),local(v));if(foot<.52)continue;
     for(const b of items){
      if(b===a||dist(b.a,b.b)<1590||relative(span,b).parallel)continue;
      const du=(b.b.x-b.a.x)*dx+(b.b.y-b.a.y)*dy;
      if(Math.abs(du)<dist(b.a,b.b)*.35)continue;
      const f=clamp(((z.x-b.a.x)*dx+(z.y-b.a.y)*dy)/du,0,1);
      const q={x:b.a.x+f*(b.b.x-b.a.x),y:b.a.y+f*(b.b.y-b.a.y)},d=dist(z,q);
      if(d<400||d>2000||nearPort(q,b)||Math.abs(dx*(q.x-z.x)+dy*(q.y-z.y))>d*.46)continue;
      const top=scan.inkTest(local(q),local(z));if(top<.52&&!(s.support!==undefined&&foot>.72&&top>.44&&s.proof>.88))continue;
      const cost=d*(1.25-top)+r.offset*(1.25-foot);
      if(!plan||plan.rank>cost)plan={rank:cost,p,q,a,b,v,z};
     }
    }
   }
   if(!plan)continue;
   const {p,q,a,b,v,z}=plan;
   const stop=(x,w)=>tips.find(t=>t.w===w&&dist(x,t.p)<85)||{w,p:x};
   picks.push({list:[p,v,z,q],t:stop(p,a),u:stop(q,b),cost:-1,section:s.thickness});
  }

  for(const {pairs,t,w}of boxes){
   if(used.has(t))continue;
   const walls=pairs.map(([a,b],j)=>({a,b,id:'proposal145-'+out.length+'-'+j,geometry:'straight',
    thickness:Math.min(t.w.thickness,w.thickness),sourceIds:[id('traceJoin',[a,b])],confidence:.38,bridge145:true}));
   out.push({walls,requires:[t.w.id,w.id],center:pairs[0][1]});used.add(t);
  }
  for(const {list,t,u,section} of picks.sort((a,b)=>a.cost-b.cost)){
   if(used.has(t)||used.has(u))continue;
   const walls=[];
   for(let j=1;j<list.length;j++){
    const a={...list[j-1]},b={...list[j]};
    walls.push({id:'proposal145-'+out.length+'-'+j,a,b,geometry:'straight',thickness:section||Math.min(t.w.thickness,u.w.thickness),
     sourceIds:[id('traceJoin',[a,b])],confidence:.36,bridge145:true});
   }
   if(out.some(z=>z.walls.some(g=>walls.some(e=>{const r=relative(g,e);return r.parallel&&r.offset<200&&r.overlap>.15;}))))continue;
   out.push({walls,requires:[t.w.id,u.w.id],center:list.length>=3?list[1]:{x:(t.p.x+u.p.x)/2,y:(t.p.y+u.p.y)/2}});
   used.add(t);used.add(u);
   if(out.length>=110)break;
  }
  // A link from a third wall must not cross another host's opening.
  const doorways=ports.flatMap(o=>{
   const w=items.find(g=>g.id===o.wallCandidateId);
   if(!w)return [];
   const L=dist(w.a,w.b);
   const at=f=>({x:w.a.x+(w.b.x-w.a.x)*f,y:w.a.y+(w.b.y-w.a.y)*f});
   return [{a:at(o.t-o.width*.5/L),b:at(o.t+o.width*.5/L)}];
  });
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const blocks=(g,h)=>[g.a,g.b].some(z=>dist(z,project(z,h))<18)||
   [h.a,h.b].some(z=>dist(z,project(z,g))<18)||
   cross(g.a,g.b,h.a)*cross(g.a,g.b,h.b)<0&&cross(h.a,h.b,g.a)*cross(h.a,h.b,g.b)<0;
  const accepted=out.filter(g=>!g.walls.some(w=>doorways.some(h=>blocks(w,h))));
  return accepted.concat(closeReturns(scan,items,tips,used,accepted,doorways,local,id,project,blocks));
 }
 function seamSupport(ink,W,H,mm,sy,a,b){
  const L=dist(a,b),dx=(b.x-a.x)/L,dy=(b.y-a.y)/L;
  const n=clamp(Math.round(L/mm),7,72);
  const pen=(u,v)=>{
   const x=Math.floor((a.x+u*dx-v*dy)/mm),y=Math.floor(H-(a.y+u*dy+v*dx)/sy);
   return x>=0&&y>=0&&x<W&&y<H?ink[x+y*W]:0;
  };
  let peak=0;
  const step=Math.min(mm,32);
  for(let v=-Math.ceil(165/step);v<=Math.ceil(165/step);v++){
   let hit=0,sharp=0,blank=0,gap=0,outer=0;
   for(let j=0;j<n;j++){
    const x=L*(j+.5)/n,y=v*step,c=pen(x,y);
    sharp+=c;outer+=pen(x,y+310)+pen(x,y-310);
    if(c||pen(x,y+mm)||pen(x,y-mm)){hit++;blank=0;}
    else gap=Math.max(gap,++blank);
   }
   if(gap>Math.max(2,n*.22))continue;
   peak=Math.max(peak,(hit*.6+sharp*.4-outer*.175)/n);
  }
  return peak;
 }

 function leafGaps(image,walls,mm,sy,dark,box){
  const {width:W,height:H,data}=image,stride=data.length/(W*H),out=[];
  if(mm>68||mm<12)return out;
  const r0=Math.max(12,Math.round(660/mm)),r1=Math.round(1210/mm);
  const m=Math.ceil(335/mm),height=2*(r1+m)+1,mid=height>>1;
  const circle=Array.from({length:21},(_,i)=>[Math.cos((5+4*i)*DEG),Math.sin((5+4*i)*DEG)]);
  let work=0,samples=0;
  walls:for(const w of walls){
   const L=dist(w.a,w.b),ux=(w.b.x-w.a.x)/L,uy=(w.b.y-w.a.y)/L;
   if(L<1080||w.key===undefined||w.thickness<80||w.thickness>525)continue;
   const n=Math.ceil(L/mm)+1;
   if(n<r0||n>7000||(samples+=n*height)>7700000)continue;
   const ink=new Uint8Array(n*height);
   const index=(x,y)=>x+(y+mid)*n;
   for(let v=-mid;v<=mid;v++){
    for(let u=0,j=index(0,v);u<n;u++,j++){
     const x=Math.floor(w.a.x/mm+u*ux-v*uy),y=Math.floor(H-(w.a.y+(u*uy+v*ux)*mm)/sy);
     if(x<box.x0||y<box.y0||x>=box.x1||y>=box.y1)continue;
     const k=(y*W+x)*stride,r=data[k],g=data[k+1],b=data[k+2];
     if(stride===4&&data[k+3]<175)continue;
     if(dark?Math.max(r,g,b)-Math.min(r,g,b)>85:r*2+g*3+b<885)ink[j]=1;
    }
   }
   const radial=(x,y)=>{
    if(x<1||x>=n-1||Math.abs(y)>=mid)return 0;
    const k=index(x,y);
    return ink[k]?2:ink[k-1]||ink[k+1]||ink[k-n]||ink[k+n]?1:0;
   };
   const extra=Math.min(m-2,Math.max(2,Math.ceil((w.thickness*.55+45)/mm)));
   const offset=Math.max(3,Math.round(112/mm));
   for(const side of [-1,1])for(let u=1;u<n-1;u++){
    let blade=0;
    for(let j=0;j<12;j++)blade+=ink[index(u,side*Math.round(r0*(j+3)/14))];
    if(blade<9)continue;
    for(const sign of [-1,1]){
     const end=sign>0?n-1-u:u;
     if(end<r0-1)continue;
     let voids=0;
     for(let x=3;x<9;x++){
      let occupied=0;
      for(let v=-extra;v<=extra;v++)occupied+=ink[index(u+sign*Math.round(x*r0/10),v)];
      if(occupied<=Math.max(2,Math.floor(.39*extra)))voids++;
     }
     
     let best;
     for(let v=-extra;v<=extra;v++){
      for(let r=r0;r<=Math.min(end,r1);r++){
       if(++work>1650000)break walls;
       const tip=v+side*r;
       if(!radial(u,tip))continue;
       let close=0;
       for(let i=2;i<21;i+=4){
        const [c,s]=circle[i];
        if(radial(u+sign*Math.round(c*r),v+side*Math.round(s*r)))close++;
       }
       if(close<4)continue;
       let stroke=0,exact=0,off=0,corner=0;
       for(const [c,s] of circle){
        const a=u+sign*Math.round(c*r),b=v+side*Math.round(s*r),hit=radial(a,b);
        if(hit)stroke++;
        if(hit===2)exact++;
        for(const i of [-offset,offset]){
         const x=u+sign*Math.round(c*(r+i)),y=v+side*Math.round(s*(r+i));
         if(x>=0&&x<n&&Math.abs(y)<=mid)off+=ink[index(x,y)];
        }
       }
       if(stroke<18||exact<11||off>13)continue;
       let leaf=0,empty=0,inside=0;
       for(let j=2;j<=13;j++){
        const d=Math.round(r*j/14);
        leaf+=ink[index(u,v+side*d)];
        empty+=ink[index(u+sign*d,v)]?0:1;
        corner+=ink[index(u+sign*d,tip)]+ink[index(u+sign*r,v+side*d)];
        if(j<10)for(const a of [.28,.48])inside+=ink[index(u+sign*d,v+side*Math.round(r*a))];
       }
       if(leaf<10||inside>6||corner>13||(voids<3||empty<7)&&(stroke<20||exact<14||off>8||inside>3))continue;
       // On pen-coloured drawings a fixture corner can supply both a
       // diagonal and a straight edge. Check tangent runs and flanks
       // separately from the existing scan detector.
       if(dark){
        if(corner>6&&off>circle.length/4)continue;
        // At small radii a chamfered rectangle can lie within one pixel
        // of the bow. Straight runs on both tangents do not trace a leaf.
        const base=side*Math.max(0,v*side),reach=Math.abs(tip-base);
        // A return that extends straight past the far corner and
        // ends on a long 45 degree bevel is a cut-out, not a bow.
        let cut=false;
        for(let h=Math.round(.26*r);h<=.57*r&&!cut;h++){
         const y=base+side*h;
         let tail=0;
         for(let j=2;j<9;j++){
          const x=u+sign*(r+j);
          if(x>=0&&x<n)tail+=ink[index(x,y)];
         }
         if(tail<6)continue;
         for(let k=r-2;k<=r+2&&!cut;k++){
          let len=0;
          for(let j=0;j<=.68*r;j++){
           const x=u+sign*(k-j),z=y+side*j;
           if(x<0||x>=n||Math.abs(z)>mid||!ink[index(x,z)])break;
           len++;
          }
          if(len>=Math.max(7,.55*r))cut=true;
         }
        }
        if(cut)continue;
        const span=Math.ceil(.4*reach);
        let top=0,far=0;
        for(let offset=-1;offset<=1;offset++){
         let l=0;
         for(let j=0;j<span;j++)l+=ink[index(u+sign*j,tip+side*offset)]||0;
         top=Math.max(top,l);
        }
        if(top>=span-1)for(let edge=reach-1;edge<=r+1;edge++){
         const x=u+sign*edge;
         if(x<0||x>=n)continue;
         let m=0;
         for(let j=0;j<span;j++)m+=ink[index(x,base+side*j)];
         far=Math.max(far,m);
        }
        // A clipped corner can shift the apparent pivot inwards by
        // a pixel. Require a long, unbroken straight bevel between
        // the two flats before allowing that one-pixel discrepancy.
        let bevel=0;
        if(top>=span-2&&exact<18){
         for(let k=Math.floor(reach*1.3);k<=Math.ceil(reach*1.52);k++){
          let run=0;
          for(let i=Math.floor(.28*reach);i<=reach+1;i++){
           const x=u+sign*i,y=base+side*(k-i);
           if(x>=0&&x<n&&Math.abs(y)<=mid&&ink[index(x,y)])bevel=Math.max(bevel,++run);
           else run=0;
          }
         }
        }
        if(Math.min(top,far)>=span||bevel>=Math.max(6,reach*.49)){
         // Leave room for a bold, anti-aliased stroke: its apparent
         // straight tangents usually also have an adjacent ink band.
         let wide=0;
         for(let j=1;j<span;j++){
          let rows=0;
          for(let z=-2;z<=2;z++)rows+=ink[index(u+sign*j,tip+side*z)]||0;
          if(rows>1)wide++;
         }
         if(wide*2<span)continue;
        }
       }
       const score=stroke+exact*.8+empty*.36+leaf*.4-off*.65-inside*.63-corner*.21-Math.abs(v)*.12;
       if(score<32||best&&best.score>=score)continue;
       const along=(u+sign*r*.5)*mm;
       if(along+r*.5*mm>L||along<r*.5*mm)continue;
       const tip2=v+side*r;
       const hinge={x:w.a.x+mm*(ux*u-uy*v),y:w.a.y+mm*(uy*u+ux*v)};
       const bladeContinues=Array.from({length:8},(_,j)=>ink[index(u,tip2+side*(j+2))]||0).reduce((a,b)=>a+b,0);
       const apex={x:hinge.x+mm*r*Math.SQRT1_2*(sign*ux-side*uy),y:hinge.y+mm*r*Math.SQRT1_2*(sign*uy+side*ux)};
       best={hinge,apex,center:{x:w.a.x+ux*along,y:w.a.y+uy*along},key:w.key,
        // The legacy arc detector supplies image-side signs. Our
        // samples already use the upward world normal, so convert once.
        width:r*mm,sign,side:-side,score:score-bladeContinues*.7,kind:'radial'};
      }
     }
     if(best)out.push(best);
    }
   }
  }
  const picked=[];
  for(const d of out.sort((a,b)=>b.score-a.score)){
   if(picked.some(o=>dist(o.apex,d.apex)<205||dist(o.center,d.center)<(o.width+d.width)*.52||
     dist(o.hinge,d.hinge)<205&&dist(o.center,d.center)<Math.max(o.width,d.width)*.86))continue;
   picked.push(d);
  }
  return picked;
 }


 // A thin contrasting line between two same-pen returns at a facade can
 // break an otherwise strong host. Extend to its jamb only if there is
 // also a continuous edge all the way back to the paired host.
 function returnRails(groups,band,image){
  const {mm,frame}=band,{data,width,height}=image,bpp=data.length/(width*height);
  if(mm<26||mm>68)return;
  const at=(u,v)=>{
   const p=point(frame,u,v),x=Math.floor(p.x),y=Math.floor(p.y);
   if(x<0||x>=width||y<0||y>=height)return 0;
   const i=(x+y*width)*bpp;
   if(bpp===4&&data[i+3]<162)return 0;
   const r=data[i],g=data[i+1],b=data[i+2],min=Math.min(r,g,b),max=Math.max(r,g,b);
   return min>=138&&max-min<68?2:max-min>85?1:0;
  };
  for(const g of groups){
   if(g.length<1860||g.support!==undefined&&g.support<.25||g.t*mm>345)continue;
   const prior=[g.lo,g.hi];
   for(const side of [1,-1]){
    const end=side>0?g.hi:g.lo;
    let best;
    for(let off=-3;off<=3;off++){
     const v=g.n+off;
     let span=0,blank=0;
     for(let i=-3;i<=Math.ceil(2310/mm);i++){
      const u=Math.round(end)+side*i;
      const ink=at(u,v);
      if(ink===2){span++;blank=0;continue;}
      if(span*mm>=540&&span*mm<=1770){
       const start=u-side*span;
       const jamb=x=>{
        let peak=0;
        for(let q=x-2;q<=x+2;q++){
         let h=0;for(let j=-5;j<=5;j++)if(at(q,g.n+j)===1)h++;
         peak=Math.max(peak,h);
        }
        return peak>=4;
       };
       if(jamb(start)&&jamb(u)&&i-span<Math.ceil(955/mm))best={u,start,span};
       break;
      }
      span=0;
      if([0,-1,1,-2,2].every(k=>!at(u,g.n+k))&&++blank>2)break;
     }
    }
    if(best===undefined)continue;
    const {u,start,span}=best,mid=(u+start)*.5;
    if(groups.some(h=>h!==g&&Math.abs(h.n-g.n)*mm<195&&h.lo<mid&&h.hi>mid))continue;
    if((g.recesses||[]).some(b=>Math.abs(b.mid-mid)<(b.r+span)*.5))continue;
    (g.recesses??=[]).push({mid,r:span});
    if(side===1)g.hi=Math.max(g.hi,u+1);
    else g.lo=Math.min(g.lo,u-1);
   }
   if(g.recesses?.length===1){
    [g.lo,g.hi]=prior;
    delete g.recesses;
   }
  }
 }


 // A miter at a short return can hide its final half-width inside a
 // thick frame. Demand a unique perpendicular partner, a second measured
 // direction for the longer face, local corner ink and a tight span limit.
 function miter(kept,legacy,scan){
  if(!scan.hasFaces||kept.length>360)return;
  const hosts=new Set([...scan.windows,...scan.doors].map(o=>o.key));
  const candidates=kept.filter(g=>!hosts.has(g.key)&&g.quality>.71&&g.ink>.84&&g.thickness<=360&&!g.repeat);
  const plans=new Map();
  for(const a of candidates){
   const d=dist(a.a,a.b);
   if(d<2600)continue;
   const ux=(a.a.x-a.b.x)/d,uy=(a.a.y-a.b.y)/d;
   for(const x of ['a','b']){
    const p=a[x],sign=x==='a'?1:-1,other=[];
    for(const b of candidates){
     if(a===b||Math.abs(b.thickness-a.thickness)>65)continue;
     const len=dist(b.a,b.b),vx=(b.a.x-b.b.x)/len,vy=(b.a.y-b.b.y)/len;
     if(Math.abs(ux*vx+uy*vy)>.065)continue;
     for(const y of ['a','b']){
      const q=b[y];if(dist(p,q)>412)continue;
      const dx=q.x-p.x,dy=q.y-p.y;
      const t=(dx*ux+dy*uy)*sign,k=-(dx*vx+dy*vy)*(y==='a'?1:-1);
      if(t<30||k<30||Math.max(t,k)>Math.min(328,1.5*Math.min(a.thickness,b.thickness))||Math.min(t,k)>215)continue;
      const pt={x:p.x+ux*t*sign,y:p.y+uy*t*sign};
      if(!scan.inside(pt))continue;
      const sideA={a:p,b:pt},sideB={a:q,b:pt};
      if(!scan.hasFaces(sideA,a.thickness)&&!scan.hasFaces(sideB,b.thickness)){
       // At a pier require a cap AND an independent trace through the
       // missing span on the perpendicular return, as well as the long leg.
       if(!scan.hasFaces(sideB,b.thickness,true)&&!scan.hasFaces(sideA,a.thickness,true))continue;
       if(!legacy.some(g=>{
        const r=relative(g,b);
        return r.parallel&&r.overlap>.66&&r.offset<145&&(y==='a'?-r.lo:r.hi-len)>k*.75;
       }))continue;
      }
      if(!legacy.some(g=>{
        const r=relative(g,a);
        return r.parallel&&r.overlap>.7&&r.offset<=160&&(x==='a'?-r.lo:r.hi-d)>=t*.7;
      }))continue;
      other.push({a,b,x,y,pt});
     }
    }
    if(other.length===1)plans.set(a.key+x,other[0]);
   }
  }
  for(const {a,b,x,y,pt} of plans.values()){
   const q=plans.get(b.key+y);if(q&&q.b!==a)continue;
   if(dist(a[x],pt)>330||dist(b[y],pt)>330)continue;
   a[x]=pt;b[y]={...pt};
  }
 }


 // Repeated short parallel divisions across the same bay can be a
 // roof light or landing grid. Leave them in review when they have
 // neither an independent paired axis nor an opening.
 function bayReview(kept,legacy,review,scan){
  const occupied=new Set([...scan.doors,...scan.windows].map(o=>o.key));
  const candidates=kept.filter(g=>{
   const L=dist(g.a,g.b);
   return !occupied.has(g.key)&&L>=1930&&L<=4860&&g.support===undefined;
  });
  if(candidates.length>320)return;
  const drop=new Set();
  for(const g of candidates){
   const L=dist(g.a,g.b);
   const peers=candidates.map(h=>({h,...relative(h,g)})).filter(q=>q.parallel&&Math.abs(q.lo)<345&&Math.abs(L-q.hi)<345&&q.offset<8100);
   if(peers.length<4)continue;
   const offsets=[];
   for(const q of peers.sort((a,b)=>a.offset-b.offset)){
    if(!offsets.length||q.offset-offsets.at(-1)>420)offsets.push(q.offset);
   }
   if(offsets.length<3||offsets[1]>2190)continue;
   const transverse=p=>kept.some(h=>{
    const D=dist(h.a,h.b);if(D<L*1.55)return false;
    const ux=(h.b.x-h.a.x)/D,uy=(h.b.y-h.a.y)/D;
    const x=p.x-h.a.x,y=p.y-h.a.y,t=x*ux+y*uy;
    return Math.abs((g.b.x-g.a.x)*ux+(g.b.y-g.a.y)*uy)<L*.1&&Math.abs(x*uy-y*ux)<380&&t>=-350&&t<=D+350;
   });
   if(!transverse(g.a)||!transverse(g.b))continue;
   if(legacy.some(w=>{const q=relative(g,w);return q.parallel&&q.overlap>.65&&q.offset<180;}))continue;
   drop.add(g);
  }
  for(const g of drop){kept.splice(kept.indexOf(g),1);review.push(g);}
 }


 // Compare openings with the other inserts on the same facade. On a
 // scanned sheet a leader or toilet hatch often obscures the inner rail.
 // A repeated profile with two clear end transitions can recover the span.
 function profileMatches(w,buf,n,half,mm,out,pos){
  const examples=out.filter(o=>o.key===w.key&&o.kind==='rebate'&&o.width>835);
  if(examples.length<3||mm>36||mm<15||w.thickness>270)return;
  const known=examples.map(o=>dist(w.a,o.center)/mm);
  const has=(u,t)=>buf[u*(2*half+1)+half+t];
  const band=Math.ceil(52/mm);
  const candidates=[];
  for(let t=-Math.floor(148/mm);t<=Math.floor(148/mm)-band;t++){
   const marked=u=>{for(let j=0;j<=band;j++)if(!has(u,t+j))return false;return true;};
   if(known.some(u=>!marked(Math.round(u))))continue;
   let a=-1,found=[];
   for(let i=0;i<=n;i++){
    if(i<n&&marked(i)){if(a===-1)a=i;continue;}
    if(a===-1)continue;
    if((i-a)*mm>=456&&a>=2&&i<n-2)found.push({a,b:i,mid:(i+a)*.5,width:(i-a)*mm});
    a=-1;
   }
   const error=known.reduce((sum,u,i)=>sum+Math.min(1000,...found.map(r=>Math.abs(r.mid-u)*mm+Math.abs(r.width-examples[i].width)*.5)),0);
   if(error/known.length>115)continue;
   for(const r of found){
    if(r.width<515||r.width>810||!found.some(s=>s!==r&&Math.abs(s.width-r.width)<90&&Math.abs(s.mid-r.mid)*mm>1200))continue;
    candidates.push({...r,error});
   }
  }
  for(const r of candidates.sort((a,b)=>a.error-b.error)){
   const center=pos(r.mid);
   const prior=out.find(o=>dist(o.center,center)<(o.width+r.width)*.5);
   if(prior){
    if(prior.key===w.key&&prior.kind==='rebate'&&prior.width<r.width&&dist(prior.center,center)<120)Object.assign(prior,{center,width:r.width,kind:'profile'});
    continue;
   }
   out.push({key:w.key,center,width:r.width,kind:'profile'});
  }
 }

 // On colour plots jambs drawn with a different pen can break the last
 // bay before a corner. Require the same insert on both ends of the span,
 // matching inner openings, continuous support, and perpendicular returns.
 function endBays(image,result,mm,sy,clip){
  if(mm<28||mm>64)return;
  const {width:W,height:H,data}=image,stride=data.length/(W*H);
  for(const w of result.walls){
   if(w.from!==undefined||w.support<.34||w.thickness>300)continue;
   const L=dist(w.a,w.b);if(L<6200)continue;
   const known=result.windows.filter(o=>o.key===w.key&&o.width>=850);
   if(known.length<2)continue;
   const ux=(w.b.x-w.a.x)/L,uy=(w.b.y-w.a.y)/L;
   const ends=[];
   for(const s of [-1,1]){
    const end=s>0?'b':'a',p=w[end],at=d=>({x:p.x+d*ux*s,y:p.y+d*uy*s});
    const spans=[];
    for(const wall of result.walls){
     if(wall===w||dist(wall.a,wall.b)<2050)continue;
     const r=relative(wall,w);
     if(Math.abs(r.hi-r.lo)>dist(wall.a,wall.b)*.045)continue;
     for(const q of [wall.a,wall.b]){
      const x=q.x-p.x,y=q.y-p.y,d=(x*ux+y*uy)*s;
      if(Math.abs(x*uy-y*ux)<310&&d>1400&&d<3950)spans.push(d);
     }
    }
    const d=Math.max(0,...spans);
    if(!d||spans.some(t=>d-t>340))continue;
    const M=Math.floor(d/mm);
    let start=-1,best,unmarked=0;
    for(let i=0;i<=M;i++){
     const a=at(i*mm);
     let white=0,color=0;
     for(let j=-4;j<=4;j++){
      const x=Math.floor((a.x-uy*j*mm)/mm),y=Math.floor(H-(a.y+ux*j*mm)/sy);
      if(x<clip.x0||x>=clip.x1||y<clip.y0||y>=clip.y1)continue;
      const t=(y*W+x)*stride;if(stride===4&&data[t+3]<175)continue;
      const min=Math.min(data[t],data[t+1],data[t+2]),max=Math.max(data[t],data[t+1],data[t+2]);
      if(min>137&&max-min<68)white++;
      if(max-min>86)color++;
     }
     if(!white&&!color)unmarked++;
     if(white&&i<M){if(start===-1)start=i;}
     else if(start!==-1){
      const width=(i-start)*mm;
      if(start>=1&&i<M&&known.some(o=>Math.abs(o.width-width)<145))best={center:at((i+start-.5)*.5*mm),width};
      start=-1;
     }
    }
    if(!best||unmarked*mm>280||[...result.windows,...result.doors].some(o=>dist(o.center,best.center)<(o.width+best.width)*.6))continue;
    const extension={a:p,b:at(d)};
    if(result.walls.some(h=>{const r=relative(h,extension);return h!==w&&r.parallel&&r.offset<=285&&r.overlap>.24;}))continue;
    if(!result.inside(extension.b))continue;
    ends.push({end,pt:extension.b,item:{key:w.key,...best,kind:'outer'}});
   }
   if(ends.length!==2||Math.abs(ends[0].item.width-ends[1].item.width)>150)continue;
   for(const e of ends){w[e.end]=e.pt;result.windows.push(e.item);}
  }
 }

 function contrast({width:w,height:h,data},box,dark){
  const {x0,y0,x1,y1}=box,stride=data.length/(w*h);
  const out=new Uint8Array(w*h),edgeInk=dark?new Uint8Array(w*h):out,hist=new Uint32Array(4096);
  let mode=0,b=0,sum=0;
  for(let y=y0;y<y1;y+=3)for(let x=x0;x<x1;x+=3){
   const i=(y*w+x)*stride,idx=(data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4);
   if(++hist[idx]>mode){mode=hist[idx];b=i;}
  }
  const luma=i=>(77*data[i]+150*data[i+1]+29*data[i+2])/256;
  const paper=luma(b),cutoff=clamp(paper-43,110,211);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*w+x,j=i*stride;
   if(stride===4&&data[j+3]<160)continue;
   const d=dark?Math.max(Math.abs(data[j]-data[b]),Math.abs(data[j+1]-data[b+1]),Math.abs(data[j+2]-data[b+2])):cutoff-luma(j);
   if(dark&&d>=32)edgeInk[i]=1;
   if(d>=(dark?32:0)&&(!dark||paper>70||luma(j)>paper+8)){out[i]=1;sum++;}
  }
  return {pixels:out,edgeInk,ratio:sum/((x1-x0)*(y1-y0))};
 }
 // Measure paired directions using collinearity of the ink. A perpendicular
 // family votes for the same frame. Subsample deterministically on large sheets.
 function bearings(ink,w,box,skew,dense=false){
  const {x0,y0,x1,y1}=box,xs=[],ys=[];
  let seed=13579,seen=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const j=y*w+x;
   if(!ink[j]||(ink[j+1]&&ink[j-1]&&ink[j+w]&&ink[j-w]))continue;
   const count=seen++;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const i=count<42000?count:Math.floor(seed*(count+1)/4294967296);if(i<42000){xs[i]=x;ys[i]=y;}
  }
  if(xs.length<260)return [];
  const base=w+Math.ceil(ink.length/w)+4,N=base*2,counts=new Uint32Array(N*2);
  function vote(angle){
   const c=Math.cos(angle*DEG),s=Math.sin(angle*DEG);
   counts.fill(0);
   for(let i=0;i<xs.length;i++){
    const x=xs[i],y=ys[i];
    counts[(base+.5+y*c-x*s)|0]++;counts[(N+base+.5+x*c+y*s)|0]++;
   }
   let power=0;
   for(let v=5;v<counts.length-5;v++){
    const a=Math.max(0,2*counts[v]+counts[v-1]+counts[v+1]-counts[v-4]-counts[v+4]-counts[v-5]-counts[v+5]);power+=a*a*a*a;
   }
   return {angle,power};
  }
  const values=Array.from({length:180},(_,i)=>vote(i/2)),m=median(values.map(o=>o.power));
  const frames=[];
  for(const row of values.sort((a,b)=>b.power-a.power)){
   if(frames.some(a=>separation(a,row.angle,90)<6))continue;
   if(row.power<m*1.85&&frames.length)break;
   let best=row;
   for(let i=-4;i<=4;i++)if(i){const t=vote(row.angle+i/10);if(t.power>best.power)best=t;}
   let angle=best.angle;if(angle>=88)angle-=90;
   // On overloaded, screened scans the half-degree sweep can lock onto
   // a local peak from furniture rows. Test the shoulders independently.
   if(dense&&Math.abs(Math.sin(angle*2*DEG))>.375){
    let shoulder=best;
    for(let j=-15;j<=15;j++){
     if(Math.abs(j)<5)continue;
     const next=vote(row.angle+j/10);
     if(next.power>shoulder.power)shoulder=next;
    }
    if(shoulder.power>best.power*1.18&&!frames.some(a=>separation(a,shoulder.angle,90)<6))angle=shoulder.angle;
   }
   frames.push(angle);
   if(frames.length===3)break;
  }
  return frames;
 }
 // Sliding strips measure the support for *each* wall face. Do not expand an
 // isolated thin stroke into two faces. Work in the local (u,n) frame, retaining
 // the transform back to the unmodified source.
 function stripes(frame,ink,w,h,box,mm){
  const {x0,y0,x1,y1}=box;
  let u0=Infinity,u1=-Infinity,n0=Infinity,n1=-Infinity;
  for(const x of [x0,x1])for(const y of [y0,y1]){
   const a=along(frame,{x,y}),b=across(frame,{x,y});
   u0=Math.min(u0,a);u1=Math.max(u1,a);n0=Math.min(n0,b);n1=Math.max(n1,b);
  }
  u0=Math.floor(u0);n0=Math.floor(n0);u1=Math.ceil(u1);n1=Math.ceil(n1);
  const width=u1-u0,height=n1-n0,slice=new Uint8Array(width*height);
  const {c,s}=frame;
  for(let row=0;row<height;row++){
   const first=point(frame,u0,n0+row);
   let x=first.x,y=first.y;
   for(let col=0,j=row*width;col<width;col++,x+=c,y+=s,j++){
    if(x>=x0&&x<x1&&y>=y0&&y<y1){
     const k=(y|0)*w+(x|0);
     slice[j]=ink[k];
     if(!slice[j]&&mm>40&&Math.abs(c*s)>.12){
      const a=((y+c*.39)|0)*w+((x-s*.39)|0),b=((y-c*.39)|0)*w+((x+s*.39)|0);
      slice[j]=ink[a]||ink[b]||0;
     }
    }
   }
  }
  const half=Math.max(6,Math.round(345/mm)),step=Math.max(3,Math.round(half*.62));
  const sums=new Uint16Array(height),tracks=[],faces=[];
  function rowScore(x,n){
   let s=0,i=n*width+x-half;
   for(let k=0;k<half*2;k++)s+=slice[i+k];
   return s;
  }
  function link(arr,active,items,u,tol){
   const next=[];
   for(const it of items){
    let cost=Infinity,pick;
    for(const a of active){
     const move=Math.abs(a.n-it.n);
     if(move>tol||a.hi===u)continue;
     const d=move+Math.abs(a.t-it.t)*.25;
     if(d<cost){cost=d;pick=a;}
    }
    if(!pick){pick={lo:u,hi:u,n:it.n,t:it.t,ns:[],ts:[],weight:0};arr.push(pick);}
    pick.hi=u;pick.ns.push(it.n);pick.ts.push(it.t);pick.weight+=it.weight;
    pick.n+=(it.n-pick.n)/pick.ns.length;pick.t+=(it.t-pick.t)/pick.ts.length;
    next.push(pick);
   }
   return next;
  }
  let active=[],single=[];
  for(let x=half;x<width-half;x+=step){
   const peaks=[];
   let left=-1,weight=0,mid=0;
   for(let n=0;n<=height;n++){
    const v=n<height?rowScore(x,n)/(2*half):0;
    if(n<height)sums[n]=Math.round(v*100);
    if(v>=.51){
     if(left<0)left=n;
     weight+=v;mid+=v*n;
    }else if(left>=0){
     const t=n-left;
     if(t*mm<=505)peaks.push({n:mid/weight+n0,t,weight:weight/t,l:left,r:n-1});
     left=-1;weight=0;mid=0;
    }
   }
   if(peaks.length>500||tracks.length+faces.length>55000)return null;
   const matches=[];
   for(let k=0;k<peaks.length;k++){
    const a=peaks[k],b=peaks[k+1];
    // Dense fills with sufficient width are valid only when long enough
    // to span several windows. Closely spaced screen repetitions are not.
    if(a.t>=3&&a.t*mm>=138&&a.t*mm<=390&&a.weight>.76)
     matches.push({n:a.n,t:a.t,weight:a.weight*.83});
    if(!b)continue;
    const t=b.n-a.n;
    if(t*mm<86||t*mm>425||t<1.85)continue;
    let weak=100;for(let i=a.r+1;i<b.l;i++)weak=Math.min(weak,sums[i]);
    if(weak>47||a.weight+b.weight<1.32)continue;
    let same=0;
    for(const d of [-2,-1,2,3]){
     const z=peaks[k+d];if(z&&Math.abs(z.n-a.n-d*t)<Math.max(1.1,t*.16))same++;
    }
    if(same>=2)continue;
    matches.push({n:(a.n+b.n)*.5,t,weight:(a.weight+b.weight)/2});
   }
   active=link(tracks,active,matches,x+u0,Math.max(.96,70/mm));
   single=link(faces,single,peaks,x+u0,Math.max(.91,39/mm));
  }
  const expand=a=>{
   a.n=median(a.ns);a.t=median(a.ts);a.weight/=a.ns.length;
   a.lo-=half*.8;a.hi+=half*.8;a.length=(a.hi-a.lo)*mm;
   delete a.ns;delete a.ts;
   return a;
  };
  return {frame,mm,slice,width,height,u0,n0,rails:faces.map(expand).filter(o=>o.length>610),pairs:tracks.map(expand).filter(o=>o.length>=620)};
 }


 // Close just the small centre-to-face clearance where two measured walls
 // meet. Do not rotate, shorten or bridge a passage, or infer through a fork.
 function meet(walls,clip,pixel=0){
  return walls.map(w=>{
   const L=dist(w.a,w.b),ux=(w.b.x-w.a.x)/L,uy=(w.b.y-w.a.y)/L;
   const extend=(p,sign)=>{
    const options=[];
    for(const b of walls){
     if(w===b)continue;
     const D=dist(b.a,b.b),vx=(b.b.x-b.a.x)/D,vy=(b.b.y-b.a.y)/D;
     const det=ux*vy-uy*vx;
     if(Math.abs(det)<.56)continue;
     const x=b.a.x-p.x,y=b.a.y-p.y;
     const d=(x*vy-y*vx)/det,t=(x*uy-y*ux)/det;
     const limit=Math.min(220,(b.thickness*.5+45)/Math.abs(det));
     if(d*sign < -35||d*sign>limit||Math.max(-t,t-D)>Math.min(w.thickness*.5+45,180))continue;
     options.push({d,end:Math.min(Math.abs(t),Math.abs(t-D))});
    }
    if(!options.length)return p;
    const values=options.map(o=>o.d);
    if(Math.max(...values)-Math.min(...values)>40){
     // Two wall axes can end within a fraction of one source pixel
     // when a diagonal meets a corner. Prefer only a unique endpoint
     // at the intersection, never a distant crossing behind it.
     const eps=Math.min(18,pixel*.3);
     const same=options.filter(o=>o.d*sign>0&&Math.abs(o.d)<eps&&o.end<eps);
     if(same.length!==1||w.from!==undefined)return p;
     values.splice(0,values.length,same[0].d);
    }
    const d=values.reduce((x,y)=>Math.abs(x)<Math.abs(y)?x:y);
    if(d*sign<=0)return p;
    const pt={x:p.x+ux*d,y:p.y+uy*d};
    return clip&&!clip(pt)?p:pt;
   };
   return {...w,a:extend(w.a,-1),b:extend(w.b,1)};
  });
 }
 // Single-face infill is always opt-in. Subtract all measured wall spans,
 // including their openings. Do not extrude along an existing host twice.
 // A single stroke opposite a run of piers can be the other facade.
 // Its thickness is unknown. Only offer it with the other *optional*
 // one-face candidates. Require the same pen, clear air on one side,
 // two independent end supports and a return across the host direction.
 function facadeReturns(spans,edges,walls,image,box,mm,sy){
  if(!edges.length||!walls.length||walls.length>260||mm>70)return [];
  const {width:W,height:H,data}=image,pitch=data.length/(W*H);
  const probe=(x,y)=>{
   if(x<box.x0||x>=box.x1||y<box.y0||y>=box.y1)return 0;
   const i=(Math.floor(x)+W*Math.floor(y))*pitch,r=data[i],g=data[i+1],b=data[i+2];
   if(pitch===4&&data[i+3]<180||Math.max(r,g,b)-Math.min(r,g,b)>22||r<120)return 0;
   return (r+g+b)/3;
  };
  const tone=g=>{
   const a=g.a,b=g.b,votes=[];
   let sideA=0,sideB=0,run=0,longest=0;
   const L=dist(a,b);
   for(let j=0;j<64;j++){
    const t=(j+.5)/64,x=(a.x+(b.x-a.x)*t)/mm,y=H-(a.y+(b.y-a.y)*t)/sy;
    let pen=0;
    for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++)pen=Math.max(pen,probe(x+i,y+k));
    if(pen){votes.push(pen);run=0;}else longest=Math.max(longest,++run);
    const dx=440*(b.y-a.y)/(L*mm),dy=440*(b.x-a.x)/(L*sy);
    sideA+=!!probe(x+dx,y+dy);sideB+=!!probe(x-dx,y-dy);
   }
   return votes.length>=48&&longest<=8&&Math.min(sideA,sideB)<10?median(votes):0;
  };
  const refs=edges.slice(0,40).map(w=>({w,tone:tone(w)})).filter(t=>t.tone);
  const found=[];
  for(const s of spans.sort((a,b)=>b.length-a.length).slice(0,260)){
   const {a,b,length:L}=s;
   if(found.length>=16)break;
   const parallel=refs.filter(({w})=>{
    const r=relative(s,w);
    return r.parallel&&r.offset>=2450&&r.offset<34000&&r.overlap>.2;
   });
   if(!parallel.length||walls.concat(edges,found).some(w=>{
    const r=relative(s,w);return r.parallel&&r.offset<440&&r.overlap>.14;
   }))continue;
   const pen=tone(s);
   if(!pen||!parallel.some(x=>Math.abs(pen-x.tone)<=20))continue;
   const ends=p=>walls.filter(w=>dist(w.a,w.b)>1450&&Math.min(dist(p,w.a),dist(p,w.b))<Math.min(1280,L*.26));
   const left=ends(a),right=ends(b);
   const turn=w=>Math.abs((b.x-a.x)*(w.b.x-w.a.x)+(b.y-a.y)*(w.b.y-w.a.y))<L*dist(w.a,w.b)*.15;
   if(!left.some(w=>right.some(o=>o!==w&&(turn(w)||turn(o)))))continue;
   // A centreline may stop at the face of its transverse host.
   // Extend only this optional trace, never the measured wall.
   const snap=(p,q)=>{
    const dx=(p.x-q.x)/L,dy=(p.y-q.y)/L,options=[];
    for(const w of ends(p).filter(turn)){
     const x=w.b.x-w.a.x,y=w.b.y-w.a.y,t=dx*y-dy*x;
     const d=((w.a.x-p.x)*y-(w.a.y-p.y)*x)/t;
     const f=((w.a.x-p.x)*dy-(w.a.y-p.y)*dx)/t;
     if(f>=0&&f<=1&&d>0&&d<Math.min(220,w.thickness/2+45))options.push(d);
    }
    return options.length===1?{x:p.x+dx*options[0],y:p.y+dy*options[0]}:p;
   };
   const start=snap(a,b),end=snap(b,a);
   if([start,end].every(p=>p.x>=box.x0*mm&&p.x<=box.x1*mm&&p.y>=(H-box.y1)*sy&&p.y<=(H-box.y0)*sy))
    found.push({a:start,b:end,angle:s.angle,assumed:true});
  }
  return found;
 }


 function uncovered(edge,walls){
  const L=dist(edge.a,edge.b),ux=(edge.b.x-edge.a.x)/L,uy=(edge.b.y-edge.a.y)/L;
  const pointAt=t=>({x:edge.a.x+t*ux,y:edge.a.y+t*uy});
  let runs=[[0,L]];
  for(const wall of walls){
   const q=relative(wall,edge);
   if(!q.parallel||!q.overlap||q.offset>=365)continue;
   const next=[];
   for(const [a,b] of runs){
    if(q.lo>=b||q.hi<=a){next.push([a,b]);continue;}
    if(q.lo>a)next.push([a,q.lo]);
    if(q.hi<b)next.push([q.hi,b]);
   }
   runs=next;
  }
  return runs.filter(([a,b])=>b-a>2600).map(([a,b])=>({a:pointAt(a),b:pointAt(b)}));
 }

 function relative(a,b){
  const L=dist(b.a,b.b),d=dist(a.a,a.b);
  const ux=(b.b.x-b.a.x)/L,uy=(b.b.y-b.a.y)/L;
  const dx=a.b.x-a.a.x,dy=a.b.y-a.a.y;
  const x=a.a.x-b.a.x,y=a.a.y-b.a.y;
  const t=x*ux+y*uy,end=t+dx*ux+dy*uy;
  const lo=Math.min(t,end),hi=Math.max(t,end),m=Math.max(0,Math.min(hi,L)-Math.max(lo,0));
  const offset=Math.abs(-uy*(x+.5*dx)+ux*(y+.5*dy));
  return {offset,overlap:m/Math.min(L,d),cover:m/d,lo,hi,len:L,parallel:Math.abs(dx*uy-dy*ux)<d*.043};
 }
 function componentSize(walls){
  const edges=walls.map(()=>new Set());
  for(let i=0;i<walls.length;i++)for(let j=0;j<i;j++){
   const a=walls[i],b=walls[j];
   let joined=false;
   for(const [s,g] of [[a,b],[b,a]]){
    const l=dist(g.a,g.b),ux=(g.b.x-g.a.x)/l,uy=(g.b.y-g.a.y)/l;
    for(const p of [s.a,s.b]){
     const dx=p.x-g.a.x,dy=p.y-g.a.y,t=dx*ux+dy*uy;
     if(Math.hypot(Math.max(0,-t,t-l),dx*uy-dy*ux)<370)joined=true;
    }
   }
   if(joined){edges[i].add(j);edges[j].add(i);}
  }
  const sizes=[];
  for(let i=0;i<walls.length;i++){
   if(sizes[i])continue;
   const ids=new Set([i]);
   for(const a of ids)for(const j of edges[a])ids.add(j);
   for(const j of ids)sizes[j]=ids.size;
  }
  return sizes;
 }
 // A dense scan often resolves four fine strokes along a single external
 // frame. Recover their common course from the image, not the closest pair
 // of its internal lines. Work in the source pixel frame.
 function outerBands(raw,pixels,w,h,box,mm,hMm){
  const picks=[],inside=(x,y)=>x>=box.x0&&y>=box.y0&&x<box.x1&&y<box.y1;
  if(mm<14||mm>36||Math.abs(mm-hMm)>.01*mm||raw.length>1200)return picks;
  const seeds=raw.filter(q=>dist(q.a,q.b)>4350&&q.thickness<=320&&q.proof>=.52&&Math.abs(Math.sin(2*q.angle*DEG))>.375)
   .sort((x,y)=>dist(y.a,y.b)-dist(x.a,x.b)).slice(0,48);
  for(const q of seeds){
   const x=q.a.x/mm,y=h-q.a.y/hMm,dx=q.b.x/mm-x,dy=h-q.b.y/hMm-y,L=Math.hypot(dx,dy);
   if(L>36000/mm)continue;
   const frame={x,y,c:dx/L,s:dy/L};
   const ink=(u,n)=>{
    const X=x+u*frame.c-n*frame.s,Y=y+u*frame.s+n*frame.c;
    return inside(X,Y)?pixels[Math.floor(Y)*w+Math.floor(X)]:0;
   };
   // Fit four separated ridges in short sections before estimating drift.
   const inner=Math.ceil(335/mm),total=inner*2+1,span=Math.ceil(415/mm),step=Math.max(span,Math.ceil(L/60)),scans=[];
   for(let u=0;u<=L;u+=step){
    const rows=new Float32Array(total),peaks=[];
    for(let j=0;j<total;j++){
     let hits=0;
     for(let k=-span;k<=span;k++)hits+=ink(u+k,j-inner);
     rows[j]=hits/(2*span+1);
    }
    for(let i=1;i<total-1;i++)if(rows[i]>=.53&&rows[i]>rows[i-1]&&rows[i]>=rows[i+1])peaks.push(i);
    let best;
    for(let j=3;j<peaks.length;j++){
     const path=peaks.slice(j-3,j+1),delta=path[3]-path[0],t=delta*mm,mid=(path[3]+path[0])/2-inner;
     if(t<160||t>405||Math.abs(mid)*mm>218)continue;
     let stable=true,contrast=0;
     for(let z=0;z<3;z++){
      const a=path[z],b=path[z+1],d=b-a;
      if(d<2||Math.abs(d-delta/3)>1.4){stable=false;break;}
      const hollow=Math.min(rows[a],rows[b])-Math.min(...rows.subarray(a+1,b));
      contrast+=hollow;
     }
     if(!stable||contrast<.48)continue;
     const weight=contrast+path.reduce((sum,k)=>sum+rows[k],0)-Math.abs(mid)*.02;
     if(!best||best.weight<weight)best={u,n:mid,delta,weight};
    }
    if(best)scans.push(best);
   }
   if(scans.length<4)continue;
   // At most 61 strips per seed. A local outlier cannot tilt a long face.
   const width=median(scans.map(r=>r.delta)),rows=scans.filter(o=>Math.abs(o.delta-width)<=1.5);
   let chosen=[];
   for(let i=0;i<rows.length;i++)for(let j=i+2;j<rows.length;j++){
    const a=rows[i],b=rows[j],slope=(b.n-a.n)/(b.u-a.u);
    if(Math.abs(slope)>.044)continue;
    const good=rows.filter(c=>Math.abs(a.n+slope*(c.u-a.u)-c.n)<1.32);
    if(good.length>chosen.length)chosen=good;
   }
   if(chosen.length<4)continue;
   const u0=chosen.reduce((s,o)=>s+o.u,0)/chosen.length,n0=chosen.reduce((s,o)=>s+o.n,0)/chosen.length;
   const slope=chosen.reduce((s,o)=>s+(o.u-u0)*(o.n-n0),0)/chosen.reduce((s,o)=>s+(o.u-u0)**2,0);
   const mid=u=>n0+slope*(u-u0);
   const T=width/2;
   const pt=u=>point(frame,u,mid(u));
   const test=u=>{
    let count=0;
    for(let j=0;j<4;j++){
     const n=mid(u)+T*(2*j/3-1);
     count+=ink(u,n)||ink(u,n-1)||ink(u,n+1);
    }
    return count;
   };
   const start=Math.round(u0);
   if(test(start)<3)continue;
   function walk(sign){
    let last=start;
    for(let j=start;Math.abs(j-start)*mm<36000;j+=sign){
     if(test(j)>=3)last=j;
     if(Math.abs(last-j)*mm>160)break;
    }
    return last;
   }
   const lo=walk(-1),hi=walk(1);
   const size=Math.round((hi-lo)*mm);
   let votes=0,left=0,right=0;
   for(let j=0;j<160;j++){
    const u=lo+(hi-lo)*(j+.5)/160;
    votes+=test(u)>=3;
    left+=ink(u,mid(u)-T-370/mm)||ink(u,mid(u)-T-810/mm);
    right+=ink(u,mid(u)+T+370/mm)||ink(u,mid(u)+T+810/mm);
   }
   if(size<7800||size>36000||votes<147||Math.min(left,right)>24||left===right||Math.abs(slope)>.043)continue;
   const witnesses=chosen.filter(o=>o.u>=lo&&o.u<=hi);
   if(witnesses.length<6||witnesses.at(-1).u-witnesses[0].u<Math.max(4000/mm,(hi-lo)*.25))continue;
   // Check for at least three regularly spaced clear returns on the same
   // side. This supports the envelope, not an inference of column geometry.
   const side=left>right?-1:1,returns=[];
   for(let u=lo;u<=hi;u++){
    let count=0;const n=mid(u),end=Math.floor(545/mm);
    for(let d=2;d<=end;d++){
     const h=n+side*(T+d);
     if(ink(u,h)||ink(u-1,h)||ink(u+1,h))count++;
    }
    if(count<(end-1)*.77)continue;
    const last=returns.at(-1);
    if(last&&u<=last.b+2)last.b=u;
    else returns.push({a:u,b:u});
   }
   if(returns.length<6||returns.length>76)continue;
   const posts=[];
   for(let j=1;j<returns.length;j++){
    const a=returns[j-1],b=returns[j];
    // An attached symbol can obscure the outside of a jamb. The two
    // edges of its clear throat, not the symbol's extent, are observable.
    const l=a.b,r=b.a,span=r-l;
    if(span*mm<210||span*mm>685)continue;
    let filled=0;
    for(let i=0;i<5;i++)for(let m=0;m<7;m++){
     const u=l+span*(i+1)/6;
     filled+=ink(u,mid(u)+side*(T+(90+60*m)/mm));
    }
    if(filled>13)continue;
    if(Math.max(left,right)<37){
     // When both sides are quiet also require a visible transverse cap.
     let capped=false;
     for(let y=450/mm;y<=1050/mm&&!capped;y++){
      let level=0;
      for(let x=1;x<=9;x++){
       const u=l+span*x/10,n=mid(u)+side*(T+y);
       level+=ink(u,n)||ink(u,n+.75)||ink(u,n-.75);
      }
      capped=level>=8;
     }
     if(!capped)continue;
    }
    posts.push({x:(l+r)/2,span});
   }
   let repeat=0;
   for(let m=1;m<posts.length-1;m++){
    const b=posts[m];
    for(let i=0;i<m;i++){
     const a=posts[i],pitch=b.x-a.x;
     if(pitch*mm<1900||pitch*mm>7450||Math.abs(a.span-b.span)*mm>130)continue;
     for(let j=m+1;j<posts.length;j++){
      const c=posts[j];
      if(Math.abs(c.x-b.x-pitch)<=pitch*.05&&Math.abs(c.span-b.span)*mm<=130&&Math.abs(c.span-a.span)*mm<=130)repeat++;
     }
    }
   }

   if(!repeat)continue;
   if(![lo,hi].every(u=>{const p=pt(u);return inside(p.x,p.y);}))continue;
   const trace=u=>{const p=pt(u);return {x:p.x*mm,y:(h-p.y)*hMm};};
   picks.push({a:trace(lo),b:trace(hi),thickness:Math.round(width*mm),key:'frame-'+q.key,outerProfile:true});
  }
  return picks;
 }

 // Keep the longest independent measurement of a multi-stroke envelope.
 // It can supersede a narrower pair entirely inside the same profile.
 // A host, a finished section or a protruding segment makes the fit ambiguous.
 function addOuterBands(result,kept){
  if(!result.outer?.length)return;
  const ports=new Set([...result.doors,...result.windows].map(t=>t.key));
  const length=w=>dist(w.a,w.b);
  const picks=result.outer.slice().sort((a,b)=>length(b)-length(a));
  for(const w of picks){
   const inner=[];
   let blocked=false;
   for(const t of kept){
    const q=relative(t,w);
    if(!q.parallel||!q.overlap||q.offset>380)continue;
    if(t.outerProfile||ports.has(t.key)||t.from!==undefined||t.projectedPiers>0||t.thickness>=w.thickness*.76||
       q.offset>w.thickness*.62||q.lo< -190||q.hi>q.len+190||q.cover<.89){
     blocked=true;break;
    }
    const across=p=>Math.abs((p.x-w.a.x)*(w.b.y-w.a.y)-(p.y-w.a.y)*(w.b.x-w.a.x))/q.len;
    if(Math.max(across(t.a),across(t.b))>w.thickness*.82){blocked=true;break;}
    inner.push(t);
   }
   if(blocked)continue;
   for(const t of inner)kept.splice(kept.indexOf(t),1);
   kept.push(w);
  }
 }

 // A detached cluster of a few strokes may be a detail or a title block.
 // Do not treat its rulings as hosts. It stays available with other
 // uncertain contours. Multiple comparable footprints remain independent.
 function separateInsets(result,kept,review){
  if(!result.denseReview||kept.length<44||kept.length>=280)return;
  const span=w=>({l:Math.min(w.a.x,w.b.x),r:Math.max(w.a.x,w.b.x),b:Math.min(w.a.y,w.b.y),t:Math.max(w.a.y,w.b.y)});
  const boxes=kept.map(span);
  const size=Math.max(Math.max(...boxes.map(o=>o.r))-Math.min(...boxes.map(o=>o.l)),
                      Math.max(...boxes.map(o=>o.t))-Math.min(...boxes.map(o=>o.b)));
  const separation=Math.max(6500,size*.15);
  const left=new Set(kept.keys()),groups=[];
  while(left.size){
   const seed=left.values().next().value;
   const group=[seed];left.delete(seed);
   for(const i of group){
    const a=boxes[i];
    for(const j of left){
     const b=boxes[j];
     if(Math.hypot(Math.max(a.l-b.r,b.l-a.r,0),Math.max(a.b-b.t,b.b-a.t,0))>separation)continue;
     group.push(j);left.delete(j);
    }
   }
   groups.push(group);
  }
  if(!groups.some(list=>list.length>=kept.length*.9))return;
  const ports=new Set([...result.doors,...result.windows].map(o=>o.key));
  const remove=[];
  for(const list of groups){
   if(list.length>6||list.some(i=>ports.has(kept[i].key)||kept[i].projectedPiers||kept[i].outerProfile))continue;
   const area=list.map(i=>boxes[i]);
   if(Math.max(...area.map(o=>o.r))-Math.min(...area.map(o=>o.l))>size*.25||
      Math.max(...area.map(o=>o.t))-Math.min(...area.map(o=>o.b))>size*.25)continue;
   remove.push(...list);
  }
  for(const i of remove.sort((a,b)=>b-a))review.push(...kept.splice(i,1));
 }

 function combine(result,legacy,mm){
  const doors=result.doors,hasDoor=new Set(doors.map(o=>o.key));
  const long=w=>dist(w.a,w.b);
  const kept=[],review=[];
  const agrees=(a,b)=>{
   const q=relative(a,b);
   return q.parallel&&q.offset<Math.max(160,.52*(a.thickness+b.thickness))&&q.overlap>.38;
  };
  const sizes=componentSize(result.walls);
  const supported=result.walls.map(a=>legacy.some(b=>agrees(a,b)));
  for(const [i,w] of result.walls.entries()){
   const L=long(w);
   const clear=w.support!==undefined?w.support>.19:w.weight>.815;
   const label=w.support!==undefined&&w.support<.1&&w.other>.55;
   const sideColour=w.support!==undefined;
   const weak=sideColour?w.support<.08&&w.other<.25:w.weight<.78&&w.quality<.66;
   const possible=w.projectedPiers>=3&&!label||hasDoor.has(w.key)||sideColour&&clear&&L>1980||
    (!weak||supported[i]&&(!sideColour||w.other>.08||w.support>.04))&&(
    (supported[i]||clear||sizes[i]>3&&L>2300)&&
    (sizes[i]>=3||L>5400&&clear||supported[i]&&L>2400)&&
    (!label||supported[i]||L>=4400&&sizes[i]>5)
   );
   const list=possible?kept:review;
   if(!possible&&L<2150)continue;
   list.push(w);
  }
  corroborate(result,legacy,kept,review);bayReview(kept,legacy,review,result);miter(kept,legacy,result);
  for(const w of legacy){
   if(w.geometry==='arc'||long(w)<675||kept.some(a=>agrees(w,a)))continue;
   if(long(w)<2250&&!result.walls.some(a=>agrees(w,a)))continue;
   if(result.walls.some(g=>{const r=relative(w,g);return r.parallel&&r.cover>.6&&r.offset<365&&dist(g.a,g.b)>long(w)*.65;}))continue;
   review.push(w);
  }
  for(const w of result.held)if(!kept.some(a=>agrees(w,a))&&long(w)>=3450)review.push(w);
  for(const t of flankSpans(result))if(!kept.includes(t))kept.push(t);
  addOuterBands(result,kept);
  separateInsets(result,kept,review);
  const visible=review.filter(w=>!kept.some(a=>agrees(w,a)));
  const walls=meet(kept,result.inside,result.stroke?mm:0);
  return {...result,walls,held:visible};
 }


 // Infer the dominant saturated stroke family from long paired traces.
 // Greyscale sources and small palettes get no colour preference. A hue
 // alone cannot turn a line into a wall.
 function palette(image,walls,mm,hMm){
  const {width:w,height:h,data}=image,bpp=data.length/(w*h);
  const tally=new Float64Array(12);
  for(const a of walls){
   const count=new Float64Array(12),length=dist(a.a,a.b);
   const dx=(a.b.x-a.a.x)/length,dy=(a.b.y-a.a.y)/length;
   const n=Math.max(8,Math.min(90,Math.ceil(length/mm)));
   for(let i=0;i<n;i++){
    const m=length*(i+.5)/n;let seen=0;
    for(let t=-a.thickness/2-mm;t<=a.thickness/2+mm;t+=mm*.8){
     const x=Math.floor((a.a.x+dx*m-dy*t)/mm),y=Math.floor(h-(a.a.y+dy*m+dx*t)/hMm);
     if(x<0||x>=w||y<0||y>=h)continue;
     const j=(y*w+x)*bpp,r=data[j],g=data[j+1],b=data[j+2],c=Math.max(r,g,b),d=c-Math.min(r,g,b);
     if(d<62||d<c*.46)continue;
     const bin=Math.round(2*(c===r?(g-b)/d:c===g?(b-r)/d+2:(r-g)/d+4)+12)%12;
     if(!(seen&(1<<bin))){count[bin]++;seen|=1<<bin;}
    }
   }
   a.tones=Array.from(count,t=>t/n);
   if(length>=2350)for(let i=0;i<12;i++)tally[i]+=a.tones[i]*Math.min(length,9000)*a.quality;
  }
  const top=Math.max(...tally),choice=tally.indexOf(top);
  if(top<23000)return;
  for(const a of walls){
   a.support=a.tones[choice];
   a.other=Math.max(...a.tones)-a.support;
   delete a.tones;
  }
 }


 // A sash has at least two inset glazing lines and matching transverse
 // ends. Continuous facade ink or a lone stroke does not prove a window.
 function sashes(g,band){
  const {mm,rails}=band,pix=sampler(band),out=[];
  if(g.t<6||g.length<1680)return out;
  const interior=rails.filter(r=>r.length>=650&&r.length<=4600&&Math.abs(r.n-g.n)<g.t*.38&&
   r.lo>=g.lo+125/mm&&r.hi<=g.hi-125/mm&&r.weight>.72);
  if(interior.length>50)return out;
  for(const a of interior)for(const b of interior){
   if((b.n-a.n)*mm<48||b.n-a.n<2.25||Math.abs(a.lo-b.lo)*mm>125||Math.abs(a.hi-b.hi)*mm>125)continue;
   const lo=(a.lo+b.lo)*.5,hi=(a.hi+b.hi)*.5,r=hi-lo,mid=(lo+hi)*.5;
   if([...g.doors,...out].some(t=>Math.abs(t.mid-mid)<(r+t.r)*.5+75/mm))continue;
   const jamb=(x,side)=>{
    // Longitudinal windows for rail scoring overhang their actual ends.
    // Find the jamb itself and use its measured coordinate for the width.
    let best=0,pos;
    for(let u=Math.floor(x-365/mm);u<=x+365/mm;u++){
     if((u-x)*side< -136/mm)continue;
     let hits=0,external=0;
     for(let i=0;i<=12;i++){
      hits+=pix(u,g.n+g.t*(i/12-.5));
      external+=pix(u,g.n+g.t*(i/12+.7))+pix(u,g.n-g.t*(i/12+.7));
     }
     if(hits>=10&&external<11){
       const score=hits-external*.34-Math.abs(u-x)*.03;
       if(score>best){best=score;pos=u;}
      }
    }
    return pos;
   };
   const left=jamb(lo,1),right=jamb(hi,-1);
   if(!Number.isFinite(left)||!Number.isFinite(right)||(right-left)*mm<590||right-left<r*.68)continue;
   let clear=0;
   for(let i=1;i<20;i++)if(!pix(lo+r*i/20,(a.n+b.n)*.5))clear++;
   if(clear>=12)out.push({mid:(left+right)/2,r:right-left});
  }
  return out;
 }
 // At a corridor a hatch crossing the threshold invalidates an empty-gap
 // test. Instead require a continuous blade and a narrow quarter-circle
 // which stays darker than both flanks through multiple angular sectors.
 // In a low-resolution colour drawing a door may have a straight,
 // partly open leaf and a visible jamb instead of a quarter circle.
 // Resolve orientation from the leaf, never from a nearby annotation.
 function neutralPanels148(image,box,mm,sy,walls,origin){
  const {width,height,data}=image,bpp=data.length/(width*height);
  if(![3,4].includes(bpp)||mm<31||mm>63||Math.abs(sy/mm-1)>.012||walls.length>260)return [];
  let budget=0;
  const proposals=[];
  const neutral=(i,j)=>{
   if(i<0||j<0||i>=width||j>=height||i<box.x0||j<box.y0||i>=box.x1||j>=box.y1)return -1;
   const k=(j*width+i)*bpp;
   if(bpp===4&&data[k+3]<230)return -1;
   const peak=Math.max(data[k],data[k+1],data[k+2]);
   return peak>=96&&peak-Math.min(data[k],data[k+1],data[k+2])<22?peak:0;
  };
  for(const w of walls){
   if(w.frameOnly||w.geometry==='arc'||w.bulge||w.arc||!w.a||!w.b)continue;
   const L=dist(w.a,w.b),vertical=Math.abs(w.a.x-w.b.x)<Math.abs(w.a.y-w.b.y);
   const tick=vertical?sy:mm,T=w.thickness/(vertical?mm:sy);
   if(L<42*tick||T<1.58||T>3.41)continue;
   const u=p=>vertical?height-(p.y-origin.y)/sy:(p.x-origin.x)/mm;
   const v=p=>vertical?(p.x-origin.x)/mm:height-(p.y-origin.y)/sy;
   const a=u(w.a),b=u(w.b),lo=Math.ceil(Math.min(a,b)),hi=Math.floor(Math.max(a,b));
   if(Math.abs(v(w.a)-v(w.b))>.78||lo<0||hi>(vertical?height:width))continue;
   const center=(v(w.a)+v(w.b))*.5;
   const at=(x,y)=>vertical?neutral(y,x):neutral(x,y);
   const span=Math.round(T);
   // Work in actual pixel columns. Seek the interruption of one face,
   // the intact other face and the additional jamb lines in between.
   for(const side of [-1,1]){
    for(let col=Math.ceil(center-.5-side*span/2-1.29);col<=center-.5-side*span/2+1.29;col++){
     if((budget+=hi-lo)>285000)return [];
     let first=null,prev;
     for(let x=lo;x<hi;x++){
      const val=at(x,col);
      if(val<0){prev=undefined;first=null;continue;}
      if(val===0){if(first===null)first=x;continue;}
      const start=first===null?x:first-1,r=x-start,hue=(prev+val)/2;
      first=null;prev=val;
      if(!hue||r<13||r>30||r*tick<620||r*tick>1280||start<lo+7||x>hi-7)continue;
      const on=(k,d)=>Math.abs(at(start+k,col+side*d)-hue)<24;
      const clear=(k,d)=>at(start+k,col+side*d)===0;
      const count=(a,b,test)=>{
       let n=0;for(let i=a;i<=b;i++)if(test(i))n++;
       return n;
      };
      if([[-7,-2],[r+2,r+7]].some(([a,b])=>
        count(a,b,j=>on(j,0)&&on(j,span)&&clear(j,1))<5))continue;
      if(count(1,r-1,j=>on(j,span)&&on(j,1)&&on(j,span+1))<.85*(r-1))continue;
      // A diagonal must emerge at a single end, on the built-out face.
      // Require a clear flank and no continuation into a hatch, brace or text.
      const options=[];
      for(const sign of [-1,1]){
       const ink=(s,d)=>on(sign>0?s:r-s,d),empty=(s,d)=>clear(sign>0?s:r-s,d);
       const end=Math.round(r/Math.SQRT2),D=span+1;
       if(at(start+(sign>0?end+5:r-end-5),col+side*(end+D+6))<0)continue;
       const bar=(n,offset)=>count(2,n,i=>ink(i,i+offset));
       // Two distinct diagonal edges with a visible channel between
       // them rule out a single leader, filled slash or dimension stroke.
       let split=false;
       for(let i=D-2;i<=D;i++)for(let j=i+2;j<=i+3;j++){
        if(count(4,end,s=>ink(s,s+i)&&ink(s,s+j)&&
           (empty(s,s+i+1)||empty(s,s+j-1)))>=(end-3)*.5)split=true;
       }
       if(!split)continue;
       let best=0;
       for(let d=D-1;d<=D+2;d++){
        if(bar(end,d)<(end-1)*.68)continue;
        const coverage=count(2,end,i=>ink(i,i+d)||ink(i,i+d-1)||ink(i,i+d+1));
        if(coverage<end-2||count(3,end,i=>empty(i,i+d+4))<.83*(end-2)||
           count(6,end,i=>empty(i,i+d-5))<.7*(end-5)||
           count(end+2,end+5,i=>empty(i,i+d)&&empty(i,i+d-1))<3)continue;
        if(count(r-3,r,i=>ink(i,D+1))<2||count(r-4,r-1,i=>empty(i,end+D-1))<3)continue;
        best=Math.max(best,coverage);
       }
       if(best)options.push(sign);
      }
      if(options.length!==1)continue;
      const t=(start+.5+r*.5-a)/(b-a),reverse=Math.sign(b-a);
      const sign=options[0]*reverse,normal=side*reverse*(vertical?1:-1);
      proposals.push({wall:w,t,width:r*tick,sign,side:normal,center:{x:w.a.x+t*(w.b.x-w.a.x),y:w.a.y+t*(w.b.y-w.a.y)}});
     }
    }
   }
  }
  return proposals.filter(d=>!proposals.some(e=>d!==e&&dist(d.center,e.center)<.5*(d.width+e.width)+100));
 }

 // A second, perpendicular door can be the very same diagonal mistaken
 // for a swing off the middle rule of a room-number plate. Retire only
 // that isolated rule. A second port, structural ink or a joint vetoes it.
 function panelFindings148(image,box,mm,sy,labels,raw,walls,doors,windows,origin){
  const found=neutralPanels148(image,box,mm,sy,walls,origin);
  if(!found.length)return [];
  const {width,height,data}=image,bpp=data.length/(width*height);
  const ports=doors.concat(windows);
  const distance=(p,w)=>{
   const x=w.b.x-w.a.x,y=w.b.y-w.a.y;
   const t=clamp(((p.x-w.a.x)*x+(p.y-w.a.y)*y)/(x*x+y*y||1),0,1);
   return Math.hypot(p.x-w.a.x-t*x,p.y-w.a.y-t*y);
  };
  const rule=(d,w)=>{
   const q=raw[walls.indexOf(w)];
   if(!q||q.from!==undefined||w.frameOnly||q.outerProfile||q.projectedPiers||
      !(q.support<.04)||!withinLabel(q,labels,mm,sy,height))return;
   const left=Math.min(q.a.x,q.b.x)/mm,right=Math.max(q.a.x,q.b.x)/mm;
   const y=height-(q.a.y+q.b.y)*.5/sy;
   const tag=labels.find(t=>Math.abs(t.y+t.H*.5-y)<1.6&&
    Math.min(t.x+t.L,right)-Math.max(t.x,left)>.68*(right-left));
   if(!tag||tag.x<=box.x0||tag.x+tag.L>=box.x1)return;
   const lo=Math.floor(y-4),hi=Math.ceil(y+4);
   if(lo<box.y0||hi>=box.y1)return;
   let lines=0;
   for(let j=lo;j<=hi;j++){
    let ink=0;
    for(let x=tag.x+2;x<tag.x+tag.L-2;x++){
     const k=(j*width+x)*bpp;
     if(bpp===4&&data[k+3]<230)return;
     if(Math.max(data[k],data[k+1],data[k+2])>=96)ink++;
    }
    if(ink>(tag.L-4)*.57){
     if(Math.abs(j-y)>2||ink<(tag.L-4)*.9)return;
     lines++;
    }
   }
   if(lines!==1)return;
   const attached=ports.filter(o=>o.wallCandidateId===w.id),echo=attached[0];
   if(attached.length!==1||echo.doorType!=='hingedSingle'||Math.abs(echo.width-d.width)>.2*d.width)return;
   const x=d.wall.b.x-d.wall.a.x,v=d.wall.b.y-d.wall.a.y,L=Math.hypot(x,v);
   if(Math.abs(x)>.02*L)return;
   const endpoint=echo.t<.5?w.a:w.b,dx=endpoint.x-d.center.x,dy=endpoint.y-d.center.y;
   if(Math.min(echo.t,1-echo.t)*dist(w.a,w.b)>echo.width*.5+mm||
      Math.abs(d.sign*(dx*x+dy*v)/L-.5*d.width)>1.6*sy||
      d.side*(x*dy-v*dx)<=0||Math.abs(dx)>4*mm)return;
   if(walls.some(a=>a!==w&&a!==d.wall&&
      Math.min(distance(a.a,w),distance(a.b,w),distance(w.a,a),distance(w.b,a))<3*mm))return;
   return echo;
  };
  const answers=[];
  for(const d of found){
   if(ports.some(o=>o.wallCandidateId===d.wall.id&&
      Math.abs(o.t-d.t)*dist(d.wall.a,d.wall.b)<.5*(d.width+o.width)+mm))continue;
   const near=walls.filter(w=>w!==d.wall&&distance(d.center,w)<d.width*.5+w.thickness*.5+mm);
   if(near.length>1)continue;
   const shadow=near[0],echo=shadow&&rule(d,shadow);
   if(shadow&&!echo)continue;
   if(ports.some(o=>{
    if(o===echo)return false;
    const w=walls.find(a=>a.id===o.wallCandidateId);
    return w&&dist(d.center,{x:w.a.x+(w.b.x-w.a.x)*o.t,y:w.a.y+(w.b.y-w.a.y)*o.t})<.5*(d.width+o.width);
   }))continue;
   answers.push({...d,echo,shadow});
  }
  return answers.filter(q=>!q.echo||!answers.some(t=>t!==q&&t.echo===q.echo));
 }

 // Resolve repeated short rectangular sections independently of the
 // assumed centre of a broad rail. Never complete a missing section
 // from spacing: each outline must supply four sides on this sheet.
 function sectionPens148(image,box,mm,sy){
  const {width:W,height:H,data}=image,stride=data.length/(W*H);
  const {x0,x1,y0,y1}=box;
  if(![3,4].includes(stride)||mm<31||mm>63||Math.abs(sy/mm-1)>.015||W*H>3450000)return [];
  const marks=new Uint8Array(W*H),seeds=[],out=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*W+x,k=i*stride,r=data[k],g=data[k+1],b=data[k+2],hi=Math.max(r,g,b);
   if(stride===4&&data[k+3]<180||hi<172||hi-Math.min(r,g,b)<100)continue;
   const m=+(r>=hi*.7)+2*(g>=hi*.7)+4*(b>=hi*.7);
   if(m===7)continue;
   marks[i]=m;seeds.push(i);
   if(seeds.length>180000)return [];
  }
  const scale=sy/mm;
  for(const k of seeds){
   const color=marks[k];if(!color)continue;
   const group=[k];marks[k]=0;
   for(const i of group){
    const x=i%W,y=(i-x)/W;
    for(let j=-2;j<=2;j++)for(let h=-2;h<=2;h++){
     if(j*j+h*h>5||x+h<x0||x+h>=x1||y+j<y0||y+j>=y1)continue;
     const v=i+j*W+h;
     if(marks[v]===color){marks[v]=0;group.push(v);}
    }
   }
   if(group.length<22||group.length>124)continue;
   const dots=group.map(i=>({x:i%W+.5,y:(H-Math.floor(i/W)-.5)*scale}));
   out.push({color,dots});
   if(out.length>1200)return [];
  }
  return out;
 }
 function columnBox148(dots,f,mm){
  const uv=dots.map(q=>({x:f.c*q.x+f.s*q.y,y:f.c*q.y-f.s*q.x}));
  const edge=(key,s)=>{
   const top=Math.max(...uv.map(q=>s*q[key]));
   return median(uv.filter(q=>s*q[key]>top-1.14).map(q=>q[key]));
  };
  const left=edge('x',-1),right=edge('x',1),bottom=edge('y',-1),top=edge('y',1);
  const a=right-left,b=top-bottom;
  if(Math.min(a,b)<4.8||Math.min(a,b)*mm<245||Math.max(a,b)*mm>1230||
    uv.length<1.38*(a+b)||uv.length>3.7*(a+b))return;
  if(uv.some(q=>q.x>left+1.32&&q.x<right-1.32&&q.y>bottom+1.32&&q.y<top-1.32))return;
  for(const [key,o,e,l,h]of [['x','y',left,bottom,top],['x','y',right,bottom,top],['y','x',bottom,left,right],['y','x',top,left,right]]){
   const hits=uv.filter(q=>Math.abs(q[key]-e)<1.06);
   if(hits.length<(h-l)*.53)return;
   for(let i=l+1;i<h;i++)if(!hits.some(p=>Math.abs(p[o]-i)<1.8))return;
  }
  return {l:left,r:right,b:bottom,t:top,w:a,h:b,u:(left+right)/2,v:(bottom+top)/2};
 }
 function sectionRows148(groups,mm,angles){
  const rows=[];
  for(const deg of angles)for(const offset of [0,90]){
   const angle=(-deg+offset)*DEG;
   const f={x:0,y:0,c:Math.cos(angle),s:Math.sin(angle)};
   const all=groups.flatMap(({color,dots})=>{
    const q=columnBox148(dots,f,mm);
    if(!q||q.w*mm<265||q.h*mm<460||q.h<q.w*1.4||q.h>q.w*3.45)return [];
    return [{...q,color}];
   }).sort((a,b)=>a.u-b.u);
   if(all.length>140)continue;
   const same=(a,b)=>a.color===b.color&&Math.abs(a.v-b.v)<1.55&&Math.abs(a.w-b.w)<1.7&&Math.abs(a.h-b.h)<1.8;
   const used=new Set();
   for(const a of all){
    if(used.has(a))continue;
    const others=all.filter(q=>same(a,q)&&q.u>=a.u);
    for(let j=1;j<others.length-1;j++){
     const skip=others[j].u-a.u;
     if(skip*mm<1700||skip*mm>10000||skip<3*a.w)continue;
     const sequence=[a,others[j]];
     for(const b of others.slice(j+1))if(Math.abs(b.u-sequence.at(-1).u-skip)<1.8)sequence.push(b);
     if(sequence.length<3||sequence.some(q=>used.has(q)))continue;
     sequence.forEach(q=>used.add(q));
     rows.push({f,sequence,skip});
     break;
    }
   }
  }
  return rows;
 }
 function refineSectionRows148(rows,mm,walls,ports,columns,origin,id,inside){
  const world=(f,u,v)=>{
   const p=point(f,u*mm,v*mm);
   return {x:p.x+origin.x,y:p.y+origin.y};
  };
  const gaps=ports.flatMap(o=>{
   const w=walls.find(q=>q.id===o.wallCandidateId);
   if(!w)return [];
   return [{x:w.a.x+(w.b.x-w.a.x)*o.t,y:w.a.y+(w.b.y-w.a.y)*o.t,r:o.width*.5}];
  });
  const matches=rows.map(({f,sequence})=>sequence.map(q=>{
   const points=[[q.l,q.b],[q.r,q.b],[q.r,q.t],[q.l,q.t]].map(([x,y])=>world(f,x,y));
   const center=world(f,q.u,q.v),reach=dist(points[0],center);
   const size=[q.w*mm,q.h*mm],nearWallIds=[];
   for(const w of walls){
    if(!w.a||!w.b||w.geometry==='arc'||w.frameOnly)continue;
    const L=dist(w.a,w.b);
    if(L<800)continue;
    const axis={...w.a,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L};
    if(Math.min(Math.abs(f.c*axis.s-f.s*axis.c),Math.abs(f.c*axis.c+f.s*axis.s))>.04)continue;
    const d=dist(point(axis,clamp(along(axis,center),0,L),0),center);
    if(d<reach+w.thickness*.58)nearWallIds.push(w.id);
   }
   const nearby=columns.filter(z=>dist(z.center,center)<Math.max(z.reach,reach));
   const old=nearby[0];
   const obstructed=gaps.some(g=>dist(g,center)<g.r+size[0]*.4);
   return {points,center,reach,size,nearWallIds,old,obstructed,ambiguous:nearby.length>1};
  }));
  for(const [i,r]of rows.entries()){
   const seq=matches[i];
   const anchors=seq.filter(t=>t.nearWallIds.length||t.old);
   if(!anchors.length)continue;
   const paired=rows.some((s,j)=>i!==j&&Math.abs(s.f.c-r.f.c)+Math.abs(s.f.s-r.f.s)<.001&&
    Math.abs(s.skip-r.skip)<1.8&&Math.abs(s.sequence[0].v-r.sequence[0].v)*mm>2200&&
    s.sequence.filter((b,k)=>matches[j][k].nearWallIds.length&&r.sequence.some(a=>a.color===b.color&&
     Math.abs(a.u-b.u)<1.8&&Math.abs(a.w-b.w)<1.9&&Math.abs(a.h-b.h)<2)).length>=2);
   if(!paired&&anchors.length<3)continue;
   for(const q of seq){
    const {points,center,reach,size,nearWallIds,old}=q;
    if(q.ambiguous||q.obstructed||!q.nearWallIds.length&&!paired||
       !points.every(p=>inside({x:p.x-origin.x,y:p.y-origin.y})))continue;
    if(columns.some(t=>t!==old&&dist(center,t.center)<Math.max(t.reach,reach)))continue;
    if(old){
     if(!old.rectangular||old.wallStep||old.inkRow148||old.accepted||old.concentric||dist(old.center,center)>mm*4.1)continue;
     // Refine only projections belonging to this axis. Retain the old
     // id as a matching key for confirmed or edited Plan geometry.
     if(!old.nearWallIds.some(k=>nearWallIds.includes(k)))continue;
     if(dist(old.center,center)<mm*1.5)continue;
     old.sourceIds=[...old.sourceIds,id('visibleSection',points)];
     Object.assign(old,{points,center,size,reach,nearWallIds,inkRow148:true});
    }else if(columns.length<80){
     columns.push({points,center,reach,size,nearWallIds,circle:false,rectangular:true,projected:true,inkRow148:true,
      layer:'PLAN-COLUMN',repeated:true,accepted:false,weak:!nearWallIds.length,sourceIds:[id('visibleSection',points)]});
    }
   }
  }
 }
 // A strip across a recessed doorway can be a threshold, not a wall.
 // Require a measured post on one jamb, a visible right-angle return
 // on the other and two separately inked leaves meeting at one point.
 // A setback between consecutive measured sections can be hidden by a
 // continuous finish line. Work in the section row's own coordinates.
 // Measure both faces separately and reject an interrupted or solid bay.
 function bayRail148(ink,faces,lo,hi,target,tolerance){
  if(hi-lo<4)return;
  const inside=q=>q.x>=lo&&q.x<=hi;
  const sample=ink.filter(q=>inside(q)&&Math.abs(q.y-target)<tolerance);
  if(sample.length<(hi-lo)*.57)return;
  const peak=median(sample.map(o=>o.y));
  const core=sample.filter(q=>Math.abs(q.y-peak)<1.58);
  if(core.length<(hi-lo)*.55)return;
  const axis=median(core.map(q=>q.y));
  const contact=faces.filter(q=>inside(q)&&Math.abs(q.y-axis)<2.65);
  const halves=[-1,1].map(s=>contact.filter(q=>s*(q.y-axis)>.53));
  if(halves.some(a=>a.length<Math.max(2,(hi-lo)*.24)))return;
  const [a,b]=halves.map(list=>median(list.map(p=>p.y)));
  if(b-a<1.92||b-a>4.6||Math.abs((a+b)*.5-axis)>.86)return;
  const visible=(list,u,r)=>list.some(p=>Math.abs(p.x-u)<r);
  let miss=0,flat=0;
  for(let u=lo+.5;u<hi;u+=1){
   const raw=visible(core,u,2.05);
   flat=raw?0:flat+1;
   if(flat>3)return;
   if(!raw||!halves.every(q=>visible(q,u,2.55)))miss++;
  }
  if(miss>.27*(hi-lo))return;
  return {axis:(a+b)*.5,width:b-a};
 }
 function tracedBay148(pen,rows,walls,ports,origin,inside,extras=[]){
  if(!pen||!rows?.length||rows.length>30||walls.length>240)return [];
  const {mm}=pen;
  const hits=[];
  const local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  const frame=walls.filter(w=>w.geometry==='straight'&&!w.arc&&!w.bulge&&!w.frameOnly&&dist(w.a,w.b)>1300);
  const openings=w=>ports.filter(d=>d.wallCandidateId===w.id);
  for(const row of rows)for(let i=1;i+1<row.sequence.length;i++)for(const turn of [1,-1])for(const side of [1,-1]){
   const [prev,m,next]=[-1,0,1].map(j=>row.sequence[i+j*turn]);
   const l=(prev.u-m.u)*turn,r=(next.u-m.u)*turn;
   if(Math.min(-l,r)<4.6*m.w||Math.abs(next.v-m.v)>1.35||Math.abs(prev.v-m.v)>1.35)continue;
   const pivot=point(row.f,m.u*mm,m.v*mm);
   const f={x:pivot.x+origin.x,y:pivot.y+origin.y,c:row.f.c*turn,s:row.f.s*turn};
   const pos=p=>({x:along(f,p)/mm,y:across(f,p)*side/mm});
   const at=(x,y)=>point(f,x*mm,y*mm*side);
   const ordered=w=>{
    let a=pos(w.a),b=pos(w.b),rev=a.x>b.x;
    if(rev)[a,b]=[b,a];
    return {w,a,b,rev};
   };
   const spans=frame.map(ordered);
   const stems=spans.filter(t=>Math.abs(t.a.y-t.b.y)<.7&&Math.abs(t.a.y+m.h*.5)<3.4&&
    t.a.x>0&&t.a.x<r-next.w&&t.b.x>r+next.w*2&&t.b.x<2.6*r&&!openings(t.w).length);
   if(stems.length!==1)continue;
   const stem=stems[0];
   for(const host of spans){
    const {a,b,w}=host;
    if(a.x<l||a.x>-.42*r||Math.abs(a.y-stem.a.y)>6||b.x<r*.45||b.x>r*1.46)continue;
    const len=dist(w.a,w.b)/mm,c=(b.x-a.x)/len,s=(b.y-a.y)/len;
    if(c<.73||s>-.22)continue;
    const ops=openings(w);
    if(ops.length!==1||ops[0].doorType!=='hingedSingle')continue;
    const door=ops[0];
    const T=p=>c*p.x+s*p.y,N=p=>c*p.y-s*p.x;
    const back=N(a),far=T(b),front=stem.a.y;
    const dt=T(a)+(host.rev?1-door.t:door.t)*len,half=door.width/(2*mm);
    const sides=spans.filter(t=>t!==host&&Math.abs(T(t.a)-T(t.b))<.85&&
     Math.abs(T(t.a)-far)<8&&Math.min(Math.abs(N(t.a)-back),Math.abs(N(t.b)-back))<7&&
     Math.min(Math.abs(t.a.y-front),Math.abs(t.b.y-front))<7);
    if(!sides.length||sides.length>2||sides.some(t=>openings(t.w).length))continue;
    if(sides.length===2&&Math.abs(T(sides[0].a)-T(sides[1].a))>7)continue;
    const field=pen.strip(pivot,f.c,f.s,side,l-3,stem.b.x+1,Math.min(b.y,back)-9,m.h*.5+5,true);
    if(!field)continue;
    for(const [index,pts]of field.hues.entries()){
     if(index===m.color||pts.length<r*2)continue;
     const flip=p=>({x:p.y,y:p.x}),rot=p=>({x:T(p),y:N(p)});
     const [ink,neutral]=[pts,field.faces].map(d=>d.map(q=>({x:q.u,y:q.v})));
     const rear=bayRail148(ink,neutral,m.w*.5+1,r-next.w*.5-1,m.h*.5-1,3.2);
     if(!rear||Math.abs(rear.axis+rear.width*.5-m.h*.5)>1.4)continue;
     const right=bayRail148(ink,neutral,r+next.w*.5+1,Math.min(stem.b.x-5,r*1.8),front,4.3);
     if(!right)continue;
     const frontY=right.axis;
     if(Math.abs(frontY+next.h*.5)>right.width*.5+1.25||Math.abs(frontY-front)>3.1)continue;
     const p=ink.map(rot),q=neutral.map(rot);
     const u=bayRail148(p,q,T(a)+7,dt-half-2,back,5.7),v=bayRail148(p,q,dt+half+2,far-8,back,5.7);
     if(!u||!v||Math.abs(u.axis-v.axis)>.9)continue;
     const n=(u.axis+v.axis)/2;
     if(p.filter(z=>z.x>dt-half+2&&z.x<dt+half-2&&Math.abs(z.y-n)<1.6).length>2)continue;
     const leftX=(frontY*c-n)/s;
     if(leftX<l+prev.w*1.6||leftX>-.45*r||Math.abs(leftX-a.x)>10)continue;
     const left=bayRail148(ink,neutral,l+prev.w/2+1,leftX-1,frontY,2.3);
     if(!left||Math.abs(left.axis-frontY)>1)continue;
     const dest=Math.min(...sides.map(t=>T(t.a)));
     const cross=bayRail148(p.map(flip),q.map(flip),n+2,(frontY-s*dest)/c-2,dest,5.6);
     if(!cross)continue;
     const t=cross.axis,endX=(t-s*frontY)/c;
     if(endX<r+next.w||endX>stem.b.x-next.w||Math.abs(t-dest)>4.2)continue;
     const wallX=-m.w*.5+rear.width*.5;
     const post=bayRail148(ink.map(flip),neutral.map(flip),-m.h*.5-5.4,-m.h*.5-.25,wallX,2.05);
     if(!post||Math.abs(post.axis-wallX)>1.1)continue;
     const px=post.axis,limit=(n+s*px)/c;
     // The leg can meet the wall at different depths. Bound its
     // measured transverse coordinate by the two abutments, then
     // require the two faces to reach along the whole exposed run.
     const bounds=[limit+1.8,-m.h*.5-2.5].map(y=>c*px+s*y);
     const span=Math.abs(bounds[1]-bounds[0]);
     if(span>14)continue;
     const uprights=p.map(flip),edges=q.map(flip);
     const tip=bayRail148(uprights,edges,n+1.8,n+5.8,(bounds[0]+bounds[1])*.5,span*.5+1.8);
     if(!tip)continue;
     const t0=tip.axis,y0=(t0-c*px)/s;
     if(y0>-m.h*.5-2.5||y0<limit+1.8||t0>dt-half-4||t<dt+half+6)continue;
     const normal=c*y0-s*px;
     if(normal<n+5.8||!bayRail148(uprights,edges,n+1.8,normal,t0,1.72)||
      !bayRail148(ink.map(flip),neutral.map(flip),y0,-m.h*.5-.25,px,1.72))continue;
     const sizes=[rear,right,left,cross,u,v,post,tip].map(r=>r.width);
     const bw=median(sizes);
     if(bw*mm<93||bw*mm>240||sizes.some(x=>Math.abs(x-bw)>1.15))continue;
     const thickness=Math.round(bw*mm/5)*5;
     const join=(a,b)=>at(a*c-b*s,a*s+b*c);
     const line=(a,b)=>({a,b,thickness});
     const wall=(obj,start,stop)=>({...obj.w,...(obj.rev?line(stop,start):line(start,stop))});
     const pick=sides[0];
     const top=join(t,n),start=at(leftX,frontY),x0=at(r,frontY);
     const first=wall(host,start,top);
     const base=wall(stem,x0,at(stem.b.x,frontY));
     const sideWall=wall(pick,top,at(endX,frontY));
     const lower=at(r,rear.axis),foot=at(px,rear.axis),elbow=at(px,y0);
     const additions=[line(at(l,frontY),start),line(x0,lower),line(lower,foot),line(foot,elbow),line(elbow,join(t0,n))];
     const assembly=[first,base,sideWall,...additions];
     if(assembly.some(o=>![o.a,o.b].every(z=>inside(local(z)))||dist(o.a,o.b)<Math.max(160,thickness)))continue;
     const adjust=(dt-T({x:leftX,y:frontY}))/(t-T({x:leftX,y:frontY}));
     if(adjust<.15||adjust>.85)continue;
     const owned=[host.w,stem.w,...sides.map(s=>s.w)];
     const block=other=>{
      if(owned.includes(other))return false;
      const a=pos(other.a),b=pos(other.b),margin=1+other.thickness/(mm*2);
      const bh=Math.min(a.y,b.y)<rear.axis+margin&&
        Math.max(N(a),N(b))>n-margin&&Math.min(T(a),T(b))<t+margin;
      return bh&&Math.min(a.x,b.x)<endX+margin&&Math.max(a.x,b.x)>l+prev.w*.5+margin;
     };
     if([...walls,...extras].some(block))continue;
     hits.push({owned,first,base,sideWall,additions,door,adjust:host.rev?1-adjust:adjust});
    }
   }
  }
  return hits.filter(a=>!hits.some(b=>a!==b&&b.owned.some(w=>a.owned.includes(w))));
 }
 function postJamb148({hues},end,mm){
  const matches=[];
  for(const pen of hues){
   const area=pen.filter(q=>q.u>end*.5&&q.u<end+2&&q.v<-1&&q.v>-1300/mm);
   if(area.length<22||area.length>140)continue;
   const edge=(key,s)=>{
    const x=Math.max(...area.map(q=>s*q[key]));
    return median(area.filter(q=>s*q[key]>x-1.45).map(q=>q[key]));
   };
   const l=edge('u',-1),r=edge('u',1),a=edge('v',-1),b=edge('v',1);
   if(Math.abs(r-end)>1.6||l*mm<880||Math.min(r-l,b-a)*mm<260||
      Math.max(r-l,b-a)*mm>1250||b-a<5||r-l<5||b<-5||
      area.some(q=>q.u>l+1.6&&q.u<r-1.6&&q.v>a+1.6&&q.v<b-1.6))continue;
   const rail=(key,x,lo,hi)=>{
    const other=key==='u'?'v':'u';
    const hits=area.filter(q=>Math.abs(q[key]-x)<1.1);
    if(hits.length<(hi-lo)*.45)return false;
    for(let i=lo+1;i<=hi-1;i++)if(!hits.some(q=>Math.abs(q[other]-i)<2.05))return false;
    return true;
   };
   if(rail('u',l,a,b)&&rail('u',r,a,b)&&rail('v',a,l,r)&&rail('v',b,l,r))
    matches.push({pen,l,r,a,b,y:(a+b)*.5});
  }
  return matches.length===1?matches[0]:null;
 }
 function unequalSweeps148(field,post,step,mm){
  const {l:stop,y}=post,hits=[];
  for(const dots of field.hues){
   if(dots===post.pen||dots.length<34||dots.length>210)continue;
   const outer=dots.filter(q=>Math.abs(q.u)<8&&q.v>y-4&&q.v<y+26);
   const jamb=outer.filter(q=>q.v<y+1.15);
   const cap=dots.filter(q=>Math.abs(q.u-stop)<1.5&&q.v>y-4&&q.v<y+1.25);
   if(jamb.length<2||cap.length<2)continue;
   const right=cap.reduce((s,q)=>s+q.u,0)/cap.length;
   if(Math.abs(right-stop)>1.25||Math.abs(Math.min(...cap.map(q=>q.v))-Math.min(...jamb.map(q=>q.v)))>1)continue;
   const left=jamb.reduce((s,q)=>s+q.u,0)/jamb.length,gap=right-left;
   if(gap*mm<940||gap*mm>2140||gap<17||Math.abs(left)>6.5)continue;
   const back=(Math.min(...jamb.map(q=>q.v))+Math.min(...cap.map(q=>q.v)))*.5,face=y+(y-back);
   if((y-back)*mm<40||(y-back)*mm>160)continue;
   const thick=2*(y-back);
   const blade=outer.filter(q=>Math.abs(q.u-left)<1.7);
   const R=Math.max(...blade.map(q=>q.v))-face;
   if(R*mm<615||R*mm>1370||R<11||R<gap*.57||R>gap*.83)continue;
   const fit=solveBow148(dots,left,face,R,true);
   if(!fit||Math.abs(fit.u-left)>1||Math.abs(fit.v-face)>1.2||Math.abs(fit.r-R)>1.35||
      Math.abs(fit.v+fit.r-face-R)>.85)continue;
   const arc=bow148(dots,fit.u,fit.v,fit.r);
   if(arc.miss>2||arc.near>5||arc.loss>11||chamfer148(dots,fit.u,fit.v,fit.r)<.035)continue;
   const joint=fit.u+fit.r,r=right-joint;
   if(r<5||r*mm<245||r*mm>725||r>=fit.r*.8)continue;
   const covers=(list,x,v0,v1,epsilon)=>{
    let gaps=0;
    for(let v=v0;v<v1;v++)if(!list.some(q=>Math.abs(q.u-x)<epsilon&&Math.abs(q.v-v)<1.05))gaps++;
    return gaps<=(v1-v0)*.12;
   };
   if(!covers(dots,fit.u,back,face+R,1.35)||!covers(dots,right,back,face+r,1.6))continue;
   // The shorter radius can be as small as five pixels. Check both
   // tangents and the interior sector without reusing the large arc.
   const apex=(face+fit.v)*.5;
   const small=dots.filter(q=>q.u>joint-.1&&q.u<right-1.95&&q.v>apex+1.35);
   const ring=small.filter(q=>Math.abs(Math.hypot(q.u-right,q.v-apex)-r)<1.15);
   if(ring.length<r*.62||small.length>ring.length+1||
      ![.4,.74,1.1].every(t=>ring.some(q=>Math.hypot(q.u-right+r*Math.cos(t),q.v-apex-r*Math.sin(t))<1.4))||
      !dots.some(q=>Math.hypot(q.u-joint,q.v-apex)<1.3))continue;
   // Separately confirm the return corner. A rectangular door symbol
   // floating in the drawing or interrupted wall ink is insufficient.
   const x=left-thick*.5;
   const returns=field.hues.filter(ink=>ink!==dots&&ink!==post.pen&&ink.length>10&&
    covers(ink,x,y,step-1,1.4)&&covers(ink.map(q=>({u:q.v,v:q.u})),step,-7,x,1.65));
   if(returns.length===1)hits.push({x,y,left,right,gap,thick,ratio:(joint-left)/gap});
  }
  if(hits.length===1)return hits[0];
 }
 function offsetPair148(pen,walls,ports,origin,inside,extra=[]){
  const found=[];
  if(!pen||walls.length>240)return found;
  const {mm}=pen,hosts=new Set(ports.map(q=>q.wallCandidateId));
  const eligible=w=>!hosts.has(w.id)&&!w.frameOnly&&w.geometry==='straight'&&!w.arc&&!w.bulge;
  const frame=walls.filter(eligible);
  for(const strip of frame){
   const L=dist(strip.a,strip.b);
   if(L<1550||L>3850||strip.thickness<115||strip.thickness>380)continue;
   for(const key of ['a','b']){
    const start=strip[key],finish=strip[key==='a'?'b':'a'];
    const f={x:start.x,y:start.y,c:(finish.x-start.x)/L,s:(finish.y-start.y)/L};
    const u=p=>along(f,p)/mm,v=p=>across(f,p)/mm;
    const turns=[],stops=[];
    for(const w of frame){
     if(w===strip||dist(w.a,w.b)<1750)continue;
     for(const [near,far]of [['a','b'],['b','a']]){
      const p=w[near],q=w[far],x=u(p),y=v(p);
      if(Math.abs(v(q)-y)<.7&&x<-1&&x>-900/mm&&u(q)<x&&Math.abs(y)*mm>240&&Math.abs(y)*mm<1160)
       turns.push({w,near,x,y});
      if(Math.abs(u(q)-x)<.7&&Math.abs(x-L/mm)<470/mm&&Math.abs(y)<430/mm&&Math.abs(v(q))>1950/mm)
       stops.push({w,near,x,y,other:v(q)});
     }
    }
    if(turns.length!==1||stops.length!==1)continue;
    const turn=turns[0],stop=stops[0],side=Math.sign(turn.y),step=Math.abs(turn.y);
    if(side*stop.other>=0)continue;
    const field=pen.strip({x:start.x-origin.x,y:start.y-origin.y},f.c,f.s,side,
     turn.x-5,Math.max(L/mm,stop.x)+5,-Math.ceil(1300/mm),Math.max(step+4,Math.ceil(1440/mm)));
    if(!field)continue;
    const post=postJamb148(field,stop.x,mm);
    if(!post||side*stop.y<post.a||side*stop.y-post.y>570/mm)continue;
    const door=unequalSweeps148(field,post,step,mm);
    if(!door)continue;
    const {x,y,left,right,gap,ratio,thick}=door;
    const at=(a,b)=>point(f,a*mm,b*mm*side);
    if(x<turn.x+1||gap>(stop.x-x)*.87||x>turn.x+900/mm)continue;
    const touches=w=>{
     if([strip,turn.w,stop.w].includes(w))return false;
     const margin=w.thickness*.5/mm+1.5;
     const a=u(w.a),b=u(w.b),c=v(w.a)*side,d=v(w.b)*side;
     return Math.max(a,b)>turn.x-margin&&Math.min(a,b)<Math.max(stop.x,L/mm)+margin&&
      Math.max(c,d)>post.a-margin&&Math.min(c,d)<step+margin;
    };
    if(walls.some(touches)||extra.some(touches))continue;
    const shape={a:at(x,y),b:at(stop.x,y),thickness:thick*mm};
    const bend={a:at(x,step),b:shape.a,thickness:shape.thickness};
    const cap=[[post.l,post.a],[post.r,post.a],[post.r,post.b],[post.l,post.b]].map(p=>field.at(...p));
    if(!cap.every(inside)||![shape.a,shape.b,bend.a].every(q=>inside({x:q.x-origin.x,y:q.y-origin.y})))continue;
    const update=(end,p)=>({...end.w,[end.near]:p});
    found.push({strip,turn:turn.w,stop:stop.w,shape,bend,restore:[update(turn,bend.a),update(stop,shape.b)],cap,
     t:((left+right)*.5-x)/(stop.x-x),width:gap*mm,ratio,side});
   }
  }
  const owned=q=>[q.strip,q.turn,q.stop];
  return found.filter(q=>!found.some(r=>r!==q&&owned(r).some(w=>owned(q).includes(w))));
 }
 // A crossed cabin in a measured shaft can cast two false partitions:
 // the leading and trailing sides of the symbol get paired with a wall.
 // Look for the complete symbol AND the actual enclosing faces. Never
 // infer an operational lift or a landing from an X on its own.
 function shaftWalls148(image,box,mm,sy,walls,ports,origin,labels=[]){
  const {width,height,data}=image,bpp=data.length/(width*height);
  if(![3,4].includes(bpp)||mm<31||mm>63||Math.abs(mm/sy-1)>.012||walls.length>260)return [];
  const hosts=new Set(ports.map(o=>o.wallCandidateId)),out=[];
  let effort=0;
  for(const swapped of [false,true]){
   const U=p=>swapped?height-(p.y-origin.y)/sy:(p.x-origin.x)/mm;
   const V=p=>swapped?(p.x-origin.x)/mm:height-(p.y-origin.y)/sy;
   const pt=(u,v)=>({x:origin.x+(swapped?v:u)*mm,y:origin.y+(height-(swapped?u:v))*sy});
   const sx=swapped?sy:mm,sv=swapped?mm:sy;
   const ink=(u,v)=>{
    const i=swapped?v:u,j=swapped?u:v;
    if(i<box.x0||i>=box.x1||j<box.y0||j>=box.y1)return 0;
    const k=(j*width+i)*bpp;
    if(bpp===4&&data[k+3]<220)return 0;
    const r=data[k],g=data[k+1],b=data[k+2],m=Math.max(r,g,b);
    if(m<148||m-Math.min(r,g,b)<85)return 0;
    return +(r>=m*.72)+2*(g>=m*.72)+4*(b>=m*.72);
   };
   const axis=[],uprights=[];
   for(const w of walls){
    if(w.frameOnly||w.geometry==='arc'||w.bulge||w.arc)continue;
    const x=U(w.a),y=V(w.a),u=U(w.b),v=V(w.b);
    if(Math.abs(y-v)<.6&&Math.abs(x-u)>12)axis.push({w,l:Math.min(x,u),r:Math.max(x,u),mid:(x+u)/2,y:(y+v)/2,T:w.thickness/sv,L:Math.abs(x-u)});
    if(Math.abs(x-u)<.7&&Math.abs(y-v)>20)uprights.push({w,x:(x+u)/2,top:Math.min(y,v),bottom:Math.max(y,v)});
   }
   const list=axis.filter(o=>!hosts.has(o.w.id)&&o.T>=4&&o.T<=12&&o.L*sx>=1030&&o.L*sx<=3950);
   const count=(a,b,f)=>{
    let n=0;for(let i=a;i<=b;i++)if(f(i))n++;
    return n;
   };
   const run=(x,y)=>{
    const pen=ink(x,y);
    if(!pen)return;
    let l=x,r=x;
    while(x-l<132&&ink(l-1,y)===pen)l--;
    while(r-x<132&&ink(r+1,y)===pen)r++;
    return {l,r,y,pen,L:r-l+1};
   };
   for(const a of list)for(const b of list){
    const delta=b.y-a.y;
    if(delta<a.L*.67||delta>a.L*1.42||Math.abs(a.l-b.l)>2||Math.abs(a.r-b.r)>2||Math.abs(a.T-b.T)>2)continue;
    if(++effort>160)return [];
    const x=Math.floor((a.mid+b.mid)*.5);
    const face=(o,d)=>{
     // Centre of the window can land halfway between two pixels.
     const estimate=o.y-.5+d*o.T/2;
     const lines=[Math.floor(estimate),Math.floor(estimate)+1].filter(j=>Math.abs(j-estimate)<.86)
       .map(j=>run(x,j)).filter(t=>t&&t.L>.58*o.L);
     if(lines.length===1)return lines[0];
    };
    const top=face(a,-1),bot=face(b,1),c=face(a,1),d=face(b,-1);
    if(!top||!bot||!c||!d||top.pen!==bot.pen||c.pen!==d.pen||c.pen===top.pen||
       Math.abs(c.l-d.l)>1||Math.abs(c.r-d.r)>1||Math.abs(top.l-bot.l)>1||Math.abs(top.r-bot.r)>1||
       top.L<c.L*1.2||top.L>c.L*2.05||c.L<15||c.l<=top.l||c.r>=top.r||
       c.L<.69*a.L||c.L>1.08*a.L||Math.abs(d.y-c.y-c.L)>.24*c.L)continue;
    const cabin=(x,y)=>ink(x,y)===c.pen;
    const wall=(x,y)=>ink(x,y)===top.pen;
    const h=d.y-c.y,mid=Math.round((c.l+c.r)*.5),midY=Math.round((c.y+d.y)*.5);
    const vertical=x=>count(c.y,d.y,i=>cabin(x,i))>=h*.9;
    const cross=(p,q)=>count(2,h-2,i=>{
     const x=Math.round(p+i*(q-p)/h);
     return cabin(x,c.y+i)||cabin(x-1,c.y+i)||cabin(x+1,c.y+i);
    })>=(h-3)*.88;
    if(!vertical(c.l)||!vertical(c.r)||!cross(c.l,c.r)||!cross(c.r,c.l)||
       ![mid-1,mid,mid+1].some(vertical)||![midY-1,midY,midY+1].some(y=>count(c.l,c.r,i=>cabin(i,y))>=c.L*.92))continue;
    const H=bot.y-top.y;
    // Two faces on each side, including one clearly bounded door gap.
    const solid=u=>count(top.y,bot.y,y=>wall(u,y))>=H*.9;
    const split=u=>count(top.y,top.y+Math.floor(.18*H),y=>wall(u,y))>=.15*H&&
       count(bot.y-Math.floor(.18*H),bot.y,y=>wall(u,y))>=.15*H&&
       count(midY-Math.floor(.16*H),midY+Math.floor(.16*H),y=>wall(u,y))<=1;
    if(!(solid(top.l)&&split(top.r)||split(top.l)&&solid(top.r)))continue;
    const mate=(p,direction,check)=>{
     const hits=[];
     for(let n=2;n<=Math.min(10,H*.2);n++){
      const q=p+direction*n;
      if(check(q)&&count(top.y+2,bot.y-2,y=>wall(q,y)&&wall(p,y))>H*.35)hits.push(q);
     }
     if(hits.length===1)return hits[0];
    };
    const l=mate(top.l,-1,solid(top.l)?solid:split),r=mate(top.r,1,solid(top.r)?solid:split);
    if(l==null||r==null)continue;
    const outer=(band,dir)=>{
     const hits=[];
     for(let n=2;n<=Math.min(10,H*.2);n++){
      const y=band.y+dir*n;
      if(count(top.l,top.r,i=>wall(i,y))>=.94*top.L)hits.push(y);
     }
     if(hits.length===1)return hits[0];
    };
    const low=outer(top,-1),high=outer(bot,1);
    if(low==null||high==null)continue;
    const short=(i,j)=>run(x,i).L+run(x,j).L;
    const dir=short(top.y,low)<short(bot.y,high)?-1:1;
    const edge=dir<0?top:bot,far=dir<0?low:high,y=(edge.y+far+1)/2,gap=Math.abs(edge.y-far);
    if([low,high].every(n=>run(x,n).L<top.L+2)||Math.abs(run(x,far).L-top.L)>2)continue;
    const supports=(at,outer)=>uprights.filter(u=>u.top<=y-1&&u.bottom>=y+1&&
      u.top<=top.y+2&&u.bottom>=bot.y-2&&Math.abs(u.x-(at+outer+1)/2)<Math.abs(at-outer)+1);
    const left=supports(top.l,l),right=supports(top.r,r);
    if(left.length!==1||right.length!==1)continue;
    const divide=axis.filter(t=>Math.abs(t.y-y)<1&&Math.abs(t.T-gap)<.85&&
     Math.abs(t.l-left[0].x)<=2*gap+1&&Math.abs(t.r-right[0].x)<=2*gap+1);
    if(divide.length!==1||hosts.has(divide[0].w.id))continue;
    const old=divide[0].w;
    const atHeight=u=>{
     const {a,b}=u.w;
     return U(a)+(divide[0].y-V(a))*(U(b)-U(a))/(V(b)-V(a));
    };
    const pair=[left[0],right[0]].map(j=>pt(atHeight(j),divide[0].y));
    if(U(old.a)>U(old.b))pair.reverse();
    const replacement={...old,a:pair[0],b:pair[1]};
    // Verify a short coloured plate against all four of its own sides.
    // A neighbouring ruled plate is allowed, a real supporting line is not.
    const hold=[a.w,b.w];
    const lowRule=(u,pos,sign=dir)=>{
     const tag=run(u,pos);
     if(!tag||tag.pen===top.pen||tag.pen===c.pen||tag.L<top.L*.4||tag.L>top.L*1.45)return;
     const test=(x,y)=>ink(x,y)===tag.pen;
     for(let n=Math.ceil(.17*tag.L);n<=tag.L*.52;n++){
      const cap=pos+sign*n;
      if(count(tag.l,tag.r,i=>test(i,cap))<.9*tag.L||
         count(1,n-1,i=>test(tag.l,pos+i*sign)&&test(tag.r,pos+i*sign))<.75*(n-1))continue;
      if(count(tag.l+2,tag.r-2,i=>count(2,n-2,j=>{
       const pen=ink(i,pos+j*sign);
       return pen&&pen!==tag.pen;
      })>0)<tag.L*.16)continue;
      return {...tag,cap};
     }
    };
    let tag;
    for(let d=2;d<=gap+2&&!tag;d++)tag=lowRule(x,far+d*dir);
    if(tag){
     const plate=axis.filter(q=>q.w!==old&&q.l<x&&q.r>x&&Math.abs(q.y-(tag.y+far+1)*.5)<1.3&&
      Math.abs(q.T-Math.abs(tag.y-far))<1.4&&!hosts.has(q.w.id));
     if(plate.length===1){
      const q=plate[0],tags=[tag];
      for(const u of [q.l+4,q.r-4].map(Math.round)){
       if(u>=tag.l&&u<=tag.r)continue;
       for(let n=-2;n<=2;n++){
        const adj=lowRule(u,tag.y+n);
        if(adj&&adj.pen===tag.pen){tags.push(adj);break;}
       }
      }
      const supported=count(Math.ceil(q.l),Math.floor(q.r),j=>tags.some(t=>j>=t.l&&j<=t.r));
      if(supported>=.78*q.L)hold.push(q.w);
     }
     // A short jamb paired with one side of a label and of the cabin
     // is not a second structural member. Match both ends independently.
     const side=solid(top.l)?1:-1,inside=side>0?top.r:top.l;
     const glyph=side>0?c.r:c.l;
     if(Math.abs(glyph-(side>0?tag.r:tag.l))<=1){
      for(const u of uprights){
       const end=dir<0?u.bottom:u.top,start=dir<0?u.top:u.bottom;
       if(hosts.has(u.w.id)||u===left[0]||u===right[0]||
          Math.abs(u.x-(inside+glyph+1)*.5)>1.2||Math.abs(u.w.thickness/sx-Math.abs(inside-glyph))>1||
          Math.abs(start-tag.cap)>4||Math.abs(end-(dir<0?c.y:d.y))>h*.43||dir*(end-midY)<0)continue;
       hold.push(u.w);
      }
     }
    }
    // An outer rail and a neighbouring two-row room plate can be
    // reported as a second parallel wall. Verify the actual ink over the
    // full width; a second same-pen rail is a different physical case.
    const rear=dir<0?high:low;
    const echo=axis.filter(t=>!hosts.has(t.w.id)&&
      Math.abs(t.y-.5+dir*t.T/2-rear)<.95&&t.L>.55*top.L&&t.L<1.47*top.L&&
      Math.min(r,t.r)-Math.max(l,t.l)>.63*t.L);
    if(echo.length===1){
     const q=echo[0],u=Math.round(Math.max(l,q.l)+.25*q.L);
     const pos=q.y-.5-dir*q.T/2;
     for(const j of [Math.floor(pos),Math.floor(pos)+1]){
      if(Math.abs(pos-j)>1||count(Math.ceil(q.l),Math.floor(q.r),i=>wall(i,j))>.1*q.L)continue;
      const edgeInk=run(u,j);
      const existing=edgeInk&&!swapped&&labels.find(t=>t.x===edgeInk.l&&t.L===edgeInk.L&&
        Math.abs((dir<0?t.y:t.y+t.H)-j)<=1&&edgeInk.pen!==top.pen&&edgeInk.pen!==c.pen);
      const mark=existing?{...edgeInk,cap:existing.y+existing.H/2}:lowRule(u,j,-dir);
      if(!mark||Math.min(mark.r,q.r)-Math.max(mark.l,q.l)<.51*q.L)continue;
      const tail=2*mark.cap-j;
      if(![tail-1,tail,tail+1].some(h=>count(mark.l,mark.r,i=>ink(i,h)===mark.pen)>.86*mark.L))continue;
      if(!uprights.some(t=>t.x>q.l+3&&t.x<q.r-3&&t.top<q.y&&t.bottom>q.y&&
         t!==left[0]&&t!==right[0]))hold.push(q.w);
      break;
     }
    }
    // Keep any real through-partition, intersecting branch or opening.
    if(ports.some(o=>{
     const side=[left[0],right[0]].find(u=>u.w.id===o.wallCandidateId);
     if(!side)return false;
     const v=V(side.w.a)+(V(side.w.b)-V(side.w.a))*o.t;
     return Math.abs(v-y)<=o.width/(2*sv)+gap;
    }))continue;
    if(uprights.some(u=>!hold.includes(u.w)&&u.x>top.l+1&&u.x<top.r-1&&
      u.bottom>top.y+1&&u.top<bot.y-1))continue;
    out.push({old,replacement,hold});
   }
  }
  return out.filter(o=>!out.some(z=>z!==o&&[z.old,...z.hold].some(w=>w===o.old||o.hold.includes(w))));
 }

 function inkSwings(image,box,mm,sy,walls,ports,origin){
  const list=[];
  if(!(mm>=15&&mm<=39&&Math.abs(mm/sy-1)<=.02)||walls.length>260)return list;
  const {width:W,height:H,data}=image,stride=data.length/(W*H);
  if(![3,4].includes(stride))return list;
  const r0=Math.ceil(720/mm),r1=Math.floor(1120/mm),pad=9,half=r1+Math.ceil(290/mm)+pad;
  const arc=Array.from({length:32},(_,i)=>[Math.cos((6+i*2.52)*DEG),Math.sin((6+i*2.52)*DEG)]);
  const sample=(i,j)=>{
   if(i<box.x0||i>=box.x1||j<box.y0||j>=box.y1)return 0;
   const h=(j*W+i)*stride;
   if(stride===4&&data[h+3]<190)return 0;
   return clamp((208-(data[h]*2+data[h+1]*3+data[h+2])/6)*1.6,0,255);
  };
  let budget=0,work=0;
  host:for(const w of walls){
   if(!w.a||!w.b||!Number.isFinite(w.thickness)||w.geometry&&w.geometry!=='straight'||w.bulge||w.arc||w.thickness<95||w.thickness>435)continue;
   const L=dist(w.a,w.b);
   if(!Number.isFinite(L)||L<1250||L>65000)continue;
   const f={...w.a,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L};
   const n=Math.ceil(L/mm)+2*pad+1;
   if((budget+=n*(2*half+1))>5200000)break;
   const img=new Uint8Array(n*(2*half+1));
   for(let v=-half;v<=half;v++)for(let x=-pad,k=(v+half)*n;x<n-pad;x++,k++){
    const i=Math.floor((f.x-origin.x)/mm+f.c*x-f.s*v);
    const j=Math.floor(H-(f.y-origin.y+(f.s*x+f.c*v)*mm)/sy);
    img[k]=sample(i,j);
   }
   const at=(x,y)=>img[(Math.round(y)+half)*n+Math.round(x)+pad]||0;
   const band=Math.min(half-r1-5,Math.ceil(w.thickness*.6/mm)+1);
   const stencil=[];
   for(let r=r0;r<=r1;r++){
    const a=[];
    for(let j=3;j<32;j+=6){
     const [c,s]=arc[j];
     for(const z of [r,r-1,r+1])a.push(Math.round(c*z),Math.round(s*z)*n);
    }
    stencil[r]=a;
   }
   const existing=ports.filter(d=>d.wallCandidateId===w.id);
   for(const side of [-1,1])for(let x=0;x<=L/mm;x++){
    let strength=0;
    for(let j=3;j<=19;j++)strength+=at(x,side*r0*j/20);
    if(strength<17*124)continue;
    // A tile seam can run past the blade tip. Require stronger blade
    // isolation and curved edge evidence when the extension is dark.
    let thin=0;
    for(let j=4;j<=19;j++){
     const y=side*r0*j/20;
     if(at(x,y)>Math.max(at(x-3,y),at(x+3,y))+55)thin++;
    }
    if(thin<5)continue;
    for(const sign of [-1,1]){
     if((sign>0?L/mm-x:x)<r0)continue;
     let best;
     for(let r=r0;r<=r1&&x+sign*r>=0&&(x+sign*r)*mm<=L;r++){
      const pos=(x+sign*r*.5)*mm;
      if(existing.some(d=>Math.abs(L*d.t-pos)<(d.width+mm*r)/2+40))continue;
      for(let v=-band;v<=band;v++){
       if(++work>1900000)break host;
       if(at(x,v+side*(r-2))<62)continue;
       let misses=0;
       const off=x+pad+n*(v+half),a=stencil[r];
       for(let j=0;j<a.length;j+=6){
        if(img[off+sign*a[j]+side*a[j+1]]<80&&img[off+sign*a[j+2]+side*a[j+3]]<80&&img[off+sign*a[j+4]+side*a[j+5]]<80&&++misses>1)break;
       }
       if(misses>1)continue;
       let blade=0,tail=0,discrete=0;
       for(let i=2;i<=19;i++){
        const y=v+side*r*i/20;
        const z=at(x,y);blade+=+(z>85);discrete+=+(z>Math.max(at(x-3,y),at(x+3,y))+55);
       }
       if(blade<16||discrete<10)continue;
       for(let i=3;i<=8;i++)tail+=+(at(x,v+side*(r+i))>94);
       if(tail>2&&discrete<13)continue;
       let hits=0,contrast=0,narrow=0,total=0;
       for(let j=0;j<arc.length;j++){
        const c=arc[j][0],s=arc[j][1];
        if(j-hits>1||j-narrow>13)break;
        const read=k=>at(x+sign*c*(r+k),v+side*s*(r+k));
        const core=read(0),peak=Math.max(core,read(-.87),read(.87));
        const left=read(-3.3),right=read(3.3);
        if(peak>92)hits++;
        contrast+=peak-(left+right)/2;
        total+=core;
        narrow+=+(peak>Math.max(left,right)+66);
       }
       if(hits<31||contrast<32*148||narrow<19||total<32*165)continue;
       // A grid ruling can masquerade as a leaf. When it crosses the
       // tip, demand a clean arc and reject repeated parallel strokes.
       if(tail>2){
        if(narrow<26)continue;
        let rails=0;
        for(const direction of [-1,1]){
         for(let a=7;a<=Math.min(26,r*.85);a++){
          if(x+a*direction<0||x+a*direction>L/mm)break;
          let continuous=0;
          for(let j=3;j<16;j++)continuous+=+(at(x+a*direction,v+side*r*j/17)>106);
          if(continuous>10){rails++;break;}
         }
        }
        if(rails>1)continue;
       }
       // A drawn sill can be inked, but not a solid host through the
       // entire door. Keep evidence for free space inside its section.
       let clear=0;
       for(let j=2;j<=15;j++){
        const x0=x+sign*r*j/17;
        clear+=+(at(x0,0)<115||at(x0,-1)<115||at(x0,1)<115);
       }
       if(clear<10)continue;
       let clutter=0,back=0;
       for(let j=3;j<16;j++){
        const u=x+sign*r*j/18;
        for(const z of [.24,.4,.52])clutter+=+(at(u,v+side*r*z)>100);
        back+=+(at(x-sign*r*j/18,v+side*Math.sqrt(1-(j/18)**2)*r)>100);
       }
       if(clutter>10||back>8)continue;
       const score=hits+narrow*.55+contrast/255+total/420+blade*.4+discrete*.45-tail*.61-clutter*.43-back*.37;
       if(score<84||best&&best.score>=score)continue;
       const center=point(f,pos,0),pivot=point(f,x*mm,v*mm);
       const apex=point(f,(x+sign*r*Math.SQRT1_2)*mm,(v+side*r*Math.SQRT1_2)*mm);
       best={wall:w,center,apex,pivot,t:pos/L,sign,side,width:r*mm,score};
      }
     }
     if(best)list.push(best);
    }
   }
  }
  const selected=[];
  const exclude=ports.flatMap(o=>{
   const w=walls.find(t=>t.id===o.wallCandidateId);
   return w?[{x:w.a.x+(w.b.x-w.a.x)*o.t,y:w.a.y+(w.b.y-w.a.y)*o.t,r:o.width*.5}]:[];
  });
  for(const d of list.sort((a,b)=>b.score-a.score)){
   if(exclude.some(o=>dist(d.center,o)<o.r+d.width*.5+35))continue;
   if(selected.some(o=>dist(o.apex,d.apex)<270||dist(o.center,d.center)<(o.width+d.width)*.53))continue;
   const w=d.wall,L=dist(w.a,w.b),f={...d.center,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L};
   // A blade against a second wall cannot be distinguished from that
   // wall. Never open through a crossing or break the corner either.
   if(walls.some(g=>{
    if(g===w||!g.a||!g.b)return false;
    const a=across(f,g.a),b=across(f,g.b),u=along(f,g.a),v=along(f,g.b);
    if(Math.abs(a-b)<1||Math.abs(a-b)<Math.abs(u-v)*.55)return false;
    if(Math.min(a,b)>w.thickness*.5||Math.max(a,b)<-w.thickness*.5)return false;
    const atFace=u+(v-u)*clamp(-a/(b-a),0,1);
    if(Math.abs(atFace)<d.width*.43)return true;
    if(Math.max(a*d.side,b*d.side)<=.61*d.width)return false;
    // A perpendicular wall can supply the entire apparent blade. Test
    // both ends of its overlap with the swing in the wall's own section.
    // Ink near a finished face can be a real jamb. Leave a raster margin.
    const slope=(v-u)/(b-a),pivot=d.sign*d.width*.5;
    const near=Math.abs(atFace+pivot),far=Math.abs(u+pivot+(.61*d.width*d.side-a)*slope);
    const core=Number.isFinite(g.thickness)?(g.thickness*.5-2*mm)*Math.hypot(1,slope):0;
    return Math.max(near,far)<Math.max(Math.min(112,d.width*.13),core);
   }))continue;
   // Reject a circular label or the other leaf of a paired opening.
   // A complete opposite arc at either possible hinge is ambiguous.
   const radius=d.width/mm,px=(d.pivot.x-origin.x)/mm,py=H-(d.pivot.y-origin.y)/sy;
   let twin=false;
   for(const shift of [0,2*radius]){
    let matched=0;
    for(const [c,s] of arc){
     for(const z of [radius,radius-1,radius+1,radius-2,radius+2]){
      const u=d.sign*(shift-c*z),v=d.side*s*z;
      if(sample(Math.floor(px+u*f.c-v*f.s),Math.floor(py-(u*f.s+v*f.c)*mm/sy))>98){matched++;break;}
     }
    }
    if(matched>=25)twin=true;
   }
   if(!twin)selected.push(d);
   if(selected.length>=40)break;
  }
  return selected;
 }


 function toCandidates(scan,profile,legacy,hash,canPartition,keepPlateHost){
  const mm=profile.sourceSize.width*profile.scale/profile.rasterSize.width;
  const origin=profile.origin;
  const world=p=>({x:p.x+origin.x,y:p.y+origin.y});
  const id=(type,o)=>'scan-'+hash([profile.sourceHash,profile.page,profile.referenceId,type,o]);
  const witem=(o,i,assumed=false)=>{
   const a=world(o.a),b=world(o.b);
   return {id:'tracedWall'+i,geometry:'straight',a,b,thickness:assumed?150:Math.round(o.thickness/5)*5,confidence:assumed?.32:.61,
    sourceIds:[id('axis143',[o.a,o.b])]};
  };
  const original=legacy.walls;
  const shifted=original.map((o,i)=>({from:i,thickness:o.thickness,...Object.fromEntries(['a','b'].map(k=>[k,{x:o[k].x-origin.x,y:o[k].y-origin.y}]))}));
  const result=scan.axial?{...scan}:combine(scan,shifted,mm);
  if(scan.axial)result.walls=shifted.map((g,i)=>({...g,key:i}));
  if(scan.axial){result.doors=[];result.windows=[];result.held=[];result.edges=[];}
  result.doors=result.doors.map(a=>({...a}));result.windows=result.windows.map(a=>({...a}));
  if(scan.readLeaves){
   for(const o of scan.readLeaves(result.walls)){
    if(![...result.doors,...result.windows].some(d=>dist(d.center,o.center)<(o.width+d.width)*.50+10))
     result.doors.push(o);
   }
  }
  if(scan.scanFrames){
   for(const o of scan.scanFrames(result.walls)){
    if(![...result.windows,...result.doors].some(d=>dist(d.center,o.center)<(o.width+d.width)*.5+30))
     result.windows.push(o);
   }
  }
  result.windows=result.windows.filter(o=>!o.lintel||result.windows.some(a=>o!==a&&a.key===o.key));
  if(!scan.axial&&scan.endBays)scan.endBays(result);
  if(scan.paired)scan.paired(result);
  separateInk(result);
  if(!scan.axial)scan.recessed?.(result);
  scan.cornerLeaves?.(result);
  const byKey=new Map(),walls=result.walls.map((w,i)=>{
   if(w.from!==undefined){byKey.set(w.key,original[w.from]);return original[w.from];}
   const item=witem(w,i);byKey.set(w.key,item);return item;
  });
  const openings=[],windows=[],doors=[];
  for(const door of [...result.doors].sort((a,b)=>b.score-a.score)){
   if(openings.some(q=>(!q.double||door.key===q.key)&&dist(q.center,door.center)<Math.max(q.width,door.width)*.79))continue;
   openings.push(door);
  }
  if(scan.penReview){
   const count=result.walls.length;
   scan.penReview({walls:result.walls,doors:openings,windows:result.windows,stairs:result.stairs,inside:scan.inside});
   for(const w of result.walls.slice(count)){
    const item={...witem(w,walls.length),frameOnly:true};
    byKey.set(w.key,item);walls.push(item);
   }
  }
  for(const o of [...openings,...result.windows]){
   const wall=byKey.get(o.key);if(!wall)continue;
   const L=dist(wall.a,wall.b),center=world(o.center),t=dist(wall.a,center)/L;
   if(Math.min(t,1-t)*L<o.width/2-.01||[...doors,...windows].some(d=>d.wallCandidateId===wall.id&&Math.abs(t-d.t)*L<(d.width+o.width)*.5))continue;
   const common={wallCandidateId:wall.id,t,width:o.width,confidence:.58,sourceIds:[id(o.sign?'leaf143':'sash143',o.sourceStroke148||[o.center,o.width])]};
   if(o.sign)doors.push({...common,id:'leaf143-'+doors.length,doorType:o.double?'hingedDouble':'hingedSingle',hinge:o.sign>0?'start':'end',swing:-o.side*o.sign});
   else windows.push({...common,id:'sash143-'+windows.length});
  }
  if(scan.inkSwings){
   const leaves=scan.inkSwings(walls,doors.concat(windows),origin);
   for(const o of leaves){
    doors.push({wallCandidateId:o.wall.id,t:o.t,width:o.width,confidence:.52,
     sourceIds:[id('leaf148',[o.wall.sourceIds,Math.round(o.t*1e6),o.sign,o.side,Math.round(o.width)])],
     id:'leaf148-'+doors.length,doorType:'hingedSingle',hinge:o.sign>0?'start':'end',swing:o.side*o.sign});
   }
  }
  const stairs=result.stairs.map((s,i)=>{
   const polygon=s.polygon.map(world),a=polygon[0],b=polygon[1],len=dist(a,b),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
   const nx=-uy,ny=ux,U=polygon.map(p=>p.x*ux+p.y*uy),N=polygon.map(p=>p.x*nx+p.y*ny);
   return {id:'treads143-'+i,polygon,axis:{ux,uy,nx,ny},axisBounds:{minU:Math.min(...U),maxU:Math.max(...U),minN:Math.min(...N),maxN:Math.max(...N)},treadCount:s.treadCount,sourceIds:[id('treads143',s.polygon)],confidence:.6};
  });
  const held=result.held.map((w,i)=>w.from!==undefined?original[w.from]:witem(w,i+walls.length));
  const edgeList=result.edges.flatMap(o=>uncovered(o,result.walls));
  if(scan.stroke){
   // Snap only a sub-pixel gap at a transverse *wall face*. A
   // longer topological detour around e.g. a stair is not equivalent.
   for(const e of edgeList)for(const [i,j]of [['a','b'],['b','a']]){
    const p=e[i],q=e[j],L=dist(p,q),dx=(p.x-q.x)/L,dy=(p.y-q.y)/L,points=[];
    for(const w of result.walls){
     const x=w.b.x-w.a.x,y=w.b.y-w.a.y,den=dx*y-dy*x;
     if(Math.abs(den)<.97*dist(w.a,w.b))continue;
     const d=((w.a.x-p.x)*y-(w.a.y-p.y)*x)/den;
     const k=((w.a.x-p.x)*dy-(w.a.y-p.y)*dx)/den;
     if(d<=0||d>Math.min(mm,w.thickness*.5)||k<0||k>1)continue;
     const hit={x:p.x+d*dx,y:p.y+d*dy};
     if(!scan.inside(hit)||[...result.doors,...result.windows].some(o=>o.key===w.key&&dist(o.center,hit)<o.width/2+10))continue;
     points.push(hit);
    }
    if(points.length===1)e[i]=points[0];
   }
  }
  const posts=edgeList.map((w,i)=>witem(w,i+walls.length+held.length,true));
  // A repeated projection on dashed or annotation-colour ink is
  // evidence for a possible section, not for a continuous wall.
  const unhosted=held.filter((_,i)=>result.held[i].projectedPiers>=3&&result.held[i].support<.1&&result.held[i].other>.55);
  if(!scan.axial&&scan.panels){
   const candidates=scan.panels(result.walls,walls,doors,windows,origin);
   for(const [index,o] of candidates.entries()){
    if(o.echo){
     doors.splice(doors.indexOf(o.echo),1);
     held.push(...walls.splice(walls.indexOf(o.shadow),1));
     // An earlier accepted rule and its opening can still exist on
     // the active drawing. Never add a second door over a saved one.
     if(keepPlateHost?.(o.shadow))continue;
    }
    doors.push({wallCandidateId:o.wall.id,t:o.t,width:o.width,confidence:.52,
     sourceIds:[id('panel148',[o.wall.sourceIds,Math.round(o.t*1e6),o.sign,o.side,Math.round(o.width)])],
     id:'panel148-'+index,doorType:'hingedSingle',hinge:o.sign>0?'start':'end',swing:o.side*o.sign});
   }
  }
  if(!scan.axial&&scan.shafts){
   for(const group of scan.shafts(walls,doors.concat(windows),origin)){
    if(!canPartition?.([group.replacement]))continue;
    walls[walls.indexOf(group.old)]=group.replacement;
    for(const w of group.hold)held.push(...walls.splice(walls.indexOf(w),1));
   }
  }
  // Preserve the wall and its original source id in the optional review
  // list. Protect final leaf/vent hosts, including late image-only arcs.
  if(!scan.axial&&scan.tagReview&&walls.length<280){
   const ports=[...doors,...windows],hosts=new Set(ports.map(o=>o.wallCandidateId));
   const {tags,shadows}=scan.tagReview(result.walls,openings,result.windows,origin);
   const active=walls.filter((item,i)=>hosts.has(item.id)||!tags.has(result.walls[i].key));
   const contacts=pierContacts(scan,active,ports,origin);
   const locked=new Set(contacts.flatMap(o=>[o.w.id,o.t.w.id]));
   if(contacts.length)result.sections=[...(result.sections||[])];
   for(const {w,name,pt,cap,xy} of contacts){
    // Keep the measured stroke id when only the axis tip is extended.
    w[name]=pt;
    if(!cap.outline)continue;
    const [l,r,u,d]=cap.outline,section=[xy(l,u),xy(r,u),xy(r,d),xy(l,d)];
    if(section.every(scan.inside))result.sections.push(section);
   }
   const shadow=shadows(active,contacts);
   const picks=walls.filter((item,i)=>!hosts.has(item.id)&&!locked.has(item.id)&&(
    tags.has(result.walls[i].key)||shadow.has(item.id)&&!result.walls[i].projectedPiers&&!result.walls[i].outerProfile));
   if(picks.length&&picks.length<walls.length){
    for(const item of picks)walls.splice(walls.indexOf(item),1);
    held.push(...picks);
   }
   // Replace only the two intersecting candidates, leaving the picture,
   // stroke IDs, other openings and the original Plan untouched.
   for(const q of measureCornerBays(scan,walls,doors,windows,origin)){
    walls[walls.indexOf(q.w)]=q.partition;
    walls[walls.indexOf(q.other)]=q.back;
    if(q.trimmed)walls[walls.indexOf(q.roof)]=q.trimmed;
    doors[doors.indexOf(q.door)]=q.adjusted;
    if(q.echo)doors.splice(doors.indexOf(q.echo),1);
    held.push(...walls.splice(walls.indexOf(q.shadow),1));
    result.sections=[...(result.sections||[]),q.cap.map(p=>({x:p.x-origin.x,y:p.y-origin.y}))];
   }
   settleTileEnds148(scan,walls,doors,windows,origin,held);
   // The three returns and the corrected stem are a single finding.
   // A partial insertion could cut an already confirmed room.
   for(const patch of measureRecess148(scan,walls,doors.concat(windows),origin,posts)){
    const i=walls.indexOf(patch.w);
    const next={...patch.w,...patch.room};
    const local=q=>({x:q.x-origin.x,y:q.y-origin.y});
    const additions=patch.add.map((r,j)=>witem({a:local(r.a),b:local(r.b),thickness:r.thickness},'R'+(walls.length+j)));
    if(!canPartition?.([next,...additions]))continue;
    walls[i]=next;
    walls.push(...additions);
   }
  }
  const retainedJambSources=[],setbacks=[];
  const sectionRows=!scan.axial&&scan.sectionRows?scan.sectionRows():[];
  if(!scan.axial&&scan.offsetPair){
   const pairs=scan.offsetPair(walls,doors.concat(windows),origin,posts);
   const bays=pairs.length?scan.bays?.(sectionRows,walls,doors.concat(windows),origin,posts)||[]:[];
   for(const [n,q]of pairs.entries()){
    // Do not build a second host beside a previously reviewed threshold.
    if(keepPlateHost?.(q.strip))continue;
    const local=({x,y})=>({x:x-origin.x,y:y-origin.y});
    const item=(w,k)=>witem({a:local(w.a),b:local(w.b),thickness:w.thickness},k+n);
    const host=item(q.shape,'J'),bend=item(q.bend,'B');
    let fraction=q.t;
    const family=[host,bend,...q.restore];
    let corrected=false;
    const bay=bays.find(c=>c.owned[1]===q.stop&&c.owned.every(w=>w===q.stop||!pairs.some(p=>[p.strip,p.turn,p.stop].includes(w))));
    if(bay){
     // Pin the far end to the measured jamb. Slide only the abutment
     // along the jamb, leaving both pivots and leaf widths unchanged.
     const key=dist(q.restore[1].a,host.b)<1?'a':'b';
     const end=bay.base[key],distance=dist(host.a,host.b);
     const tangent={x:host.a.x,y:host.a.y,c:(host.b.x-host.a.x)/distance,s:(host.b.y-host.a.y)/distance};
     const span=along(tangent,end),contact=point(tangent,span,0);
     const additions=bay.additions.map((t,i)=>item(t,'A'+i+'-'));
     const tail={...bay.base,[key]:contact};
     const revised={...host,b:contact};
     const edit=[revised,bend,q.restore[0],tail,bay.first,bay.sideWall,...additions];
     const stable=Math.abs(span-distance)<mm*3.2&&span>q.t*distance+q.width*.5+10&&
      scan.inside(local(contact))&&canPartition?.(edit,"setback");
     if(stable){
      fraction=q.t*distance/span;
      corrected=true;
      // A previously accepted, uncorrected door can be pinned in
      // the review. Its entire wall group must then stay together.
      if(!additions.some(w=>keepPlateHost?.(w)))setbacks.push({
       additions,prior:[{...host},q.restore[1],bay.owned[0],bay.owned[2]],before:[q.t,bay.door.t]
      });
      Object.assign(host,revised);
      q.restore[1]=tail;
      walls[walls.indexOf(bay.owned[0])]=bay.first;
      walls[walls.indexOf(bay.owned[2])]=bay.sideWall;
      for(const shadow of bay.owned.slice(3))walls.splice(walls.indexOf(shadow),1);
      walls.push(...additions);
      doors[doors.indexOf(bay.door)]={...bay.door,t:bay.adjust};
     }else if(additions.some(w=>keepPlateHost?.(w))){
      // A saved set may include a manual correction. Do not tear down
      // its room, or replace its new perimeter with the old finish line.
      for(const w of [...bay.owned,q.strip,q.turn])walls.splice(walls.indexOf(w),1);
      doors.splice(doors.indexOf(bay.door),1);
      retainedJambSources.push(...edit.concat(bay.owned).flatMap(w=>w.sourceIds));
      continue;
     }
    }
    if(!corrected&&!canPartition?.(family,true)){
     // A reviewed jamb or return may have been moved or detached. Do
     // not reintroduce the raw threshold or remove the old assembly.
     if(keepPlateHost?.(host)||keepPlateHost?.(bend)){
      walls.splice(walls.indexOf(q.strip),1);
      retainedJambSources.push(...family.flatMap(w=>w.sourceIds));
     }
     continue;
    }
    walls[walls.indexOf(q.strip)]=host;
    walls[walls.indexOf(q.turn)]=q.restore[0];
    walls[walls.indexOf(q.stop)]=q.restore[1];
    walls.push(bend);
    result.sections=[...(result.sections||[]),q.cap];
    doors.push({id:'unequal148-'+n,wallCandidateId:host.id,t:fraction,width:q.width,
     doorType:'hingedDouble',hinge:'start',swing:q.side,firstLeafRatio:q.ratio,confidence:.55,
     sourceIds:[id('unequal148',[host.sourceIds,q.t,q.width,q.ratio,q.side])]});
   }
  }
  if(!scan.axial&&scan.crossings){
   const deferred=scan.crossings(walls,doors,windows,origin);
   for(const w of deferred)held.push(...walls.splice(walls.indexOf(w),1));
  }
  const columns=measuredSections(result,origin,id,walls.concat(posts,unhosted));
  if(unhosted.length)for(const c of columns){
   c.nearWallIds=c.nearWallIds.filter(k=>!unhosted.some(a=>a.id===k));
   if(!c.nearWallIds.length)c.weak=true;
  }
  if(!scan.axial&&scan.elbows&&sectionRows.length){
   const preview=columns.map(c=>({...c}));
   refineSectionRows148(sectionRows,mm,walls.concat(posts),doors.concat(windows),preview,origin,id,scan.inside);
   const added=scan.elbows(walls,doors,windows,posts,preview,origin,id,canPartition,keepPlateHost,retainedJambSources);
   if(added)columns.push(...added);
  }
  if(scan.axial&&scan.pixel){
   const splits=aisleDivisions148(scan,walls,doors,windows,columns,origin,id,canPartition,keepPlateHost,retainedJambSources);
   for(const split of splits){
    const index=walls.indexOf(split.w);
    if(index>=0)walls.splice(index,1,...split.parts);
   }
  }
  const links=returnLinks(scan,walls.concat(posts),doors.concat(windows),origin,id);
  alignFacades(posts,walls,links,doors.concat(windows),scan,origin);
  scan.jointReview?.(posts,walls,doors.concat(windows),columns,origin,id);
  if(!scan.axial&&scan.sectionRows){
   refineSectionRows148(sectionRows,mm,walls.concat(posts),doors.concat(windows),columns,origin,id,scan.inside);
  }
  return {walls,doors,windows,stairs,held,posts,columns,links,retainedJambSources,setbacks};
 }


 // A facade and its offset continuation can end on different faces of
 // one section. Do not snap them together. Require a transverse support
 // and four measurable sides on this floor before offering the section.
 function revealJoints(pen,posts,walls,ports,columns,origin,id,inside){
  if(!pen||!posts.length||posts.length>80||walls.length>220)return;
  const {mm}=pen,local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  const world=p=>({x:p.x+origin.x,y:p.y+origin.y});
  const axes=walls.filter(w=>w.a&&w.b&&!w.arc&&!w.bulge&&w.geometry!=='arc'&&!w.frameOnly&&dist(w.a,w.b)>1800);
  const near=axes.concat(posts),apertures=[];
  for(const port of ports){
   const w=near.find(q=>q.id===port.wallCandidateId);
   if(!w)continue;
   apertures.push({x:w.a.x+port.t*(w.b.x-w.a.x),y:w.a.y+port.t*(w.b.y-w.a.y),radius:port.width/2});
  }
  const peaks=(dots,key,min)=>{
   const order=dots.slice().sort((a,b)=>a[key]-b[key]);
   const values=order.map(p=>p[key]),out=[],other=key==='u'?'v':'u';
   for(let j=0;j<values.length;j++){
    let h=j;
    while(h<values.length&&values[h]-values[j]<1.15)h++;
    if(h-j<min)continue;
    // A pair of opposite uprights can each contribute two votes
    // even when no rail crosses them. Require adjacent transverse ink.
    const samples=order.slice(j,h).map(p=>p[other]).sort((a,b)=>a-b);
    let start=0,continuous=false;
    for(let k=1;k<samples.length;k++){
     if(samples[k]-samples[k-1]>1.55)start=k;
     if(samples[k]-samples[start]>=2.7){continuous=true;break;}
    }
    if(!continuous)continue;
    const center=median(values.slice(j,h)),last=out.at(-1);
    if(last&&center-last.at<1.55){
     if(last.n<h-j){last.at=center;last.n=h-j;}
    }else out.push({at:center,n:h-j});
   }
   return out.map(p=>p.at);
  };
  for(const post of posts)for(const [a,b]of [[post.a,post.b],[post.b,post.a]]){
   const length=dist(a,b);
   if(length<2450||columns.length>=80)continue;
   const frame={...b,c:(b.x-a.x)/length,s:(b.y-a.y)/length};
   const arms=[],cross=[];
   for(const wall of axes){
    const [p,q]=[wall.a,wall.b].sort((s,t)=>along(frame,s)-along(frame,t));
    const i=along(frame,p),j=along(frame,q),l=across(frame,p),h=across(frame,q);
    if(Math.abs(i)<mm&&Math.abs(l-h)<(j-i)*.012&&Math.abs(l)>Math.max(145,2.5*mm)&&Math.abs(l)<550)arms.push({wall,l});
    if(Math.max(Math.abs(i),Math.abs(j))<mm&&Math.min(l,h)<-100&&Math.max(l,h)>100)cross.push({wall,l,h});
   }
   if(arms.length!==1||cross.length!==1)continue;
   const arm=arms[0],support=cross[0],sign=Math.sign(arm.l),d=Math.abs(arm.l)/mm;
   if(Math.max(sign*support.l,sign*support.h)<Math.abs(arm.l)+140)continue;
   const win=pen.strip(local(b),frame.c,frame.s,sign,-680/mm,1280/mm,-1160/mm,1390/mm);
   if(!win)continue;
   const candidates=[];
   for(const dots of win.hues){
    if(dots.length<26||dots.length>345)continue;
    const U=peaks(dots,'u',6),V=peaks(dots,'v',4);
    if(U.length>8||V.length>10)continue;
    const bit=(u,v)=>dots.some(p=>Math.hypot(u-p.u,v-p.v)<.99);
    const edge=(x,y,dx,dy)=>{
     const n=Math.ceil(Math.hypot(dx,dy));
     let covered=0;
     for(let i=0;i<=n;i++)covered+=+bit(x+dx*i/n,y+dy*i/n);
     return covered/(n+1);
    };
    for(const left of U)for(const right of U){
     const span=right-left;
     if(left>-.65||right<.65||span*mm<270||span*mm>665)continue;
     const rails=V.filter(v=>Math.abs(v-d)<Math.max(2.9,arm.wall.thickness/mm*.7)&&edge(right,v,9,0)>.76);
     if(rails.length!==2||Math.abs((rails[0]+rails[1])/2-d)>1.15||
      Math.abs((rails[1]-rails[0])*mm-arm.wall.thickness)>1.85*mm||rails[1]-rails[0]<1.8)continue;
     for(const lo of V)for(const hi of V){
      const height=hi-lo;
      if(lo>-1.4||hi<rails[1]+2||height*mm<340||height*mm>1210||height/span>3.2)continue;
      if(![left,right].every(x=>bit(x,lo)&&bit(x,hi)))continue;
      // A partition inside a larger outline is not its outer face.
      // A cap extending past the proposed edge makes this ambiguous.
      if([lo,hi].some(y=>bit(left-2,y)&&bit(left-3,y)||bit(right+2,y)&&bit(right+3,y)))continue;
      if(edge(left,lo,span,0)<.85||edge(left,hi,span,0)<.85||edge(left,lo,0,height)<.87)continue;
      if(edge(right,lo,0,rails[0]-lo)<.80||edge(right,hi,0,rails[1]-hi)<.80)continue;
      if(dots.some(p=>p.u>left+1.2&&p.u<right-1.2&&p.v>lo+1.2&&p.v<hi-1.2))continue;
      const pts=[[left,lo],[right,lo],[right,hi],[left,hi]].map(([u,v])=>win.at(u,v));
      if(!pts.every(inside))continue;
      const center=world(win.at((left+right)/2,(lo+hi)/2)),points=pts.map(world),reach=dist(center,points[0]);
      if(apertures.some(p=>dist(p,center)<=reach+p.radius+60)||columns.some(c=>dist(c.center,center)<=reach+c.reach))continue;
      candidates.push({center,points,nearWallIds:[post.id,arm.wall.id,support.wall.id],size:[span*mm,height*mm],reach,
       circle:false,rectangular:true,projected:true,wallStep:true,layer:'PLAN-COLUMN',accepted:false,sourceIds:[id('visibleSection',points)]});
     }
    }
   }
   if(candidates.length===1)columns.push(candidates[0]);
  }
 }

 // An edge drawn with one stroke and repeated U-shaped post returns is
 // evidence of a boundary, not of wall thickness or glazing material.
 // Only dimension the visible projection. A repeating pitch without
 // closed returns, cap and a quiet exterior is not a column section.
 function pierRun(posts,mm){
  const valid=new Set();
  for(let j=2;j<posts.length;j++){
   const a=posts[j-2],b=posts[j-1],c=posts[j],d=b.x-a.x;
   if(d*mm<1760||d*mm>8600||Math.abs(c.x-b.x-d)>Math.max(2.5,d*.055))continue;
   if([a,c].some(p=>Math.abs(p.depth-b.depth)*mm>125||Math.abs(p.span-b.span)*mm>138))continue;
   for(const t of [a,b,c])valid.add(t);
  }
  return [...valid].filter(t=>t.span*mm>=270&&t.depth*mm>=320&&t.depth/t.span<=3.1);
 }
 function pierShapes(frame,n,side,posts,mm,inside){
  const row=pierRun(posts,mm);
  if(row.length<3)return [];
  const width=median(row.map(p=>p.span)),depth=median(row.map(p=>p.depth));
  return row.flatMap(p=>{
   if(Math.abs(p.span-width)*mm>130||Math.abs(p.depth-depth)*mm>130)return [];
   const l=p.x-p.span/2,r=p.x+p.span/2,h=n+side*p.depth;
   const points=[[l,n],[r,n],[r,h],[l,h]].map(([u,v])=>point(frame,u,v));
   return points.every(inside)?[points]:[];
  });
 }
 function facadePiers(g,band,inside){
  const {frame,mm}=band,L=g.hi-g.lo;
  if(L*mm<6500||g.proof<.73||g.quality<.63||g.ink<.78||g.t*mm>430||mm>62)return [];
  const pix=sampler(band);
  for(const side of [-1,1]){
   let quiet=0;
   for(let j=0;j<96;j++){
    const u=g.lo+L*(j+.5)/96;
    if(![340,590,880].some(h=>pix(u,g.n-side*(g.t/2+h/mm))))quiet++;
   }
   if(quiet<69)continue;
   const n=g.n+side*g.t/2,rails=[],posts=[];
   const end=Math.floor(1050/mm),begin=Math.ceil(95/mm);
   for(let i=Math.round(g.lo);i<=g.hi;i++){
    let hits=0,len=0;
    for(let y=begin;y<=end;y++){
     if(pix(i,n+y*side)||pix(i-1,n+y*side)||pix(i+1,n+y*side))hits++;
     if(hits>=(y-begin+1)*.83)len=y;
     if(y-len>begin+3)break;
    }
    if(len*mm<325)continue;
    const last=rails.at(-1);
    if(last&&i-last.b<=1){last.b=i;last.len=Math.max(last.len,len);}
    else rails.push({a:i,b:i,len});
   }
   for(let j=1;j<rails.length;j++){
    const A=rails[j-1],B=rails[j],x=(A.a+A.b)/2,y=(B.a+B.b)/2,span=y-x;
    if(span*mm<270||span*mm>800||Math.max(A.b-A.a,B.b-B.a)*mm>285)continue;
    let cap=0;
    for(let h=Math.ceil(320/mm);h<=Math.min(A.len,B.len);h++){
     let hits=0;
     for(let t=2;t<=8;t++)hits+=pix(x+span*t/10,n+side*h);
     if(hits>=6)cap=h;
    }
    if(!cap)continue;
    let empty=0;
    for(let a=3;a<=7;a++)for(let b=3;b<=7;b++)empty+=!pix(x+span*a/10,n+side*cap*b/10);
    if(empty>=20)posts.push({x:(x+y)/2,span,depth:cap});
   }
   const sections=pierShapes(frame,n,side,posts,mm,inside);
   if(sections.length>=3)return sections;
  }
  return [];
 }
 function measuredSections(scan,origin,id,near){
  const sections=[];
  for(const pts of scan.sections||[]){
   const points=pts.map(t=>({x:t.x+origin.x,y:t.y+origin.y}));
   const center={x:(points[0].x+points[2].x)*.5,y:(points[0].y+points[2].y)*.5};
   const size=[dist(points[0],points[1]),dist(points[1],points[2])],reach=dist(center,points[0]);
   const nearWallIds=[];
   for(const wall of near){
    const L=dist(wall.a,wall.b);
    if(L<size[0])continue;
    const dx=(wall.b.x-wall.a.x)/L,dy=(wall.b.y-wall.a.y)/L;
    const p=center.x-wall.a.x,q=center.y-wall.a.y;
    if(Math.abs((points[1].x-points[0].x)*dy-(points[1].y-points[0].y)*dx)>size[0]*.06)continue;
    const along=p*dx+q*dy;
    if(along<-size[0]*.5||along>L+size[0]*.5||Math.abs(p*dy-q*dx)>reach+wall.thickness*.6)continue;
    nearWallIds.push(wall.id);
   }
   if(!nearWallIds.length||sections.some(c=>dist(c.center,center)<Math.max(reach,c.reach)))continue;
   sections.push({center,points,nearWallIds,size,reach,circle:false,rectangular:true,projected:true,layer:'PLAN-COLUMN',repeated:true,accepted:false,
    sourceIds:[id('visibleSection',points)]});
  }
  return sections.slice(0,80);
 }

 function postEdges(band,inside){
  const {rails,mm,frame}=band,pix=sampler(band),found=[];
  if(rails.length>8000)return found;
  const candidates=rails.filter(o=>o.length>=1600&&o.t*mm<185);
  for(const a of candidates.sort((x,y)=>y.length-x.length).slice(0,170)){
   let lo=a.lo,hi=a.hi;
   const n=a.n;
   for(let j=0;j<3;j++)for(const b of rails){
    if(Math.abs(b.n-n)*mm>68||Math.max(b.lo-hi,lo-b.hi)*mm>468)continue;
    lo=Math.min(lo,b.lo);hi=Math.max(hi,b.hi);
   }
   if((hi-lo)*mm<4800||found.some(g=>Math.abs(g.n-n)*mm<125&&Math.min(g.hi,hi)>Math.max(lo,g.lo)))continue;
   for(const side of [-1,1]){
    const returns=[];
    for(let u=Math.round(lo);u<=hi;u++){
     let hits=0,len=0,last=0;
     for(let i=2;i*mm<=1080;i++){
      const y=n+i*side;
      if(pix(u,y)||pix(u-1,y)||pix(u+1,y)){hits++;last=i;}
      else if(i-last>2)break;
      if(hits>=i*.74)len=last;
     }
     if(len*mm<310)continue;
     if(returns.length&&u-returns.at(-1).end<=1){
      const g=returns.at(-1);g.end=u;g.length=Math.max(g.length,len);
     }else returns.push({start:u,end:u,length:len});
    }
    const posts=[];
    for(let j=1;j<returns.length;j++){
     const left=returns[j-1],right=returns[j],x=(left.start+left.end)*.5,y=(right.start+right.end)*.5;
     if((y-x)*mm<195||(y-x)*mm>796||Math.min(left.length,right.length)*mm<365)continue;
     if((left.end-left.start)*mm>260||(right.end-right.start)*mm>260)continue;
     let cap=0;
     for(let d=Math.floor(325/mm);d<=Math.min(left.length,right.length)+1;d++){
      let total=0;
      for(let i=0;i<10;i++)total+=pix(x+(i+.5)*(y-x)/10,n+side*d);
      if(total>=7)cap=d;
     }
     if(!cap)continue;
     const last=posts.at(-1);
     if(last&&((x+y)/2-last.x)*mm<1010)continue;
     posts.push({x:(x+y)/2,depth:cap,span:y-x});
    }
    let repeated=0;
    for(let j=2;j<posts.length;j++){
     const [a,b,c]=posts.slice(j-2,j+1),d=b.x-a.x;
     if(d*mm<1760||d*mm>8600||Math.abs(c.x-b.x-d)>Math.max(2.5,d*.055))continue;
     if([a,c].some(post=>Math.abs(post.depth-b.depth)*mm>125||Math.abs(post.span-b.span)*mm>138))continue;
     repeated++;
    }
    if(!repeated)continue;
    let outside=0,paired=0,score=0;
    for(let i=0;i<80;i++){
     const u=lo+(hi-lo)*(i+.5)/80;
     score+=pix(u,n)||pix(u,n-1)||pix(u,n+1);
     outside+=pix(u,n-side*425/mm)||pix(u,n-side*610/mm);
     paired+=pix(u,n+side*176/mm)||pix(u,n+side*247/mm);
    }
    if(score>=65&&outside<21&&paired<38){
     found.push({n,lo,hi,side,sections:pierShapes(frame,n,side,posts,mm,inside),posts:posts.length,a:point(frame,lo,n),b:point(frame,hi,n)});
     break;
    }
   }
  }
  return found;
 }


 // A wall needs evidence beyond a plausible thickness. Keep endpoints that
 // meet another wall distinct from strokes that merely cross in mid-span.
 function network(walls,doors,stairs,held){
  const total=walls.length;
  if(total>1200)return [];
  const links=walls.map(()=>[[],[]]),adj=walls.map(()=>new Set());
  const host=new Set();
  for(const d of doors){
   const wall=walls.find(w=>w.key===d.key);
   if(wall)host.add(wall);
  }
  for(let i=0;i<total;i++){
   const a=walls[i];
   for(let j=0;j<total;j++){
    const b=walls[j];if(a===b||separation(a.angle,b.angle)<12)continue;
    const len=dist(b.a,b.b),ux=(b.b.x-b.a.x)/len,uy=(b.b.y-b.a.y)/len;
    for(const end of [0,1]){
     const p=end?a.b:a.a,x=p.x-b.a.x,y=p.y-b.a.y,t=x*ux+y*uy;
     const cross=Math.abs(-x*uy+y*ux);
     if(t<-440||t>len+440||cross>450)continue;
     const d=Math.hypot(cross,Math.max(0,-t,t-len));
     if(d>460)continue;
     const corner=Math.min(Math.abs(t),Math.abs(len-t))<450;
     links[i][end].push({j,d,corner,len});
     adj[i].add(j);adj[j].add(i);
    }
   }
  }
  const selected=new Set();
  const lengths=walls.map(w=>dist(w.a,w.b));
  for(let i=0;i<total;i++){
   const g=walls[i],L=lengths[i],ends=links[i];
   const strong=ends.filter(a=>a.some(x=>x.len>1530&&x.d<345)).length;
   const corners=ends.filter(a=>a.some(x=>x.corner&&x.d<370)).length;
   const ties=[...adj[i]].filter(j=>lengths[j]>1750).length;
   const Q=g.quality;
   if(host.has(g)||g.support>.27&&L>1220||(
    (L>3950&&Q>.62||L>2800&&Q>.72||L>1380&&Q>.51&&strong===2||L>1030&&Q>.55&&corners===2)&&
    (strong||corners||ties>=2)
   )||L>5500&&Q>.5&&ties||L>6000&&Q>.59&&g.ink>.83)selected.add(i);
  }
  for(let i=0;i<total;i++){
   if(selected.has(i))continue;
   const ends=links[i],L=lengths[i],Q=walls[i].quality;
   const strong=ends.filter(a=>a.some(x=>selected.has(x.j)&&x.d<355)).length;
   const corner=ends.some(a=>a.some(x=>selected.has(x.j)&&x.d<330&&x.corner));
   if(strong===2&&Q>.48||corner&&L>=1370&&Q>.56||
      strong&&L>2370&&Q>.67||L>4200&&Q>.56&&[...adj[i]].some(j=>selected.has(j)))selected.add(i);
  }
  return walls.filter((g,i)=>{
   if(selected.has(i))return true;
   if(lengths[i]>=1850&&g.quality>.57)held.push(g);
   return false;
  });
 }
 // Extend along a witnessed face only when another segment with the same
 // width, or an opening with a measured radius, closes the interval.
 function spanHosts(groups,openings,band){
  const {mm}=band;
  const pix=sampler(band);
  for(const g of groups)g.doors=[];
  for(const d of openings){
   const g=d.g,a=d.mid-d.r/2,b=d.mid+d.r/2;
   if(d.score<30.5||d.r*mm<670||Math.max(g.lo-b,a-g.hi)*mm>170)continue;
   if(g.doors.some(t=>Math.abs(t.mid-d.mid)<(t.r+d.r)*.5))continue;
   g.doors.push(d);g.lo=Math.min(g.lo,a);g.hi=Math.max(g.hi,b);
  }
  for(const g of groups){
   if(g.drop)continue;
   for(const other of groups){
    if(other===g||other.drop||Math.abs(g.n-other.n)*mm>114||Math.abs(g.t-other.t)*mm>151)continue;
    let a=g,b=other;if(a.lo>b.lo)[a,b]=[b,a];
    const gap=(b.lo-a.hi)*mm;
    if(gap>1170)continue;
    if(gap>235){
     let line=0;
     for(let side=-1;side<=1;side++){
      const n=(a.n+b.n)*.5+side*(a.t+b.t)*.25;
      let hits=0;
      for(let i=0;i<18;i++){
       const u=a.hi+(b.lo-a.hi)*(i+.5)/18;
       hits+=pix(u,n)||pix(u,n-1)||pix(u,n+1);
      }
      line=Math.max(line,hits);
     }
     if(line<15)continue;
    }
    if(g.doors.some(d=>other.doors.some(e=>Math.abs(e.mid-d.mid)<(d.r+e.r)*.5)))continue;
    g.lo=a.lo;g.hi=Math.max(a.hi,b.hi);g.doors.push(...other.doors);if(other.recesses)(g.recesses??=[]).push(...other.recesses);other.drop=true;
   }
  }
  return groups.filter(g=>!g.drop);
 }


 // A break in a double line alone is not a door. Look for a normal leaf,
 // a visible quarter circle and clear ink on either side of that arc.
 // Colour exports may put the leaf on its own pen over a grey hatch.
 // Repeat only the arc test in the chromatic channel, never the host test.
 function penBand(band,image){
  const {slice,width,frame,u0,n0}=band,{data,width:w}=image;
  const mask=new Uint8Array(slice.length),stride=data.length/(image.height*w);
  let n=0;
  for(let i=0;i<slice.length;i++){
   if(!slice[i])continue;
   const p=point(frame,u0+i%width,n0+Math.floor(i/width));
   const j=((p.x|0)+(p.y|0)*w)*stride;
   const r=data[j],g=data[j+1],b=data[j+2];
   if(Math.max(r,g,b)-Math.min(r,g,b)>88){mask[i]=1;n++;}
  }
  return n<120?null:{...band,slice:mask};
 }
 function swings(groups,band,indexTips=false){
  const {mm,frame}=band,pix=sampler(band),out=[];
  const first=Math.max(10,Math.round(660/mm)),last=Math.round(1250/mm);
  const circle=Array.from({length:19},(_,j)=>{
   const phi=(8+j*4.1)*DEG;return [Math.cos(phi),Math.sin(phi)];
  });
  const slack=Math.max(1,Math.round(33/mm)),offset=Math.max(3.1,111/mm);
  const sample=(u,v)=>pix(u,v)||pix(u+1,v)||pix(u-1,v)||pix(u,v+1)||pix(u,v-1);
  let probes=0;
  // A possible swing must have ink at the tip of the leaf. Its column
  // is independent of the opening direction. Index that column once per
  // hinge so adjacent offsets need not walk the same blank runs. Both
  // the index and the remaining candidate radii count against the budget.
  const nextTip=new Int32Array(3*last+2);
  const best=new Map();
  for(const g of groups){
   if(g.length<1030||g.quality<.49)continue;
   for(const side of [-1,1])for(let u=Math.floor(g.lo-last);u<=g.hi+last;u++){
    let support=0;
    for(let j=2;j<=9;j++)support+=pix(u,g.n+side*first*j/9);
    if(support<5)continue;
    const vmax=Math.ceil(g.t*.63)+1;
    // Preserve the original sampling order near a rounding boundary.
    const indexable=indexTips&&vmax<=last&&(Number.isInteger(g.n*2)||Math.abs(g.n-Math.floor(g.n)-.5)>1e-7);
    let indexed=false;
    for(const sign of [-1,1]){
     const lo=Math.min(u,u+sign*first),hi=Math.max(u,u+sign*first);
     if(lo>g.hi+last-first+3||hi<g.lo-(last-first)-3)continue;
     // A solid strip through the opening, even next to an arc, is not a gap.
     let wall=0;
     for(let j=2;j<=8;j++){
      const x=u+sign*first*j/9;
      wall+=pix(x,g.n+side*g.t*.46)+pix(x,g.n+side*g.t*.27);
     }
     if(wall>11)continue;
     let interior=0;
     for(let j=3;j<=7;j++)for(let k=3;k<=6;k++)interior+=pix(u+sign*first*k/10,g.n+side*first*j/10);
     if(interior>7)continue;
     let top;
     for(let dv=-vmax;dv<=vmax;dv++){
      const v=g.n+dv;
      if(!sample(u,v+side*.63*first))continue;
      if(indexable&&!indexed){
       const high=last+vmax;
       probes+=high-first+vmax+1;
       if(probes>2400000)return null;
       nextTip[high+vmax+1]=high+1;
       for(let y=high;y>=first-vmax;y--){
        nextTip[y+vmax]=sample(u,g.n+side*y)?y:nextTip[y+vmax+1];
       }
       indexed=true;
      }
      const delta=side*dv;
      for(let r=first;r<=last;r++){
       if(indexed)r=nextTip[r+delta+vmax]-delta;
       if(r>last)break;
       if(++probes>2400000)return null;
       const end=u+r*sign;
       if(Math.max(Math.min(end,u)-g.hi,g.lo-Math.max(end,u))>210/mm)continue;
       if(!sample(end,v)||!sample(u,v+side*r))continue;
       let fast=0;
       for(const j of [1,5,9,13,17]){
        const [x,y]=circle[j];fast+=sample(u+sign*r*x,v+side*r*y);
       }
       if(fast<4)continue;
       let arc=0,off=0,leaf=0,near=0,voidInk=0;
       for(const [x,y] of circle){
        const i=u+sign*r*x,j=v+side*r*y;
        arc+=sample(i,j);near+=pix(i,j);
        off+=pix(i+sign*x*offset,j+side*y*offset)+pix(i-sign*x*offset,j-side*y*offset);
       }
       if(arc<17||near<8||off>11)continue;
       for(let j=1;j<=13;j++){
        const y=v+side*r*j/14;
        leaf+=pix(u,y)||pix(u+slack,y)||pix(u-slack,y);
        voidInk+=pix(u+sign*r*j/14,v);
       }
       if(leaf<11||voidInk>=11)continue;
       let inside=0,outside=0;
       for(let k=3;k<=8;k++)for(let j=3;j<=8;j++){
        if(k*k+j*j>67)continue;
        inside+=pix(u+sign*r*j/10,v+side*r*k/10);
       }
       for(let j=0;j<12;j++){
        const f=(j+1)*.054;
        outside+=pix(u+sign*r*(1+f),v+side*r*.21)+pix(u+sign*r*.21,v+side*r*(1+f));
       }
       if(inside>7||outside>13)continue;
       // A box or grid corner can mimic a quarter swing on a small
       // raster. The bow must stand clear of its two tangents.
       let corner=0,edge=0;
       for(let j=2;j<=10;j++){
        corner+=pix(u+sign*r*.98,v+side*r*j/12)+pix(u+sign*r*j/12,v+side*r*.98);
        edge+=pix(u+sign*r*j/12,g.n+side*g.t*.5);
       }
       if(corner>10||edge>8)continue;
       const score=arc+near*.43-off*.38+leaf*.62-voidInk*.18-inside*.41;
       if(score<28.5||score<=(top?.score||0))continue;
       top={g,sign,side,u,v,r,score,mid:(end+u)/2};
      }
     }
     if(top){
      const key=Math.round(top.mid/(first*.4))+'/'+Math.round(g.n/(first*.42));
      if((best.get(key)?.score||0)<top.score)best.set(key,top);
     }
    }
   }
  }
  for(const o of [...best.values()].sort((a,b)=>b.score-a.score)){
   if(out.some(t=>Math.abs(t.g.n-o.g.n)<first*.78&&Math.abs(t.mid-o.mid)<(t.r+o.r)*.49))continue;
   out.push(o);
  }
  return out;
 }


 // Look across each possible flight at close intervals. Require equal pitches,
 // two continuous side rails and empty channels between the treads. A tile grid
 // also has perpendicular runs inside the flight and is explicitly rejected.
 function flights(band){
  let searches=0;
  const {mm,u0,n0,width,height,slice,frame}=band;
  const proposed=[],radius=Math.round(385/mm),step=Math.ceil(425/mm),edge=Math.ceil(2300/mm);
  const bands=(a,b,support,level)=>{
   const peaks=[];
   let start=0,count=0,sum=0,peak=0;
   for(let i=a;i<=b;i++){
    const value=i===b?0:support(i);
    if(value>=level){
     if(!count)start=i;
     peak=Math.max(peak,value);count+=value;sum+=value*i;
    }else if(count){
     peaks.push({mid:sum/count,span:i-start,peak});count=sum=peak=0;
    }
   }
   return peaks;
  };
  for(let x=radius;x<width-radius;x+=step){
   const peaks=bands(0,height,y=>{
    let sum=0;for(let j=0,i=y*width+x-radius;j<2*radius;j++)sum+=slice[i+j];
    return sum/(2*radius);
   },.56);
   for(let i=0;i+5<peaks.length;i++){
    let best=0;
    for(let k=i+5;k<Math.min(i+24,peaks.length);k++){
     const a=peaks[i].mid,b=peaks[k].mid,pitch=(b-a)/(k-i);
     if(pitch*mm<187||pitch*mm>359)continue;
     let valid=true;
     for(let j=i;j<=k;j++)if(Math.abs(peaks[j].mid-a-(j-i)*pitch)>Math.max(1.12,pitch*.16)||peaks[j].span>pitch*.58){valid=false;break;}
     if(valid)best=k;
    }
    if(!best)continue;
    const lo=Math.round(peaks[i].mid),hi=Math.round(peaks[best].mid),n=best-i+1;
    if(++searches>3200||proposed.length>280)return [];
    const edges=bands(Math.max(0,x-edge),Math.min(width,x+edge),u=>{
     let v=0;for(let y=lo;y<=hi;y++)v+=slice[y*width+u];
     return v/(hi-lo+1);
    },.69);
    // An arrow shaft can span an entire run. Permit a single
    // slender divider only if both tread halves independently continue.
    const sides=edges.filter(e=>e.mid<x).length;
    const pairs=[[sides-1,sides],[sides-2,sides],[sides-1,sides+1]];
    for(const [l,r]of pairs){
    const left=edges[l],right=edges[r];
    if(!left||!right)continue;
    const L=Math.round(left.mid),R=Math.round(right.mid),span=(R-L)*mm;
    if(span<780||span>2210||Math.min(x-L,R-x)*mm<300)continue;
    const arrow=r>l+1;
    if(arrow){
      const mid=edges[l+1];
      if(mid.span*mm>145||Math.abs(mid.mid-(L+R)*.5)>.12*(R-L)||n<7||span>1880)continue;
      let count=0;
      for(let j=i;j<=best;j++){
       let under=0,over=0;
       const row=Math.round(peaks[j].mid)*width;
       for(let u=L+1;u<R;u++){
        if(!(slice[row+u]||slice[row+u-width]||slice[row+u+width]))continue;
        if(u<mid.mid)under++;else over++;
       }
       if(under>.40*(mid.mid-L)&&over>.40*(R-mid.mid))count++;
      }
      if(count<n-1)continue;
    }
    let weak=0,fill=0,strength=0;
    for(let j=i;j<=best;j++){
     const y=Math.round(peaks[j].mid);
     let score=0,gap=0;
     for(let col=L+1;col<R;col++){
      const k=y*width+col;
      score+=slice[k]||slice[k+width]||slice[k-width]||0;
      if(j<best)gap+=slice[Math.round((peaks[j].mid+peaks[j+1].mid)/2)*width+col];
     }
     if(score/(R-L-1)<.71)weak++;
     strength+=score/(R-L-1);fill+=gap/(R-L-1);
    }
    if(weak>Math.floor(n/5)||fill/(n-1)>.34||strength/n<.80)continue;
    const poly=[[L,lo],[R,lo],[R,hi],[L,hi]].map(([u,v])=>point(frame,u+u0,v+n0));
    const score=n+strength/n-fill/(n-1);
    proposed.push({poly,score,n,L:L+u0,R:R+u0,lo:lo+n0,hi:hi+n0});
    i=best-1;break;
    }
   }
  }
  const found=[];
  for(const t of proposed.sort((a,b)=>b.score-a.score)){
   if(found.some(g=>Math.min(t.R,g.R)-Math.max(t.L,g.L)>.26*(t.R-t.L)&&
    Math.min(t.hi,g.hi)-Math.max(t.lo,g.lo)>.25*(t.hi-t.lo)))continue;
   found.push(t);
  }
  // A continuous centre arrow can look like two narrow flights.
  // Join only matching pitches and check the merged physical width.
  for(const x of found){
   if(x.drop)continue;
   for(const y of found){
    if(y===x||y.drop)continue;
    const L=Math.min(x.L,y.L),R=Math.max(x.R,y.R),a=Math.min(x.lo,y.lo),b=Math.max(x.hi,y.hi);
    if((R-L)*mm>2280)continue;
    const pitch=(x.hi-x.lo)/(x.n-1),pitch2=(y.hi-y.lo)/(y.n-1);
    if(Math.abs(pitch-pitch2)>.12*pitch||Math.abs((x.lo-y.lo)/pitch-Math.round((x.lo-y.lo)/pitch))>.24)continue;
    const shared=Math.min(x.R,y.R)-Math.max(x.L,y.L),run=Math.min(x.hi,y.hi)-Math.max(x.lo,y.lo);
    if(!(shared>Math.min(x.R-x.L,y.R-y.L)*.60&&run>=-1.25*pitch||
       shared*mm>=-100&&run>=Math.min(x.hi-x.lo,y.hi-y.lo)*.62))continue;
    x.L=L;x.R=R;x.lo=a;x.hi=b;x.n=Math.round((b-a)/pitch)+1;
    x.poly=[[L,a],[R,a],[R,b],[L,b]].map(([u,v])=>point(frame,u,v));y.drop=true;
   }
  }
  return found.filter(x=>!x.drop&&(x.R-x.L)*mm>=890);
 }


 function sampler({slice,width,height,u0,n0}){
  return (u,n)=>{
   const i=Math.round(u-u0),j=Math.round(n-n0);
   return i>=0&&i<width&&j>=0&&j<height?slice[j*width+i]:0;
  };
 }
 function measure(g,band){
  const {mm}=band,pix=sampler(band),half=g.t/2,step=Math.max(1,(g.hi-g.lo)/105);
  const scores=new Map();
  function line(d){
   const y=Math.round(g.n+d);
   if(scores.has(y))return scores.get(y);
   let score=0,count=0;
   for(let x=g.lo;x<g.hi;x+=step){score+=pix(x,y);count++;}
   const ratio=score/count;scores.set(y,ratio);
   return ratio;
  }
  const best=(d,r=1)=>Math.max(line(d-r),line(d),line(d+r));
  let repeat=0;
  for(const side of [-1,1])for(let i=Math.max(3,Math.ceil(174/mm),Math.ceil(half+2));i<=Math.ceil(555/mm);i++){
   const k=side*i;
   if(best(k)<.68||best(2*k)<.65)continue;
   if((best(-k)>.66&&best(-2*k)>.66)||(best(k*3)>.65&&(best(-k)>.66||best(k*4)>.64)))repeat++;
  }
  const base=half+Math.max(1.5,64/mm);
  const sides=[-1,1].map(sign=>{
   let s=0;for(let i=0;i<6;i++)s+=line(sign*(base+i*Math.max(1,78/mm)));
   return s/6;
  });
  const l=best(-half),r=best(half),proof=(l+r)/2;
  const background=Math.min(...sides)*.7+Math.max(...sides)*.3;
  let ink=0,total=0;
  for(let u=g.lo;u<g.hi;u+=step){
   total++;
   let yes=false;
   for(let j=-Math.ceil(half);j<=Math.ceil(half);j++)if(pix(u,g.n+j)){yes=true;break;}
   if(yes)ink++;
  }
  return {repeat,proof,background,ink:ink/total};
 }
 function structural(groups,band){
  const {mm,frame}=band,items=[];
  for(const g of groups){
   const {repeat,proof,background,ink}=measure(g,band);
   if(proof<.52||background>.55)continue;
   if(repeat&&g.length<3250)continue;
   const quality=(g.weight+proof)/2-background*.57;
   if(quality<.465)continue;
   items.push({...g,proof,background,quality,ink,repeat});
  }
  // One pair may also have yielded a filled band, or several local pieces.
  // Retain one measured axis for overlapping evidence.
  const compact=[];
  for(const g of items.sort((a,b)=>b.length*b.quality-a.length*a.quality)){
   const match=compact.find(x=>Math.abs(g.n-x.n)*mm<Math.max(118,Math.min(240,(g.t+x.t)*mm*.45))&&
    Math.min(x.hi,g.hi)-Math.max(x.lo,g.lo)>Math.min(x.length,g.length)*.28/mm);
   if(!match)compact.push(g);
   else{
    match.lo=Math.min(match.lo,g.lo);match.hi=Math.max(match.hi,g.hi);match.length=(match.hi-match.lo)*mm;
   }
  }
  return compact;
 }

 function mergeRails(band){
  const {mm,pairs}=band,group=[];
  for(const r of pairs.sort((a,b)=>a.lo-b.lo||b.hi-a.hi)){
   let pick,best=Infinity;
   for(const g of group){
    const dev=Math.abs(g.n-r.n)*mm,delta=(r.lo-g.hi)*mm;
    if(dev>Math.max(112,Math.min(g.t,r.t)*mm*.55)||delta>490)continue;
    if(dev+Math.max(0,delta)*.16<best){pick=g;best=dev+Math.max(0,delta)*.16;}
   }
   if(!pick){group.push({...r});continue;}
   const fraction=r.length/(r.length+pick.length);
   pick.n+=(r.n-pick.n)*fraction;pick.t+=(r.t-pick.t)*fraction;
   pick.weight+=(r.weight-pick.weight)*fraction;
   pick.hi=Math.max(pick.hi,r.hi);pick.length=(pick.hi-pick.lo)*mm;
  }
  return group.filter(g=>g.length>=960&&g.length>4.1*g.t*mm);
 }
 async function analyse(image,options){
  const {mm,hMm=mm,dark=false,skew=0,clip=[0,0,1,1],yieldControl=()=>new Promise(r=>setTimeout(r,0)),check=()=>{}}=options;
  const {width:w,height:h,data}=image;
  const walls=[],doors=[],stairs=[],held=[],stat={};
  const result={walls,doors,stairs,held,stat,edges:[],windows:[],sections:[]};
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096||w*h>12000000||![3,4].includes(data?.length/(w*h))||![mm,hMm].every(v=>v>=9&&v<=100))return result;
  const box={x0:Math.ceil(clip[0]*w),y0:Math.ceil(clip[1]*h),x1:Math.floor(clip[2]*w),y1:Math.floor(clip[3]*h)};
  const {x0,y0,x1,y1}=box;
  if(!(x0>=0&&y0>=0&&x1<=w&&y1<=h&&x0<x1&&y0<y1))return result;
  check();
  const {pixels,edgeInk,ratio}=contrast(image,box,dark);
  if(ratio<.001||ratio>.35)return result;
  const toWorld=p=>({x:p.x*mm,y:(h-p.y)*hMm});
  result.hasFaces=faceCheck(pixels,w,h,mm,hMm);
  result.inside=p=>p.x>=x0*mm&&p.x<=x1*mm&&p.y>=(h-y1)*hMm&&p.y<=(h-y0)*hMm;
  const inside=p=>p.x>=x0&&p.x<x1&&p.y>=y0&&p.y<y1;
  const frames=bearings(edgeInk,w,box,skew,options.denseReview),flanks=[];
  const labels=dark?labelFrames(image,pixels,box,mm):[];stat.frames=labels.length;
  stat.bearings=frames;
  const fallback=()=>({walls:[],doors:[],windows:[],stairs:[],held:[],edges:[],stat:{limited:true}});
  const straight=!frames.some(a=>Math.abs(Math.sin(a*DEG*2))>.375);
  if(!frames.length||straight&&!options.includeAxial)return result;
  if(straight)frames.splice(1);
  result.axial=straight;
  result.traceMm=mm;
  if(!dark&&straight)result.aisleTone=p=>{
   const x=Math.floor(p.x/mm),y=Math.floor(h-p.y/hMm),d=image.data,j=(x+y*w)*(d.length/(w*h));
   return inside({x,y})&&pixels[x+y*w]?1-(d[j]+d[j+1]+d[j+2])/765:0;
  };
  if(!dark)result.pixel=p=>{
   const x=Math.floor(p.x/mm),y=Math.floor(h-p.y/hMm);
   return x>=x0&&x<x1&&y>=y0&&y<y1?pixels[x+y*w]:0;
  };
  result.inkTest=(a,b)=>seamSupport(pixels,w,h,mm,hMm,a,b);
  if(dark){
   result.stroke=returnStroke(image,box,mm,hMm);
   result.facadeInk=p=>{const x=Math.floor(p.x/mm),y=Math.floor(h-p.y/hMm);return inside({x,y})&&pixels[x+y*w];};
  }
  if(dark&&!straight)result.crossings=(walls,doors,windows,origin)=>
   crossingStrokes148(penEdges(image,box,mm,hMm),walls,doors,windows,origin);
  if(dark&&!straight)result.elbows=(walls,doors,windows,posts,columns,origin,id,canPartition,keep,retained)=>
   elbowCluster148(penEdges(image,box,mm,hMm),walls,doors,windows,posts,columns,origin,result.inside,id,canPartition,keep,retained);
  if(dark&&!straight)result.cornerLeaves=t=>cornerLeaves(image,box,mm,hMm,t);
  if(dark)result.recessed=t=>recessedLeaves(image,mm,hMm,box,t);
  if(dark)result.jointReview=(posts,walls,ports,columns,origin,id)=>{
   revealJoints(penEdges(image,box,mm,hMm),posts,walls,ports,columns,origin,id,result.inside);
  };
  if(dark&&!straight)result.sectionRows=()=>sectionRows148(sectionPens148(image,box,mm,hMm),mm,frames);
  if(dark&&!straight)result.bays=(rows,walls,ports,origin,posts)=>tracedBay148(penEdges(image,box,mm,hMm),rows,walls,ports,origin,result.inside,posts);
  if(dark&&!straight)result.offsetPair=(walls,ports,origin,posts)=>offsetPair148(penEdges(image,box,mm,hMm),walls,ports,origin,result.inside,posts);
  if(dark&&!straight)result.shafts=(walls,ports,origin)=>shaftWalls148(image,box,mm,hMm,walls,ports,origin,labels);
  if(dark&&!straight)result.panels=(raw,walls,doors,windows,origin)=>panelFindings148(image,box,mm,hMm,labels,raw,walls,doors,windows,origin);
  if(dark)result.penReview=items=>{
   const pen=penEdges(image,box,mm,hMm);
   refitGaps(pen,items);
   stairsReturns(pen,items);
   landingDoors(image,box,mm,hMm,items,pen);
  };
  result.paired=result=>pairedSwings(image,mm,hMm,box,dark,result);
  if(!dark)result.inkSwings=(walls,ports,origin)=>inkSwings(image,box,mm,hMm,walls,ports,origin);
  result.readLeaves=items=>leafGaps(image,items,mm,hMm,dark,box);
  if(dark)result.endBays=r=>endBays(image,r,mm,hMm,box);
  result.scanFrames=items=>reveals(image,items,mm,hMm,dark,box);
  for(const a of frames)for(const angle of [a,a+90]){
   await yieldControl();check();
   const frame={x:(x0+x1)*.5,y:(y0+y1)*.5,c:Math.cos(angle*DEG),s:Math.sin(angle*DEG),angle};
   const band=stripes(frame,pixels,w,h,box,mm);
   if(!band||band.pairs.length>4000||band.rails.length>12000)return fallback();
   if(dark&&!straight&&Math.abs(frame.c*frame.s)>.14){
    for(const rail of band.rails){
     if(rail.length<3150||rail.t*mm>185)continue;
     const a=point(frame,rail.lo,rail.n),b=point(frame,rail.hi,rail.n);
     if(inside(a)&&inside(b))flanks.push({a:toWorld(a),b:toWorld(b),length:rail.length,angle});
    }
   }
   for(const g of postEdges(band,inside)){
    if(g.sections.length>=3)result.sections.push(...g.sections.map(t=>t.map(toWorld)));
    if([g.a,g.b].every(p=>p.x>=x0&&p.y>=y0&&p.x<=x1&&p.y<=y1))result.edges.push({a:toWorld(g.a),b:toWorld(g.b),angle,posts:g.posts});
   }
   const flightsHere=flights(band);
   for(const t of flightsHere)stairs.push({polygon:t.poly.map(toWorld),treadCount:t.n});
   if(straight)continue;
   const groups=structural(mergeRails(band),band);
   if(groups.length>650||walls.length>1200)return fallback();
   const openings=swings(groups,band,options.denseReview===true);
   if(!openings)return fallback();
   if(dark){
    const pen=penBand(band,image),items=pen&&swings(groups,pen);
    if(items)for(const d of items){
     if(d.score<31.5||openings.some(a=>Math.abs(a.g.n-d.g.n)*mm<390&&Math.abs(a.mid-d.mid)<(a.r+d.r)*.44))continue;
     openings.push(d);
    }
   }
   if(dark)returnRails(groups,band,image);
   for(const g of spanHosts(groups,openings,band)){
    if(flightsHere.some(t=>g.n>=t.lo-1&&g.n<=t.hi+1&&Math.min(t.R,g.hi)-Math.max(t.L,g.lo)>.38*(g.hi-g.lo)))continue;
    const A=point(frame,g.lo,g.n),B=point(frame,g.hi,g.n);
    if([A,B].some(p=>p.x<x0||p.y<y0||p.x>x1||p.y>y1))continue;
    const sections=facadePiers(g,band,inside);
    if(sections.length)result.sections.push(...sections.map(t=>t.map(toWorld)));
    const key=walls.length;
    for(const s of [...(g.recesses||[]),...sashes(g,band)])result.windows.push({key,center:toWorld(point(frame,s.mid,g.n)),width:s.r*mm,lintel:g.recesses?.includes(s)});
    for(const d of g.doors){
     doors.push({key,center:toWorld(point(frame,d.mid,g.n)),width:d.r*mm,angle,sign:d.sign,side:d.side,score:d.score});
    }
    walls.push({key,projectedPiers:sections.length,a:toWorld(A),b:toWorld(B),thickness:Math.round(g.t*mm),angle,weight:g.weight,quality:g.quality,ink:g.ink,proof:g.proof,background:g.background,repeat:g.repeat});
   }
  }
  if(walls.length>1200||stairs.length>90)return fallback();
  result.denseReview=options.denseReview===true;
  if(!dark&&!straight)result.tagReview=(items,doors,windows,origin)=>{
   const frames=paperTags(pixels,w,box,mm);
   const tags=tagAssociations(pixels,w,h,box,mm,hMm,items,doors,windows,frames);
   const shadows=(walls,contacts)=>{
    const shadow=new Set();
    for(const o of contacts)pierShadows(o,walls,frames,result,origin,mm,hMm,h,shadow);
    return shadow;
   };
   return {tags,shadows};
  };
  if(!dark&&!straight)result.outer=outerBands(walls,pixels,w,h,box,mm,hMm);
  if(dark)palette(image,walls,mm,hMm);
  const protectedHosts=new Set([...doors,...result.windows].map(o=>o.key));
  result.walls=network(walls.filter(w=>protectedHosts.has(w.key)||!withinLabel(w,labels,mm,hMm,h)),doors,stairs,held);
  if(flanks.length)result.edges.push(...facadeReturns(flanks,result.edges,result.walls,image,box,mm,hMm));
  result.doors=doors.filter(d=>result.walls.some(w=>w.key===d.key));
  return result;
 }
 function overlaps(w,p){
  const q=relative(w,p);return q.parallel&&q.offset<365&&q.overlap>.12;
 }
 // Evidence for a reviewer, never a source of walls or an assertion about loads.
 // Compare centre lines in one rigid frame. A near-parallel pair across a
 // gap is deliberately NOT merged, even with an exact match upstairs.
 // A coherent drift across an entire drawing is not a set of independent
 // bad walls. Fit only a comparison frame. No rotation, shear or object edits.
 function fitStorey(walls,peers){
  if(!Array.isArray(walls)||!Array.isArray(peers)||walls.length>=280||peers.length>2400)return;
  const lines=list=>list.flatMap(w=>{
   if(!w?.a||!w.b||w.geometry==='arc'||w.bridge145||w.arc||w.bulge)return [];
   const L=dist(w.a,w.b);
   if(!Number.isFinite(L)||L<2200||L>120000)return [];
   return [{w,L,x:w.a.x,y:w.a.y,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L}];
  });
  const targets=lines(peers),pairs=[];
  for(const a of lines(walls)){
   const choices=[];
   for(const b of targets){
    if(Math.abs(a.c*b.s-a.s*b.c)>.023)continue;
    const i=along(a,b.w.a),j=along(a,b.w.b),lo=Math.max(0,Math.min(i,j)),hi=Math.min(a.L,Math.max(i,j));
    const span=hi-lo;
    if(span<1600||span<.63*Math.min(a.L,b.L))continue;
    const t=(lo+hi)/2,d=across(a,b.w.a)+(t-i)*(across(a,b.w.b)-across(a,b.w.a))/(j-i);
    if(Math.abs(d)>540)continue;
    choices.push({a,b,span,d,lo,hi,mid:point(a,t,0),cost:Math.abs(d)-span*.009});
   }
   choices.sort((x,y)=>x.cost-y.cost);
   if(choices.length&&(!choices[1]||choices[1].cost-choices[0].cost>135))pairs.push(choices[0]);
  }
  // Segments on a single long wall must not outvote other axes.
  pairs.sort((a,b)=>b.span-a.span);
  const used=new Set(),rows=pairs.filter(r=>{
   if(used.has(r.b))return false;
   used.add(r.b);return true;
  });
  if(rows.length<16)return;
  const center={x:0,y:0};
  for(const r of rows){center.x+=r.mid.x/rows.length;center.y+=r.mid.y/rows.length}
  for(const r of rows){
   r.x=-r.a.s;r.y=r.a.c;
   r.z=((r.mid.x-center.x)*r.x+(r.mid.y-center.y)*r.y)/20000;
  }
  const residual=(r,m)=>Math.abs(r.x*m.x+r.y*m.y+r.z*m.z-r.d);
  function fit(set){
   let m={x:0,y:0,z:0};
   for(let it=0;it<9;it++){
    let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0,xd=0,yd=0,zd=0;
    for(const r of set){
     const {x,y,z,d}=r;
     const wt=(Math.min(1,r.span/5000)/(it?Math.max(1,residual(r,m)/65):1))**2;
     xx+=wt*x*x;xy+=wt*x*y;xz+=wt*x*z;yy+=wt*y*y;
     yz+=wt*y*z;zz+=wt*z*z;xd+=wt*x*d;yd+=wt*y*d;zd+=wt*z*d;
    }
    const det=xx*yy-xy*xy;
    if(det<.055*(xx+yy)**2)return;
    const solve=(a,b)=>[(a*yy-b*xy)/det,(b*xx-a*xy)/det];
    const [p,q]=solve(xz,yz),[u,v]=solve(xd,yd),diff=zz-p*xz-q*yz;
    if(diff<.018*(xx+yy))return;
    const z=(zd-xz*u-yz*v)/diff;
    m={x:u-p*z,y:v-q*z,z};
   }
   return m;
  }
  const m=fit(rows);
  if(!m)return;
  const ratio=1+m.z/20000;
  const good=rows.filter(r=>residual(r,m)<=125);
  const before=median(rows.map(r=>Math.abs(r.d))),after=median(rows.map(r=>residual(r,m)));
  // Withhold every fourth match by decreasing overlap length.
  // A remodelling on one side or an
  // unsupported direction can look deceptively good in sample.
  const held=[];
  for(let j=0;j<4;j++){
   const part=fit(rows.filter((r,i)=>i%4!==j));
   if(!part)return;
   held.push([part.x,part.y,part.z,...rows.filter((r,i)=>i%4===j).map(r=>residual(r,part))]);
  }
  const validation=median(held.flatMap(t=>t.slice(3)));
  if(!(ratio>=.975&&ratio<=1.025)||Math.hypot(m.x,m.y)>490||
    good.length<14||good.length<.68*rows.length||before<80||
    validation>95||validation>before*.76||after>=before*.75||
    held.some(([x,y,z])=>Math.hypot(m.x-x,m.y-y)>75||Math.abs(z-m.z)>65))return;
  const inverse=p=>({x:center.x+(p.x-center.x-m.x)/ratio,y:center.y+(p.y-center.y-m.y)/ratio});
  // Only render matching portions. Do not infer a wall from an unpainted
  // part of another storey or feed adjusted coordinates to recognition.
  const runs=good.map(r=>{
   const end=t=>point(r.a,t,0);
   const project=p=>point(r.b,clamp(along(r.b,p),0,r.b.L),0);
   const a=project(end(r.lo)),b=project(end(r.hi));
   return {own:[end(r.lo),end(r.hi)],raw:[a,b],fitted:[inverse(a),inverse(b)],error:Math.abs(r.d),remainder:residual(r,m)};
  });
  const far=runs.filter(r=>r.error>170&&r.remainder<r.error*.45);
  if(far.length<3)return;
  return {center,dx:m.x,dy:m.y,ratio,before,after,validation,n:rows.length,hits:good.length,runs};
 }
 function reviewAxes(walls,peers=[]){
  const runs=items=>items.flatMap(w=>{
   if(!w.a||!w.b||w.geometry==='arc'||w.bulge||w.arc)return [];
   const L=dist(w.a,w.b);
   if(!Number.isFinite(L)||L<1600)return [];
   return [{w,L,x:(w.b.x-w.a.x)/L,y:(w.b.y-w.a.y)/L}];
  });
  const lines=runs(walls),others=runs(peers),flags=[],common=[];
  const angle=(a,b)=>Math.asin(Math.min(1,Math.abs(a.x*b.y-a.y*b.x)))/DEG;
  const u=(a,p)=>(p.x-a.w.a.x)*a.x+(p.y-a.w.a.y)*a.y;
  const v=(a,p)=>(p.y-a.w.a.y)*a.x-(p.x-a.w.a.x)*a.y;
  const point=(a,t)=>({x:a.w.a.x+t*a.x,y:a.w.a.y+t*a.y});
  function compare(a,b){
   const reversed=a.x*b.x+a.y*b.y<0;
   const lo=reversed?b.w.b:b.w.a,hi=reversed?b.w.a:b.w.b;
   const l=u(a,lo),h=u(a,hi);
   const error=t=>Math.abs(v(a,lo)+(v(a,hi)-v(a,lo))*(t-l)/(h-l));
   return {lo,hi,l,h,error};
  }
  // A shared run needs sustained overlap, not just one close endpoint.
  const shared=new Map();
  for(const a of lines){
   let best;
   for(const b of others){
    const tilt=angle(a,b);if(tilt>1.5)continue;
    const {l,h,error}=compare(a,b),start=Math.max(l,0),end=Math.min(a.L,h);
    const span=end-start;if(span<1400||span<.55*Math.min(a.L,b.L))continue;
    const off=Math.max(error(start),error(end));
    if(off>155||best&&best.span>=span)continue;
    best={kind:'common',a:a.w,b:b.w,span,off,tilt,marks:[point(a,start),point(a,end)]};
   }
   if(best){common.push(best);shared.set(a,best)}
  }
  for(let i=0;i<lines.length;i++){
   const a=lines[i];
   for(const b of lines.slice(i+1)){
    const tilt=angle(a,b);if(tilt>3)continue;
    const {l,h,lo,hi,error}=compare(a,b);
    const end=l>=a.L-40;
    if(!end&&h>40)continue;
    const gap=Math.max(0,end?l-a.L:-h);
    if(gap>4600)continue;
    const off=error(end?a.L+gap*.5:-gap*.5);
    if(off>225||off<35&&tilt<.45)continue;
    const base=end?a.w.b:a.w.a,tip=end?lo:hi;
    if(dist(base,tip)>gap+245)continue;
    // Exclude a real jog when a transverse segment already joins the two ends.
    if(walls.some(w=>w!==a.w&&w!==b.w&&w.a&&w.b&&Math.min(dist(w.a,base)+dist(w.b,tip),dist(w.b,base)+dist(w.a,tip))<35))continue;
    // Do not skip an intervening run on the same line.
    if(gap>1500&&lines.some(c=>c!==a&&c!==b&&angle(a,c)<2&&Math.abs(v(a,c.w.a))<200&&Math.abs(v(a,c.w.b))<200&&
     [c.w.a,c.w.b].every(p=>end?u(a,p)>a.L-70&&u(a,p)<l+70:u(a,p)>h-70&&u(a,p)<70)))continue;
    const supported=shared.has(a)&&shared.get(a).b===shared.get(b)?.b;
    const marks=[point(a,end?a.L-1250:1250),base,tip,point(b,tip===b.w.a?1250:b.L-1250)];
    flags.push({kind:'gap',a:a.w,b:b.w,marks,off,tilt,gap,supported});
   }
  }
  flags.sort((a,b)=>Number(b.supported)-Number(a.supported)||b.off+b.tilt*50-a.off-a.tilt*50);
  common.sort((a,b)=>b.span-a.span);
  return {flags,common};
 }

 // Fit the end of a single stroke to an adjacent measured continuation.
 // Do this after the return search: the return is independent evidence of
 // which end is the corner. Only correct a fraction of one source pixel.
 function alignFacades(posts,walls,links,ports,scan,origin){
  if(!scan.stroke||!scan.facadeInk)return;
  const px=scan.traceMm,local=p=>({x:p.x-origin.x,y:p.y-origin.y});
  const ink=p=>scan.facadeInk(local(p));
  for(const w of posts){
   if(dist(w.a,w.b)<80*px)continue;
   const proposals=links.filter(r=>r.requires.includes(w.id));
   if(proposals.length!==1)continue;
   const joins=proposals[0].walls.flatMap(e=>['a','b'].map(k=>({e,k,p:e[k]})));
   const joint=joins.find(t=>Math.min(dist(t.p,w.a),dist(t.p,w.b))<9*px);
   if(!joint)continue;
   const k=dist(joint.p,w.a)<dist(joint.p,w.b)?'a':'b',h=k==='a'?'b':'a';
   const tips=[];
   for(const v of walls){
    if(v.geometry==='arc'||dist(v.a,v.b)<1200)continue;
    for(const [a,b] of [[v.a,v.b],[v.b,v.a]]){
     const L=dist(a,b),frame={...a,c:(a.x-b.x)/L,s:(a.y-b.y)/L};
     if(dist(a,w[h])>.4*px||along(frame,w[k])<=0||Math.abs(across(frame,w[k]))>.38*px)continue;
     if(ports.some(o=>o.wallCandidateId===v.id&&dist(a,o.t<.5?v.a:v.b)<1&&Math.min(o.t,1-o.t)*L<o.width/2+60))continue;
     tips.push(frame);
    }
   }
   if(tips.length!==1)continue;
   const axis=tips[0],end=along(axis,w[k]),cap=along(axis,joint.p);
   if(Math.abs(across(axis,joint.p))>.4*px||cap>end+.5*px)continue;
   const p=point(axis,cap,0),q=point(axis,0,0);
   if(!scan.inside(local(p))||scan.stroke(local(p),local(q))<.67)continue;
   // A ray can run past an inward return. Trim only a short, unsupported
   // tail confirmed by a cross stroke; never shorten a painted extension.
   let limit=end;
   if(end-cap>2*px){
    const samples=Math.ceil((end-cap)/px);
    let empty=0;
    for(let i=0;i<samples&&!ink(point(axis,end-i*px,0));i++)empty++;
    const t=joint.e[joint.k==='a'?'b':'a'];
    if(empty<Math.max(2,samples*.48)||scan.stroke(local(p),local(t))<.68)continue;
    limit=cap;
   }
   if(!scan.inside(local(point(axis,limit,0))))continue;
   w[k]=point(axis,limit,0);w[h]=q;joint.e[joint.k]=p;
  }
 }
 // In a dense paper plan, a pair of arcs can be centred on one face
 // rather than on the estimated wall axis. Fit both complete leaves to
 // the same pivot line. This is a review alternative, never a free door.
 function pairedAxis(wall,door,photo){
  if(!photo?.pixels||photo.dark||door.doorType!=='hingedDouble'||!wall||wall.geometry!=='straight')return;
  const {pixels:{width,height,data},origin,W,H,clip}=photo;
  const mm=W/width,sy=H/height,r=door.width/2/mm,len=dist(wall.a,wall.b);
  if(r<20||r>100||wall.thickness<5*mm||Math.abs(sy/mm-1)>.02||len<door.width)return;
  const c=(wall.b.x-wall.a.x)/len,s=(wall.b.y-wall.a.y)/len;
  const x=wall.a.x+door.t*c*len,y=wall.a.y+door.t*s*len;
  const stride=data.length/(width*height);
  const at=(u,v)=>({x:x+mm*(c*u-s*v),y:y+mm*(s*u+c*v)});
  const tone=(u,v)=>{
   const p=at(u,v),i=Math.floor((p.x-origin.x)/mm),j=Math.floor(height-(p.y-origin.y)/sy);
   if(i<clip[0]*width||j<clip[1]*height||i>=clip[2]*width||j>=clip[3]*height)return 0;
   const a=stride*(i+j*width);
   return stride===4&&data[a+3]<180?0:clamp((198-(data[a]*2+data[a+1]*3+data[a+2])/6)/160,0,1);
  };
  const test=d=>{
   let joint=0,weak=1;
   for(const sign of [-1,1]){
    let sum=0;
    for(let i=6;i<=85;i++){
     const a=i*DEG,u=sign*r*(1-Math.cos(a)),v=d+r*Math.sin(a);
     sum+=tone(u,door.swing*v);
    }
    const score=sum/80;
    weak=Math.min(score,weak);joint+=score;
   }
   return {strength:weak+joint,weak};
  };
  const base=test(0);
  let best={...base,d:0};
  for(let d=.5;d<=Math.min(10,wall.thickness*.5/mm);d+=.5){
   const score=test(d);
   if(score.strength>best.strength)best={...score,d};
  }
  if(best.d<1||best.weak<.51||best.strength<1.85||best.strength-base.strength<.35)return;
  const delta=best.d*mm*door.swing;
  const shift=p=>({x:p.x-s*delta,y:p.y+c*delta});
  const fit={...wall,a:shift(wall.a),b:shift(wall.b)};
  for(const p of [fit.a,fit.b]){
   const i=(p.x-origin.x)/W,j=1-(p.y-origin.y)/H;
   if(i<clip[0]||j<clip[1]||i>clip[2]||j>clip[3])return;
  }
  return {kind:'pivot',a:fit,b:wall,old:wall,off:Math.abs(delta),span:len,marks:[at(-r,0),at(r,0),at(0,door.swing*r)]};
 }
 // A registered floor limits where to look. Fit each face independently
 // to runs of ink on this drawing. Keep only a narrow, empty core, not
 // hatch, a coloured grid or a pair spanning an opening. Never borrow
 // end coordinates, width, or a wall ID from the other floor.
 function recoverAxes(walls,peers,source,ports=[],obstacles=[]){
  if(!source?.pixels||!peers?.length||peers.length>2400||!walls.length||walls.length>=280)return [];
  const {pixels,clip=[0,0,1,1],origin,W,H,dark}=source;
  const {width,height,data}=pixels,mx=W/width,my=H/height,px=Math.max(mx,my),stride=data?.length/(width*height);
  if(!origin||!(width>0&&height>0&&width<=4096&&height<=4096)||![3,4].includes(stride)||![mx,my].every(s=>s>=9&&s<=100))return [];
  const x0=Math.ceil(clip[0]*width),y0=Math.ceil(clip[1]*height),x1=Math.floor(clip[2]*width),y1=Math.floor(clip[3]*height);
  function ink(p){
   const x=Math.floor((p.x-origin.x)/mx),y=Math.floor(height-(p.y-origin.y)/my);
   if(!(x>=x0&&x<x1&&y>=y0&&y<y1))return -1;
   const i=stride*(x+y*width),r=data[i],g=data[i+1],b=data[i+2];
   if(stride===4&&data[i+3]<180)return 0;
   if(dark)return +(r>120&&g>120&&(b>100||b<80));
   return +(r*2+g*3+b<850);
  }
  const line=w=>{
   if(!w?.a||!w.b||w.geometry==='arc'||w.arc||w.bulge)return;
   const L=dist(w.a,w.b);
   if(!Number.isFinite(L)||L<5)return;
   return {...w.a,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L,L,w};
  };
  const current=walls.map(line).filter(Boolean),hits=[],found=[];
  const overlap=(a,b)=>Math.min(a.L,Math.max(along(a,b.w.a),along(a,b.w.b)))-Math.max(0,Math.min(along(a,b.w.a),along(a,b.w.b)));
  const angle=(a,b)=>Math.asin(Math.min(1,Math.abs(a.c*b.s-a.s*b.c)))/DEG;
  const distance=(a,p)=>dist(p,point(a,clamp(along(a,p),0,a.L),0));
  const hosts=new Set(ports.map(p=>p.wallCandidateId));
  const blocked=ports.flatMap(o=>{
   const h=source.hosts?.find(w=>w.id===o.wallCandidateId)||walls.find(w=>w.id===o.wallCandidateId);
   const a=line(h);
   return a?[{p:point(a,a.L*o.t,0),r:o.width/2+90}]:[];
  });
  const fit=pts=>{
   const t=pts.reduce((n,p)=>n+p.t,0)/pts.length,z=pts.reduce((n,p)=>n+p.z,0)/pts.length;
   const m=pts.reduce((n,p)=>n+(p.t-t)*(p.z-z),0)/pts.reduce((n,p)=>n+(p.t-t)**2,0);
   return u=>z+(u-t)*m;
  };
  function propose(ref,seq,step){
   if(seq.length<12)return;
   const lo=seq[0].t,hi=seq.at(-1).t,L=hi-lo;
   if(L<1350||seq.length*step<L*.83)return;
   if(Math.min(hi,ref.L)-Math.max(lo,0)<Math.max(1200,L*.68))return;
   const axis=fit(seq),thickness=median(seq.map(p=>p.w));
   if(Math.max(Math.abs(axis(lo)),Math.abs(axis(hi)))>175||Math.abs(axis(hi)-axis(lo))>L*.025||
      seq.some(p=>Math.abs(axis(p.t)-p.z)>1.45*px))return;
   const wall={a:point(ref,lo,axis(lo)),b:point(ref,hi,axis(hi)),geometry:'straight',thickness:Math.round(thickness/5)*5,confidence:.48};
   const a=line(wall);
   if(!a)return;
   const prior=[],nodes=[];
   for(const b of current){
    if(angle(a,b)<8){
     if(overlap(a,b)>100&&distance(a,point(b,clamp(along(b,point(a,a.L/2,0)),0,b.L),0))<Math.max(290,thickness)){
      if(overlap(a,b)<.8*Math.max(a.L,b.L)||hosts.has(b.w.id)||b.w.bridge145||angle(a,b)>2.5)return;
      prior.push(b);
     }
     continue;
    }
    const r=across(a,b.w.a),s=across(a,b.w.b);
    if(r===s)continue;
    const t=-r*b.L/(s-r),P=point(b,t,0),u=along(a,P);
    if(t>=0&&t<=b.L&&u>=-110&&u<=a.L+110)nodes.push({u,P,b});
   }
   if(prior.length>1)return;
   const old=prior[0];
   let off=0;
   if(old){
    // Never relocate an existing joint. The replacement keeps the
    // same lengthwise limits, source identity and host semantics.
    if(hosts.has(old.w.id)||Math.abs(old.w.thickness-thickness)>Math.max(px*1.5,95))return;
    for(const e of ['a','b']){
     const p=old.w[e],u=along(a,p);
     if(u<-95||u>a.L+95)return;
     off=Math.max(off,Math.abs(across(a,p)));
     wall[e]=point(a,u,0);
    }
    if(off<Math.max(25,.68*px)||off>210||off<=Math.max(Math.abs(axis(lo)),Math.abs(axis(hi)))+10)return;
    const changed=line(wall);
    if(current.some(b=>b!==old&&(['a','b'].some(e=>distance(b,old.w[e])<20||distance(old,b.w[e])<20||distance(changed,b.w[e])<20||distance(b,wall[e])<20))))return;
    if(!nodes.length&&seq.length*step<L*.94)return;
    wall.thickness=old.w.thickness;
   }else{
    const cross=nodes.filter(n=>angle(a,n.b)>35);
    // A return may itself have been missed. Require a transverse stroke
    // into a face, and continuous paired evidence, even on an isolated run.
    if(!cross.length){
     if(Math.abs(axis((lo+hi)/2))>Math.max(75,px*2.85)||seq.length*step<L*.91)return;
     let tie=false;
     for(const x of [0,a.L])for(const j of [-1,1]){
      for(let t=-3;t<=3;t+=.5){
       let run=0;
       for(let y=0;y<9;y++)if(ink(point(a,x+t*px,j*(thickness*.34+y*px*.8)))===1)run++;
       if(run>=8)tie=true;
      }
     }
     if(!tie)return;
    }
    for(const [e,x] of [['a',0],['b',a.L]]){
     if(!cross.length)break;
     const closest=cross.slice().sort((j,k)=>Math.abs(j.u-x)-Math.abs(k.u-x))[0];
     if(Math.abs(closest.u-x)<=Math.max(60,1.65*px))wall[e]={...closest.P};
    }
   }
   const final=line(wall);
   if(!final||blocked.some(o=>distance(final,o.p)<o.r)||obstacles.some(p=>distance(final,p)<Math.max(220,thickness)))return;
   if([wall.a,wall.b].some(p=>ink(p)<0))return;
   const b=ref.w,marks=[wall.a,wall.b];
   hits.push({kind:old?'refit':'restore',a:wall,b,old:old?.w,span:final.L,off,tilt:angle(final,ref),marks,agreement:Math.min(100,Math.round(100*seq.length*step/L))});
  }
  let budget=0;
  for(const ref of peers.map(line).filter(a=>a&&a.L>=1550&&a.L<=120000).sort((a,b)=>b.L-a.L)){
   const step=Math.max(18,px*.87),dn=Math.min(mx,my)*.52;
   const range=Math.ceil(390/dn),tracks=[];
   if((budget+=Math.ceil(ref.L/step)*(range*2+1))>1800000)break;
   for(let t=-Math.min(260,4*px);t<=ref.L+Math.min(260,4*px);t+=step){
    const stripes=[];
    let begin=null;
    for(let j=-range;j<=range;j++){
     if(ink(point(ref,t,j*dn))===1){if(begin===null)begin=j;continue;}
     if(begin!==null){stripes.push({z:(begin+j-1)*dn/2,r:(j-begin)*dn});begin=null;}
    }
    if(stripes.length<2||stripes.length>5)continue;
    for(let i=1;i<stripes.length;i++){
     const l=stripes[i-1],h=stripes[i],w=h.z-l.z,z=(h.z+l.z)/2;
     if(w<Math.max(95,2.6*px)||w>425||Math.max(l.r,h.r)>.43*w||Math.abs(z)>185)continue;
     if(badWidth(ref.w.thickness,w,px))continue;
     let prev;
     for(let j=tracks.length-1;j>=0;j--){
      const seq=tracks[j],q=seq.at(-1);
      if(t-q.t<step*.5||t-q.t>Math.min(step*3.1,165)||Math.abs(q.z-z)>px*1.1||Math.abs(q.w-w)>1.55*px)continue;
      prev=seq;break;
     }
     if(!prev){prev=[];tracks.push(prev);}
     prev.push({t,z,w});
    }
   }
   for(const seq of tracks)propose(ref,seq,step);
  }
  function badWidth(t,w,px){return t>0&&Math.abs(t-w)>Math.max(100,px*2.2);}
  for(const row of hits.sort((a,b)=>b.span-a.span)){
   const a=line(row.a);
   if(found.some(r=>{
    const b=line(r.a);
    return row.old&&row.old===r.old||angle(a,b)<8&&overlap(a,b)>0&&Math.abs(across(b,row.a.a))<425;
   }))continue;
   found.push(row);
   if(found.length===24)break;
  }
  return found;
 }
 // One quarter-circle at the corner of two walls can look like a second,
 // perpendicular door. Compare the entire sweep in both directions. Never
 // reject a neighbouring leaf just because its centre is close.
 function repeatedSwings(walls,doors){
  const host=new Map(walls.map(w=>[w.id,w])),twins=[],single=[],echo=new Map();
  if(doors.length>420)return echo;
  for(const door of doors){
   const w=host.get(door.wallCandidateId);
   if(!w?.a||!w.b||w.geometry==='arc'||w.arc||w.bulge||!(door.width>0))continue;
   const L=dist(w.a,w.b);
   if(!Number.isFinite(L)||!(L*Math.min(door.t,1-door.t)>=door.width/2-.01))continue;
   const double=door.doorType==='hingedDouble';
   if(!double&&door.doorType!=='hingedSingle')continue;
   const frame={...w.a,c:(w.b.x-w.a.x)/L,s:(w.b.y-w.a.y)/L};
   const hand=door.hinge==='end'?-1:1,side=hand*(door.swing===-1?-1:1);
   for(const k of double?[1,-1]:[hand]){
    const r=door.width/(double?2:1),p=point(frame,L*door.t-k*door.width/2,0);
    const u={x:frame.c*k,y:frame.s*k},n={x:-frame.s*side,y:frame.c*side};
    const at=a=>({x:p.x+r*(u.x*Math.cos(a)+n.x*Math.sin(a)),y:p.y+r*(u.y*Math.cos(a)+n.y*Math.sin(a))});
    (double?twins:single).push({door,r,p,u,n,at});
   }
  }
  const dot=(a,b)=>a.x*b.x+a.y*b.y;
  for(const s of single){
   for(const d of twins){
    if(s.door.wallCandidateId===d.door.wallCandidateId||dot(s.u,d.n)<.99||dot(s.n,d.u)<.99)continue;
    if(Math.abs(s.r-d.r)>.16*d.r||dist(s.p,d.p)>Math.min(225,d.r*.26))continue;
    let max=0,total=0;
    for(let i=0;i<=12;i++){
     const gap=dist(s.at(Math.PI*i/24),d.at(Math.PI*(12-i)/24));
     max=Math.max(gap,max);total+=gap;
    }
    if(max<=.29*d.r&&total<=13*.21*d.r){echo.set(s.door,d.door);break}
   }
  }
  return echo;
 }
 M.planTraces=Object.freeze({repeatedSwings,fitStorey,pairedAxis,recoverAxes,reviewAxes,analyse,combine,toCandidates,overlaps});
})();


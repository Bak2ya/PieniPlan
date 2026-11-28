/* Shared physical paper/range mapping for preview and print. All lengths are mm. */
(() => {
  'use strict';
  const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
  const papers=Object.freeze({A4:[210,297],A3:[297,420],A2:[420,594],A1:[594,841],A0:[841,1189]});
  function rect(r){if(!r||![r.minx,r.miny,r.maxx,r.maxy].every(Number.isFinite)||r.maxx<=r.minx||r.maxy<=r.miny)throw new Error('output-range');return{minx:r.minx,miny:r.miny,maxx:r.maxx,maxy:r.maxy};}
  function paper(options={}){const [a,b]=papers[options.paper]||papers.A3;return options.orientation==='portrait'?{width:a,height:b}:{width:b,height:a};}
  function printable(options={}){const p=paper(options),m=options.margins||{top:10,right:10,bottom:10,left:10};if(!['top','right','bottom','left'].every(k=>Number.isFinite(m[k])&&m[k]>=0))throw new Error('page-margins');const reserve=options.titleBlock&&options.titleBlock.visible!==false&&options.titleBlock.reserve!==false?Number(options.titleBlock.height)+4:0;if(!Number.isFinite(reserve)||reserve<0)throw Error('invalid-title-block');const w=p.width-m.left-m.right,h=p.height-m.top-m.bottom-reserve;if(w<=0||h<=0)throw new Error('page-margins-too-large');return{...p,x:m.left,y:m.top,w,h,margins:{...m}};}
  function expand(r,aspect){r=rect(r);if(!Number.isFinite(aspect)||aspect<=0)throw new Error('range-aspect');const w=r.maxx-r.minx,h=r.maxy-r.miny,cx=(r.minx+r.maxx)/2,cy=(r.miny+r.maxy)/2,nw=Math.max(w,h*aspect),nh=Math.max(h,w/aspect);return{minx:cx-nw/2,maxx:cx+nw/2,miny:cy-nh/2,maxy:cy+nh/2};}
  function drag(a,b,aspect=null){let dx=b.x-a.x,dy=b.y-a.y;if(aspect){const w=Math.max(Math.abs(dx),Math.abs(dy)*aspect),h=w/aspect;dx=(dx<0?-1:1)*w;dy=(dy<0?-1:1)*h;}return{minx:Math.min(a.x,a.x+dx),maxx:Math.max(a.x,a.x+dx),miny:Math.min(a.y,a.y+dy),maxy:Math.max(a.y,a.y+dy)};}
  function layout(range,options={}){const r=rect(range),p=printable(options),rw=r.maxx-r.minx,rh=r.maxy-r.miny,fitScale=Math.max(rw/p.w,rh/p.h),scale=options.sizeMode==='fixed'?Number(options.scale):fitScale;if(!Number.isFinite(scale)||scale<=0)throw new Error('sheet-scale');return{paper:p,range:r,scale,fitScale,fits:rw<=p.w*scale+1e-7&&rh<=p.h*scale+1e-7,center:{x:(r.minx+r.maxx)/2,y:(r.miny+r.maxy)/2},modelW:p.w*scale,modelH:p.h*scale};}
  const finiteBounds=b=>b&&[b.minx,b.miny,b.maxx,b.maxy].every(Number.isFinite)&&b.minx<=b.maxx&&b.miny<=b.maxy;
  function includeBounds(range,box){
    if(!finiteBounds(box))return range;
    return range?{minx:Math.min(range.minx,box.minx),miny:Math.min(range.miny,box.miny),
      maxx:Math.max(range.maxx,box.maxx),maxy:Math.max(range.maxy,box.maxy)}:{...box};
  }
  function plotExtents(boundsAtScale,options){
    const paper=printable(options),clearance=2;
    const width=paper.w-2*clearance,height=paper.h-2*clearance;
    if(width<=0||height<=0)throw Error('page-margins-too-large');
    const fixed=options.sizeMode==='fixed',requested=Number(options.scale);
    if(fixed&&(!Number.isFinite(requested)||requested<=0))throw Error('sheet-scale');
    let bounds=boundsAtScale(fixed?requested:null);
    if(!finiteBounds(bounds))return null;
    // Keep a finite sheet for a single point and reserve space around strokes.
    for(let pass=0;pass<40;pass++){
      const spanX=bounds.maxx-bounds.minx,spanY=bounds.maxy-bounds.miny;
      const scale=fixed?requested:Math.max(Math.max(spanX,1)/width,Math.max(spanY,1)/height);
      const dx=Math.max(Number.EPSILON*Math.max(Math.abs(bounds.minx),Math.abs(bounds.maxx)),
        clearance*scale+Math.max(0,1-spanX)/2);
      const dy=Math.max(Number.EPSILON*Math.max(Math.abs(bounds.miny),Math.abs(bounds.maxy)),
        clearance*scale+Math.max(0,1-spanY)/2);
      const range=rect({minx:bounds.minx-dx,miny:bounds.miny-dy,maxx:bounds.maxx+dx,maxy:bounds.maxy+dy});
      if(fixed)return range;
      // Evaluate paper-size annotations using the exact denominator that will
      // be handed to preview and export. Keep prior geometry in the envelope.
      const shown=boundsAtScale(layout(range,options).scale);
      if(!finiteBounds(shown)||shown.minx>=range.minx+dx/2&&shown.miny>=range.miny+dy/2&&
        shown.maxx<=range.maxx-dx/2&&shown.maxy<=range.maxy-dy/2)return range;
      bounds=includeBounds(bounds,shown);
    }
    throw Error('plot-extents-no-fit');
  }
  root.sheetLayout=Object.freeze({papers,paper,printable,rect,expand,drag,layout,includeBounds,plotExtents});
})();

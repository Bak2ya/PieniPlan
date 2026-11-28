/* Measured native fraction shapes. Coordinates and glyph runs are display-only. */
(() => {
 'use strict';const M=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{};
 function shape({upper,lower,separator},{height=100,size=1,alignment='center',measure}={}){
  if(typeof upper!=='string'||typeof lower!=='string'||!upper||!lower||/[\\;\r\n]/.test(upper+lower)||!['/','#','^'].includes(separator)||!Number.isFinite(height)||height<=0||!Number.isFinite(size)||size<.25||size>1.25||!['top','center','bottom'].includes(alignment)||typeof measure!=='function')throw Error('invalid-stack-shape');
  const metric=text=>{const m=measure(text);if(!['width','left','right','ascent','descent'].every(k=>Number.isFinite(m[k]))||m.width<0||m.ascent<0||m.descent<0)throw Error('invalid-stack-metrics');return m;};
  const h=height*size,k=h/100,u=metric(upper),l=metric(lower),base=metric('X'),gap=height*.08,weight=height*.03,uw=u.width*k,lw=l.width*k;
  let width=Math.max(uw,lw),ux=separator==='^'?0:(width-uw)/2,lx=separator==='^'?0:(width-lw)/2;
  const uy=-gap-u.descent*k,ly=gap+l.ascent*k,lines=[];
  if(separator==='#'){const span=height*.3;ux=0;lx=uw+span;width=uw+span+lw;lines.push({x1:uw,y1:ly+l.descent*k,x2:uw+span,y2:uy-u.ascent*k,weight});}
  else if(separator==='/')lines.push({x1:0,y1:0,x2:width,y2:0,weight});
  const fragments=[{text:upper,x:ux,baseline:uy,height:h,metrics:u},{text:lower,x:lx,baseline:ly,height:h,metrics:l}];
  let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
  const include=(x,y)=>{minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);};
  for(const f of fragments){include(f.x-f.metrics.left*k,f.baseline-f.metrics.ascent*k);include(f.x+f.metrics.right*k,f.baseline+f.metrics.descent*k);}
  for(const line of lines){include(Math.min(line.x1,line.x2)-weight/2,Math.min(line.y1,line.y2)-weight/2);include(Math.max(line.x1,line.x2)+weight/2,Math.max(line.y1,line.y2)+weight/2);}
  const shift=alignment==='top'?-base.ascent*height/100-miny:alignment==='bottom'?-maxy:-base.ascent*height/200-(miny+maxy)/2;
  return{fragments:fragments.map(f=>({...f,baseline:f.baseline+shift})),lines:lines.map(l=>({...l,y1:l.y1+shift,y2:l.y2+shift})),width,minx,maxx,miny:miny+shift,maxy:maxy+shift,coordinates:'local-y-down'};
 }
 M.cadMtextStackShape=Object.freeze({shape});
})();

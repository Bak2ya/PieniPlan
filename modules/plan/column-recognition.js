(() => {
  'use strict';
  const M=globalThis.PieniPlanModules ||= {};
  const hinted=layer=>/(?:^|[ _-])(?:COL(?:UMN)?|PILLAR)(?:$|[ _0-9-])|기둥/i.test(layer||'');
  // Trace four existing edges even where a wall branches at a corner.
  // Do not infer a missing side or close approximate endpoints.
  function rectangles(objects){
    const graph=new Map(),seen=new Set(),out=[];
    const key=p=>p.x+','+p.y;
    function add(a,b,id){
      const k=key(a);if(!graph.has(k))graph.set(k,new Map());
      const edges=graph.get(k),end=key(b);
      if(edges.has(end))edges.set(end,null);else edges.set(end,{a,b,id});
    }
    for(const o of objects){
      if(o.type!=='cadLine'||o.readonly)continue;
      const d=Math.hypot(o.a.x-o.b.x,o.a.y-o.b.y);if(!(d>=25&&d<=12000))continue;
      add(o.a,o.b,o.id);add(o.b,o.a,o.id);
    }
    const next=p=>graph.get(key(p));
    for(const edges of graph.values()){
      if(edges.size<2||edges.size>8)continue;
      for(const ab of edges.values()){
        if(!ab)continue;
        const {a,b}=ab,atB=next(b);if(atB.size<2||atB.size>8)continue;
        for(const ad of edges.values()){
          if(!ad||ad===ab)continue;
          const d=ad.b;
          if(key(a)>key(b)||key(a)>key(d)||key(b)>key(d))continue;
          const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-a.x,ey=d.y-a.y;
          if(Math.abs(dx*ex+dy*ey)>1e-6*Math.hypot(dx,dy)*Math.hypot(ex,ey))continue;
          for(const bc of atB.values()){
            if(!bc)continue;
            const c=bc.b,cd=next(c).get(key(d));
            if(!cd||key(c)<key(a)||Math.hypot(c.x-b.x-ex,c.y-b.y-ey)>1e-5)continue;
            if([edges,atB,next(c),next(d)].every(q=>q.size===2))continue;
            const ids=[ab.id,bc.id,cd.id,ad.id].sort(),sig=JSON.stringify(ids);
            if(seen.has(sig))continue;seen.add(sig);
            out.push({family:'compact',kind:'closed-outline',sourceObjectIds:ids,point:{x:(a.x+c.x)/2,y:(a.y+c.y)/2},outline:[a,b,c,d],branch:true});
            if(out.length>=220)return out;
          }
        }
      }
    }
    return out;
  }
  function rectangleSize(pts){
    if(pts.length!==4)return null;
    const [a,b,c,d]=pts,x=b.x-a.x,y=b.y-a.y,u=d.x-a.x,v=d.y-a.y,w=Math.hypot(x,y),h=Math.hypot(u,v);
    return Math.abs(x*u+y*v)<=1e-5*w*h&&Math.hypot(c.x-b.x-u,c.y-b.y-v)<.01?[w,h].sort((a,b)=>a-b):null;
  }
  function sameSection(c,o){
    if(c.circle)return o.type==='cadCircle'&&Math.hypot(o.center.x-c.center.x,o.center.y-c.center.y)<.001&&Math.abs(o.radius-c.radius)<.001;
    const vertices=o.vertices;
    if(!o.closed||vertices?.length!==c.points.length||vertices.some(v=>v.outgoing?.bulge||v.bulge))return false;
    const equal=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.001;
    return vertices.some((v,i)=>equal(v,c.points[0])&&[1,-1].some(dir=>c.points.every((p,j)=>equal(p,vertices[(i+j*dir+vertices.length)%vertices.length]))));
  }
  const competing=layer=>/(?:^|[ _-])(?:WIN(?:DOW)?|GLAZ(?:ING)?|DOOR|DOR|ELEC?|FURN(?:ITURE)?|DIM|HATCH|창호|가구|전기|치수)(?:$|[ _0-9-])/i.test(layer);
  function findColumns(primitives,region){
    return recognize(primitives,region,[],null,true);
  }
  function review(rows,walls,project){
    for(const c of rows){
      const near=walls.filter(w=>project(c.center,w).distance<=c.reach+w.thickness/2);
      c.nearWallIds=near.map(w=>w.id);
    }
    const close=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=Math.max(3,v*.03));
    const similar=(a,b)=>a.circle===b.circle&&a.layer===b.layer&&close(a.size,b.size);
    for(const c of rows){
      c.repeated=rows.some(o=>o!==c&&similar(o,c));
      c.legacyMatch=!c.repeated&&c.nearWallIds.length&&rows.some(o=>o!==c&&o.circle===c.circle&&close(o.bounds,c.bounds));
      c.weak=!c.hint&&(c.legacyMatch||(competing(c.layer)||!c.circle&&!c.rectangular||Math.max(...c.size)>3*Math.min(...c.size)));
    }
    return rows.filter(c=>c.hint||c.legacyMatch||c.repeated&&(c.nearWallIds.length||!c.weak&&rows.some(o=>o.nearWallIds.length&&similar(o,c))))
      .sort((a,b)=>Number(a.weak)-Number(b.weak)||Number(b.hint)-Number(a.hint)||Number(a.concentric)-Number(b.concentric));
  }
  function recognize(primitives,region,walls,project,raw=false){
    const inside=p=>p && p.x>=region.minx && p.x<=region.maxx && p.y>=region.miny && p.y<=region.maxy;
    const layers=new Map(),rows=[];
    for(const o of primitives){
      const circle=o.type==='cadCircle'&&inside(o.center)&&inside({x:o.center.x-o.radius,y:o.center.y-o.radius})&&inside({x:o.center.x+o.radius,y:o.center.y+o.radius});
      if(!circle && !(o.type==='cadLine'&&inside(o.a)&&inside(o.b)))continue;
      const name=o.cadLayer||'0';if(!layers.has(name))layers.set(name,[]);
      // Alignment groups by owner; column recognition needs each actual
      // transformed edge, including several outlines within one INSERT.
      layers.get(name).push(o.ownerId && o.ownerId!==o.id ? {...o,ownerId:o.id}:o);
    }
    for(const [layer,objects] of layers){
      if(objects.length>150000)continue;
      const source=new Map(objects.map(o=>[o.id,o]));
      const outlines=M.structuralAlignment.extract({id:region.id,objects}).candidates;
      const existing=new Set(outlines.map(c=>JSON.stringify([...c.sourceObjectIds].sort())));
      for(const c of [...outlines,...rectangles(objects).filter(o=>!existing.has(JSON.stringify(o.sourceObjectIds)))]){

        if(c.family!=='compact'||!['circle-outline','closed-outline'].includes(c.kind))continue;
        const ids=c.sourceObjectIds,pts=c.outline.map(p=>({x:p.x,y:p.y}));
        const circle=c.kind==='circle-outline',radius=circle?source.get(ids.find(id=>source.get(id)?.type==='cadCircle'))?.radius:null;
        if(circle&&!Number.isFinite(radius))continue;
        if(!circle){try{M.planNature.polygon(pts);}catch{continue;}}
        const size=circle?2*radius:Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x));
        const extent=circle?size:Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y));
        const section=rectangleSize(pts),dims=section||[size,extent];
        const valid=values=>Math.min(...values)>=80&&Math.max(...values)<=4000&&Math.max(...values)<=5*Math.min(...values);
        if(!valid(dims)&&!valid([size,extent]))continue;
        const row={center:{...c.point},radius,points:pts,sourceIds:ids,layer,size:dims,bounds:[size,extent],circle,rectangular:!!section,branch:!!c.branch,reach:circle?radius:Math.max(...pts.map(p=>Math.hypot(p.x-c.point.x,p.y-c.point.y))),hint:hinted(layer)};
        // The extractor groups concentric contours for alignment. Their original
        // sections are ambiguous until a human selects the appropriate face.
        row.concentric=circle?ids.length!==1:ids.length!==pts.length;
        rows.push(row);
      }
    }
    const grouped=[];
    for(const c of rows){
      const same=grouped.find(o=>Math.hypot(o.center.x-c.center.x,o.center.y-c.center.y)<3);
      if(same){same.concentric=true;continue;}grouped.push(c);
    }
    return raw?grouped:review(grouped,walls,project);
  }
  function owner(c,floorId,regionId,uid){
    if(c.concentric)throw Error('column-ambiguous-outline');
    const shape=c.circle?{type:'cadCircle',center:{...c.center},radius:c.radius}:{type:'cadPolyline',closed:true,vertices:c.points.map(p=>({...p,id:uid('cadVertex'),outgoing:{id:uid('cadEdge'),bulge:0}}))};
    const o={...shape,id:uid(shape.type),floorId,layerId:'drawing',planNature:'column',planGeometry:true,cadLayer:c.layer,sourceRegionId:regionId,recognitionSourceIds:[...c.sourceIds]};
    M.planNature.validateObject(o);return o;
  }
  M.planColumnRecognition=Object.freeze({recognize,owner,findColumns,review,sameSection});
})();

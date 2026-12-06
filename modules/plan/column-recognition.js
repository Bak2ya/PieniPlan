(() => {
  'use strict';
  const M=globalThis.PieniPlanModules ||= {};
  const hinted=layer=>/(?:^|[ _-])(?:COL(?:UMN)?|PILLAR)(?:$|[ _0-9-])|기둥/i.test(layer||'');
  function recognize(primitives,region,walls,project){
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
      for(const c of M.structuralAlignment.extract({id:region.id,objects}).candidates){
        if(c.family!=='compact'||!['circle-outline','closed-outline'].includes(c.kind))continue;
        const ids=c.sourceObjectIds,pts=c.outline.map(p=>({x:p.x,y:p.y}));
        const circle=c.kind==='circle-outline',radius=circle?source.get(ids.find(id=>source.get(id)?.type==='cadCircle'))?.radius:null;
        if(circle&&!Number.isFinite(radius))continue;
        if(!circle){try{M.planNature.polygon(pts);}catch{continue;}}
        const size=circle?2*radius:Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x));
        const extent=circle?size:Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y));
        if(Math.min(size,extent)<80||Math.max(size,extent)>4000||Math.max(size,extent)>5*Math.min(size,extent))continue;
        const near=walls.map(w=>({wall:w,hit:project(c.point,w)})).filter(({wall,hit})=>hit.distance<=Math.hypot(size,extent)/2+wall.thickness/2);
        const row={center:{...c.point},radius,points:pts,sourceIds:ids,layer,size:[size,extent],circle,nearWallIds:near.map(q=>q.wall.id),hint:hinted(layer)};
        // The extractor groups concentric contours for alignment. Their original
        // sections are ambiguous until a human selects the appropriate face.
        row.concentric=circle?ids.length!==1:ids.length!==pts.length;
        rows.push(row);
      }
    }
    const similar=(a,b)=>a.circle===b.circle&&a.size.every((v,i)=>Math.abs(v-b.size[i])<=Math.max(3,v*.03));
    const grouped=[];
    for(const c of rows){
      const same=grouped.find(o=>Math.hypot(o.center.x-c.center.x,o.center.y-c.center.y)<3);
      if(same){same.concentric=true;continue;}grouped.push(c);
    }
    return grouped.filter(c=>{
      c.repeated=grouped.some(other=>other!==c&&similar(other,c));
      return c.hint||c.repeated&&c.nearWallIds.length;
    });
  }
  function owner(c,floorId,regionId,uid){
    if(c.concentric)throw Error('column-ambiguous-outline');
    const shape=c.circle?{type:'cadCircle',center:{...c.center},radius:c.radius}:{type:'cadPolyline',closed:true,vertices:c.points.map(p=>({...p,id:uid('cadVertex'),outgoing:{id:uid('cadEdge'),bulge:0}}))};
    const o={...shape,id:uid(shape.type),floorId,layerId:'drawing',planNature:'column',planGeometry:true,cadLayer:c.layer,sourceRegionId:regionId,recognitionSourceIds:[...c.sourceIds]};
    M.planNature.validateObject(o);return o;
  }
  M.planColumnRecognition=Object.freeze({recognize,owner});
})();

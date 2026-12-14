import * as T from 'three';


function addMuseum(group, ring, mesh, box, materials, detailed) {
 // OSM way 155182877: the southeast long wall faces the museum approach.
 const corners = ring.slice(0,4);
 const eaves = 8.4;
 const stone = 0x865c4c;
 const brick = 0xd9be92;
 const siding = 0x9b2933;
 const frame = 0xe6e2d9;
 const glass = 0x647d89;
 const roof = 0x55545a;
 const outline = new T.Shape(corners.map(([x,y]) => new T.Vector2(x,y)));
 mesh(group,new T.ExtrudeGeometry(outline,{depth:1.25,bevelEnabled:false}),stone,0,0,-.35);
 mesh(group,new T.ExtrudeGeometry(outline,{depth:eaves-.9,bevelEnabled:false}),brick,0,0,.9);

 const wall = (a,b) => {
  const face = new T.Group();
  face.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,0);
  face.rotation.z = Math.atan2(b[1]-a[1],b[0]-a[0]);
  group.add(face);
  return {face,width:Math.hypot(b[0]-a[0],b[1]-a[1])};
 };
 const glazing = (face,x,y,z,w,h) => {
  box(face,x,y,z,w,.13,h,frame);
  box(face,x,y-.077,z,w-.2,.04,h-.2,glass);
  box(face,x,y-.106,z+h*.18,w,.04,.09,frame);
 };
 const surfaces = (parent, triangles, color) => {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(triangles.flat(2),3));
  geometry.computeVertexNormals();
  return mesh(parent,geometry,color,0,0,0);
 };

 const [frontStart,frontEnd,backEnd,backStart] = corners;
 const ridge = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,eaves+1.65];
 const midpoint = (a,b) => [(a[0]+b[0])/2,(a[1]+b[1])/2];
 const right = midpoint(frontStart,backStart), left = midpoint(frontEnd,backEnd);
 const ridgeRight = ridge(right,left,.23), ridgeLeft = ridge(right,left,.77);
 const [a,b,c,d] = corners.map(([x,y]) => [x*1.025,y*1.04,eaves+.11]);
 surfaces(group,[[a,b,ridgeLeft],[a,ridgeLeft,ridgeRight],[b,c,ridgeLeft],
  [c,d,ridgeRight],[c,ridgeRight,ridgeLeft],[d,a,ridgeRight]],roof);
 for(let i=0;i<4;i++){
  const {face,width} = wall(corners[i],corners[(i+1)%4]);
  box(face,0,-.025,eaves-.14,width,.21,.23,0xaa8767);
  const bays = i===0 ? [-.38,-.267,-.154,.154,.267,.38]
   : i===2 ? [-.35,-.21,-.07,.07,.21,.35] : [-.27,0,.27];
  for(const offset of bays){
   const x = offset*width;
   if(i===0) box(face,x,-.045,4.54,width*.073,.14,7.25,siding);
   if(detailed) for(const z of [2.55,6.02]) glazing(face,x,-.15,z,i===0?width*.054:1.35,2.12);
  }
  if(i!==0) continue;

  const gableWidth = width*.19;
  const gableEaves = eaves+.84;
  const peak = gableEaves+1.83;
  box(face,0,-.27,(gableEaves+.9)/2,gableWidth,.62,gableEaves-.9,siding);
  const gable = new T.Shape();
  gable.moveTo(-gableWidth/2,gableEaves);
  gable.lineTo(gableWidth/2,gableEaves);
  gable.lineTo(0,peak);
  gable.closePath();
  const front = mesh(face,new T.ExtrudeGeometry(gable,{depth:.57,bevelEnabled:false}),siding,0,-.59,0);
  front.rotation.x=Math.PI/2;
  glazing(face,0,-.65,gableEaves+.34,gableWidth*.36,.67);
  for(const side of [-1,1]){
   const slope = box(face,side*gableWidth/4,1.1,(gableEaves+peak)/2,
    Math.hypot(gableWidth/2,peak-gableEaves)+.16,3.55,.14,roof);
   slope.rotation.y=side*Math.atan2(peak-gableEaves,gableWidth/2);
  }

  if(detailed && typeof document !== 'undefined'){
   const canvas=document.createElement('canvas');
   canvas.width=256;
   canvas.height=64;
   const ctx=canvas.getContext('2d');
   if(ctx){
    ctx.fillStyle='#972b38';
    ctx.fillRect(0,0,256,64);
    ctx.fillStyle='#f5eee4';
    ctx.font='bold 47px sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('МУЗЕЙ',128,34);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    const signMaterial=new T.MeshStandardMaterial({map:texture,roughness:.84});
    materials.set('museum-sign',signMaterial);
    const sign=new T.Mesh(new T.PlaneGeometry(gableWidth*.96,1.03),signMaterial);
    sign.rotation.x=Math.PI/2;
    sign.position.set(0,-.59,gableEaves-.57);
    face.add(sign);
   }
  }

  box(face,0,-.61,1.91,2.8,.17,2.72,frame);
  for(const x of [-.56,.56]) box(face,x,-.715,2.13,.69,.05,1.86,glass);
  glazing(face,0,-.67,3.53,2.8,.74);
  box(face,0,-.59,5.83,gableWidth*.77,.07,2.15,0x668fa5);

  const canopyWidth=gableWidth*1.12;
  const canopy=[];
  for(let step=0;step<10;step++){
   const u=step/10, v=(step+1)/10;
   const x=t=>(t-.5)*canopyWidth;
   const z=t=>4.32+.92*Math.sin(Math.PI*t);
   const p=[x(u),-3.03,z(u)], q=[x(v),-3.03,z(v)];
   const r=[x(v),-.49,z(v)], s=[x(u),-.49,z(u)];
   canopy.push([p,q,r],[p,r,s],[p,r,q],[p,s,r]);
  }
  surfaces(face,canopy,roof);
  for(const x of [-1,1]) box(face,x*canopyWidth*.43,-2.82,2.43,.15,.15,3.81,0x625352);
  for(let step=0;step<3;step++){
   const depth=2.5-step*.29;
   box(face,0,-.49-depth/2,.1+step*.2,canopyWidth*.89,depth,.2,0xb6a492);
  }
 }
}


function addCinema(group, ring, mesh, box, materials, detailed) {
 // The short southeast edge of OSM way 155236559 faces Metallurgists' Square.
 const corners = [ring[2],ring[1],ring[0],ring[3]];
 const [frontStart,frontEnd,backEnd,backStart] = corners;
 const white = 0xe9dfca;
 const gold = 0xd3a368;
 const green = 0xb3c468;
 const base = 0x285938;
 const slate = 0x655e56;
 const roof = 0x5e6264;
 const glass = 0x657984;
 const door = 0x4b372d;
 const lerp = (a,b,t) => a.map((value,i) => value+(b[i]-value)*t);
 const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
 const width = distance(frontStart,frontEnd);
 const porticoDepth = 2.45;
 const left = lerp(frontStart,frontEnd,.26);
 const right = lerp(frontStart,frontEnd,.74);
 const recess = point => {
  const length = distance(frontStart,backStart);
  return point.map((value,i) => value+(backStart[i]-frontStart[i])*porticoDepth/length);
 };
 const walls = [frontStart,left,recess(left),recess(right),right,frontEnd,backEnd,backStart];
 const extrude = (outline,bottom,top,color) => {
  const shape = new T.Shape(outline.map(([x,y]) => new T.Vector2(x,y)));
  mesh(group,new T.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false}),color,0,0,bottom);
 };
 const eaves = 12.1;
 extrude(walls,-.35,.55,slate);
 extrude(walls,.55,3.05,base);
 extrude(walls,3.05,10.9,green);
 extrude(corners,10.9,eaves,green);
 const innerRoof = corners.map(([x,y]) => [x*.96,y*.98]);
 extrude(innerRoof,eaves,12.75,green);
 extrude(innerRoof.map(([x,y]) => [x*1.015,y*1.009]),12.75,12.88,white);
 extrude(innerRoof,12.88,12.99,roof);

 const facade = (a,b) => {
  const face = new T.Group();
  face.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,0);
  face.rotation.z = Math.atan2(b[1]-a[1],b[0]-a[0]);
  group.add(face);
  return face;
 };
 const panel = (face,x,y,z,w,h,fill,trim=white) => {
  box(face,x,y,z,w,.14,h,trim);
  box(face,x,y-.09,z,w-.16,.06,h-.16,fill);
 };
 const window = (face,x,y,z,w,h) => {
  panel(face,x,y,z,w,h,glass);
  box(face,x,y-.128,z,.065,.035,h-.14,white);
 };
 const pilaster = (face,x,w) => {
  box(face,x,-.07,6.77,w,.30,6.9,white);
  box(face,x,-.13,3.43,w*1.20,.44,.28,gold);
  box(face,x,-.13,10.16,w*1.15,.46,.64,gold);
  box(face,x,-.14,10.51,w*1.31,.52,.16,gold);
 };
 const column = (face,x,y) => {
  box(face,x,y,1.63,1.22,1.21,2.91,base);
  box(face,x,y,3.10,1.43,1.42,.24,white);
  const shaft = mesh(face,new T.CylinderGeometry(.43,.51,6.6,12),white,x,y,6.65);
  shaft.rotation.x = Math.PI/2;
  for(const [z,w,h] of [[3.36,1.19,.28],[10.07,1.03,.44],[10.41,1.3,.24]]){
   box(face,x,y,z,w,w,h,gold);
  }
 };

 for(let i=0;i<4;i++){
  const a=corners[i], b=corners[(i+1)%4], length=distance(a,b);
  const face=facade(a,b);
  for(const [z,depth,height] of [[10.92,.33,.27],[11.71,.50,.28],[12.04,.77,.36]]){
   box(face,0,-depth*.34,z,length+depth*.7,depth,height,white);
  }
  const dentils=detailed?Math.round(length/.82):0;
  for(let j=0;j<dentils;j++){
   box(face,((j+.5)/dentils-.5)*length,-.34,11.78,.26,.28,.24,white);
  }
  if(i!==0) box(face,0,-.06,3.1,length+.15,.38,.26,white);

  if(i===0){
   for(const side of [-1,1]){
    box(face,side*width*.38,-.06,3.1,width*.24+.12,.38,.26,white);
    for(const offset of [.27,.456]) pilaster(face,side*width*offset,1);
    column(face,side*width*.169,.57);
    if(detailed) for(let j=0;j<3;j++){
     panel(face,side*width*(.30+j*.063),-.08,1.91,width*.052,1.53,[0x845d42,0x593e51,0x876246][j]);
    }
   }
   const inner=facade(recess(left),recess(right));
   box(inner,0,-.08,3.08,width*.48,.31,.23,white);
   box(inner,0,-.06,6.84,width*.48,.26,.24,white);
   panel(inner,0,-.10,1.56,2.03,2.42,door,gold);
   if(detailed) window(inner,0,-.11,4.38,1.83,1.72);
   if(detailed) for(const x of [-.16,-.091,.091,.16]) window(inner,x*width,-.09,4.37,.73,1.63);
   panel(inner,0,-.09,8.08,2.45,1.51,gold);
   for(let j=0;j<3;j++){
    const extension=.85-j*.28;
    box(face,0,(porticoDepth-extension)/2,.10+j*.2,width*(.59-j*.018),
     porticoDepth+extension,.20,0xa99a83);
   }
   if(detailed && typeof document !== 'undefined'){
    const canvas=document.createElement('canvas');
    canvas.width=512;
    canvas.height=64;
    const ctx=canvas.getContext('2d');
    if(ctx){
     ctx.fillStyle='#fff0c8';
     ctx.font='bold 52px serif';
     ctx.textAlign='center';
     ctx.textBaseline='middle';
     ctx.fillText('МЕТАЛЛУРГ',256,33);
     const texture=new T.CanvasTexture(canvas);
     texture.colorSpace=T.SRGBColorSpace;
     const material=new T.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.25});
     materials.set('cinema-sign',material);
     const sign=new T.Mesh(new T.PlaneGeometry(width*.55,.69),material);
     sign.rotation.x=Math.PI/2;
     sign.position.set(0,-.038,11.34);
     face.add(sign);
    }
   }
  } else if(detailed&&i===2){
   for(const x of [-.46,-.30,.30,.46]) pilaster(face,x*length,1.05);
   box(face,0,-.05,6.61,length*.14,.17,6.79,white);
   for(const x of [-.23,-.125,.125,.23]){
    for(const z of [6.08,9.13]) window(face,x*length,-.08,z,1.20,.91);
   }
   for(const x of [-.24,.24]) window(face,x*length,-.08,1.75,1.12,.65);
   panel(face,length*.054,-.09,1.15,1.29,1.98,door);
  } else if(detailed){
   for(const x of [-.46,-.285,-.171,-.057,.057,.171,.285,.46]) pilaster(face,x*length,.83);
   for(const x of [-.228,-.114,0,.114,.228]){
    window(face,x*length,-.09,1.72,1.03,1.13);
    window(face,x*length,-.09,4.42,1.27,1.68);
    box(face,x*length,-.16,5.69,1.63,.39,.18,white);
   }
   for(const fraction of [-.37,.37]){
    const x=fraction*length;
    panel(face,x,-.12,1.49,1.57,2.50,door,gold);
    for(const z of [4.15,6.21,8.22]) window(face,x,-.10,z,1.29,1.25);
    for(const side of [-1,1]){
     const trim=box(face,x+side*.91,-.18,12.40,2.01,.62,.25,white);
     trim.rotation.y=side*.33;
    }
   }
  }
 }
}

export class CityLandmark {
 constructor(scene, plan, {mobile, elevationAt, buildings, detailed=true}) {
  this.group = new T.Group();
  this.group.name = plan.id;
  this.elapsed = 0;
  this.cars = [];
  this.elevationAt = elevationAt;
  const materials = new Map();
  const mesh = (parent, geometry, color, x, y, z) => {
   if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.78}));
   const object = new T.Mesh(geometry, materials.get(color));
   object.position.set(x,y,z);
   parent.add(object);
   return object;
  };
  const box = (parent, x,y,z, w,d,h, color) => mesh(parent,new T.BoxGeometry(w,d,h),color,x,y,z);
  const round = (parent, x,y,z, rx,ry,rz,color,detail=1) => {
   const object=mesh(parent,new T.IcosahedronGeometry(1,detail),color,x,y,z);
   object.scale.set(rx,ry,rz);
   return object;
  };
  const g = this.group;
  if(plan.model==='museum' && buildings?.[0]?.ring.length===5){
   addMuseum(g,buildings[0].ring,mesh,box,materials,detailed);
  } else if(plan.model==='cinema' && buildings?.[0]?.ring.length===5){
   addCinema(g,buildings[0].ring,mesh,box,materials,detailed);
  } else if(buildings?.length){
   const height={houses:8,cinema:12,palace:13,museum:8}[plan.model];
   const color={houses:0x944d40,cinema:0x90ae8d,palace:0xd2be9d,museum:0xc7b6a1}[plan.model];
   for(const {ring} of buildings){
    const outline=new T.Shape(ring.map(([x,y])=>new T.Vector2(x,y)));
    mesh(g,new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false}),color,0,0,-.35);
   }
  } else if(plan.model==='plane'){
   box(g,0,0,.42,5.5,3.8,.84,0x777577);
   box(g,0,0,1.75,.65,.7,3.5,0x777577);
   const jet=new T.Group();
   g.add(jet);
   jet.position.z=3.55;
   jet.rotation.y=-.26;
   round(jet,0,0,0,5.4,.6,.59,0xc8cdd0,2);
   round(jet,1.4,0,.48,1.38,.43,.44,0x425b67,2);
   for(const side of [-1,1]){
    const wing=box(jet,-.6,side*2.7,-.08,1.62,4.6,.13,0xc4c9cc);
    wing.rotation.z=side*.13;
    round(jet,.25,side*.62,-.06,.95,.28,.31,0x78848a);
   }
   box(jet,-4,.0,.79,1.1,.15,1.65,0xbfc6ca);
   box(jet,-4.04,0,1.53,1.3,3.3,.14,0xc4c9cc);
  } else if(plan.model==='airport'){
   // The basemap already draws the runway. Avoid painting a second, approximate strip.
   const createCar=color=>{
    const car=new T.Group();
    g.add(car);
    box(car,0,0,.5,4.5,1.85,.66,color);
    box(car,-.25,0,1.02,2.25,1.62,.55,0x394d57);
    for(const x of [-1.4,1.4])for(const y of [-.9,.9])
     round(car,x,y,.32,.32,.14,.32,0x202226,0);
    return car;
   };
   if(detailed) this.cars=[createCar(0xd4a94b),createCar(0xc35243),...(mobile?[]:[createCar(0x7793af)])];
   for(let i=0;i<(detailed&&!mobile?4:2);i++) {
    const car=createCar(i%2?0x99624d:0xb6bbb9);
    car.position.set(-44+i*6,10,elevationAt(-44+i*6,10));
   }
   this.update(0);
  } else if(plan.model==='cliff'){
   for(let i=0;i<7;i++){
    const x=(i-3)*4.1;
    const rock=round(g,x,Math.cos(i)*2,1.3+i%3,4.7,5.1,4+i%3,i%2?0x777b73:0x8b8a7d,0);
    rock.rotation.set(.2,i*.42,i*.71);
   }
  } else if(plan.model==='square'){
   const corners=plan.fountain.ring.map(plan.frame.toLocal);
   const center=corners[0].map((_,axis)=>corners.reduce((sum,p)=>sum+p[axis],0)/4);
   const elevations=[center,...corners].map(([x,y])=>elevationAt(x,y));
   const baseZ=Math.max(...elevations)+.12;
   const foundationZ=Math.min(...elevations)-.24;
   const interpolate=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
   const [a,b,c,d]=corners;
   const point=(along,across)=>interpolate(interpolate(a,b,along),interpolate(d,c,along),across);
   const outline=(lengthInset,widthInset)=>[
    point(lengthInset,widthInset),point(1-lengthInset,widthInset),
    point(1-lengthInset,1-widthInset),point(lengthInset,1-widthInset)
   ].map(([x,y])=>new T.Vector2(x,y));
   const rim=new T.Shape(outline(0,0));
   const inside=outline(.012,.042);
   rim.holes.push(new T.Path([...inside].reverse()));
   mesh(g,new T.ExtrudeGeometry(rim,{depth:baseZ+.84-foundationZ,bevelEnabled:false}),0xcbb98e,0,0,foundationZ);
   mesh(g,new T.ShapeGeometry(new T.Shape(inside)),0x508b9c,0,0,baseZ+.67);

   if(detailed){
   const jets=new T.BufferGeometry();
   const positions=[];
   const addPlume=(x,y,height,radius)=>{
    const rings=[[0,radius*.58],[.42,radius],[.78,radius*.83],[1,radius*.15]];
    const sides=6;
    for(let i=0;i<rings.length-1;i++){
     const vertex=(ring,j)=>{
      const [level,width]=rings[ring], angle=j*2*Math.PI/sides;
      return [x+Math.cos(angle)*width,y+Math.sin(angle)*width,level*height];
     };
     for(let j=0;j<sides;j++){
      const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j);
      positions.push(...a,...b,...c,...a,...c,...d);
     }
    }
   };
   for(let i=0;i<9;i++){
    const along=.105+i*.099;
    addPlume(...point(along,.5),i%4===0?2.72:1.69,.105);
    for(const across of [.23,.77]) addPlume(...point(along,across),i%2?.86:1.12,.054);
   }
   jets.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   jets.computeVertexNormals();
   this.fountainJets=mesh(g,jets,0xccebf1,0,0,baseZ+.66);
   }
  } else {
   const steel=plan.model==='steelworker';
   const color=steel?0x78736a:0x594c36;
   const height=steel?3.6:2.5;
   box(g,0,0,.65,3.7,3.1,1.3,0x89847e);
   box(g,0,0,1.45,2.5,2.2,.52,0x6c6660);
   round(g,0,0,1.7+height*.63,height*.25,height*.16,height*.30,color);
   round(g,0,0,1.7+height*.94,height*.12,height*.13,height*.14,color);
   for(const side of [-1,1]){
    round(g,side*height*.10,0,1.7+height*.24,height*.082,height*.08,height*.26,color);
    const arm=round(g,side*height*.25,0,1.7+height*.54,height*.075,height*.09,height*.235,color);
    arm.rotation.y=side*(steel?.2:.38);
   }
   if(steel&&plan.inscription){
    const signX=6.9, ground=elevationAt(signX,0), signZ=ground+1.32;
    box(g,signX,0,ground+.24,8.6,1.16,.48,0x8f8a82);
    box(g,signX,0,signZ,8.1,.38,1.57,0x343e3b);
    if(typeof document!=='undefined'){
     const canvas=document.createElement('canvas');
     canvas.width=640;canvas.height=128;
     const ctx=canvas.getContext('2d');
     if(ctx){
      ctx.fillStyle='#fbf0db';ctx.font='bold 91px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(plan.inscription.toUpperCase(),320,67);
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
      const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
      materials.set('steelworker-inscription',material);
      for(const side of [-1,1]){
       const label=new T.Mesh(new T.PlaneGeometry(7.65,1.5),material);
       label.name='Белорецк';
       label.rotation.x=Math.PI/2;label.rotation.y=side>0?Math.PI:0;
       label.position.set(signX,side*.2,signZ);
       g.add(label);
      }
     }
    }
   }
  }
  scene.add(g);
  this.materials=materials;
 }
 update(dt) {
  if(!this.cars.length&&!this.fountainJets)return;
  this.elapsed+=dt;
  if(this.fountainJets)this.fountainJets.scale.z=1+.12*Math.sin(this.elapsed*2.5);
  for(const [index,car] of this.cars.entries()){
   const theta=this.elapsed*(.16+index*.016)+index*2.15;
   const x=57*Math.cos(theta),y=5.2*Math.sin(theta);
   car.position.set(x,y,this.elevationAt(x,y));
   car.rotation.z=Math.atan2(5.2*Math.cos(theta),-57*Math.sin(theta));
  }
 }
 dispose() {
  this.group.removeFromParent();
  this.group.traverse(object=>object.geometry?.dispose());
  for(const material of this.materials.values()){
   material.map?.dispose();
   material.dispose();
  }
 }
}

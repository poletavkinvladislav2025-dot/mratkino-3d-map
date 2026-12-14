import * as T from 'three';

export class PondBathingModel {
 constructor(scene,season){
  this.group=new T.Group();
  this.group.name='beloretsk-pond-bathing';
  const build=(parent,geometry,color,x=0,y=0,z=0)=>{
   const material=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.72});
   const mesh=new T.Mesh(geometry,material);
   mesh.position.set(x,y,z);
   parent.add(mesh);
   return mesh;
  };
  this.winter=new T.Group();
  this.winter.name='pond-ice-and-opening';
  this.summer=new T.Group();
  this.summer.name='pond-open-water';
  this.group.add(this.winter,this.summer);

  const ice=new T.Shape();
  ice.absellipse(0,0,9,6,0,2*Math.PI,false);
  const opening=new T.Path();
  opening.setFromPoints([[-1.9,-1.2],[-1.9,1.2],[1.9,1.2],[1.9,-1.2]].map(([x,y])=>new T.Vector2(x,y)));
  opening.closePath();
  ice.holes.push(opening);
  this.ice=build(this.winter,new T.ShapeGeometry(ice,20),0xd5e7ee,0,0,.13);
  this.iceOutline=[];
  const vertices=this.ice.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i);
   if(Math.abs(x)>2||Math.abs(y)>1.3)this.iceOutline.push({i,x,y});
  }
  build(this.winter,new T.PlaneGeometry(3.8,2.4),0x174969,0,0,.11);
  for(const side of [-1,1]){
   build(this.winter,new T.BoxGeometry(4,.17,.11),0x94785c,0,side*1.24,.22);
   build(this.winter,new T.BoxGeometry(.17,2.6,.11),0x94785c,side*1.99,0,.22);
   const rail=build(this.winter,new T.CylinderGeometry(.055,.055,1.45,8),0x869fab,1.55,side*.53,.52);
   rail.rotation.x=1;
  }

  this.swimmers=[[-2.3,.6,0xe2614d],[2.5,-1.1,0xf2cb57]].map(([x,y,cap])=>{
   const swimmer=new T.Group();
   this.summer.add(swimmer);
   build(swimmer,new T.SphereGeometry(.15,8,6),cap,0,0,.27);
   build(swimmer,new T.SphereGeometry(.23,8,6).scale(1.25,.6,.35),0xcda283,0,-.16,.14);
   build(swimmer,new T.RingGeometry(.31,.34,18).scale(1,.7,1),0x83bdcc,0,0,.1);
   swimmer.position.set(x,y,0);
   return {swimmer,x,y};
  });
  this.elapsed=0;
  this.setSeason(season);
  scene.add(this.group);
 }
 setSeason(season,animate=false){
  if(this.season===season)return;
  this.season=season;
  this.winter.visible=season!=='summer';
  this.summer.visible=season==='summer';
  this.freeze=animate&&this.winter.visible ? .72 : 1;
  this.resizeIce();
 }
 resizeIce(){
  const vertices=this.ice.geometry.attributes.position;
  for(const {i,x,y} of this.iceOutline)vertices.setXY(i,x*this.freeze,y*this.freeze);
  vertices.needsUpdate=true;
 }
 update(dt){
  if(this.winter.visible){
   if(this.freeze<1){
    this.freeze=Math.min(1,this.freeze+.18*dt);
    this.resizeIce();
   }
   return;
  }
  this.elapsed+=dt;
  for(const [i,{swimmer,x,y}] of this.swimmers.entries()){
   const phase=this.elapsed*.6+i*Math.PI;
   swimmer.position.set(x+Math.sin(phase)*.62,y+Math.cos(phase)*.43,.025*Math.sin(phase*2));
  }
 }
 dispose(){
  this.group.removeFromParent();
  this.group.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
 }
}

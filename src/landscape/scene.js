import {MooseMonument} from './moose-model.js';
import {ShulganCave,BortTree} from './shulgan-models.js';
import {LANDMARKS,landmarkColumns} from './landmark-plan.js';
import {MalinovayaRockModel} from './malinovaya-rock-model.js';
import {MALINOVAYA_ROCKS,rockFrame} from './malinovaya-rock-plan.js';
import {WaterTowerModel,WATER_TOWER} from './water-tower.js';
import {RodeoModel} from './rodeo-model.js';
import {RODEO,rodeoFrame} from './rodeo-plan.js';
import * as T from 'three';
import {CityLandmark} from './city-landmark.js';
import {PondBathingModel} from './pond-bathing-model.js';
import {cityBuildingParts} from './city-building.js';
import {saplingPlacements} from '../resort-scene-data.js';
import {EthnoparkModel} from './ethnopark-model.js';
import {ethnopark as ethno} from './ethnopark-settings.js';
/** One bounded shared renderer for automatic static forest and the unique park. */
export class LandscapeScene{
 constructor(map,ml,{budget,mobile,onStats}){Object.assign(this,{map,ml,budget,mobile,onStats});this.id='regional-landscape';this.type='custom';this.renderingMode='3d';this.resources=new Set();this.stats={trees:0,frames:0,deer:0,elapsed:0};this.points=[];this.animating=false;this.forestVisible=true;this.disposed=false;this.elevations=new Map();this.landmarks=new Map();}
 onAdd(map,gl){this.origin=this.ml.MercatorCoordinate.fromLngLat(map.getCenter(),0);this.units=this.origin.meterInMercatorCoordinateUnits();this.scene=new T.Scene();this.camera=new T.Camera();this.scene.add(new T.AmbientLight(0xe0e8df,2));const sun=new T.DirectionalLight(0xfff3dd,2.4);sun.position.set(-120,-160,260);this.scene.add(sun);this.renderer=new T.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:false});this.renderer.autoClear=false;this.renderer.outputColorSpace=T.SRGBColorSpace;this.matrix=new T.Matrix4();this.transform=new T.Matrix4().makeTranslation(this.origin.x,this.origin.y,0).scale(new T.Vector3(this.units,-this.units,this.units));this.dummy=new T.Object3D();this.makeTrees();this.last=0;this.refresh();}
 makeTrees(){const mat=c=>{const m=new T.MeshLambertMaterial({color:c,flatShading:true});this.resources.add(m);return m;},batch=(g,m)=>{this.resources.add(g);const o=new T.InstancedMesh(g,m,this.budget.trees);o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);this.scene.add(o);return o;};
  this.trunks=batch(new T.CylinderGeometry(.22,.36,1,6).rotateX(Math.PI/2),mat(0x89725b));this.wind={value:0};const foliage=mat(0xffffff);foliage.onBeforeCompile=shader=>{shader.uniforms.vbTime=this.wind;shader.vertexShader='uniform float vbTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(vbTime * .65 + instanceMatrix[3].x * .017) * .065 * max(position.z + .5, 0.0);');};
  const profile=[[0,-.5],[.88,-.44],[.6,-.31],[1,-.27],[.5,-.1],[.76,-.06],[.35,.15],[.52,.17],[.2,.34],[.28,.36],[0,.5]].map(p=>new T.Vector2(...p));
  this.crowns=[batch(new T.LatheGeometry(profile,6).rotateX(Math.PI/2),foliage),batch(new T.IcosahedronGeometry(.5,1),foliage),batch(new T.LatheGeometry([[0,-.5],[.6,-.45],[1,-.2],[.9,.15],[.4,.4],[0,.5]].map(p=>new T.Vector2(...p)),7).rotateX(Math.PI/2),foliage),batch(new T.LatheGeometry([[0,-.5],[.6,-.4],[.85,-.1],[.75,.2],[.3,.44],[0,.5]].map(p=>new T.Vector2(...p)),7).rotateX(Math.PI/2),foliage)];
 }
 local(ll){const p=this.ml.MercatorCoordinate.fromLngLat(ll);return [(p.x-this.origin.x)/this.units,(this.origin.y-p.y)/this.units];}
 elevation(ll){const key=ll.map(n=>n.toFixed(6)).join(',');if(this.elevations.has(key))return this.elevations.get(key);const z=this.map.queryTerrainElevation(ll);if(Number.isFinite(z))this.elevations.set(key,z);if(this.elevations.size>this.budget.trees*3)this.elevations.delete(this.elevations.keys().next().value);return Number.isFinite(z)?z:null;}
 setSaplings(data){if(this.saplingData===data)return;this.saplingData=data;this.saplings=data?saplingPlacements(data).map((p,i)=>[...p.lngLat,i*71+41937,5,p.height,p.radius]):[];}
 setTrees(points){this.points=points;this.refresh();}
 refresh(){if(this.disposed||!this.trunks)return;const counts=[0,0,0,0],put=(mesh,i,pos,scale,r)=>{this.dummy.position.set(...pos);this.dummy.rotation.set(0,0,r);this.dummy.scale.set(...scale);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);};let total=0;
  for(const [lon,lat,seed,type,specialHeight,specialRadius] of [...(this.saplings||[]),...this.points]){if(total>=this.budget.trees)break;const z=this.elevation([lon,lat]);if(z===null)continue;const coordinate=this.ml.MercatorCoordinate.fromLngLat([lon,lat],z),zWorld=coordinate.z/this.units,unitScale=coordinate.meterInMercatorCoordinateUnits()/this.units;const [x,y]=this.local([lon,lat]),h=specialHeight||17+seed%1200/100,r=specialRadius||3.1+(seed>>>8)%190/100,variant=type===5?0:type===0?(seed%2?0:2):type===1?(seed%2?1:3):type===4?2:seed%4,rotation=(seed%628)/100,hh=type===4?20+seed%1000/100:h;
   put(this.trunks,total,[x,y,zWorld+hh*.3*unitScale],[unitScale,unitScale,hh*.6*unitScale],rotation);const mesh=this.crowns[variant],i=counts[variant]++,crownHeight=hh*[.86,.62,.68,.72][variant],crownCenter=hh*[.56,.65,.64,.62][variant];put(mesh,i,[x,y,zWorld+crownCenter*unitScale],[r*(variant===1?2:1)*unitScale,r*(variant===1?1.7:.9)*unitScale,crownHeight*unitScale],rotation);mesh.setColorAt(i,new T.Color((this.season==='summer'?[0x3d6745,0x597b43,0x497653,0x708446]:[0x3d614a,0x56734e,0x486d56,0x6b7b52])[(seed>>>5)%4]));total++;
  }
  this.trunks.count=total;this.trunks.instanceMatrix.needsUpdate=true;this.crowns.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});this.stats.trees=total;this.map.triggerRepaint();this.onStats(this.stats);
 }
 showPark(show){if(!show){if(this.park){this.park.dispose();this.park=null;}this.stats.deer=0;return;}
  const currentZ=this.map.queryTerrainElevation(ethno.center);let previousHerd,elapsed;if(this.park&&Number.isFinite(currentZ)&&Math.abs(currentZ-this.parkBase)>0.3){previousHerd=this.park.herd;elapsed=this.park.elapsed;this.park.dispose();this.park=null;}if(this.park){this.park.update(0);return;}if(!this.map.isSourceLoaded('dem'))return;const z=currentZ;if(z===null)return;const center=this.local(ethno.center),cos=Math.cos(ethno.center[1]*Math.PI/180),angle=ethno.bearing*Math.PI/180;
  this.park=new EthnoparkModel(this.scene,(x,y)=>{const xx=x*Math.cos(angle)-y*Math.sin(angle),yy=x*Math.sin(angle)+y*Math.cos(angle),ll=[ethno.center[0]+xx/(111320*cos),ethno.center[1]+yy/111320];const value=this.map.queryTerrainElevation(ll);return Number.isFinite(value)?value:z;});this.park.group.position.set(...center,0);this.park.group.scale.setScalar(this.ml.MercatorCoordinate.fromLngLat(ethno.center).meterInMercatorCoordinateUnits()/this.units);this.parkBase=z;this.park.group.rotation.z=angle;if(previousHerd){this.park.herd=previousHerd;this.park.elapsed=elapsed;this.park.update(0);}this.stats.deer=ethno.deer.count;this.map.triggerRepaint();this.onStats(this.stats);
 }
 showRodeo(show,revision=0){
  if(!show){if(this.rodeo){this.rodeo.dispose();this.rodeo=null;}this.stats.freestylers=0;return;}
  if(!this.map.isSourceLoaded('dem'))return;const elevation=this.map.queryTerrainElevation(RODEO.center);if(!Number.isFinite(elevation))return;
  if(this.rodeo&&(Math.abs(elevation-this.rodeoBase)>.4||revision!==this.rodeoRevision)){const elapsed=this.rodeo.elapsed;this.rodeo.dispose();this.rodeo=null;this.rodeoElapsed=elapsed;}
  if(!this.rodeo){this.rodeo=new RodeoModel(this.scene,(x,y)=>{const z=this.map.queryTerrainElevation(rodeoFrame.toLngLat([x,y]));return Number.isFinite(z)?z:elevation;},{mobile:this.mobile});this.rodeo.group.position.set(...this.local(RODEO.center),0);this.rodeo.group.scale.setScalar(this.ml.MercatorCoordinate.fromLngLat(RODEO.center).meterInMercatorCoordinateUnits()/this.units);this.rodeo.elapsed=this.rodeoElapsed||0;this.rodeo.update(0);this.rodeoBase=elevation;this.rodeoRevision=revision;this.stats.freestylers=this.rodeo.count;this.map.triggerRepaint();}
 }
 showRocks(show,revision=0){
  if(!show){this.rocks?.dispose();this.rocks=null;return;}
  const base=this.map.queryTerrainElevation(MALINOVAYA_ROCKS.center);if(!Number.isFinite(base)||base===0&&!this.map.isSourceLoaded('dem'))return;
  if(this.rocks&&(this.rocksRevision!==revision||Math.abs(base-this.rocksBase)>.4)){this.rocks.dispose();this.rocks=null;}
  if(!this.rocks){this.rocks=new MalinovayaRockModel(this.scene,(x,y)=>{const z=this.map.queryTerrainElevation(rockFrame.toLngLat([x,y]));return Number.isFinite(z)?z:base;});this.rocks.group.position.set(...this.local(MALINOVAYA_ROCKS.center),0);this.rocks.group.scale.setScalar(this.ml.MercatorCoordinate.fromLngLat(MALINOVAYA_ROCKS.center).meterInMercatorCoordinateUnits()/this.units);this.rocksRevision=revision;this.rocksBase=base;this.map.triggerRepaint();}
 }
 showWaterTower(show,detailed=true){
  if(!show){this.tower?.dispose();this.tower=null;return;}
  const z=this.map.queryTerrainElevation(WATER_TOWER.center);if(!Number.isFinite(z)||z===0&&!this.map.isSourceLoaded('dem'))return;
  if(this.tower?.detailed!==detailed){
   this.tower?.dispose();
   this.tower=new WaterTowerModel(this.scene,detailed);
  }
  const scale=this.ml.MercatorCoordinate.fromLngLat(WATER_TOWER.center).meterInMercatorCoordinateUnits()/this.units;
  this.tower.group.position.set(...this.local(WATER_TOWER.center),z*scale);this.tower.group.scale.setScalar(scale);this.map.triggerRepaint();
 }
 showLandmarks(ids,revision=0,cityDetailed=true){
  const wanted=new Set(ids);
  for(const [id,entry] of this.landmarks)if(!wanted.has(id)){entry.model.dispose();this.landmarks.delete(id);}
  for(const plan of LANDMARKS.filter(p=>wanted.has(p.id))){
   const z=this.map.queryTerrainElevation(plan.center);if(!Number.isFinite(z)||z===0&&!this.map.isSourceLoaded('dem'))continue;
   const detailed=plan.kind!=='city-landmark'||cityDetailed;
   let entry=this.landmarks.get(plan.id);if(entry&&(entry.detailed!==detailed||Math.abs(entry.z-z)>.4||plan.kind==='rocks'&&entry.revision!==revision)){entry.model.dispose();this.landmarks.delete(plan.id);entry=null;}
   if(!entry){const height=(x,y)=>{const value=this.map.queryTerrainElevation(plan.frame.toLngLat([x,y]));return Number.isFinite(value)?value:z;};const angle=(plan.bearing||0)*Math.PI/180;
    const elevationAt=(x,y)=>height(x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle))-z;
    const buildings=cityBuildingParts(plan);
    const model=plan.model==='pond-bathing'?new PondBathingModel(this.scene,this.season):plan.kind==='city-landmark'?new CityLandmark(this.scene,plan,{mobile:this.mobile,elevationAt,buildings,detailed}):plan.kind==='moose'?new MooseMonument(this.scene):plan.kind==='cave'?new ShulganCave(this.scene):plan.kind==='bort'?new BortTree(this.scene):new MalinovayaRockModel(this.scene,height,{id:plan.id+'-rocks',columns:h=>landmarkColumns(plan,h)});entry={model,z,revision,buildings,detailed};this.landmarks.set(plan.id,entry);}
   const scale=this.ml.MercatorCoordinate.fromLngLat(plan.center).meterInMercatorCoordinateUnits()/this.units;const placed=plan.kind!=='rocks';entry.model.group.position.set(...this.local(plan.center),placed?z*scale:0);entry.model.group.scale.setScalar(scale);if(placed)entry.model.group.rotation.z=(plan.bearing||0)*Math.PI/180;
  }
  this.map.triggerRepaint();
 }
 setSeason(season){if(this.season===season)return;this.season=season;this.landmarks.get('beloretsk-pond-bathing')?.model.setSeason(season,this.animating);this.refresh();}
 setAnimation(value){if(this.animating===value)return;this.animating=value;this.last=0;this.schedule();this.map.triggerRepaint();}
 setForest(value){if(this.forestVisible===value)return;this.forestVisible=value;this.trunks.visible=value;this.crowns.forEach(m=>m.visible=value);this.map.triggerRepaint();}
 schedule(){clearTimeout(this.timer);this.timer=null;if(this.disposed||!this.animating||document.hidden)return;this.timer=setTimeout(()=>{this.timer=null;if(!this.disposed)this.map.triggerRepaint();},1000/(this.mobile?15:22));}
 render(gl,args){if(this.disposed)return;const now=performance.now(),dt=this.animating&&!document.hidden&&this.last?Math.min(.1,(now-this.last)/1000):0;this.last=this.animating?now:0;
  if(dt){if(this.rodeo)this.rodeo.update(dt);this.landmarks.get('beloretsk-airport')?.model.update(dt);this.landmarks.get('metallurgists-square')?.model.update(dt);this.landmarks.get('beloretsk-pond-bathing')?.model.update(dt);this.stats.elapsed+=dt;this.wind.value=this.stats.elapsed;this.behaviorClock=(this.behaviorClock||0)+dt;if(this.park&&this.map.getZoom()>=ethno.lod.animate&&this.behaviorClock>=.09){this.park.update(Math.min(.15,this.behaviorClock));this.behaviorClock=0;}}
  if(this.park)this.park.update(0);
  this.camera.projectionMatrix.copy(this.matrix.fromArray(args.defaultProjectionData.mainMatrix)).multiply(this.transform);this.renderer.resetState();this.renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);this.renderer.render(this.scene,this.camera);this.renderer.resetState();this.stats.frames++;this.schedule();
 }
 onRemove(){if(this.disposed)return;this.disposed=true;clearTimeout(this.timer);this.park?.dispose();this.park=null;this.rodeo?.dispose();this.rodeo=null;this.tower?.dispose();this.tower=null;this.rocks?.dispose();this.rocks=null;this.landmarks.forEach(e=>e.model.dispose());this.landmarks.clear();[this.trunks,...(this.crowns||[])].forEach(m=>m?.dispose());this.resources.forEach(r=>r.dispose());this.elevations.clear();this.renderer?.dispose();}
}

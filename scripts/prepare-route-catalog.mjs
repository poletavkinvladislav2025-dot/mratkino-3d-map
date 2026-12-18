import {DIRECTION_ROUTES} from '../src/region/directions.js';
import fs from 'node:fs';
import {PLACES,byId} from '../src/region/presets.js';
import {routeSitePage,routeSiteLinkLabel} from '../src/region/site-pages.js';
import {LONG_DISTANCE_ROUTES} from '../src/region/long-distance.js';
import {content,routeName,routeDescription} from '../src/region/card-content.js';
import {classification,pisteId} from '../src/region/piste-catalog.js';
import {HIKING_COLORS} from '../src/region/route-colors.js';
import {directionChoiceLabel} from '../src/region/route-controls.js';
const read=p=>JSON.parse(fs.readFileSync('public/'+p));
const bounds=features=>{const points=[];const visit=c=>{if(typeof c[0]==='number')points.push(c);else c.forEach(visit);};features.forEach(f=>visit(f.geometry.coordinates));return [[Math.min(...points.map(c=>c[0])),Math.min(...points.map(c=>c[1]))],[Math.max(...points.map(c=>c[0])),Math.max(...points.map(c=>c[1]))]];};
const routes=[];
routes.push(...DIRECTION_ROUTES.map(route=>({...route,choiceLabel:directionChoiceLabel(route)})));
for(const r of LONG_DISTANCE_ROUTES)routes.push({id:'long-distance/'+r.id,placeId:'all',title:r.name,description:r.description,color:r.color,asset:r.asset,displayAsset:r.asset.replace('.geojson','-display.geojson'),bounds:r.bounds,distanceM:r.distanceKm*1000,sourcePage:r.sourcePage,...(r.distanceLabel?{distanceLabel:r.distanceLabel}:{}),category:'hiking',minZoom:0});
for(const [placeId,asset] of [['mratkino','live/trails.geojson'],['abzakovo','region/abzakovo/trails.geojson']]){const groups=new Map();for(const f of read(asset).features.filter(f=>f.geometry.type==='LineString'&&(placeId==='mratkino'?/^[ЮС][1-4]$/.test(f.properties.name)&&f.properties.name!=='Ю5':['1','2','3','4','5','7','8','9','10','11','12','13'].includes(f.properties.number)))){const id=pisteId(placeId,f.properties);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(f);}for(const [id,features] of groups){const p=features[0].properties;routes.push({id,placeId,title:placeId==='mratkino'?'Трасса '+p.name:'Трасса №'+p.number,description:placeId==='mratkino'&&p.name==='С1'?'Закрыта · не обслуживается. Участок зарастает молодыми елями.':'Горнолыжная трасса комплекса '+(placeId==='mratkino'?'Мраткино.':'Абзаково.'),color:classification(placeId,p).color,asset,featureIds:features.map(f=>f.properties.id),bounds:bounds(features),category:'ski',closed:placeId==='mratkino'&&p.name==='С1',minZoom:12});}}
for(const [placeId,asset] of [['mratkino','live/lifts.geojson'],['abzakovo','region/abzakovo/lifts.geojson']])for(const f of read(asset).features.filter(f=>f.geometry.type==='LineString'))routes.push({id:placeId+'/lift/'+f.properties.id,placeId,title:f.properties.name||'Подъёмник',description:f.properties.tags?.aerialway==='chair_lift'?'Кресельный подъёмник.':'Тарельчатый бугельный подъёмник.',color:'#806b9e',asset,featureId:f.properties.id,bounds:bounds([f]),category:'lift',minZoom:12});
for(const place of PLACES.filter(p=>p.geometryUrl)){const data=read(place.geometryUrl);for(const f of data.features.filter(f=>['LineString','MultiLineString'].includes(f.geometry.type))){const p=f.properties;routes.push({id:p.routeId,placeId:place.id,title:routeName(p),description:routeDescription(place.id,p),color:p.category==='lift'?'#806b9e':p.category==='nordic'?'#9c5f26':['tubing','training'].includes(p.category)?'#8b7298':classification(place.id,p).color,asset:place.geometryUrl,featureId:p.id,bounds:bounds([f]),category:p.category,minZoom:12});}}
const publishedRoutes=routes.map(route=>{
 const place=byId(route.mapPlaceId||route.placeId),siteUrl=routeSitePage(route,place);
 return siteUrl?{...route,siteUrl,siteLabel:routeSiteLinkLabel(place)}:route;
});
fs.writeFileSync('public/integration/route-catalog.json',JSON.stringify({version:1,routes:publishedRoutes})+'\n');
console.log('Shared route catalog:',routes.length,'walking, long-distance and resort routes');

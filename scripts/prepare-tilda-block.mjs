import {directionPlace,defaultDirectionRoute,DIRECTION_PLACES,DIRECTION_ROUTES,PLACE_ONLY_ROUTES} from '../src/region/directions.js';
/** Reuse the owner's ordinary-map card UI with the SAME data as the existing 3D map. */
import fs from 'node:fs';
import {PLACES} from '../src/region/presets.js';
import {publicPlaceDirections,placeKind} from '../src/region/card-content.js';
import {sitePage,isNeighbor,kmFromCity} from '../src/region/site-pages.js';
import {boundsFor} from '../src/map-data.js';
import {nearbyPlaces} from '../src/region/nearby-places.js';
import {resortSlopes} from '../src/region/route-controls.js';
const resortBounds=Object.fromEntries([['mratkino','live'],['abzakovo','region/abzakovo']].map(([id,path])=>{
 const features=['trails','lifts'].flatMap(name=>JSON.parse(fs.readFileSync(`public/${path}/${name}.geojson`)).features);
 return [id,boundsFor(features).flat()];
}));
const legacyId=p=>p.sourceRecord?.sourceId||p.id;
const byId=new Map(PLACES.map(p=>[p.id,p]));
const catalog=PLACES.map(p=>({id:legacyId(p),canonicalId:p.id,kind:p.kind,...(p.railwayIcon?{railwayIcon:p.railwayIcon}:{}),name:p.name,type:isNeighbor(p)?'Соседний курорт':placeKind(p.kind),...(isNeighbor(p)?{neighbor:true,distanceKm:kmFromCity(p)}:{}),desc:p.description||'',coords:[p.coordinates[1],p.coordinates[0]],zoom:p.kind==='stamp-point'?16:p.kind==='resort'?13:15,...(Array.isArray(p.bounds)&&p.bounds.length===4?{bounds:p.bounds}:{}),url:sitePage(p)||p.sourceRecord?.url||p.url||(/^https:\/\/(www\.)?visitbeloretsk\.ru\//.test(p.sourceUrl||'')?p.sourceUrl:''),photos:(p.photos?.length?p.photos:p.photo?[{url:p.photo,alt:p.name}]:[]).map(p=>({src:p.url,alt:p.alt||'',...(p.caption?{caption:p.caption}:{}),...(Number.isFinite(p.focusY)?{focusY:p.focusY}:{})})),...(p.kind==='stamp-point'?{sellsPassports:p.sellsPassport===true,isStampFree:p.sellsPassport===false,passportInfo:p.conditions||'',stamps:p.stamps.map(s=>({name:s.name,...(s.placeId&&byId.has(s.placeId)?{locationId:legacyId(byId.get(s.placeId))}:{})}))}:{} )}));
for(const entry of catalog){
 const place=byId.get(entry.canonicalId);
 if(place.address)entry.address=place.address;
 if(place.photoReference)entry.photoReference=place.photoReference;
 if(resortBounds[entry.id])entry.bounds=resortBounds[entry.id];
 entry.directionsUrl=publicPlaceDirections(place);
 const nearby=nearbyPlaces(place);
 if(nearby.length)entry.nearby=nearby.map(item=>({id:legacyId(item.place),label:item.label}));
 if(place.access||place.visit?.details)entry.details={...(place.access?{'Доступ':place.access}:{}),...place.visit?.details};
 if(place.references?.length)entry.references=place.references;
 if(place.visit?.actions)entry.actions=place.visit.actions.map(({placeId,...action})=>placeId?{...action,placeId:legacyId(byId.get(placeId))}:action);
 const route=defaultDirectionRoute(place.id)||DIRECTION_ROUTES.find(r=>r.mapPlaceId===place.id);
 if(route?.hasGeometry)entry.featuredTrack=route.id;
}
fs.writeFileSync('public/integration/map-catalog.json',JSON.stringify(catalog,null,2)+'\n');
const walking=DIRECTION_ROUTES.filter(r=>r.hasGeometry);
const counts={places:catalog.filter(p=>p.kind!=='stamp-point').length,neighbors:catalog.filter(p=>p.neighbor).length,points:catalog.filter(p=>p.kind==='stamp-point').length,routes:walking.length};
const markup=fs.readFileSync('src/integration/yandex-template.html','utf8');
const dockStyles=fs.readFileSync('src/map-dock.css','utf8');
const adapter=fs.readFileSync('docs/snippets/yandex-adapter.js','utf8').replaceAll('window.VisitBeloretskYandex','scope.VisitBeloretskYandex').replaceAll('window.dispatchEvent','scope.dispatchEvent');
const runtime=fs.readFileSync('src/integration/yandex-runtime.js','utf8').replaceAll('document.getElementById','scope.getElementById').replaceAll('document.querySelector','scope.querySelector').replaceAll("window.dispatchEvent(new Event('vb-yandex-ready'))", "scope.dispatchEvent(new Event('vb-yandex-ready'))").replaceAll('window.VisitBeloretskYandex','scope.VisitBeloretskYandex').replaceAll('window.dispatchEvent','scope.dispatchEvent').replace('/* @YandexAdapter */',adapter);
const routeRuntime=fs.readFileSync('src/integration/yandex-route-lines.js','utf8').replace('export function','function')+'\n'+fs.readFileSync('src/integration/yandex-routes.js','utf8');
// The ordinary map now runs on OpenStreetMap (MapLibre); the Yandex SDK loader stays in the repository but is not shipped.
const sdkRuntime=fs.readFileSync('src/integration/osm-ymaps.js','utf8');
const markerRuntime=fs.readFileSync('src/place-marker-icons.js','utf8').replaceAll('export ','');
const imageryRuntime=fs.readFileSync('src/imagery.js','utf8').replaceAll('export ','');
const dockRuntime=fs.readFileSync('src/map-dock.js','utf8').replaceAll('export function','function');
const focusRuntime=fs.readFileSync('src/map-visible-area.js','utf8').replaceAll('export function','function');
const searchRuntime=fs.readFileSync('src/region/map-search.js','utf8').replaceAll('export function','function');
const routeControlsRuntime=fs.readFileSync('src/region/route-controls.js','utf8').replaceAll('export ','');
const vendorStyles=fs.readFileSync('src/integration/yandex-styles.js','utf8');
const pageNavigation=fs.readFileSync('src/integration/tilda-page-navigation.js','utf8');
const output=`/* Generated by scripts/prepare-tilda-block.mjs; do not edit. */
(function(){
'use strict';
const script=document.currentScript,config=script.dataset,base=new URL('.',script.src);
const query=new URLSearchParams(location.search),sharedSelection=['3d','yandex'].includes(query.get('mapMode'))&&query.has('placeId');
const embeddedPlace=config.placeId||config.place,embeddedRoute=config.routeId||config.route;
config.routeScope=embeddedRoute||embeddedPlace&&embeddedPlace!=='all'?'1':'0';
config.route=query.get('routeId')||(sharedSelection?'':embeddedRoute)||'';
config.place=(sharedSelection?query.get('placeId'):embeddedPlace||query.get('placeId'))||'';
const defaults=${JSON.stringify(Object.fromEntries(DIRECTION_PLACES.flatMap(p=>[[p.placeId,p.defaultRouteId],[p.mapPlaceId,p.defaultRouteId]])))};
if(!config.route&&config.place&&!sharedSelection)config.route=defaults[config.place]||'';
const placeOnly=${JSON.stringify(PLACE_ONLY_ROUTES)};
if(placeOnly[config.route]){config.place=placeOnly[config.route];config.route='';}
// Idempotent upgrade: retired scripts keep their own DOM and cannot reach the new shadow tree.
if(document.querySelector('.vb-map-complete[data-vb-current]'))return;
const previousIntro=document.querySelector('.vb-t1__intro'),showIntro=previousIntro?getComputedStyle(previousIntro).display!=='none'&&previousIntro.getBoundingClientRect().height>0:(!config.place||config.place==='all')&&!config.route;
for(const retired of document.querySelectorAll('.vb-t1,#vb-map-modes,.vb-map-unified-frame')){
 const record=retired.closest('.t-rec'),target=record&&!record.contains(script)?record:retired;
 target.hidden=true;target.inert=true;target.setAttribute('aria-hidden','true');target.style.setProperty('display','none','important');
}
const record=script.closest('.t-rec');if(record)record.style.setProperty('background-color','#faf8f5','important');
const holder=document.createElement('div');holder.className='vb-map-complete';holder.dataset.vbCurrent='isolated-1';script.before(holder);
const scope=holder.attachShadow({mode:'open'});scope.innerHTML=${JSON.stringify(markup+'<style>'+dockStyles+'</style>')};
if(showIntro){const intro=scope.querySelector('.vb-t1__intro');intro.style.display='block';for(const tag of ['h1','p']){const old=previousIntro?.querySelector(tag),current=intro.querySelector(tag);if(old&&current)current.textContent=old.textContent;}}
${focusRuntime}
${dockRuntime}
${searchRuntime}
${routeControlsRuntime}
${imageryRuntime}
${markerRuntime}
const imageryStyle=document.createElement('style');imageryStyle.textContent=IMAGERY_CSS;scope.append(imageryStyle);scope.vbImagery={readConfig:readImageryConfig,switch:imagerySwitch};
${sdkRuntime}
${routeRuntime}
${runtime}
${vendorStyles}
mirrorYandexStyles(scope);
// Catalog is generated from PLACES, including the corrected tower and both Malinovaya IDs.
config.integrationBase=base.href;
mountYandex(${JSON.stringify(catalog)},config,scope);
scope.vbDock={nextDockLevel,updateDockLevel,bindDockSwipe};
scope.vbMapSearchGroups=mapSearchGroups;
scope.vbRouteChoiceDetail=routeChoiceDetail;
scope.vbResortSlopes=${JSON.stringify(resortSlopes)};
${pageNavigation}
if(script.closest('[data-tilda-project-id]'))bindTildaPageNavigation(holder,query.get('mapFocus')==='1');
const loader=document.createElement('script');loader.src=new URL('tilda-map-switch.js?v=tilda-navigation-2',base).href;for(const key of ['place','route','routeScope','view','autoFit','basemap'])if(config[key])loader.dataset[key]=config[key];loader.dataset.defaultMode=config.defaultMode||'yandex';loader.dataset.counts='${JSON.stringify(counts)}';loader.dataset.mapUrl=new URL('../?v=unified-nearby-v6',base).href;loader.vbScope=scope;holder.after(loader);
})();
`;
fs.writeFileSync('public/integration/tilda-map-block.js',output);
console.log(`Shared Tilda block: ${catalog.length} places/points, ${Buffer.byteLength(output)} bytes hosted outside Tilda`);

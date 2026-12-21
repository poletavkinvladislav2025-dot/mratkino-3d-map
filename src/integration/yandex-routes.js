function fitOrdinaryBounds(map,bounds,padding,maxZoom){
 map.container.fitToViewport?.();
 const {top,right,bottom,left}=padding;
 return map.setBounds(bounds.map(([lng,lat])=>[lat,lng]),{maxZoom,zoomMargin:[top,right,bottom,left],duration:mapFrameDuration()});
}

/* Shared route geometry, rendered by the ordinary map adapter. */
function createYandexRoutes(ymaps,map,config,onSelect,onError,loadCatalog){
 const base=config.integrationBase||new URL('.',document.currentScript?.src||location.href).href,cache=new Map(),pool=new Map();let routes=[],selected=null,view='places',serial=0,choice=0,timer,pointObjects=[],liftsVisible=false,pulseRoute=null;
 const boundsOf=coords=>coords.reduce((b,p)=>[[Math.min(b[0][0],p[0]),Math.min(b[0][1],p[1])],[Math.max(b[1][0],p[0]),Math.max(b[1][1],p[1])]],[[180,90],[-180,-90]]);
 const intersects=(a,b)=>a[0][0]<=b[1][0]&&a[1][0]>=b[0][0]&&a[0][1]<=b[1][1]&&a[1][1]>=b[0][1];
 function load(asset){if(!cache.has(asset))cache.set(asset,fetch(new URL('../'+asset,base)).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>data.features.flatMap((f,index)=>!['LineString','MultiLineString'].includes(f.geometry.type)?[]:(f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates).map((coords,line)=>({coords,bounds:boundsOf(coords),properties:f.properties,key:index+'/'+line})))).catch(e=>{cache.delete(asset);throw e;}));return cache.get(asset);}
 const resolve=id=>routes.find(r=>r.id===id||r.aliases?.includes(id));
 function drawPoints(){for(const p of pointObjects)map.geoObjects.remove(p);pointObjects=[];const route=resolve(selected);if(!route||view!=='places')return;for(const p of route.points||[]){const label=(p.role==='start-finish'?'Старт и финиш · ':p.role==='start'?'Старт · ':p.role==='goal'?'Цель · ':'')+p.name;const marker=new ymaps.Placemark([p.coordinates[1],p.coordinates[0]],{iconCaption:label,hintContent:label,balloonContent:label},{preset:'islands#darkGreenDotIcon',zIndex:300});map.geoObjects.add(marker);pointObjects.push(marker);}}
 async function getRoutes(){routes=await loadCatalog();return routes;}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>refresh().catch(onError),120);}
 async function refresh(){const turn=++serial;await getRoutes();if(turn!==serial)return;const selectedMeta=resolve(selected),entryRoute=config.route||config.routeId,entryPlace=config.place||config.placeId,scopePlace=selectedMeta?.placeId||resolve(entryRoute)?.placeId||entryPlace,isolated=config.routeScope!=='0'&&!!scopePlace&&scopePlace!=='all';const zoom=map.getZoom(),b=map.getBounds(),box=[[b[0][1]-.025,b[0][0]-.025],[b[1][1]+.025,b[1][0]+.025]],wanted=new Set(),highlighted=[];
  if(view==='places')await Promise.all(routes.filter(r=>r.hasGeometry!==false&&(r.category!=='lift'||liftsVisible||r.id===selectedMeta?.id)&&r.bounds&&(!isolated||r.placeId===scopePlace)&&(r.id===selectedMeta?.id||zoom>=r.minZoom&&intersects(r.bounds,box))).map(async r=>{
   const asset=r.displayAsset&&(r.placeId!=='all'||zoom>=7)?r.displayAsset:r.asset,data=await load(asset);if(turn!==serial)return;
   for(const f of data){if(r.featureId&&f.properties.id!==r.featureId||r.featureIds&&!r.featureIds.includes(f.properties.id)||!intersects(f.bounds,box))continue;
    const key=r.id+'/'+asset+'/'+f.key;wanted.add(key);let item=pool.get(key);
    if(!item){const line=new ymaps.Polyline(f.coords.map(p=>[p[1],p[0]]),{hintContent:r.title.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))},{strokeColor:r.color,strokeWidth:2.8,strokeOpacity:.95,strokeStyle:r.closed?'shortdash':'solid',zIndex:150});line.events.add('click',()=>onSelect(r.id));map.geoObjects.add(line);item={line,zoom:null};pool.set(key,item);}
    if(item.zoom!==zoom){let coords=f.coords.map(p=>[p[1],p[0]]),offset=f.properties.renderOffset||0;const projection=ymaps.projection?.wgs84Mercator;if(offset&&projection)coords=offsetRoutePixels(coords.map(p=>projection.toGlobalPixels(p,zoom)),offset).map(p=>projection.fromGlobalPixels(p,zoom));item.line.geometry.setCoordinates(coords);item.zoom=zoom;}
    const active=r.id===selectedMeta?.id;
    if(active)highlighted.push(item.line);
    item.line.options.set('strokeOpacity',selectedMeta&&!active ? .47 : .95);
    item.line.options.set('strokeWidth',active?(r.placeId==='all'?2.6:3.5):(r.placeId==='all'?1.7:2.8));item.line.options.set('zIndex',active?220:150);item.line.options.set('routeSelected',active);
   }
  }));
  if(turn!==serial)return;for(const [key,item] of pool)if(!wanted.has(key)){map.geoObjects.remove(item.line);pool.delete(key);}
  if(pulseRoute&&pulseRoute===selectedMeta?.id&&highlighted.length){pulseRoute=null;map.playRoutePulse?.(highlighted);}
 }
 function resetPulse(){pulseRoute=null;map.clearRoutePulse?.();}
 function fit(route=resolve(selected)){
  if(!route?.bounds)return;
  const element=map.container.getElement(),host=element.closest('.vb-t1__map'),card=host?.querySelector('.vb-route-detail:not([hidden])');
  const mobile=innerWidth<=640;
  const bottomDock=mobile||innerWidth<=960&&host?.classList.contains('vb-map-local');
  const padding=mapFramePadding(element.getBoundingClientRect(),card?.getBoundingClientRect(),bottomDock?'bottom':'right');
  if(mobile&&route.points?.length){
   const captions=[...element.querySelectorAll('.vb-osm-caption')];
   // Mobile point labels are centered below the marker.
   const side=Math.max(padding.left,...captions.map(label=>Math.ceil(label.offsetWidth/2)+6));
   const bottom=Math.max(padding.left,...captions.map(label=>label.offsetHeight+15));
   padding.bottom+=bottom-padding.left;
   padding.left=padding.right=side;
  }
  return fitOrdinaryBounds(map,route.bounds,padding,route.hasGeometry===false?13.5:16.5);
 }
 map.events.add('boundschange',schedule);schedule();
 return {get selected(){return selected;},getRoutes,fit,
  setLifts(visible){liftsVisible=visible;schedule();},
  setView(next){choice++;resetPulse();view=next;if(next!=='places')selected=null;drawPoints();return refresh().catch(onError);},
  clear(){choice++;resetPulse();selected=null;drawPoints();schedule();},
  async select(id,focus=true){
   const token=++choice;await getRoutes();if(token!==choice)return false;
   const route=resolve(id);if(!route)return false;
   const changed=resolve(selected)?.id!==route.id;
   resetPulse();selected=id;view='places';drawPoints();
   if(focus)await fit(route);
   if(token!==choice)return false;
   if(focus&&changed)pulseRoute=route.id;
   refresh().catch(onError);return true;
  },refresh};
}

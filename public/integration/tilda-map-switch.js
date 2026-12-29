/* Visit Beloretsk unified engine/filter switch. Origin-bound vb3d v1. */
(function(){
 'use strict';
 const script=document.currentScript,scope=script?.vbScope||document,bus=scope===document?window:scope,config=script?.dataset||{},mapURL=new URL(config.mapUrl||'https://poletavkinvladislav2025-dot.github.io/mratkino-3d-map/preview/unified/',document.baseURI).href;
 const note=document.createElement('div');note.id='vb-map-link-note';note.setAttribute('role','status');note.textContent='Подключаем карты…';script.before(note);const sourceRecord=scope===document?script.closest('.t-rec'):null;
 let attempts=0;
 function init(){
  const host=scope.querySelector('.vb-t1__map');if(!host){if(++attempts<40)return setTimeout(init,250);note.textContent='Не найден существующий блок Яндекс.Карты.';return;}
  if(scope.getElementById('vb-map-modes')){note.textContent='Замените прежний переключатель в T123 и обновите опубликованную страницу.';return;}
  const unified=!!scope.vbResortSlopes;host.classList.toggle('vb-map-unified',unified);
  // Tilda owns its address and navigation. Existing query links remain readable,
  // and the share action builds a link without editing the active page.
  const pageOwnsNavigation=!!(script.closest('[data-tilda-project-id]')||host.closest('[data-tilda-project-id]')||scope.host?.closest('[data-tilda-project-id]'));
  function writeMapURL(url,push=false){
   if(pageOwnsNavigation||url.href===location.href)return;
   if(push)history.pushState(history.state,'',url);
   else history.replaceState(history.state,'',url);
  }
  const root=host.closest('.vb-t1');root?.classList.add('vb-unified-root');
  const style=document.createElement('style');style.textContent=`
#vb-map-modes{display:flex;align-items:center;flex-wrap:wrap;gap:12px 20px;margin:0 0 14px;font:13px Arial,sans-serif;color:#234b38}
#vb-map-modes .vb-mode-group,#vb-map-modes .vb-filter-group{display:flex;gap:4px;align-items:center}
#vb-map-modes .vb-mode-group{padding:4px;border:1px solid #d2dfd4;border-radius:15px;background:#e8eee7}
#vb-map-modes :is(.vb-mode-group,.vb-filter-group) button{min-height:44px;padding:8px 14px;border:1px solid transparent;border-radius:10px;color:#29543b;background:transparent;font:inherit;cursor:pointer}
#vb-map-modes .vb-mode-group button{font-weight:600}
#vb-map-modes .vb-mode-group button[aria-pressed=true]{background:#17623f;color:#fff;border-color:#17623f;box-shadow:0 2px 5px #193f2820}
#vb-map-modes .vb-filter-group button{border-radius:22px;border-color:#d9e4d8;background:#fff}
#vb-map-modes .vb-filter-group button[aria-pressed=true]{background:#e7efe2;color:#234b38;border-color:#9db798;font-weight:600}
#vb-map-modes :is(.vb-mode-group,.vb-filter-group) button:hover{background:#dbe6d8}
#vb-map-modes .vb-mode-group button[aria-pressed=true]:hover{background:#125333}
#vb-map-modes button:focus-visible,#vb-map-modes select:focus-visible{outline:3px solid #bd854b;outline-offset:2px}
#vb-map-modes select{display:none;min-width:0;height:44px;padding:7px;border:1px solid #d4dfd0;border-radius:22px;color:#28503a;background:#fff;font:inherit}
#vb-map-modes .vb-short{display:none}.vb-unified-root .vb-t1__tabs{display:none!important}
#vb-map-link-note{font:13px/1.5 Arial,sans-serif;color:#3d604b}#vb-map-link-note:empty{display:none}
.vb-map-unified-frame{position:absolute;inset:0;width:100%;height:100%;display:block;border:0;z-index:100;background:#f4f7f2}.vb-map-unified-frame[hidden]{display:none!important}.vb-map-unified-3d>:not(.vb-map-unified-frame){visibility:hidden!important;pointer-events:none!important}
@media(max-width:640px){#vb-map-modes{font-size:12px}#vb-map-modes .vb-filter-group,#vb-map-modes .vb-full{display:none}#vb-map-modes .vb-short{display:inline}#vb-map-modes select{display:block;width:100%;font-size:16px}}`;
  (scope===document?document.head:scope).append(style);
  const origin=new URL(mapURL).origin,url=new URL(mapURL);url.searchParams.set('place',config.place||'all');if(config.route)url.searchParams.set('route',config.route);if(config.autoFit==='false')url.searchParams.set('autoFit','false');url.searchParams.set('embed','1');url.searchParams.set('externalSearch','1');if(unified)url.searchParams.set('externalControls','1');url.searchParams.set('parentOrigin',location.origin);
  const isScoped=config.routeScope==='0'?false:!!(config.route||config.place&&config.place!=='all');
  const bar=document.createElement('div');bar.id='vb-map-modes';bar.setAttribute('aria-label','Режим и объекты карты');
  const modes=document.createElement('div'),filters=document.createElement('div'),select=document.createElement('select');modes.className='vb-mode-group';modes.setAttribute('role','group');modes.setAttribute('aria-label','Способ отображения');filters.className='vb-filter-group';filters.setAttribute('role','group');filters.setAttribute('aria-label','Показать на карте');select.setAttribute('aria-label','Показать на карте');
  const switches=document.createElement('div');switches.className='vb-map-switches';
  function labeledSwitch(label,control){
   const group=document.createElement('div'),caption=document.createElement('span');
   group.className='vb-switch-field';caption.className='vb-switch-label';caption.textContent=label;caption.setAttribute('aria-hidden','true');
   group.append(caption,control);switches.append(group);
  }
  labeledSwitch('Вид карты',modes);
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;};
  const ordinary=button('Карта',()=>show('yandex')),three=button('3D-карта',()=>show('3d'));
  ordinary.innerHTML='<span class="vb-full">Карта</span><span class="vb-short">Карта</span>';three.innerHTML='<span class="vb-full">3D-карта</span><span class="vb-short">3D</span>';modes.append(ordinary,three);
  const views={places:'Места',stamps:'Где поставить штамп',passport:'Где купить паспорт'},viewButtons={};
  for(const [view,label] of Object.entries(views)){const b=button(label,()=>setView(view));b.dataset.filter=view;filters.append(b);viewButtons[view]=b;const option=document.createElement('option');option.value=view;option.textContent=label;select.append(option);}
  select.addEventListener('change',()=>setView(select.value));bar.append(switches,filters,select);host.before(bar);bar.after(note);
  const children=Array.from(host.children).map(el=>({el,inert:el.inert,aria:el.getAttribute('aria-hidden')}));
  const frame=document.createElement('iframe');frame.className='vb-map-unified-frame';frame.title='3D-карта Visit Beloretsk';frame.allow='fullscreen';frame.allowFullscreen=true;frame.hidden=true;host.append(frame);
  const params=new URLSearchParams(location.search),savedMode=params.get('mapMode');
  const toSource={malinovaya:'malinovaya1','malinovaya-3':'malinovaya',iremel:'bigIremel','inzerskie-zubchatki':'inzerskieZubchatki','maly-yamantau':'smallYamantau','arvyak-ryaz':'arvyakRyaz','arskiy-kamen':'arskiyKamen','sinie-skaly':'blueSky','kamennaya-rechka':'stoneyRiver',cut:'narrowGauge1'};
  let mode=['3d','yandex'].includes(savedMode)?savedMode:config.defaultMode==='3d'?'3d':'yandex',view=location.hash==='#map-stamps'?'stamps':Object.hasOwn(views,config.view)?config.view:'places',selected=config.place&&config.place!=='all'?(toSource[config.place]||config.place):null,selectedRoute=config.route||null,routeList=[],placeList=scope.vbPlaces||[],ready=false,loaded=false,sequence=0,internal=false,slowTimer,pendingFocus=false,layoutPending=false,activation=0;
  if(selected)selected=(placeList.find(p=>p.canonicalId===config.place)||placeList.find(p=>p.id===selected))?.id||selected;
  if(!selectedRoute&&selected&&placeList.find(p=>p.id===selected)?.kind==='stamp-point'&&view==='places')view='stamps';
  if(view!=='places')selectedRoute=null;
  const adapter=()=>bus.VisitBeloretskYandex?.version===1?bus.VisitBeloretskYandex:null;
  let basemap=['scheme','satellite'].includes(config.basemap||new URLSearchParams(location.search).get('basemap'))?(config.basemap||new URLSearchParams(location.search).get('basemap')):'scheme',basemapControl=null;
  function rememberBasemap(){const u=new URL(location.href);if(basemap==='satellite')u.searchParams.set('basemap',basemap);else u.searchParams.delete('basemap');writeMapURL(u);}
  function updateBasemap(){basemapControl?.update(basemap);}
  function applyBasemap(){if(mode==='3d'){send('setBasemap',{basemap});return;}const a=adapter();if(a?.getState?.()&&a.setBasemap)a.setBasemap(basemap).catch(()=>{basemap='scheme';updateBasemap();rememberBasemap();note.textContent='Снимки не загрузились. Показана схема.';});}
  function selectBasemap(value){basemap=value;updateBasemap();rememberBasemap();if(mode!=='3d'||ready)applyBasemap();}

  const searchBar=document.createElement('div');searchBar.className='vb-map-search';
  const searchBox=document.createElement('div');searchBox.className='vb-search-box';
  const searchInput=document.createElement('input');searchInput.type='search';searchInput.placeholder='Найти место';searchInput.setAttribute('aria-label','Найти место или маршрут');searchInput.setAttribute('role','combobox');searchInput.setAttribute('aria-autocomplete','list');searchInput.setAttribute('aria-expanded','false');searchInput.setAttribute('aria-controls','vb-search-results');searchInput.autocomplete='off';
  const results=document.createElement('div');results.id='vb-search-results';results.className='vb-search-results';results.setAttribute('role','listbox');results.setAttribute('aria-label','Места');results.hidden=true;
  const overview=button('Все места',()=>{if(isScoped){if(selectedRoute){if(mode==='3d')send('openRoute',{routeId:selectedRoute});else adapter()?.fitRoute?.();}else choosePlace(toSource[config.place]||config.place);return;}resetView(view);});overview.className='vb-search-reset';overview.setAttribute('aria-label','Общий вид карты');
  let nearby=null;
  const trails=document.createElement('details');trails.className='vb-trails';const summary=document.createElement('summary');summary.textContent='Тропы';trails.append(summary);const trailList=document.createElement('div');trailList.className='vb-trails-list';trails.append(trailList);
  overview.innerHTML='<span aria-hidden="true">↺</span><span class="vb-reset-text">Все места</span>';
  const tools=document.createElement('div');tools.className='vb-map-tools';tools.append(overview,trails);
  searchBox.append(searchInput,results);searchBar.append(searchBox,tools);bar.append(searchBar);
  const toolbar=document.createElement('div');toolbar.className='vb-map-toolbar';bar.before(toolbar);toolbar.append(bar);toolbar.after(note);
  const routeRecovery=document.createElement('div');routeRecovery.className='vb-route-recovery';routeRecovery.hidden=true;
  const recoveryText=document.createElement('span');recoveryText.setAttribute('role','status');recoveryText.textContent='Маршруты временно недоступны.';
  const retryRoutes=button('Повторить загрузку маршрутов',()=>loadRoutes(true));
  routeRecovery.append(recoveryText,retryRoutes);note.after(routeRecovery);
  let resortSlope=selected==='mratkino'&&['north','south','overview'].includes(params.get('slope'))?params.get('slope'):null,localKey='',hasLocalChoices=false,transferCamera=null,camera3D=null,cardLevel=0,liftsVisible=false,railwayContext=config.place==='buzhd';
  const placeControls=document.createElement('div');placeControls.className='vb-location-controls';placeControls.hidden=true;
  const resortSlopes=document.createElement('div');resortSlopes.className='vb-resort-slopes';resortSlopes.hidden=true;resortSlopes.setAttribute('role','group');resortSlopes.setAttribute('aria-label','Склоны Мраткино');
  const routeChoices=document.createElement('div');routeChoices.className='vb-location-choices';routeChoices.setAttribute('role','group');
  for(const [id,label] of scope.vbResortSlopes||[['south','Южный склон'],['north','Северный склон'],['overview','Весь курорт']]){
   const choice=button(label,()=>{
    resortSlope=id;scope.vbSetResortSlope?.(id);
    choosePlace('mratkino');
    const chosen=new URL(location.href);chosen.searchParams.set('placeId','mratkino');chosen.searchParams.set('slope',id);
    writeMapURL(chosen);
   });
   choice.dataset.slope=id;resortSlopes.append(choice);
  }
  placeControls.append(resortSlopes,routeChoices);host.prepend(placeControls);
  function setLifts(visible){
   liftsVisible=visible;
   if(mode==='3d')send('setLifts',{visible});else adapter()?.setLifts?.(visible);
   syncLiftButton(routeCard);
  }
  function syncLiftButton(card){
   const control=card.querySelector('[data-route-lifts]');
   control?.setAttribute('aria-pressed',String(liftsVisible));
   if(control)control.textContent=liftsVisible?'Скрыть подъёмники':'Показать подъёмники';
  }
  function shareMap(placeId){
   const current=selectedRouteMeta();
   const shareUrl=new URL(location.href);
   ['placeId','routeId','slope','basemap'].forEach(key=>shareUrl.searchParams.delete(key));
   shareUrl.searchParams.set('mapMode',mode);
   if(current){shareUrl.searchParams.set('routeId',selectedRoute);shareUrl.searchParams.set('placeId',current.placeId);}
   else if(placeId)shareUrl.searchParams.set('placeId',placeId);
   if(resortSlope&&placeId==='mratkino')shareUrl.searchParams.set('slope',resortSlope);
   if(basemap==='satellite')shareUrl.searchParams.set('basemap',basemap);
   if(pageOwnsNavigation&&scope.host){
    shareUrl.hash='';
    shareUrl.searchParams.set('mapFocus','1');
   }
   if(navigator.share&&matchMedia('(max-width:640px)').matches)navigator.share({title:'Visit Beloretsk',url:shareUrl.href}).catch(error=>{if(error.name!=='AbortError')copyLink();});
   else copyLink();
   function copyLink(){
    const fallback=()=>window.prompt('Скопируйте ссылку на карту',shareUrl.href);
    if(!navigator.clipboard?.writeText){fallback();return;}
    navigator.clipboard.writeText(shareUrl.href).then(()=>{
     note.textContent='Ссылка скопирована';
     setTimeout(()=>{if(note.textContent==='Ссылка скопирована')note.textContent='';},1800);
    },fallback);
   }
  }
  scope.vbShareMap=shareMap;
  function drawLocationControls(place,current){
   const id=place?.canonicalId,ski=place?.kind==='resort';
   if(id&&id!=='mratkino'&&resortSlope){resortSlope=null;scope.vbSetResortSlope?.(null);}
   const candidates=routeList.filter(route=>(route.mapPlaceId||route.placeId)===id);
   const variants=candidates.filter(route=>route.routeId&&route.hasGeometry);
   const pistes=candidates.filter(route=>route.category==='ski');
   railwayContext=id==='buzhd'||railwayContext&&['narrowGauge1','narrowGauge2','arsha'].includes(id);
   const active=(unified||mode==='yandex')&&view==='places'&&(id==='mratkino'||ski&&pistes.length>0||variants.length>1||railwayContext);
   hasLocalChoices=active;placeControls.hidden=!active;
   host.classList.toggle('vb-map-local',mode==='yandex'&&(unified||active));
   if(!active){resortSlopes.hidden=true;routeChoices.hidden=true;scope.vbLocalRouteIds=new Set();return;}
   resortSlopes.hidden=id!=='mratkino';
   for(const choice of resortSlopes.children)choice.setAttribute('aria-pressed',String(choice.dataset.slope===(resortSlope||'overview')));
   routeChoices.classList.toggle('vb-mratkino-pistes',id==='mratkino');
   routeChoices.setAttribute('aria-label',id==='mratkino'?'Трассы Мраткино':ski?'Трассы курорта':railwayContext?'Объекты узкоколейки':'Варианты маршрута');
   let choices=[];
   if(id==='mratkino'){
    choices=pistes.slice().sort((a,b)=>a.id.includes('/south-')===b.id.includes('/south-')?a.id.localeCompare(b.id):a.id.includes('/south-')?-1:1)
     .map(route=>({route,label:route.title.replace(/^Трасса /,'')}));
   }else if(ski){
    pistes.sort((a,b)=>a.title.localeCompare(b.title,'ru',{numeric:true}));
    choices=[{place:id,label:'Весь курорт'},...pistes.map(route=>({route,label:route.title.replace(/^Трасса (?=№)/,'')}))];
   }else if(railwayContext){
    choices=[['buzhd','Вся линия'],['narrowGauge1','Скальная выемка'],['arsha','Бывший мост'],['narrowGauge2','Паровоз ГР-231']].map(([place,label])=>({place,label}));
   }else{
    choices=variants.map(route=>({route,label:route.choiceLabel||route.title}));
   }
   const key=choices.map(choice=>choice.route?.id||choice.place).join('|');
   if(localKey!==key){
    localKey=key;routeChoices.replaceChildren();
    for(const {route,place,label} of choices){
     const choice=button(label,()=>route?chooseRoute(route.id):choosePlace(place,true,true));
     if(route){
      choice.dataset.localRoute=route.id;
      const detail=scope.vbRouteChoiceDetail?.(route);
      if(detail){choice.dataset.routeDetail=detail;choice.setAttribute('aria-description',detail);}
      if(id==='mratkino')choice.setAttribute('aria-label',route.title+(route.closed?', закрыта':''));
      if(route.closed)choice.dataset.closed='';
     }else choice.dataset.localPlace=place;
     routeChoices.append(choice);
    }
   }
   routeChoices.hidden=!choices.length;
   placeControls.hidden=resortSlopes.hidden&&routeChoices.hidden;
   for(const choice of routeChoices.children)choice.setAttribute('aria-pressed',String(current?choice.dataset.localRoute===current.id:choice.dataset.localPlace===id));
   scope.vbLocalRouteIds=new Set(choices.flatMap(choice=>choice.route?[choice.route.id]:[]));
  }
  if(scope.vbImagery){scope.vbImagery.readConfig(new URL('imagery.json',script.src)).then(c=>{if(!c){basemap='scheme';updateBasemap();rememberBasemap();if(mode!=='3d'||ready)applyBasemap();return;}basemapControl=scope.vbImagery.switch(document,selectBasemap);labeledSwitch('Подложка',basemapControl.element);updateBasemap();if(mode!=='3d'||ready)applyBasemap();});}
  const uiStyle=document.createElement('style');uiStyle.textContent=`
.vb-map-toolbar{margin:0 0 14px;position:relative;z-index:300}
.vb-unified-root #vb-map-link-note:not(:empty){position:absolute;z-index:301;max-width:calc(100% - 24px);margin:8px 12px;padding:4px 8px;border-radius:6px;background:#fff;pointer-events:none}
.vb-map-toolbar #vb-map-modes,.vb-map-toolbar .vb-map-search{margin:0}
.vb-map-toolbar #vb-map-modes{gap:10px;align-items:flex-start}
.vb-map-switches,.vb-map-tools{display:flex;gap:6px;align-items:center}
.vb-map-switches{flex-wrap:wrap}
.vb-switch-field{display:flex;flex-direction:column;gap:4px}
.vb-switch-label{padding-inline:4px;color:#456456;font-size:12px;font-weight:600;line-height:1.3}
.vb-location-controls{grid-area:1/1/2/-1;min-width:0;background:#fff;border-bottom:1px solid #dce8df;padding:6px 10px;display:grid;gap:4px}
.vb-map-unified{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr)}
.vb-map-unified.vb-map-unified-3d>:not(.vb-map-unified-frame,.vb-location-controls){display:none!important}
.vb-map-unified.vb-map-unified-3d>.vb-location-controls{visibility:visible!important;pointer-events:auto!important}
.vb-map-unified>.vb-map-unified-frame{position:relative;grid-area:2/1/3/-1;min-height:0;min-width:0}
.vb-map-unified .vb-location-controls:not([hidden]){position:relative;z-index:101;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.vb-map-unified .vb-resort-slopes{width:min(100%,372px)}
.vb-map-unified .vb-mratkino-pistes{width:min(100%,344px)}
.vb-location-controls[hidden],.vb-location-controls [hidden]{display:none}
.vb-resort-slopes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:min(100%,440px);gap:4px}
.vb-location-choices{display:flex;gap:5px;min-width:0;overflow:auto;scrollbar-width:thin}
.vb-mratkino-pistes{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));width:min(100%,440px)}
.vb-location-controls button{flex:none;min-height:40px;padding:4px 10px;border:1px solid #cbded2;border-radius:8px;background:#f2f8f4;color:#174c39;font:650 13px/1.15 Arial,sans-serif;cursor:pointer}
.vb-mratkino-pistes button,.vb-resort-slopes button{min-width:0;padding-inline:2px}
.vb-resort-slopes button[aria-pressed=true]{background:#14634d;color:#fff}
.vb-location-choices button[aria-pressed=true]{background:#ffc76c;border-color:#a65a18;color:#452707}
.vb-location-choices button[data-route-detail]::after{content:attr(data-route-detail);display:block;font-size:11px;font-weight:400;margin-top:3px}
.vb-location-choices button[data-closed]{border-style:dashed}
.vb-unified-root .vb-t1__map-area{container-type:inline-size}
.vb-map-local{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr)}
.vb-map-local>.vb-t1__map-container{grid-area:2/1}
.vb-map-local>.vb-t1__tools{grid-area:2/1}
.vb-map-local>.vb-t1__panel:not(.vb-t1__panel--open),.vb-map-local>.vb-t1__mcard:not(.vb-t1__mcard--visible){display:none}
.vb-map-local :is(.vb-t1__panel--open,.vb-t1__mcard--visible,.vb-route-detail:not([hidden])){position:relative;inset:auto;transform:none;width:auto;height:auto;min-width:0;min-height:0;max-height:none;border:0;border-radius:0;box-shadow:none;background:#fff}
.vb-map-local :is(.vb-t1__panel-head,.vb-t1__mcard-arrow,.vb-t1__mcard-counter){display:none}
.vb-route-detail-toggle{display:none}
.vb-map-unified .vb-t1__panel--open .vb-t1__panel-head{display:flex;justify-content:flex-end;position:sticky;top:0;z-index:2;padding:2px 6px;background:#fff}.vb-map-unified .vb-t1__panel-nav{display:none}
.vb-map-unified .vb-t1__way-actions{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.vb-map-unified .vb-location-choices:not(.vb-mratkino-pistes){flex:0 1 auto;max-width:100%}
@container (width > 962px){
 .vb-map-local:has(>.vb-t1__panel--open,>.vb-route-detail:not([hidden])){grid-template-columns:minmax(0,1fr) var(--vb-dock-width,clamp(230px,28%,310px))}
 .vb-map-local :is(.vb-t1__panel--open,.vb-route-detail:not([hidden])){grid-area:2/2;overflow:auto;border-left:1px solid #dce8df}
}
@container (width <= 962px){
 .vb-map-local:has(>.vb-t1__mcard--visible,>.vb-route-detail:not([hidden])){grid-template-rows:auto minmax(0,1fr) auto}
 .vb-map-local :is(.vb-t1__mcard--visible,.vb-route-detail:not([hidden])){grid-area:3/1;max-height:var(--vb-mobile-dock-height,145px);border-top:1px solid #dce8df}
 .vb-map-unified .vb-t1__mcard{flex-direction:column}
 .vb-map-unified .vb-t1__mcard-bar{position:sticky;top:0;z-index:1}
 .vb-map-unified .vb-t1__mcard--expanded .vb-t1__mcard-body{max-height:none;min-height:0}
 .vb-map-unified :is(.vb-t1__mcard,.vb-route-detail)[data-dock-level="1"]{height:var(--vb-mobile-dock-mid);box-sizing:border-box}
 .vb-map-unified :is(.vb-t1__mcard,.vb-route-detail)[data-dock-level="2"]{height:var(--vb-mobile-dock-height);box-sizing:border-box}
 .vb-map-unified .vb-t1__mcard[data-dock-level="1"] :is(.vb-t1__gallery,.vb-t1__card-name,.vb-t1__card-type){display:none}
 .vb-map-unified .vb-route-detail-toggle{touch-action:none}
 .vb-map-unified .vb-route-detail-toggle span{white-space:nowrap}
 .vb-map-unified .vb-route-detail[data-dock-level="1"] :is(h3,.vb-route-close){display:none}
 .vb-map-unified .vb-t1__mcard--expanded ~ .vb-t1__tools :is(.vb-t1__zoom-stack,.vb-t1__zoom-btn){opacity:1;pointer-events:auto}
 .vb-map-unified .vb-t1__mcard-bar{min-height:var(--vb-dock-summary-height);box-sizing:border-box;padding:3px 12px;border-top:0}
 .vb-map-local .vb-t1__mcard:not(.vb-t1__mcard--expanded) .vb-t1__mcard-body{display:none}
 .vb-map-local .vb-route-detail:has(.vb-route-detail-toggle){padding:0}
 .vb-map-local .vb-route-detail-toggle{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin:0;text-align:left;min-height:var(--vb-dock-summary-height,44px)}
 .vb-map-local .vb-route-detail:has(.vb-route-detail-toggle[aria-expanded=false]) .vb-route-content{display:none}
 .vb-map-local .vb-route-content{position:relative;padding:10px 12px}
}
.vb-route-recovery{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:6px 0;font:13px/1.5 Arial,sans-serif;color:#3d604b}
.vb-route-recovery[hidden]{display:none}
.vb-route-recovery button{min-height:44px;padding:6px 12px;border:1px solid #cbded2;border-radius:8px;background:#f2f8f4;color:#174c39;cursor:pointer}
.vb-map-toolbar .vb-map-search{flex:1 1 380px;min-width:min(100%,380px);flex-wrap:wrap}
@media(min-width:641px){.vb-map-toolbar #vb-map-modes>.vb-filter-group,.vb-map-toolbar #vb-map-modes>.vb-map-search{margin-top:20px}}
.vb-map-toolbar .vb-search-box{max-width:none;min-width:12rem}
.vb-map-toolbar .vb-search-results,.vb-map-toolbar .vb-trails-list{z-index:1}
.vb-search-results{overscroll-behavior:contain}
.vb-search-results [role=group]+[role=group]{border-top:1px solid #e0e8dd}
.vb-search-results .vb-search-group-title{margin:0;padding:8px 12px 4px;color:#415e50;font-weight:650;font-size:12px}
.vb-map-toolbar .vb-search-box input{height:44px;border-color:#d5ddd6;border-radius:12px;color:#193c30}
.vb-map-toolbar .vb-search-box input:focus{outline-color:#193c30}
#vb-map-modes .vb-mode-group{padding:3px;border-color:#d5ddd6;border-radius:12px;background:#eef2ee}
#vb-map-modes .vb-mode-group button{padding:6px 14px;color:#193c30}
#vb-map-modes .vb-basemap-group button{background:#f0f4ef;color:#193c30}
#vb-map-modes .vb-basemap-group button[aria-pressed=true],
#vb-map-modes .vb-basemap-group button[aria-pressed=true]:hover{background:#193c30;color:#fff}

#vb-map-modes .vb-mode-group button[aria-pressed=true],#vb-map-modes .vb-mode-group button[aria-pressed=true]:hover{background:#193c30;border-color:#193c30;color:#fff}
#vb-map-modes .vb-filter-group button{padding:6px 14px;border-color:#d5ddd6;color:#193c30;background:#fff}
#vb-map-modes .vb-filter-group button[aria-pressed=true]{background:#e6ece7;border-color:#193c30;color:#193c30}
#vb-map-modes .vb-filter-group button:is([data-filter=stamps],[data-filter=passport]){background:#f7f0e1;border-color:#e2d2ad;color:#7c5c1b}
#vb-map-modes .vb-filter-group button:is([data-filter=stamps],[data-filter=passport]):hover{background:#efe3c6}
#vb-map-modes .vb-filter-group button:is([data-filter=stamps],[data-filter=passport])[aria-pressed=true]{background:#77571b;border-color:#77571b;color:#fff}
.vb-map-toolbar .vb-map-tools>button,.vb-map-toolbar .vb-trails summary{min-height:44px;padding:8px 12px;border-color:#d5ddd6;color:#193c30;white-space:nowrap}
.vb-map-toolbar .vb-search-reset,.vb-map-toolbar .vb-near{display:inline-flex;align-items:center;gap:6px;max-width:none}
@media(min-width:641px){.vb-map-toolbar .vb-search-reset{display:block;max-width:170px}}
.vb-near:disabled{opacity:.55;cursor:progress}.vb-near-head{margin:0;padding:10px 14px 4px;font:600 12px/1.3 TildaSans,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#7c5c1b}
.vb-r-map-context{display:none!important}
@media(max-width:640px){
 .vb-map-toolbar{margin-bottom:10px}
 .vb-map-toolbar #vb-map-modes{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'switches switches' 'search search' 'filter tools';gap:8px 6px}
 .vb-map-switches{grid-area:switches;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));align-items:stretch}
 .vb-switch-field{min-width:0}
 .vb-map-switches .vb-mode-group,.vb-map-switches .vb-basemap-group{display:flex}
 #vb-map-modes .vb-map-switches button{flex:1;min-width:44px;padding-inline:5px}
 .vb-map-toolbar .vb-map-search{display:contents}
 .vb-map-toolbar .vb-search-box{grid-area:search;min-width:0}
 .vb-map-toolbar #vb-map-modes select{grid-area:filter}
 .vb-map-tools{grid-area:tools}
 .vb-map-toolbar .vb-trails{position:static}
 .vb-map-toolbar .vb-trails-list{left:0;right:0;width:auto}
 .vb-map-toolbar .vb-search-reset,.vb-map-toolbar .vb-near{flex:none;width:44px;padding:0;justify-content:center;font-size:18px}
 .vb-map-toolbar .vb-reset-text,.vb-map-toolbar .vb-near-text{display:none}
 .vb-map-toolbar .vb-search-reset{font-size:0;overflow:hidden}
 .vb-map-toolbar .vb-search-reset::before{content:"↺";font-size:18px}
}
@media(max-width:360px){
 .vb-map-toolbar #vb-map-modes{grid-template-areas:'switches switches' 'search search' 'filter filter' 'tools tools'}
}
`;(scope===document?document.head:scope).append(uiStyle);
  // Invitation to the 3D map: a relief thumbnail over the ordinary map; the heavy 3D map loads only on click.
  const teaser=document.createElement('button');teaser.type='button';teaser.className='vb-3d-teaser';teaser.setAttribute('aria-label','Посмотреть горы в 3D');
  teaser.innerHTML='<img alt="" loading="lazy" src="'+new URL('teaser-3d.webp',script?.src||mapURL+'integration/').href+'"><span>Горы в 3D <b aria-hidden="true">→</b></span>';
  teaser.addEventListener('click',()=>show('3d'));host.append(teaser);
  // Counters under the page title: computed from the same data the map shows.
  const plural=(n,a,b,c)=>{const m=n%100,k=n%10;return n+' '+(m>10&&m<20?c:k===1?a:k>1&&k<5?b:c);};
  const intro=scope.querySelector('.vb-t1__intro');let stats=null;
  let counts=null;try{counts=JSON.parse(script?.dataset.counts||'null');}catch{}
  const drawStats=()=>{
   if(!intro||intro.style.display!=='block')return;
   if(!stats){stats=document.createElement('p');stats.className='vb-map-stats';intro.querySelector('h1')?.after(stats);}
   const walking=routeList.filter(r=>r.status&&r.hasGeometry);
   const places=placeList.filter(p=>p.kind!=='stamp-point').length,neighbors=placeList.filter(p=>p.neighbor).length;
   const points=placeList.filter(p=>p.kind==='stamp-point').length,routes=counts?.routes??walking.length;
   const placesLabel=plural(places,'место','места','мест')+(neighbors?' (включая '+plural(neighbors,'соседний курорт и спорткомплекс','соседних курорта и спорткомплекса','соседних курортов и спорткомплексов')+')':'');
   const routesLabel=routes?plural(routes,'пеший маршрут','пеших маршрута','пеших маршрутов')+' с треком':'';
   stats.textContent=[placesLabel,plural(points,'точка','точки','точек')+' со штампами',routesLabel].filter(Boolean).join(' · ');
  };
  drawStats();bar.addEventListener('vb-stats',drawStats);
  uiStyle.textContent+=`
.vb-3d-teaser{position:absolute;z-index:90;top:16px;right:16px;display:flex;flex-direction:column;width:168px;padding:0;border:2px solid #fff;border-radius:14px;overflow:hidden;background:#193c30;color:#fff;box-shadow:0 6px 22px #193c3040;cursor:pointer;font:600 14px/1.2 TildaSans,Arial,sans-serif;text-align:left;transition:transform .18s}
.vb-3d-teaser:hover{transform:translateY(-2px)}.vb-3d-teaser:focus-visible{outline:3px solid #bd854b;outline-offset:2px}
.vb-3d-teaser img{display:block;width:100%;height:96px;object-fit:cover}
.vb-3d-teaser span{display:flex;justify-content:space-between;align-items:center;padding:9px 12px}
.vb-t1__map:has(.vb-t1__panel--open,.vb-t1__mcard--visible,.vb-route-detail:not([hidden])) .vb-3d-teaser{display:none}
.vb-map-stats{margin:6px 0 0!important;font:600 14px/1.4 TildaSans,Arial,sans-serif!important;color:#7c5c1b!important;letter-spacing:.01em}
@media(max-width:640px){.vb-3d-teaser{top:12px;right:12px;width:auto;flex-direction:row;align-items:center;border-radius:12px}.vb-3d-teaser img{width:44px;height:44px}.vb-3d-teaser span{padding:0 12px;gap:6px;font-size:13px}.vb-map-stats{font-size:13px!important;margin-top:4px!important}}
`;
  // Site header (outside the map): the closed mobile menu must not take taps from the map below it.
  if(!document.getElementById('vb-header-nav-fix')){const fix=document.createElement('style');fix.id='vb-header-nav-fix';fix.textContent='@media(max-width:1100px){.vb-header__nav{pointer-events:none}}@media(min-width:961px) and (max-width:1100px){.vb-header__menu{pointer-events:auto}}';document.head.append(fix);}
  let resultIndex=-1;
  function closeSearch(){nearby=null;results.hidden=true;searchInput.setAttribute('aria-expanded','false');searchInput.removeAttribute('aria-activedescendant');resultIndex=-1;}
  function choosePlace(id,remember=true,related=false){transferCamera=null;cardLevel=0;if(!related&&!['mratkino','abzakovo'].includes(id)&&isScoped&&config.route){const r=selectedRouteMeta();if(r){chooseRoute(r.id,remember);return;}}selected=id;if(remember)clearRoute();else selectedRoute=null;pendingFocus=false;closeSearch();searchInput.value='';loadRoutes();draw();if(mode==='3d'){if(ready&&!layoutPending)apply3D();}else applyYandex(false);}
  function searchDraw(){
   if(results.hidden)return;
   const previousOption=results.querySelector('[aria-selected=true]')?.dataset.resultKey;
   const previousScroll=results.scrollTop,scoped=scopedPlace(),query=searchInput.value.trim();
   const places=placeList.filter(place=>(!scoped||place.canonicalId===(selectedRouteMeta()?.mapPlaceId||scoped))&&
    (view==='places'?place.kind!=='stamp-point':place.kind==='stamp-point'&&(view!=='passport'||place.sellsPassports)));
   const routes=view==='places'?routeList.filter(route=>!scoped||route.placeId===scoped):[];
   const fallbackMatches=label=>label.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru'));
   const showingNearby=nearby&&!query;
   const groups=showingNearby
    ? [{title:'Ближайшие к вам',items:nearby.map(p=>({id:p.id,name:p.name,type:p.detail}))}]
    : scope.vbMapSearchGroups?.(places,routes,query)||[{title:'Места',items:places.filter(place=>fallbackMatches(place.name))}];
   const content=document.createDocumentFragment(),rows=[];
   for(const {title,items} of groups){
    if(!items.length)continue;
    const group=document.createElement('div'),heading=document.createElement('p');
    group.setAttribute('role','group');group.setAttribute('aria-label',title);
    heading.className='vb-search-group-title';heading.textContent=title;heading.setAttribute('aria-hidden','true');group.append(heading);
    for(const place of items){
     const key=place.id;
     const row=button('',()=>choosePlace(place.id));
     row.setAttribute('role','option');row.id='vb-result-'+rows.length;row.tabIndex=-1;row.dataset.resultKey=key;
     const selected=key===previousOption;row.setAttribute('aria-selected',String(selected));
     const name=document.createElement('strong');name.textContent=place.name;row.append(name);
     if(showingNearby){const detail=document.createElement('small');detail.textContent=place.type;row.append(detail);}
     group.append(row);rows.push(row);
    }
    content.append(group);
   }
   if(!rows.length){
    const empty=document.createElement('p');empty.textContent='Ничего не найдено. Попробуйте другое название.';content.append(empty);
   }
   results.replaceChildren(content);
   resultIndex=rows.findIndex(row=>row.dataset.resultKey===previousOption);
   if(resultIndex>=0)searchInput.setAttribute('aria-activedescendant',rows[resultIndex].id);
   else searchInput.removeAttribute('aria-activedescendant');
   results.scrollTop=previousScroll;
  }
  // «Рядом со мной»: the nearest places or stamp points for the current filter, by straight-line distance.
  const near=button('',()=>{
   if(!navigator.geolocation){note.textContent='Этот браузер не умеет определять местоположение.';return;}
   near.disabled=true;note.textContent='';
   navigator.geolocation.getCurrentPosition(pos=>{near.disabled=false;const rad=x=>x*Math.PI/180,here=[pos.coords.latitude,pos.coords.longitude],km=c=>{const a=Math.sin(rad(c[0]-here[0])/2)**2+Math.cos(rad(here[0]))*Math.cos(rad(c[0]))*Math.sin(rad(c[1]-here[1])/2)**2;return 12742*Math.asin(Math.sqrt(a));},fmt=d=>d<1?Math.max(50,Math.round(d*20)*50)+' м':d<20?d.toLocaleString('ru-RU',{maximumFractionDigits:1})+' км':Math.round(d)+' км';
    nearby=placeList.filter(p=>view==='places'?p.kind!=='stamp-point':p.kind==='stamp-point'&&(view!=='passport'||p.sellsPassports)).map(p=>({p,d:km(p.coords)})).sort((a,b)=>a.d-b.d).slice(0,6).map(({p,d})=>({id:p.id,name:p.name,detail:'≈ '+fmt(d)+' по прямой · '+(p.type||(p.kind==='stamp-point'?'Точка со штампами':'Место'))}));
    searchInput.value='';trails.open=false;results.hidden=false;results.scrollTop=0;
    results.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');
    searchInput.setAttribute('aria-expanded','true');searchDraw();},
   ()=>{near.disabled=false;note.textContent='Не удалось определить местоположение. Разрешите доступ к геопозиции в настройках браузера.';},{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  });near.className='vb-near';near.setAttribute('aria-label','Показать ближайшие ко мне места');near.innerHTML='<span aria-hidden="true">◎</span><span class="vb-near-text">Рядом</span>';overview.before(near);
  searchInput.addEventListener('input',()=>{
   nearby=null;results.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');results.scrollTop=0;
  });
  function openSearch(){
   const opening=results.hidden;results.hidden=false;searchInput.setAttribute('aria-expanded','true');
   if(opening){results.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');results.scrollTop=0;}
   searchDraw();
  }
  searchInput.addEventListener('focus',openSearch);searchInput.addEventListener('input',openSearch);
  searchInput.addEventListener('click',()=>{if(results.hidden)openSearch();});
  searchBox.addEventListener('focusout',event=>{if(event.relatedTarget&&!searchBox.contains(event.relatedTarget))closeSearch();});
  searchInput.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeSearch();return;}if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;if(results.hidden){if(e.key==='Enter')return;openSearch();}const rows=[...results.querySelectorAll('[role=option]')];if(!rows.length)return;e.preventDefault();if(e.key==='Enter'){rows[Math.max(0,resultIndex)]?.click();return;}resultIndex=resultIndex<0?(e.key==='ArrowDown'?0:rows.length-1):(resultIndex+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows.forEach((r,i)=>r.setAttribute('aria-selected',String(i===resultIndex)));searchInput.setAttribute('aria-activedescendant',rows[resultIndex].id);rows[resultIndex].scrollIntoView({block:'nearest'});});
  scope.addEventListener('pointerdown',e=>{if(!searchBar.contains(e.target))closeSearch();if(!trails.contains(e.target))trails.open=false;});
  trails.addEventListener('toggle',()=>{if(trails.open)closeSearch();});
  if(!placeList.length)fetch(new URL('map-catalog.json',script.src)).then(r=>r.json()).then(d=>{placeList=d;draw();}).catch(()=>{});
  const routeCard=document.createElement('section');routeCard.className='vb-route-detail';routeCard.hidden=true;routeCard.setAttribute('aria-label','Описание маршрута');host.append(routeCard);
  let renderedRoute=null;
  const routeStyle=document.createElement('style');routeStyle.textContent='.vb-route-detail{position:absolute;z-index:250;top:16px;right:16px;width:300px;max-height:calc(100% - 32px);overflow:auto;box-sizing:border-box;padding:20px;border:1px solid #d2dfd4;border-radius:16px;background:#fff;box-shadow:0 6px 24px #234b3820;color:#234b38;font:14px/1.6 Arial,sans-serif}.vb-route-detail h3{font-size:20px;line-height:1.3;margin:0 40px 12px 0}.vb-route-detail p{margin:8px 0}.vb-route-variants{margin-top:14px;border-top:1px solid #d2dfd4;padding-top:10px}.vb-route-variants button{display:block;width:100%;text-align:left}.vb-route-variants button[aria-pressed=true]{background:#e3efdf;border-color:#64866b}.vb-route-parent{font-size:12px;color:#6c7e71;padding-right:30px}.vb-route-detail button{margin:4px 4px 0 0}.vb-route-detail button{min-height:44px;padding:8px 12px;border:1px solid #d2dfd4;border-radius:10px;background:#f3f7ef;color:#234b38;font:inherit;cursor:pointer}.vb-route-detail .vb-route-close{position:absolute;top:6px;right:6px;width:44px;font-size:24px;background:#fff;border:0;margin:0}.vb-route-detail a{display:inline-block;color:#17623f;min-height:44px;padding:8px 0;box-sizing:border-box}.vb-route-detail[hidden]{display:none!important}@media(max-width:640px){.vb-route-detail{top:auto;bottom:12px;left:12px;right:12px;width:auto;max-height:45%;padding:16px}}.vb-map-search{display:flex;align-items:center;gap:10px;margin:0 0 14px;font:14px Arial,sans-serif;color:#234b38;position:relative;z-index:300}.vb-search-box{position:relative;flex:1;max-width:600px;min-width:0}.vb-search-box input{box-sizing:border-box;width:100%;height:48px;border:1px solid #ccdcd0;border-radius:14px;background:#fff;color:#234b38;font:16px Arial,sans-serif;padding:10px 16px}.vb-search-box input:focus{outline:2px solid #17623f;outline-offset:2px}.vb-search-results,.vb-trails-list{position:absolute;top:calc(100% + 8px);left:0;right:0;max-height:min(360px,50dvh);overflow:auto;background:white;border:1px solid #d2dfd4;border-radius:14px;box-shadow:0 12px 32px #234b3826;padding:6px;overscroll-behavior:contain}.vb-search-results[hidden]{display:none}.vb-map-search button,.vb-trails summary{min-height:44px;font:inherit;color:inherit;cursor:pointer;border:1px solid #d2dfd4;border-radius:12px;background:#fff;padding:10px 14px}.vb-search-results button{display:flex;flex-direction:column;gap:5px;text-align:left;width:100%;border:0}.vb-search-results button:hover,.vb-search-results button[aria-selected=true]{background:#edf3e9}.vb-search-results small{color:#6c7e71}.vb-search-results p{padding:12px}.vb-search-reset{max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vb-trails{position:relative;flex:none}.vb-trails summary{box-sizing:border-box;list-style:none;display:flex;align-items:center}.vb-trails-list{left:auto;width:260px}.vb-trails-list button{display:block;width:100%;text-align:left;border:0}.vb-place-routes{margin:20px 0 0;border-top:1px solid #e0e8dd;padding-top:16px}.vb-place-routes h4{font-size:15px;margin:0 0 10px}.vb-place-routes button{display:block;width:100%;text-align:left;min-height:44px;border:1px solid #d2dfd4;border-left:4px solid var(--route-color,#17623f);background:#f5f8f2;color:#234b38;border-radius:10px;padding:10px 12px;margin:6px 0;font:14px/1.4 Arial,sans-serif;cursor:pointer}.vb-place-routes button:hover{background:#e7efe2}.vb-place-routes button:focus-visible,.vb-map-search button:focus-visible,.vb-trails summary:focus-visible{outline:3px solid #bd854b;outline-offset:2px}@media(max-width:640px){.vb-map-search{flex-wrap:wrap;gap:8px}.vb-search-box{flex-basis:100%;max-width:none}.vb-search-reset{flex:1;max-width:calc(100% - 85px);text-align:left}.vb-trails-list{width:min(280px,75vw)}.vb-t1__mcard{flex-direction:column;touch-action:pan-y}.vb-t1__mcard-bar{touch-action:none;border-top:0;border-bottom:1px solid #e0e8dd}.vb-t1__mcard-body{max-height:110px;overflow:auto}.vb-t1__mcard:not(.vb-t1__mcard--expanded) .vb-t1__gallery{display:none}.vb-t1__mcard--expanded .vb-t1__mcard-body{max-height:min(48dvh,360px)}.vb-route-detail{max-height:48%}}';(scope===document?document.head:scope).append(routeStyle);
  routeStyle.textContent+=`
.vb-t1__map-container{isolation:isolate}
.vb-route-detail .vb-route-distance{font-weight:600;margin:0 0 8px}
.vb-route-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.vb-route-actions button{margin:0}
.vb-route-actions button:first-child{background:#193c30;color:#fff;border-color:#193c30}
.vb-route-detail .vb-route-site-link{display:block;color:#17623f;font-weight:600;text-underline-offset:3px}
.vb-route-detail :is(details,.vb-route-sources){margin:4px 0 0;padding:0;border-top:1px solid #e0e8dd}
.vb-route-detail summary{min-height:44px;align-content:center;font-weight:600;cursor:pointer}
.vb-route-detail summary:focus-visible{outline:2px solid #193c30;outline-offset:-2px}
@media(max-width:640px){.vb-t1__map .vb-osm-caption{width:max-content;max-width:112px;white-space:normal;overflow-wrap:anywhere;left:6px;top:15px;transform:translateX(-50%);text-align:center}}
`;
  function selectedRouteMeta(){return routeList.find(r=>r.id===selectedRoute||r.aliases?.includes(selectedRoute));}
  function scopedPlace(){return isScoped?(selectedRouteMeta()?.placeId||config.place):null;}
  function rememberRoute(id){const r=routeList.find(r=>r.id===id||r.aliases?.includes(id));if(!r)return;const u=new URL(location.href);u.searchParams.set('routeId',id);u.searchParams.set('placeId',r.placeId);writeMapURL(u,true);}
  function clearRoute(){
   selectedRoute=null;
   const u=new URL(location.href);
   if(!['routeId','placeId','slope'].some(key=>u.searchParams.has(key)))return;
   for(const key of ['routeId','placeId','slope'])u.searchParams.delete(key);
   writeMapURL(u);
  }
  if(!pageOwnsNavigation)window.addEventListener('popstate',()=>{
   const params=new URLSearchParams(location.search),id=params.get('routeId'),place=params.get('placeId');
   if(id&&routeList.some(r=>r.id===id||r.aliases?.includes(id)))chooseRoute(id,false);
   else if(!id&&placeList.some(p=>p.id===place||p.canonicalId===place)){
    const known=placeList.find(p=>p.canonicalId===place)||placeList.find(p=>p.id===place);
    resortSlope=known.canonicalId==='mratkino'&&['north','south','overview'].includes(params.get('slope'))?params.get('slope'):null;
    scope.vbSetResortSlope?.(resortSlope);
    choosePlace(known.id,false);
   }
   else if(!id&&!isScoped&&(selectedRoute||selected))resetView(view);
  });
  function routeDraw(){
   const current=selectedRouteMeta(),place=current?placeList.find(p=>p.canonicalId===(current.mapPlaceId||current.placeId)):placeList.find(p=>p.id===selected);
   const trailSlope=/^mratkino\/trail\/(north|south)-/.exec(selectedRoute)?.[1];
   if(trailSlope&&trailSlope!==resortSlope){resortSlope=trailSlope;scope.vbSetResortSlope?.(resortSlope);}
   scope.vbLocalRouteIds=null;
   drawLocationControls(place,current);
   overview.textContent=current||place?'× '+(place?.name||'')+(current?(place?' · ':'')+current.title:''):(view==='places'?'Все места':'Все точки');overview.title='Вернуться к общему виду';
   if(scopedPlace()){overview.textContent='Весь маршрут';overview.setAttribute('aria-label','Показать весь маршрут');filters.style.display='none';select.style.display='none';trails.hidden=true;}
   scope.vbRouteCatalog=routeList;scope.vbRefreshPlaceRoutes?.();searchDraw();
   trailList.replaceChildren();for(const r of routeList.filter(r=>r.placeId==='all'))trailList.append(button(r.title,()=>{trails.open=false;chooseRoute(r.id);}));
   routeCard.hidden=mode!=='yandex'||!current||view!=='places';
   if(routeCard.hidden)return;
   if(renderedRoute===current.id){syncRouteSummary();syncLiftButton(routeCard);return;}
   renderedRoute=current.id;
   const title=document.createElement('h3');title.textContent=current.title;
   const close=button('×',()=>{
    if(place&&hasLocalChoices){choosePlace(place.id,true,true);return;}
    if(isScoped){routeCard.hidden=true;return;}
    clearRoute();adapter()?.setFilter(view);draw();
   });
   close.className='vb-route-close';close.setAttribute('aria-label','Закрыть маршрут');
   const content=document.createElement('div');content.className='vb-route-content';content.id='vb-route-content';
   content.append(title,close);routeCard.replaceChildren(content);routeCard.scrollTop=0;
   if(unified||!placeControls.hidden){
    const action=document.createElement('span');action.dataset.dockCaption='';action.textContent='Подробнее';
    const setLevel=level=>{cardLevel=level;syncRouteSummary();adapter()?.fitRoute?.();};
    const toggle=button('',()=>setLevel(scope.vbDock?.nextDockLevel(cardLevel)??Number(!cardLevel)));
    scope.vbDock?.bindDockSwipe(toggle,()=>cardLevel,setLevel);
    const name=document.createElement('strong');name.textContent=current.choiceLabel||current.title;
    toggle.className='vb-route-detail-toggle';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',content.id);toggle.append(name,action);routeCard.prepend(toggle);syncRouteSummary();
   }
   const displayDistance=current.displayDistanceM??current.distanceM,displayLabel=current.displayDistanceLabel??current.distanceLabel;
   if(displayDistance){const length=document.createElement('p');length.className='vb-route-distance';length.textContent=(displayLabel?displayLabel+': ':'')+'≈ '+(displayDistance/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' км';content.append(length);}
   for(const text of [current.startName&&'Старт: '+current.startName,place?.details?.['Доступ']]){
    if(text){const row=document.createElement('p');row.textContent=text;content.append(row);}
   }
   if(current.startUrl){
    const start=document.createElement('a');start.className='vb-route-site-link';start.href=current.startUrl;start.textContent='До старта';start.target='_blank';start.rel='noopener noreferrer';content.append(start);
   }
   for(const [className,text] of [['vb-route-description',current.description],['vb-route-coverage',current.coverageNote]]){
    if(!text)continue;
    const paragraph=document.createElement('p');paragraph.className=className;paragraph.textContent=text;content.append(paragraph);
   }
   if(current.siteUrl){
    const site=document.createElement('a');site.className='vb-route-site-link';site.href=current.siteUrl;
    site.textContent=current.siteLabel||'Страница на Visit Beloretsk';
    site.target='_blank';site.rel='noopener noreferrer';content.append(site);
   }
   const actions=document.createElement('div');actions.className='vb-route-actions';
   if(current.bounds)actions.append(button('Весь маршрут',()=>adapter()?.fitRoute?.()));
   if(place&&current.placeId!=='all'&&(!(isScoped&&config.route)||hasLocalChoices))actions.append(button('← К месту',()=>choosePlace(place.id,true,true)));
   actions.append(button('Поделиться',()=>shareMap(place?.canonicalId)));
   if(place?.kind==='resort'&&routeList.some(r=>r.category==='lift'&&r.placeId===current.placeId)){
    const lifts=button('Показать подъёмники',()=>setLifts(!liftsVisible));lifts.dataset.routeLifts='';actions.append(lifts);
   }
   content.append(actions);syncLiftButton(routeCard);
   const sources=document.createElement('div');sources.className='vb-route-sources';
   for(const text of [current.returnLabel,current.days&&'Продолжительность: '+current.days+' дня',current.geometrySource&&(current.geometrySourceLabel||(current.geometrySource==='source_gpx'?'Линия из опубликованного GPX':'Расчёт по пешеходной сети OpenStreetMap'))]){
    if(!text)continue;const p=document.createElement('p');p.textContent=text;sources.append(p);
   }
   for(const [href,label] of [[current.sourceUrl,'Описание и источник ↗'],[current.downloadUrl,current.downloadLabel],[current.sourcePage,'Сайт тропы ↗']]){
    if(!href||!label||href===current.siteUrl)continue;const link=document.createElement('a'),p=document.createElement('p');link.href=href;link.textContent=label;link.target='_blank';link.rel='noopener noreferrer';p.append(link);sources.append(p);
   }
   if(sources.childElementCount)content.append(sources);
   const alternatives=current.routeId?routeList.filter(r=>r.placeId===current.placeId):[];
   if(alternatives.length>1&&!hasLocalChoices){
    const variants=document.createElement('details'),label=document.createElement('summary');variants.className='vb-route-variants';label.textContent='Варианты маршрута';variants.append(label);
    for(const r of alternatives){const b=button(r.title,()=>{chooseRoute(r.id);const heading=routeCard.querySelector('.vb-route-variants summary');if(heading){heading.parentElement.open=true;heading.focus();}});b.dataset.routeId=r.id;b.setAttribute('aria-pressed',String(r.id===current.id));variants.append(b);}
    content.append(variants);
   }
  }
  function syncRouteSummary(){
   const toggle=routeCard.querySelector('.vb-route-detail-toggle');if(!toggle)return;
   if(scope.vbDock)scope.vbDock.updateDockLevel(routeCard,toggle,cardLevel);
   else toggle.setAttribute('aria-expanded',String(cardLevel>0));
  }
  function chooseRoute(id,remember=true){transferCamera=null;cardLevel=0;selectedRoute=routeList.some(r=>r.id===id||r.aliases?.includes(id))?id:null;if(remember)rememberRoute(selectedRoute);view='places';selected=placeList.find(p=>p.canonicalId===(selectedRouteMeta()?.mapPlaceId||selectedRouteMeta()?.placeId))?.id||null;pendingFocus=false;closeSearch();searchInput.value='';draw();if(mode==='3d'){if(ready&&!layoutPending)apply3D();}else applyYandex(false);}
  bus.addEventListener('vb-open-route',e=>chooseRoute(e.detail));
  bus.addEventListener('vb-open-place',e=>{
   const place=placeList.find(p=>p.id===e.detail);if(!place)return;
   if(place.kind==='stamp-point'){if(view==='places'||view==='passport'&&!place.sellsPassports)view='stamps';}
   else view='places';
   choosePlace(place.id,true,true);
  });
  let routeRequest;
  async function loadRoutes(retry=false){
   if(routeRequest||bar.dataset.routeCatalog==='ready'&&retry!==true)return;
   const recovering=!routeRecovery.hidden;
   retryRoutes.disabled=true;
   routeRequest=scope.vbLoadRouteCatalog?.()||fetch(new URL('route-catalog.json',script.src)).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>d.routes);
   try{
    routeList=await routeRequest;bar.dataset.routeCatalog='ready';bar.dispatchEvent(new Event('vb-stats'));
    if(selectedRoute&&!selectedRouteMeta()){selectedRoute=null;note.textContent='Этот маршрут не найден. Найдите другой маршрут через поиск.';}
    draw();
    if(retry===true||recovering){
     if(mode==='yandex')await scope.vbRetryRouteLayers?.();
     if(selectedRoute){if(mode==='yandex')applyYandex(false);else if(ready&&!layoutPending)apply3D();}
    }
    routeRecovery.hidden=true;
   }catch{bar.dataset.routeCatalog='error';routeRecovery.hidden=false;}
   finally{routeRequest=null;retryRoutes.disabled=false;}
  }
  if(selectedRoute||config.route||scopedPlace()||mode==='3d')loadRoutes();else{const idle=window.requestIdleCallback||(f=>setTimeout(f,1200));idle(()=>setTimeout(loadRoutes,900),{timeout:4000});for(const type of ['focus','pointerdown'])searchBar.addEventListener(type,loadRoutes,{capture:true,once:true});bar.addEventListener('pointerdown',loadRoutes,{capture:true,once:true});bus.addEventListener('vb-open-route',loadRoutes,{once:true});}

  function send(command,payload={}){if(ready)frame.contentWindow.postMessage({type:'vb3d.command',version:1,id:'tilda-'+(++sequence),command,payload},origin);}
  function eligible(id){const stamp=/^(stampStation|kiosk\d+)$/.test(id);return view==='places'?!stamp:view==='passport'?stamp&&id!=='stampStation':stamp;}
  function draw(){ordinary.setAttribute('aria-pressed',String(mode==='yandex'));three.setAttribute('aria-pressed',String(mode==='3d'));for(const [v,b] of Object.entries(viewButtons))b.setAttribute('aria-pressed',String(view===v));select.value=view;routeDraw();bar.dataset.mode=mode;bar.dataset.filter=view;bar.dataset.routeId=selectedRoute||'';for(const tab of root?.querySelectorAll('.vb-t1__tab')||[]){const active=tab.dataset.tab===(view==='places'?'places':'stamps');tab.setAttribute('aria-selected',String(active));tab.classList.toggle('vb-t1__tab--active',active);}}
  function applyYandex(focus=false,fromFilterControl=false){
   const a=adapter();internal=true;try{
    if(a?.getState?.()){
     const camera=transferCamera;transferCamera=null;a.setLifts?.(liftsVisible);
     a.setFilter(view,{focus:!camera&&!selectedRoute&&focus});
     if(selectedRoute&&a.openRoute){a.openRoute(selectedRoute,{focus:!camera&&config.autoFit!=='false'}).catch(()=>{note.textContent='Маршрут временно не загрузился.';});}
     else if(!focus&&selected&&eligible(selected)&&a.hasPlace(selected))a.openPlace(selected,{focus:!camera,level:cardLevel});
     if(camera)a.setViewCamera?.(camera);
    }
    else if(fromFilterControl&&scope===document&&view!=='passport'){const tab=root?.querySelector('[data-tab="'+(view==='places'?'places':'stamps')+'"]');tab?.click();}
    else if(fromFilterControl&&scope===document)note.textContent='Для фильтра покупки паспорта на обычной карте установите небольшой адаптер Яндекса из инструкции.';
   }finally{internal=false;}
  }
  function apply3D(){
   const camera=transferCamera;transferCamera=null;
   applyBasemap();
   send('setFilters',{view,ski:view==='places'&&!(scopedPlace()&&selectedRouteMeta()?.routeId),nordic:view==='places'&&!(scopedPlace()&&selectedRouteMeta()?.routeId),hiking:view==='places'});
   if(unified)send('setLifts',{visible:liftsVisible});
   if(selectedRoute)send('openRoute',{routeId:selectedRoute,...(camera||config.autoFit==='false'?{autoFit:false}:{})});
   else if(selected&&eligible(selected)){
    const placeId=placeList.find(p=>p.id===selected)?.canonicalId||adapter()?.canonicalId?.(selected)||selected;
    send('openPlace',{placeId,...(placeId==='mratkino'&&resortSlope?{slope:resortSlope}:{}),...(camera?{autoFit:false}:{})});
   }else if(pendingFocus)send('focusView',{view});
   if(unified)send('setCardExpanded',{expanded:cardLevel>0,level:cardLevel});
   if(camera)send('setCamera',camera);
   pendingFocus=false;
  }
  function currentCamera(){
   if(mode==='3d')return camera3D&&{center:camera3D.center,zoom:camera3D.zoom};
   const camera=adapter()?.getCamera?.();
   if(!camera)return null;
   const [lat,lng]=camera.center;const zoom=camera.zoom-1;
   if(![lat,lng,zoom].every(Number.isFinite)||zoom<3||zoom>20.2)return null;
   return {center:{lat,lng},zoom,...(camera3D?{pitch:camera3D.pitch,bearing:camera3D.bearing}:{})};
  }
  function lifecycle(){send(mode==='3d'&&!document.hidden?'resume':'suspend');if(mode==='3d'&&!document.hidden)send('resize');}
  function resetView(next,fromFilterControl=false){transferCamera=null;cardLevel=0;closeSearch();searchInput.value='';view=next;selected=null;clearRoute();pendingFocus=true;draw();if(mode==='3d'){if(ready&&!layoutPending)apply3D();}else{applyYandex(true,fromFilterControl);}}
  function setView(next,fromFilterControl=true){if(Object.hasOwn(views,next))resetView(next,fromFilterControl);}
  function show(next,remember=true){
   if(unified&&mode!==next){
    transferCamera=currentCamera();
    if(remember){const chosen=new URL(location.href);chosen.searchParams.set('mapMode',next);writeMapURL(chosen);}
   }
   const turn=++activation;layoutPending=next==='3d';
   if(next!=='3d')send('suspend');mode=next;host.classList.toggle('vb-map-unified-3d',mode==='3d');frame.hidden=mode!=='3d';
   for(const item of children){item.el.inert=mode==='3d'||item.inert;if(mode==='3d')item.el.setAttribute('aria-hidden','true');else if(item.aria===null)item.el.removeAttribute('aria-hidden');else item.el.setAttribute('aria-hidden',item.aria);}
   if(mode==='3d'&&!loaded){
    if(!isScoped){url.searchParams.delete('route');url.searchParams.set('place','all');}
    url.searchParams.set('basemap',basemap);loaded=true;note.textContent='Загружаем 3D-карту…';
    slowTimer=setTimeout(()=>{if(!ready)note.textContent='Загрузка занимает больше времени. Можно вернуться к обычной карте.';},25000);
    // Load the first 3D document as the initial iframe navigation, with no extra Back step.
    frame.remove();frame.src=url.href;host.append(frame);
   }
   draw();if(mode==='yandex'){applyYandex(!selected);applyBasemap();}else if(!selected)pendingFocus=true;
   requestAnimationFrame(()=>{if(turn!==activation)return;frame.getBoundingClientRect();lifecycle();layoutPending=false;if(mode==='3d'&&ready)apply3D();if(mode==='yandex')window.dispatchEvent(new Event('resize'));});
  }
  window.addEventListener('message',e=>{
   if(e.origin!==origin||e.source!==frame.contentWindow)return;const m=e.data;if(!m||m.type!=='vb3d.event'||m.version!==1)return;
   const camera=m.event==='cameraChanged'?m.payload:m.payload?.camera;
   if(mode==='3d'&&camera&&[camera.center?.lat,camera.center?.lng,camera.zoom,camera.pitch,camera.bearing].every(Number.isFinite))camera3D=camera;
   if(m.event==='ready'){ready=true;clearTimeout(slowTimer);note.textContent='';lifecycle();if(mode==='3d'&&!layoutPending)apply3D();}
   if(mode!=='3d')return;
   if(m.event==='cardExpandedChanged'&&typeof m.payload?.expanded==='boolean')cardLevel=m.payload.level??Number(m.payload.expanded);
   if(m.event==='liftsChanged'&&typeof m.payload?.visible==='boolean')liftsVisible=m.payload.visible;
   if(m.event==='shareSelected')shareMap(selectedRouteMeta()?.mapPlaceId||placeList.find(p=>p.id===selected)?.canonicalId);
   if(m.event==='basemapChanged'&&['scheme','satellite'].includes(m.payload?.basemap)){basemap=m.payload.basemap;updateBasemap();rememberBasemap();}
   if(m.event==='basemapUnavailable'){note.textContent='Снимки не загрузились. Показана схема.';}
   if(m.event==='filtersChanged'&&Object.hasOwn(views,m.payload?.filters?.view)){view=m.payload.filters.view;draw();}
   if(m.event==='placeSelected'&&typeof m.payload?.placeId==='string'){cardLevel=0;send('setCardExpanded',{expanded:false,level:0});const id=m.payload.placeId;if(selectedRoute&&!m.payload.routeId)clearRoute();selected=id==='all'?null:id.startsWith('yandex:')?id.slice(7):toSource[id]||id;draw();}
   if(m.event==='slopeChanged'&&['north','south','overview'].includes(m.payload?.slope)){clearRoute();selected='mratkino';resortSlope=m.payload.slope;scope.vbSetResortSlope?.(resortSlope);draw();}
   if(m.event==='routeSelected'&&typeof m.payload?.routeId==='string'){
    if(selectedRoute!==m.payload.routeId){cardLevel=0;send('setCardExpanded',{expanded:false,level:0});selectedRoute=m.payload.routeId;rememberRoute(selectedRoute);}
    draw();
   }
   if(m.event==='error'&&m.payload?.code==='WEBGL_UNAVAILABLE'){clearTimeout(slowTimer);show('yandex',false);if(document.activeElement===frame||scope.activeElement===frame)ordinary.focus({preventScroll:true});note.textContent='3D недоступна в этом браузере. Открыта обычная карта.';}
  });
  for(const tab of root?.querySelectorAll('.vb-t1__tab')||[])tab.addEventListener('click',e=>{if(internal)return;if(mode==='3d'){e.preventDefault();e.stopImmediatePropagation();}view=tab.dataset.tab==='places'?'places':'stamps';draw();if(mode==='3d')setView(view);},true);
  window.addEventListener('hashchange',()=>{if(location.hash==='#map-stamps')setView('stamps',false);if(location.hash==='#map')setView('places',false);});
  bus.addEventListener('vb-yandex-change',e=>{
   if(internal||mode!=='yandex')return;
   const state=e.detail;if(Object.hasOwn(views,state?.view))view=state.view;
   const nextPlace=typeof state?.sourceId==='string'?state.sourceId:null;
   if(nextPlace&&nextPlace!==selected)cardLevel=0;
   selected=nextPlace;
   if(selected&&view==='places')loadRoutes();
   const nextRoute=typeof state?.routeId==='string'?state.routeId:null;
   if(nextRoute&&nextRoute!==selectedRoute)rememberRoute(nextRoute);
   if(!nextRoute&&selected&&selectedRoute)clearRoute();
   selectedRoute=nextRoute;draw();
  });
  bus.addEventListener('vb-toggle-lifts',()=>setLifts(!liftsVisible));
  bus.addEventListener('vb-card-expanded',e=>{if(mode==='yandex')cardLevel=typeof e.detail==='number'?e.detail:Number(e.detail);});
  bus.addEventListener('vb-yandex-open-3d',()=>show('3d'));
  bus.addEventListener('vb-yandex-routes-error',()=>{routeRecovery.hidden=false;});
  bus.addEventListener('vb-retry-routes',()=>loadRoutes(true));
  window.addEventListener('online',()=>{if(!routeRecovery.hidden)loadRoutes(true);});
  bus.addEventListener('vb-yandex-ready',()=>{if(mode==='yandex'){applyYandex(!selected);applyBasemap();}});
  bus.addEventListener('vb-basemap-change',e=>{if(mode==='yandex'&&['scheme','satellite'].includes(e.detail)){basemap=e.detail;updateBasemap();rememberBasemap();}});
  bus.addEventListener('vb-imagery-status',e=>{if(mode==='yandex')note.textContent=e.detail==='loading'?'Загружаем снимки…':e.detail==='error'?'Снимки не загрузились. Показана схема.':'';});
  document.addEventListener('visibilitychange',lifecycle);if(window.ResizeObserver)new ResizeObserver(()=>{if(mode==='3d')send('resize');}).observe(host);
  scope.vbSetResortSlope?.(resortSlope);note.textContent='';show(mode);if(sourceRecord&&!sourceRecord.contains(host))sourceRecord.style.display='none';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

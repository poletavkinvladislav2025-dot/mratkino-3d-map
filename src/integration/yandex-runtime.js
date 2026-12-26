function mountYandex(catalog,config,scope){
  'use strict';

  // Cards and photos use the shared catalog generated from the 3D registry.
  scope.vbPlaces=catalog;
  let catalogRequest;
  scope.vbLoadRouteCatalog=()=>catalogRequest??=fetch(new URL('route-catalog.json',config.integrationBase))
    .then(response=>{if(!response.ok)throw Error('Route catalog unavailable');return response.json();})
    .then(data=>data.routes)
    .catch(error=>{catalogRequest=null;throw error;});
  scope.vbRetryRouteLayers=()=>vbRoutes?.refresh();

  var locations=catalog.filter(function(p){return p.kind!=='stamp-point';});
  var stampPoints=catalog.filter(function(p){return p.kind==='stamp-point';});
  var placeDescs={};

  var currentTab='places',selectedIdx=-1,currentImageIdx=0,isTransitioning=false,isFs=false;
  var resortSlope=null;
  var ymaps=null,map=null,markers=[],vbRoutes=null;

  /* ═══ DOM ═══ */
  var panel=document.getElementById('vbT1Panel');
  var panelBody=document.getElementById('vbT1PanelBody');
  var mcard=document.getElementById('vbT1Mcard');
  var mcardBody=document.getElementById('vbT1McardBody');
  var mcardBodyInner=document.getElementById('vbT1McardBodyInner');
  var mcardName=document.getElementById('vbT1McardName');
  var tabBtns=document.querySelectorAll('.vb-t1__tab');
  var mapContainer=document.getElementById('vbT1MapContainer');
  var mapLoader=document.getElementById('vbT1Loader');
  var counterEl=document.getElementById('vbT1Counter');
  var mcardCounterEl=document.getElementById('vbT1McardCounter');
  var backgroundWatch=null,retrying=false;
  var recovery=document.createElement('div');recovery.className='vb-yandex-recovery';recovery.hidden=true;recovery.setAttribute('role','status');
  var recoveryText=document.createElement('p'),retryButton=document.createElement('button'),threeButton=document.createElement('button');
  retryButton.type=threeButton.type='button';retryButton.textContent='Повторить загрузку';threeButton.textContent='Открыть 3D';
  recovery.append(recoveryText,retryButton,threeButton);document.querySelector('.vb-t1__map').append(recovery);
  var refreshButton=document.createElement('button');refreshButton.type='button';refreshButton.className='vb-t1__refresh-btn';refreshButton.textContent='↻';refreshButton.title='Обновить фон карты';refreshButton.setAttribute('aria-label','Обновить фон карты');document.querySelector('.vb-t1__tools').append(refreshButton);
  function backgroundState(state){
    mapContainer.dataset.backgroundState=state;
    if(state==='error'){recovery.hidden=false;recoveryText.textContent='Не удалось загрузить фон карты. Маршруты и места сохранены.';}
    if(state==='ready')recovery.hidden=true;
  }
  function sdkFailure(){recovery.hidden=false;recoveryText.textContent='Карта временно недоступна. Повторите загрузку или откройте 3D.';mapLoader.classList.add('vb-t1__map-loader--hidden');mapContainer.dataset.backgroundState='error';}
  function boundedBackground(operation){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('YANDEX_BACKGROUND_TIMEOUT')),15000);Promise.resolve(operation).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});}
  async function retryBackground(){
    if(retrying)return;retrying=true;retryButton.disabled=refreshButton.disabled=true;recoveryText.textContent='Повторяем загрузку карты…';
    scope.dispatchEvent(new Event('vb-retry-routes'));
    try{if(!map){await initMap();}else{
      const center=map.getCenter(),zoom=map.getZoom(),type=map.getType();backgroundWatch?.dispose();backgroundWatch=null;
      // Replace only the basemap. Existing route geometry, points, cards and selection stay in the same Map.
      try{await boundedBackground(map.setType(null));}finally{await boundedBackground(map.setType(type));}
      await boundedBackground(map.setCenter(center,zoom,{duration:0}));map.container.fitToViewport();backgroundWatch=watchYandexBackground(map,mapContainer,backgroundState);
      recovery.hidden=true;
    }}catch{sdkFailure();}finally{retrying=false;retryButton.disabled=refreshButton.disabled=false;}
  }
  retryButton.addEventListener('click',retryBackground);refreshButton.addEventListener('click',retryBackground);
  threeButton.addEventListener('click',function(){scope.dispatchEvent(new Event('vb-yandex-open-3d'));});


  /* ═══════════════════════════════════════════
     MAP MARKERS
     ═══════════════════════════════════════════ */
  function markerAppearance(place,active=false){
    const stamp=place.kind==='stamp-point',size=place.neighbor?24:28;
    const [dx,dy]=place.id==='stampStation'?[-28,-16]:place.id==='kiosk3'?[28,16]:[0,0];
    return {iconLayout:'default#image',iconImageHref:'data:image/svg+xml,'+encodeURIComponent(placeMarkerSvg(place,active)),
      iconImageSize:[size,size],iconHitSize:[44,44],iconImageOffset:[dx-size/2,dy-(stamp?size/2:size)],
      iconSelected:active,zIndex:active?240:place.neighbor?10:100};
  }

  var arrowSvg='<svg class="vb-t1__stamp-btn-arrow" viewBox="0 0 14 14" fill="none"><path d="M1 7h11M8 3l4 4-4 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var routeSvg='<svg class="vb-t1__route-link-icon" viewBox="0 0 12 12" fill="none"><path d="M1.5 10.5L10.5 1.5M10.5 1.5H4.5M10.5 1.5V7.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var stampSvg='<svg class="vb-t1__stamp-icon" viewBox="0 0 16 16" fill="none"><rect x="1" y="3" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.2"/><path d="M4 7.5L6.5 10L12 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const photoBase=new URL('../',config.integrationBase);
  const photoUrl=photo=>new URL(photo.src,photoBase).href;
  const photoPosition=photo=>Number.isFinite(photo.focusY)?`center ${photo.focusY}%`:'';

  function getPhotos(id){var p=catalog.find(function(p){return p.id===id;});return p?p.photos:[];}

  function renderGallery(data){
    var photos=getPhotos(data.id);
    if(!photos.length)return'';
    var h='<div class="vb-t1__gallery"><img class="vb-t1__gallery-img" src="'+photoUrl(photos[0])+'" alt="'+(photos[0].alt||data.name||'')+'" style="object-position:'+photoPosition(photos[0])+'" loading="lazy">';
    if(photos.length>1){
      h+='<div class="vb-t1__gallery-nav">';
      h+='<button class="vb-t1__gallery-btn" data-dir="-1" aria-label="Назад"><svg class="vb-t1__gallery-icon" viewBox="0 0 14 14" fill="none"><path d="M9 1L3 7l6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
      h+='<span class="vb-t1__gallery-count">1 / '+photos.length+'</span>';
      h+='<button class="vb-t1__gallery-btn" data-dir="1" aria-label="Вперёд"><svg class="vb-t1__gallery-icon" viewBox="0 0 14 14" fill="none"><path d="M5 1l6 6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
      h+='</div>';
    }
    h+='</div>';
    if(photos.some(photo=>photo.caption)){
      const caption=document.createElement('p');
      caption.className='vb-t1__gallery-caption';caption.textContent=photos[0].caption||'';caption.hidden=!caption.textContent;
      h+=caption.outerHTML;
    }
    return h;
  }

  function changePhoto(dir){
    if(selectedIdx<0)return;
    var photos=getPhotos(markers[selectedIdx].data.id);if(photos.length<2)return;
    currentImageIdx+=dir;
    if(currentImageIdx<0)currentImageIdx=photos.length-1;
    if(currentImageIdx>=photos.length)currentImageIdx=0;
    var c=desktopCard()?panelBody:mcardBodyInner;
    var img=c.querySelector('.vb-t1__gallery-img'),cnt=c.querySelector('.vb-t1__gallery-count');
    if(img){img.src=photoUrl(photos[currentImageIdx]);img.alt=photos[currentImageIdx].alt||markers[selectedIdx].data.name||'';img.style.objectPosition=photoPosition(photos[currentImageIdx]);}
    if(cnt)cnt.textContent=(currentImageIdx+1)+' / '+photos.length;
    const caption=c.querySelector('.vb-t1__gallery-caption');
    if(caption){caption.textContent=photos[currentImageIdx].caption||'';caption.hidden=!caption.textContent;}
  }

  /* ═══ Stamps ═══ */
  function renderStamps(sp,container){
    var grid=container.querySelector('.vb-t1__stamps-grid');
    var nav=container.querySelector('.vb-t1__stamps-nav');
    if(!grid)return;
    if(!sp.stamps||!sp.stamps.length){grid.innerHTML='';if(nav){nav.innerHTML='';nav.style.display='none';}return;}
    var h='';
    for(var i=0;i<sp.stamps.length;i++){
      if(sp.stamps[i].locationId)h+='<button class="vb-t1__stamps-pill" data-location-id="'+sp.stamps[i].locationId+'">'+sp.stamps[i].name+'</button>';
      else h+='<span class="vb-t1__stamps-pill vb-t1__stamps-pill--static">'+sp.stamps[i].name+'</span>';
    }
    grid.innerHTML=h;
    if(nav){nav.innerHTML='';nav.style.display='none';}
  }

  function closeModal(){var m=document.getElementById('vbT1Modal');if(m)m.classList.remove('vb-t1__modal--open');}

  /* ═══ Helpers ═══ */
  function findLoc(id){for(var i=0;i<locations.length;i++)if(locations[i].id===id)return locations[i];return null;}
  function findSp(id){for(var i=0;i<stampPoints.length;i++)if(stampPoints[i].id===id)return stampPoints[i];return null;}
  function getLocStamps(locId){
    var r=[];
    for(var k=0;k<stampPoints.length;k++){var sp=stampPoints[k];for(var s=0;s<sp.stamps.length;s++){if(sp.stamps[s].locationId===locId)r.push({name:sp.stamps[s].name,kioskId:sp.id,kioskName:sp.name});}}
    return r;
  }

  /* ═══ Render content ═══ */
  // «Как добраться» opens a route from the visitor's position in Yandex Maps; «Поделиться» gives a link to this exact place.
  function wayButtons(data){
    return (data.directionsUrl?'<a class="vb-t1__way-link" href="'+data.directionsUrl+'" target="_blank" rel="noopener noreferrer">Как добраться '+routeSvg+'</a>':'')
      +'<button type="button" class="vb-t1__share-btn" data-share-id="'+(data.canonicalId||data.id)+'" data-share-name="'+String(data.name).replace(/"/g,'&quot;')+'">Поделиться</button>';
  }
  function visitDetails(data){
    return Object.entries(data.details||{}).map(([label,value])=>{
      const line=document.createElement('p');line.className='vb-t1__card-desc';line.textContent=label+': '+value;return line.outerHTML;
    }).join('');
  }
  function visitActions(data){
    const actions=[...(data.actions||[]),...(data.featuredTrack?[{label:'Открыть трек',routeId:data.featuredTrack}]:[])];
    return actions.map(action=>{
      const item=document.createElement(action.url?'a':'button');item.textContent=action.label;
      if(action.url){item.className='vb-t1__about-link';item.href=action.url;item.target='_blank';item.rel='noopener noreferrer';}
      else{item.type='button';item.className='vb-t1__share-btn';if(action.placeId)item.dataset.visitPlace=action.placeId;else item.dataset.featuredTrack=action.routeId;}
      return item.outerHTML;
    }).join('');
  }
  function visitSources(data){
    if(!data.references?.length)return '';
    const details=document.createElement('div'),label=document.createElement('strong');label.textContent='Источники';details.append(label);
    for(const url of data.references){const link=document.createElement('a'),line=document.createElement('p');link.href=url;link.textContent=new URL(url).hostname+' ↗';link.target='_blank';link.rel='noopener noreferrer';line.append(link);details.append(line);}
    return details.outerHTML;
  }
  function sharePlace(button){
    if(scope.vbShareMap){scope.vbShareMap(button.dataset.shareId);return;}
    var onMap=/(^|\.)visitbeloretsk\.ru$/.test(location.hostname),url=new URL(onMap?'/map':location.pathname,onMap?'https://visitbeloretsk.ru':location.origin);
    url.searchParams.set('placeId',button.getAttribute('data-share-id'));
    var done=function(text){var old=button.textContent;button.textContent=text;setTimeout(function(){button.textContent=old;},1800);};
    if(navigator.share&&innerWidth<=640){navigator.share({title:button.getAttribute('data-share-name'),url:url.href}).catch(function(){});return;}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url.href).then(function(){done('Ссылка скопирована');},function(){done(url.href);});else done(url.href);
  }
  function renderContent(data,type){
    var h='';
    var addressHtml='';
    if(data.address){
      var address=document.createElement('p');
      address.className='vb-t1__card-desc vb-t1__card-address';
      address.textContent=data.address;
      addressHtml=address.outerHTML;
    }
    if(type==='location'){
      h+='<div class="vb-t1__card-type">'+data.type+(data.neighbor&&data.distanceKm?' · ≈ '+data.distanceKm+' км от Белорецка':'')+'</div>';
      if(data.url){
        h+='<h3 class="vb-t1__card-name"><a href="'+data.url+'">'+data.name+'<svg class="vb-t1__card-name-link-icon" viewBox="0 0 14 14" fill="none"><path d="M4.5 2h7.5v7.5M12 2L5 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></h3>';
      }else{
        h+='<h3 class="vb-t1__card-name">'+data.name+'</h3>';
      }
      h+=addressHtml;
      h+='<div class="vb-t1__way-actions">'+wayButtons(data)+'</div>';
      var locDesc=data.desc||placeDescs[data.id]||'';
      if(locDesc)h+='<p class="vb-t1__card-desc">'+locDesc+'</p>';
      h+=visitDetails(data);
      h+='<div class="vb-t1__actions">';
      if(data.url&&!data.actions?.some(action=>action.url===data.url)){
        const link=document.createElement('a');link.className='vb-t1__about-link';link.href=data.url;
        link.textContent=/(^|\.)visitbeloretsk\.ru$/.test(new URL(data.url,location.href).hostname)?data.name+' на Visit Beloretsk':'О месте →';
        h+=link.outerHTML;
      }
      if(data.photoReference)h+='<a class="vb-t1__about-link" href="'+data.photoReference+'" target="_blank" rel="noopener noreferrer">Фото места ↗</a>';
      h+=visitActions(data);
      h+='</div>';
      h+=renderGallery(data);
      var stamps=getLocStamps(data.id);
      if(stamps.length>0){
        h+='<div class="vb-t1__stamp-section">';
        for(var i=0;i<stamps.length;i++){
          h+='<div class="vb-t1__stamp-group">';
          h+='<div class="vb-t1__stamp-badge">'+stampSvg+' ШТАМП ЭТОГО МЕСТА</div>';
          h+='<div class="vb-t1__stamp-name">'+stamps[i].name+'</div>';
          h+='<div class="vb-t1__stamp-kiosk">Где поставить: <strong>'+stamps[i].kioskName+'</strong></div>';
          h+='<button class="vb-t1__stamp-btn" data-kiosk-id="'+stamps[i].kioskId+'">Где поставить штамп '+arrowSvg+'</button>';
          h+='</div>';
        }
        h+='</div>';
      }
    }else{
      var sellsP=data.sellsPassports!==false;
      var isFree=data.isStampFree===true;
      h+=renderGallery(data);
      h+='<div class="vb-t1__card-badge'+(!sellsP?' vb-t1__card-badge--green':'')+'">'+(!sellsP?'ШТАМП-СТАНЦИЯ':'ТОЧКА СО ШТАМПАМИ')+'</div>';
      if(isFree)h+='<div class="vb-t1__card-tag">Бесплатный штамп</div>';
      h+='<h3 class="vb-t1__card-name">'+data.name+'</h3>';
      h+=addressHtml;
      if(data.desc)h+='<p class="vb-t1__card-desc">'+data.desc+'</p>';
      h+=visitDetails(data);
      h+='<div class="vb-t1__actions">'+visitActions(data)+wayButtons(data)+'</div>';
      if(!sellsP){h+='<div class="vb-t1__passport-info vb-t1__passport-info--muted">'+(data.passportInfo||'Здесь можно бесплатно поставить коллекционный штамп. Паспорта в этой точке не продаются.')+'</div>';}
      else{h+='<div class="vb-t1__passport-info">Здесь можно купить Паспорт туриста и поставить коллекционные штампы</div>';}
      if(data.stamps&&data.stamps.length>0){
        h+='<div class="vb-t1__stamps-wrapper">';
        h+='<div class="vb-t1__stamps-label">Доступные штампы:</div>';
        h+='<div class="vb-t1__stamps-grid" id="vbT1StampsGrid"></div>';
        h+='<div class="vb-t1__stamps-nav"></div>';
        h+='</div>';
      }
    }
    if(data.nearby?.length){
      const section=document.createElement('section'),heading=document.createElement('h4'),caption=document.createElement('p');
      section.className='vb-place-routes vb-nearby-places';heading.textContent='Рядом';caption.textContent='Расстояние по прямой';
      section.append(heading,caption);
      for(const item of data.nearby){
        const button=document.createElement('button');button.type='button';button.dataset.visitPlace=item.id;button.textContent=item.label;
        section.append(button);
      }
      h+=section.outerHTML;
    }
    return h+visitSources(data);
  }

  // Both map engines use the shared canonical placeId → route relationship.
  function resortTrails(routes){
    return routes.filter(r=>r.placeId==='mratkino'&&r.category==='ski'&&(!resortSlope||resortSlope==='overview'||r.id.startsWith('mratkino/trail/'+resortSlope+'-')));
  }
  function resortFrame(place){
    if(!['mratkino','abzakovo'].includes(place.canonicalId)||!place.bounds)return null;
    const [west,south,east,north]=place.bounds;
    if(place.canonicalId!=='mratkino')return [[west,south],[east,north]];
    const trails=resortTrails(scope.vbRouteCatalog||[]).filter(r=>r.bounds);
    if(!trails.length)return [[west,south],[east,north]];
    return trails.reduce((b,r)=>[[Math.min(b[0][0],r.bounds[0][0]),Math.min(b[0][1],r.bounds[0][1])],[Math.max(b[1][0],r.bounds[1][0]),Math.max(b[1][1],r.bounds[1][1])]],[[180,90],[-180,-90]]);
  }
  function renderPlaceRoutes(container,data){
    var previous=container.querySelector('.vb-place-routes:not(.vb-nearby-places)');if(previous)previous.remove();
    var routes=(scope.vbRouteCatalog||[]).filter(r=>(r.mapPlaceId||r.placeId)===data.canonicalId&&!scope.vbLocalRouteIds?.has(r.id));
    if(data.kind==='resort'&&(scope.vbRouteCatalog||[]).some(r=>r.placeId===data.canonicalId&&r.category==='lift')){
      let liftButton=container.querySelector('[data-place-lifts]');
      if(!liftButton){
        liftButton=document.createElement('button');liftButton.type='button';liftButton.className='vb-t1__share-btn';liftButton.dataset.placeLifts='';
        (container.querySelector('.vb-t1__actions')||container).append(liftButton);
      }
      liftButton.textContent=scope.vbShowLifts?'Скрыть подъёмники':'Показать подъёмники';liftButton.setAttribute('aria-pressed',String(!!scope.vbShowLifts));
    }
    if(!routes.length)return;
    var section=document.createElement('section');section.className='vb-place-routes';section.setAttribute('aria-label','Маршруты этого места');
    if(data.canonicalId==='mratkino'){
      const ski=new Set(resortTrails(routes));
      routes=routes.filter(r=>r.category!=='ski'||ski.has(r));
    }
    var groups=[['hiking','Пешие маршруты'],['ski','Горнолыжные трассы'],['lift','Подъёмники'],['nordic','Беговые лыжи'],['tubing','Тюбинг'],['training','Учебные участки']];
    groups.forEach(function(group){var list=routes.filter(function(r){return r.category===group[0]&&(r.category!=='lift'||scope.vbShowLifts);});if(!list.length)return;var title=document.createElement('h4');title.textContent=group[1];section.append(title);list.forEach(function(r){var b=document.createElement('button');b.type='button';b.textContent=r.title+((r.displayDistanceM??r.distanceM)?' · '+((r.displayDistanceM??r.distanceM)/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' км':'')+(r.closed?' · Закрыта':'');b.dataset.routeId=r.id;b.style.setProperty('--route-color',r.color);section.append(b);});});
    container.append(section);
  }
  scope.vbRefreshPlaceRoutes=function(){if(selectedIdx<0)return;var data=markers[selectedIdx].data;for(var container of [panelBody,mcardBodyInner]){if(container.dataset.placeId===data.id)renderPlaceRoutes(container,data);}};
  var placeFocus=true;
  scope.vbSetResortSlope=function(slope){
    resortSlope=slope;
    if(markers[selectedIdx]?.data.canonicalId==='mratkino')scope.vbRefreshPlaceRoutes();
  };

  /* ═══ Navigation ═══ */
  function getVis(){
    var t=currentTab==='places'?'location':'kiosk',r=[];
    for(var i=0;i<markers.length;i++)if(markers[i].type===t&&(!vbPassportOnly||markers[i].data.sellsPassports===true))r.push(i);
    return r;
  }

  function updCounter(c,t){if(counterEl)counterEl.textContent=(c+1)+' / '+t;if(mcardCounterEl)mcardCounterEl.textContent=(c+1)+' / '+t;}

  function go(dir){
    var vis=getVis();if(!vis.length)return;
    var cv=-1;for(var i=0;i<vis.length;i++)if(vis[i]===selectedIdx){cv=i;break;}
    if(cv===-1)cv=0;
    var nv=cv+dir;if(nv<0)nv=vis.length-1;if(nv>=vis.length)nv=0;
    var ni=vis[nv],m=markers[ni];
    if(map&&m&&m.placemark)map.setCenter(m.data.coords,m.data.zoom||15,{flying:true,duration:400});
    selectMarkerByIndex(ni);
  }

  let nearbyHover=null,nearbyFocus=null,highlightedNearby=null;
  function highlightNearby(){
    const id=(nearbyHover||nearbyFocus)?.dataset.visitPlace;
    const next=id?markers.find(marker=>marker.type==='location'&&(marker.dataId===id||marker.data.canonicalId===id)):null;
    if(next===highlightedNearby)return;
    highlightedNearby?.placemark.options.set('nearbyHighlight',false);
    highlightedNearby=next;
    next?.placemark.options.set('nearbyHighlight',true);
  }

  function deselectMarker(){
    nearbyHover=nearbyFocus=null;highlightNearby();
    if(selectedIdx>=0&&markers[selectedIdx]){
      var m=markers[selectedIdx];
      m.placemark.options.set(markerAppearance(m.data));
    }
    selectedIdx=-1;pendingCardLevel=0;
    // Clear the mobile sheet even on desktop: it must not return after a resize.
    mcard.classList.remove('vb-t1__mcard--visible','vb-t1__mcard--expanded');
    setMobileCardLevel(0);
    mcardBody.classList.remove('vb-t1__mcard-body--kiosk');
    mcardBodyInner.classList.remove('vb-t1__mcard-body-inner--kiosk');
  }

  /* ═══ Map reposition ═══ */
  var repositionTimer=null;

  function desktopCard(){return mapContainer.closest('.vb-t1__map').clientWidth>960;}

  function repositionMap(){
    if(!map||selectedIdx<0||!placeFocus)return;
    try{
      var m=markers[selectedIdx],mapRect=mapContainer.getBoundingClientRect();
      var desktop=desktopCard();
      var card=desktop?panel:mcard,open=desktop?panel.classList.contains('vb-t1__panel--open'):mcard.classList.contains('vb-t1__mcard--visible');
      var box=open?card.getBoundingClientRect():null,dock=desktop?'right':'bottom',target=visibleMapArea(mapRect,box,dock),zoom=map.getZoom();
      const bounds=resortFrame(m.data);
      if(bounds){fitOrdinaryBounds(map,bounds,mapFramePadding(mapRect,box,dock),16.5);return;}
      var point=typeof map.pointToScreen==='function'?map.pointToScreen(m.data.coords):null;
      if(point&&Math.abs(point[0]-target.x)<1&&Math.abs(point[1]-target.y)<1)return;
      if(typeof map.focusPoint==='function'){map.focusPoint(m.data.coords,[target.x,target.y],zoom,{duration:400});return;}
      // Legacy Yandex uses global pixels: moving the camera right moves the marker left.
      var markerPx=map.converter.coordinatesToGlobalPixels(m.data.coords,zoom),centerPx=map.getGlobalPixelCenter();
      var dx=target.x-(markerPx[0]-centerPx[0]+mapRect.width/2),dy=target.y-(markerPx[1]-centerPx[1]+mapRect.height/2);
      if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
      var nc=map.converter.globalPixelsToCoordinates([centerPx[0]-dx,centerPx[1]-dy],zoom);
      map.setCenter(nc,zoom,{flying:true,duration:400});
    }catch(e){}
  }

  var cardModeTimer;
  function syncCardMode(){
    if(selectedIdx<0||isTransitioning)return;
    var desk=desktopCard();
    var wrong=desk?mcard.classList.contains("vb-t1__mcard--visible"):panel.classList.contains("vb-t1__panel--open");
    if(!wrong)return;
    var idx=selectedIdx;
    panel.classList.remove("vb-t1__panel--open","vb-t1__panel--places");
    mcard.classList.remove("vb-t1__mcard--visible","vb-t1__mcard--expanded");
    selectedIdx=-1;selectMarkerByIndex(idx,placeFocus);
  }
  function scheduleCardMode(){clearTimeout(cardModeTimer);cardModeTimer=setTimeout(syncCardMode,260);}
  function scheduleReposition(){clearTimeout(repositionTimer);repositionTimer=setTimeout(repositionMap,80);}
  // Card slides change position without resizing its box. Centre after the slide ends.
  for(const card of [panel,mcard])card.addEventListener('transitionend',function(e){if(e.target===card&&selectedIdx>=0)scheduleReposition();});

  /* ═══ Select marker ═══ */
  function selectMarkerByIndex(idx,focus=true){
    if(isTransitioning)return;
    placeFocus=focus;if(idx===selectedIdx)return;
    deselectMarker();
    if(vbRoutes)vbRoutes.clear();
    selectedIdx=idx;
    vbYandexNotify();
    currentImageIdx=0;
    isTransitioning=true;
    var m=markers[idx];
    m.placemark.options.set(markerAppearance(m.data,true));

    var vis=getVis();
    for(var i=0;i<vis.length;i++)if(vis[i]===idx){updCounter(i,vis.length);break;}

    var desk=desktopCard();
    var tgt=desk?panelBody:mcardBodyInner;

    tgt.style.opacity='0';tgt.style.transform='translateY(6px)';
    tgt.style.transition='opacity 0.2s,transform 0.2s';

    var selection=idx;
    setTimeout(function(){
      if(selectedIdx!==selection){isTransitioning=false;return;}
      tgt.innerHTML=renderContent(m.data,m.type);
      tgt.dataset.placeId=m.data.id;renderPlaceRoutes(tgt,m.data);tgt.scrollTop=0;mcardBody.scrollTop=0;
      if(m.type==='kiosk'){
        renderStamps(m.data,tgt);
        if(desk){panelBody.classList.add('vb-t1__panel-body--kiosk');panel.classList.remove('vb-t1__panel--places');}
        else{mcardBody.classList.add('vb-t1__mcard-body--kiosk');mcardBodyInner.classList.add('vb-t1__mcard-body-inner--kiosk');}
        var sw=tgt.querySelector('.vb-t1__stamps-wrapper');if(sw)sw.scrollTop=0;
      }else{
        if(desk){panelBody.classList.remove('vb-t1__panel-body--kiosk');panel.classList.add('vb-t1__panel--places');}
        else{mcardBody.classList.remove('vb-t1__mcard-body--kiosk');mcardBodyInner.classList.remove('vb-t1__mcard-body-inner--kiosk');}
      }
      if(!desk){
        if(m.data.url){
          mcardName.innerHTML='<a href="'+m.data.url+'" style="color:inherit;text-decoration:none;">'+m.data.name+'</a>';
        }else{
          mcardName.textContent=m.data.name;
        }
      }

      tgt.style.opacity='1';tgt.style.transform='translateY(0)';

      if(desk&&!panel.classList.contains('vb-t1__panel--open')){
        panel.classList.add('vb-t1__panel--open');
        setTimeout(repositionMap,160);
      }else if(desk){
        repositionMap();
      }else{
        mcard.classList.add('vb-t1__mcard--visible');
        setMobileCardLevel(pendingCardLevel);
        setTimeout(repositionMap,160);
      }
      isTransitioning=false;
    },220);
  }

  function closePanel(){
    panel.classList.remove('vb-t1__panel--open');
    panel.classList.remove('vb-t1__panel--places');
    panelBody.classList.remove('vb-t1__panel-body--kiosk');
    deselectMarker();
    // Closing a card keeps the visitor's current map position.
  }

  var pendingCardLevel=0;
  const mobileCardToggle=document.getElementById('vbT1McardToggle');
  function setMobileCardLevel(level){
    pendingCardLevel=level;
    mcard.classList.toggle('vb-t1__mcard--expanded',level>0);
    updateDockLevel(mcard,mobileCardToggle,level);
  }
  function changeMobileLevel(level){
    setMobileCardLevel(level);
    window.dispatchEvent(new CustomEvent('vb-card-expanded',{detail:level}));
  }
  function toggleMcard(){changeMobileLevel(nextDockLevel(pendingCardLevel));}
  bindDockSwipe(mcard.querySelector('.vb-t1__mcard-bar'),()=>pendingCardLevel,changeMobileLevel);

  /* ═══ Контролы карты: изменение масштаба ═══ */
  function changeZoom(direction){
    if(!map)return;
    var zoom=map.getZoom();
    var target=Math.max(1,Math.min(21,zoom+direction));
    if(target!==zoom)map.setZoom(target,{duration:180,checkZoomRange:true});
  }

  // The published Tilda wrapper captures wheel events on the map frame.
  // Handle plain wheel input at the enclosing root before it reaches that wrapper.
  const wheelRoot=mapContainer.getRootNode();
  wheelRoot.addEventListener('wheel',function(event){
    if(!map||event.ctrlKey||event.metaKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    if(!event.composedPath().includes(mapContainer)||!mapContainer.closest('.vb-t1__map')?.querySelector('.vb-r-wheel-hint'))return;
    event.preventDefault();
    event.stopPropagation();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?160:1);
    const change=Math.max(-1,Math.min(1,-delta/115));
    const zoom=map.getZoom(),target=Math.max(1,Math.min(21,zoom+change));
    if(target!==zoom)map.setZoom(target,{duration:0,checkZoomRange:true});
  },{capture:true,passive:false});

  /* ═══ Собственный разворот карты ═══ */
  var fsExpandPath='M3 7V3h4M13 7V3H9M3 9v4h4M13 9v4H9';
  var fsCollapsePath='M7 3v4H3M9 3v4h4M7 13v-4H3M9 13v-4h4';
  var oldBodyOverflow='',oldHtmlOverflow='';

  function toggleFullscreen(){
    var mapEl=document.querySelector('.vb-t1__map');
    var btn=document.getElementById('vbT1FsBtn');
    var svgPath=btn.querySelector('svg path');
    isFs=!isFs;
    if(isFs){
      oldBodyOverflow=document.body.style.overflow;
      oldHtmlOverflow=document.documentElement.style.overflow;
      document.body.style.overflow='hidden';
      document.documentElement.style.overflow='hidden';
      mapEl.classList.add('vb-t1__map--fullscreen');
    }else{
      mapEl.classList.remove('vb-t1__map--fullscreen');
      document.body.style.overflow=oldBodyOverflow;
      document.documentElement.style.overflow=oldHtmlOverflow;
    }

    var actionLabel=isFs?'Свернуть карту':'Развернуть карту';
    btn.setAttribute('aria-label',actionLabel);
    btn.setAttribute('title',actionLabel);
    btn.setAttribute('aria-pressed',String(isFs));
    svgPath.setAttribute('d',isFs?fsCollapsePath:fsExpandPath);

    // Не открываем карточку автоматически: сохраняем выбранное место.
    function refreshMapViewport(){
      if(map&&map.container)map.container.fitToViewport();
      if(selectedIdx>=0)scheduleReposition();
      scheduleCardMode();
    }
    requestAnimationFrame(function(){
      refreshMapViewport();
      setTimeout(refreshMapViewport,120);
    });
  }

  /* ═══ Fit map ═══ */
  function fitMap(type){
    var coords=[];
    for(var i=0;i<markers.length;i++)if(markers[i].type===type&&!markers[i].data.neighbor&&(!vbPassportOnly||markers[i].data.sellsPassports===true))coords.push(markers[i].placemark.geometry.getCoordinates());
    if(!coords.length)return;
    if(coords.length===1){map.setCenter(coords[0],markers[0].data.zoom||15,{duration:400});return;}
    var s=coords[0][0],n=coords[0][0],w=coords[0][1],e=coords[0][1];
    for(var i=1;i<coords.length;i++){
      if(coords[i][0]<s)s=coords[i][0];if(coords[i][0]>n)n=coords[i][0];
      if(coords[i][1]<w)w=coords[i][1];if(coords[i][1]>e)e=coords[i][1];
    }
    map.setBounds([[s,w],[n,e]],{checkZoomRange:true,zoomMargin:type==='location'?24:60,duration:400});
  }

  /* ═══ Tab switch ═══ */
  function switchTab(name,fit,autoSel){
    vbPassportOnly=false;
    if(vbRoutes){vbRoutes.clear();vbRoutes.setView(name==='places'?'places':'stamps');}
    currentTab=name;
    var activeType=name==='places'?'location':'kiosk';
    for(var i=0;i<tabBtns.length;i++){
      var act=tabBtns[i].getAttribute('data-tab')===name;
      tabBtns[i].classList.toggle('vb-t1__tab--active',act);
      tabBtns[i].setAttribute('aria-selected',act?'true':'false');
    }
    for(var i=0;i<markers.length;i++)markers[i].placemark.options.set('visible',markers[i].type===activeType);
    closePanel();
    if(fit!==false)fitMap(activeType);
    var vis=getVis();
    if(autoSel!==false&&vis.length>0)selectMarkerByIndex(vis[0]);
    vbYandexNotify();
  }

  /* ═══ Navigate to specific points ═══ */
  function navToKiosk(kid,focus=true){
    switchTab('stamps',false,false);
    var sp=findSp(kid);if(!sp)return;
    if(focus)map.setCenter(sp.coords,sp.zoom||16,{duration:400});
    for(var i=0;i<markers.length;i++){if(markers[i].type==='kiosk'&&markers[i].dataId===kid){selectMarkerByIndex(i,focus);return;}}
  }

  function navToLoc(lid,focus=true){
    switchTab('places',false,false);
    var loc=findLoc(lid);if(!loc)return;
    if(focus&&!resortFrame(loc)){
      if(loc.bounds){var b=loc.bounds;map.setBounds([[b[1],b[0]],[b[3],b[2]]],{checkZoomRange:true,zoomMargin:innerWidth<=640?[35,30,180,30]:[40,350,40,40],duration:400});}else map.setCenter(loc.coords,loc.zoom||15,{duration:400});
    }
    for(var i=0;i<markers.length;i++){if(markers[i].type==='location'&&markers[i].dataId===lid){selectMarkerByIndex(i,focus);return;}}
  }

  /* ═══ Hash ═══ */
  function scrollToBlock(){var s=document.querySelector('.vb-t1');if(s)s.scrollIntoView({behavior:'smooth',block:'start'});}
  function handleHash(){var h=window.location.hash;if(h==='#map'){switchTab('places');scrollToBlock();}else if(h==='#map-stamps'){switchTab('stamps');scrollToBlock();}}

  /* ═══ Create map ═══ */
  function createMap(){
    if(map)return;
    // Встроенные zoomControl/fullscreenControl отключены: все три кнопки слева свои.
    map=new ymaps.Map(mapContainer,{center:[54.0,58.35],zoom:11,imageryConfigURL:new URL('imagery.json',config.integrationBase).href,imageryLogoURL:new URL('maptiler-logo.svg',config.integrationBase).href,controls:[],behaviors:['default','scrollZoom']});

    for(var i=0;i<locations.length;i++){(function(j){
      var l=locations[j];
      var pm=new ymaps.Placemark(l.coords,{hintContent:l.name},markerAppearance(l));
      map.geoObjects.add(pm);
      markers.push({placemark:pm,type:'location',dataId:l.id,data:l});
    })(i);}

    for(var i=0;i<stampPoints.length;i++){(function(j){
      var sp=stampPoints[j];
      var pm=new ymaps.Placemark(sp.coords,{hintContent:sp.name},{...markerAppearance(sp),visible:false});
      map.geoObjects.add(pm);
      markers.push({placemark:pm,type:'kiosk',dataId:sp.id,data:sp});
    })(i);}

    for(var i=0;i<markers.length;i++){(function(j){markers[j].placemark.events.add('click',function(){selectMarkerByIndex(j);});})(i);}

    vbRoutes=createYandexRoutes(ymaps,map,config,function(id){window.VisitBeloretskYandex.openRoute(id).catch(function(){window.dispatchEvent(new CustomEvent('vb-yandex-routes-error'));});},function(){window.dispatchEvent(new CustomEvent('vb-yandex-routes-error'));},scope.vbLoadRouteCatalog);
    if(window.location.hash==='#map-stamps'){switchTab('stamps',true,true);}
    else{map.setBounds([[53.75,58.25],[54.07,58.72]],{checkZoomRange:true,zoomMargin:45});}

    if(typeof ResizeObserver!=='undefined'){new ResizeObserver(function(){scheduleCardMode();if(map&&map.container)map.container.fitToViewport();if(selectedIdx>=0)scheduleReposition();}).observe(mapContainer);const cards=new ResizeObserver(function(){if(selectedIdx>=0)scheduleReposition();});cards.observe(panel);cards.observe(mcard);}
    backgroundWatch=watchYandexBackground(map,mapContainer,backgroundState);recovery.hidden=true;
    mapLoader.classList.add('vb-t1__map-loader--hidden');
    window.dispatchEvent(new Event('vb-yandex-ready'));
  }

  async function initMap(){
    try{const result=await loadYandexSDK(config);ymaps=result.sdk;mapContainer.dataset.yandexKey=result.diagnostics.keyStatus;mapContainer.dataset.yandexReused=String(result.diagnostics.reused);mapContainer.dataset.yandexDuplicateBootstraps=String(result.diagnostics.duplicateBootstraps);createMap();}
    catch{sdkFailure();}
  }

  /* ═══ Event listeners ═══ */
  for(var f=0;f<tabBtns.length;f++){(function(btn){btn.addEventListener('click',function(){switchTab(btn.getAttribute('data-tab'));});})(tabBtns[f]);}
  window.addEventListener('hashchange',handleHash);
  window.addEventListener('resize',function(){
    scheduleCardMode();
    if(selectedIdx>=0)scheduleReposition();
    if(map&&map.container)map.container.fitToViewport();
  });

  document.getElementById('vbT1Prev').addEventListener('click',function(){go(-1);});
  document.getElementById('vbT1Next').addEventListener('click',function(){go(1);});
  document.getElementById('vbT1PanelClose').addEventListener('click',closePanel);
  document.getElementById('vbT1McardPrev').addEventListener('click',function(){go(-1);});
  document.getElementById('vbT1McardNext').addEventListener('click',function(){go(1);});
  document.getElementById('vbT1McardToggle').addEventListener('click',toggleMcard);
  document.getElementById('vbT1ZoomIn').addEventListener('click',function(){changeZoom(1);});
  document.getElementById('vbT1ZoomOut').addEventListener('click',function(){changeZoom(-1);});
  document.getElementById('vbT1FsBtn').addEventListener('click',toggleFullscreen);

  function setupClickHandler(el){
    const nearbyButton=target=>target?.closest?.('.vb-nearby-places button[data-visit-place]')||null;
    el.addEventListener('pointerover',e=>{
      if(e.pointerType!=='mouse')return;
      nearbyHover=nearbyButton(e.target);highlightNearby();
    });
    el.addEventListener('pointerout',e=>{
      if(e.pointerType!=='mouse')return;
      nearbyHover=nearbyButton(e.relatedTarget);highlightNearby();
    });
    el.addEventListener('focusin',e=>{
      nearbyFocus=e.target.matches(':focus-visible')?nearbyButton(e.target):null;highlightNearby();
    });
    el.addEventListener('focusout',()=>{
      nearbyFocus=null;highlightNearby();
    });
    el.addEventListener('click',function(e){
      if(e.target.closest('[data-place-lifts]')){scope.dispatchEvent(new Event('vb-toggle-lifts'));return;}
      var route=e.target.closest('[data-route-id]');if(route){scope.dispatchEvent(new CustomEvent('vb-open-route',{detail:route.dataset.routeId}));return;}
      var featured=e.target.closest('[data-featured-track]');if(featured){scope.dispatchEvent(new CustomEvent('vb-open-route',{detail:featured.dataset.featuredTrack}));return;}
      var visit=e.target.closest('[data-visit-place]');if(visit){scope.dispatchEvent(new CustomEvent('vb-open-place',{detail:visit.dataset.visitPlace}));return;}
      var gb=e.target.closest('.vb-t1__gallery-btn');if(gb){changePhoto(parseInt(gb.getAttribute('data-dir'),10));return;}
      var sb=e.target.closest('.vb-t1__stamp-btn');if(sb){navToKiosk(sb.getAttribute('data-kiosk-id'));return;}
      var sh=e.target.closest('.vb-t1__share-btn');if(sh){sharePlace(sh);return;}
      var pl=e.target.closest('.vb-t1__stamps-pill');if(pl&&pl.hasAttribute('data-location-id')){navToLoc(pl.getAttribute('data-location-id'));return;}
    });
  }
  setupClickHandler(panelBody);
  setupClickHandler(mcardBodyInner);

  document.getElementById('vbT1ModalClose').addEventListener('click',closeModal);
  document.getElementById('vbT1Modal').addEventListener('click',function(e){if(e.target===this)closeModal();});
  document.getElementById('vbT1ModalBody').addEventListener('click',function(e){var s=e.target.closest('.vb-t1__modal-stamp');if(s&&s.hasAttribute('data-location-id')){closeModal();navToLoc(s.getAttribute('data-location-id'));}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(isFs){toggleFullscreen();return;}closeModal();}});

  /* @YandexAdapter */
  initMap();
  // Honor an incoming map anchor on a fresh navigation. Reload and history traversal
  // already restore the scroll position for the parent page.
  const initialHash=window.location.hash;
  if((initialHash==='#map'||initialHash==='#map-stamps')&&
     performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    requestAnimationFrame(()=>{if(window.location.hash===initialHash&&!window.scrollY)scrollToBlock();});
  }
}

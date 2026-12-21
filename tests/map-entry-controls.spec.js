import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';

const dem=readFileSync('public/live/dem/14/10853/5262.png');
const catalog=JSON.parse(readFileSync('public/integration/map-catalog.json'));

const abzakovoFits=(app,number=null)=>app.evaluate((el,number)=>{
 const data=el.region?.ski?.data;if(!data||el.map.isMoving())return false;
 const features=number?data.trails.features.filter(f=>f.properties.number===number):data.trails.features;
 const {width,height}=el.map.getContainer().getBoundingClientRect(),padding=el.region.framingPadding();
 return features.length>0&&features.every(({geometry})=>geometry.coordinates.every(coordinate=>{
  const p=el.map.project(coordinate);
  return p.x>padding.left-12&&p.x<width-padding.right+12&&p.y>padding.top-12&&p.y<height-padding.bottom+12;
 }));
},number);

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('https://tiles.openfreemap.org/**',route=>{
  const {pathname}=new URL(route.request().url());
  if(pathname==='/planet')return route.fulfill({json:{tilejson:'3.0.0',tiles:['https://tiles.openfreemap.org/local/{z}/{x}/{y}.pbf']}});
  if(pathname.startsWith('/styles/'))return route.fulfill({json:{version:8,sources:{},layers:[{id:'background',type:'background'}]}});
  return route.fulfill({status:404});
 });
 await page.route('https://tiles.mapterhorn.com/**',route=>route.fulfill({contentType:'image/png',body:dem}));
 await page.route('**/integration/entry-controls.html*',route=>{
  const place=new URL(route.request().url()).searchParams.get('scoped');
  const scoped=['mratkino','rozovye-skaly','pik-ufa'].includes(place);
  return route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div class="t-rec"><script defer src="tilda-map-block.js" ${scoped?'data-place-id="'+place+'"':''}></script></div>`});
 });
});

test('ordinary resort controls are available from the main map and from the resort page',async({page})=>{
 for(const [width,entry] of [[1365,''],[390,'?scoped=mratkino']]){
  let skiGeometryRequested=false;
  const recordRequest=request=>{if(request.url().endsWith('/live/trails.geojson'))skiGeometryRequested=true;};
  page.on('request',recordRequest);
  await page.setViewportSize({width,height:900});
  await page.goto('/integration/entry-controls.html'+entry);
  const block=page.locator('.vb-map-complete');
  const search=block.getByRole('combobox',{name:'Найти место или маршрут'});
  if(!entry){
   await search.fill('Мраткино');
   await block.getByRole('option').filter({hasText:'Мраткино'}).first().click();
  }
  const slopes=block.getByRole('group',{name:'Склоны Мраткино'});
  const pistes=block.getByRole('group',{name:'Трассы Мраткино'});
  await slopes.getByRole('button',{name:'Северный склон'}).click();
  await expect(slopes.getByRole('button',{name:'Северный склон'})).toHaveAttribute('aria-pressed','true');
  await expect(pistes.getByRole('button')).toHaveCount(7);
  await expect(pistes.getByRole('button',{name:'Трасса С1, закрыта'})).toHaveAttribute('data-closed','');
  await expect.poll(()=>skiGeometryRequested).toBe(true);
  page.off('request',recordRequest);
  await pistes.getByRole('button',{name:'Трасса С2',exact:true}).click();
  await expect(block.locator('.vb-route-detail')).toContainText('С2');
  await expect(pistes.getByRole('button',{name:'Трасса С2',exact:true})).toHaveAttribute('aria-pressed','true');
  if(width<=960){
   const details=block.locator('.vb-route-detail-toggle');
   await expect(details).toHaveAttribute('aria-expanded','false');
   await details.click();
   await expect(details).toHaveAttribute('aria-expanded','true');
  }
  await slopes.getByRole('button',{name:'Южный склон'}).click();
  await expect(block.locator('.vb-route-detail')).toBeHidden();
  await expect(pistes.getByRole('button')).toHaveCount(7);
  if(entry){
   await block.getByRole('button',{name:'3D-карта',exact:true}).click();
   const app=page.frameLocator('iframe').locator('mratkino-map');
   await expect(app).toHaveAttribute('data-place','mratkino',{timeout:60000});
   await expect(slopes.getByRole('button',{name:'Южный склон',exact:true})).toHaveAttribute('aria-pressed','true');
  }
 }
});

test('3D switches slopes and walking routes without a place-specific entry URL',async({page})=>{
 test.setTimeout(240000);
 await page.setViewportSize({width:1080,height:760});
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 const search=block.getByRole('combobox',{name:'Найти место или маршрут'});
 const choose=async name=>{
  await search.fill(name);
  await expect(block.getByRole('option').first()).toContainText(name);
  await search.press('ArrowDown');
  await search.press('Enter');
 };
 await choose('Мраткино');
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 await expect(app).toHaveAttribute('data-place','mratkino',{timeout:60000});
 const north=block.getByRole('button',{name:'Северный склон',exact:true});
 await expect(north).toBeEnabled();
 await app.evaluate(el=>el.map.jumpTo({pitch:0}));
 await north.click();
 await expect(north).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>app.evaluate(el=>el.map.getPitch()),{timeout:20000}).toBeGreaterThan(30);
 await block.getByRole('button',{name:'Трасса С2',exact:true}).click();
 await expect(app).toHaveAttribute('data-route','mratkino/trail/north-2');
 await expect(page).toHaveURL(/routeId=mratkino/);
 await north.evaluate(button=>button.click());
 await expect(page).not.toHaveURL(/[?&]routeId=/);
 await block.getByRole('button',{name:'Карта',exact:true}).click();
 await expect(block.getByRole('button',{name:'Северный склон',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(block.getByRole('group',{name:'Трассы Мраткино'}).getByRole('button')).toHaveCount(7);
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 await expect(north).toHaveAttribute('aria-pressed','true');
 await choose('Ялангас');
 await expect(app).toHaveAttribute('data-place','yalangas',{timeout:40000});
 await expect(north).toBeHidden();
 await block.locator('[data-local-route="yalangas-a2"]').click();
 await expect(app).toHaveAttribute('data-route','yalangas-a2');
 await choose('Абзаково');
 await expect.poll(()=>abzakovoFits(app),{timeout:20000}).toBe(true);
 await block.locator('[data-local-route="abzakovo/trail/1"]').click();
 await expect(app).toHaveAttribute('data-route','abzakovo/trail/1');
});

test('choosing a map marker clears a previous route from the shared link',async({page})=>{
 await page.goto('/integration/entry-controls.html?routeId=yalangas-a1');
 const block=page.locator('.vb-map-complete');
 await expect(block.locator('.vb-route-detail')).toContainText('Ялангас от А1');
 const marker=block.getByRole('button',{name:'Водонапорная башня Белорецка',exact:true});
 await marker.focus();
 await marker.press('Enter');
 await expect(block.locator('#vbT1PanelBody')).toHaveAttribute('data-place-id','waterTower');
 await expect(page).not.toHaveURL(/[?&](routeId|placeId)=/);
 await expect(block.locator('.vb-route-detail')).toBeHidden();
});

test('both maps load the satellite again after a provider failure',async({page})=>{
 let denied=true,tilesUnavailable=false,failedTiles=0;
 await page.route('**/integration/imagery.json',r=>r.fulfill({json:{schemaVersion:1,provider:'maptiler',enabled:true,publicKey:'LOCAL_TEST_ONLY'}}));
 await page.route('https://api.maptiler.com/**',r=>{
  if(denied)return r.fulfill({status:403});
  if(r.request().url().includes('tiles.json'))return r.fulfill({json:{tilejson:'3.0.0',tiles:['https://api.maptiler.com/local/{z}/{x}/{y}.png'],maxzoom:18}});
  if(tilesUnavailable){failedTiles++;return r.fulfill({status:503});}
  return r.fulfill({contentType:'image/png',body:dem});
 });
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 const satellite=block.getByRole('button',{name:'Спутник',exact:true});
 const scheme=block.getByRole('button',{name:'Схема',exact:true});
 await expect(scheme).toHaveCSS('color','rgb(255, 255, 255)');
 await expect(scheme).toHaveCSS('background-color','rgb(25, 60, 48)');
 await expect(satellite).toHaveCSS('color','rgb(25, 60, 48)');
 await expect.poll(()=>block.evaluate(el=>!!el.shadowRoot.VisitBeloretskYandex?.getState())).toBe(true);
 await satellite.click();
 await expect(block.locator('#vb-map-link-note')).toContainText('Снимки не загрузились');
 await expect(satellite).toHaveAttribute('aria-pressed','false');
 denied=false;
 await satellite.click();
 await expect(block.locator('.vb-imagery-brand')).toBeVisible();
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 await expect(app).toHaveAttribute('data-imagery-status','ready',{timeout:60000});
 await expect(app).toHaveAttribute('data-basemap','satellite');
 tilesUnavailable=true;
 await app.evaluate(el=>el.map.jumpTo({center:[57.68,54.13],zoom:14}));
 await expect.poll(()=>failedTiles).toBeGreaterThanOrEqual(3);
 await expect(app).toHaveAttribute('data-basemap','scheme',{timeout:12000});
 await expect(block.locator('#vb-map-link-note')).toContainText('Снимки не загрузились');
});

test('ordinary resort framing, catalogue retry and a ski permalink work on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 let unavailable=true,failed=0;
 await page.route('**/integration/route-catalog.json',r=>{
  if(unavailable){failed++;return r.fulfill({status:503});}
  return r.continue();
 });
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete'),search=block.getByRole('combobox',{name:'Найти место или маршрут'});
 const adapter=(el,method)=>el.shadowRoot.VisitBeloretskYandex?.[method]();
 await expect.poll(async()=>!!(await block.evaluate(adapter,'getState'))).toBe(true);
 await expect.poll(()=>failed).toBeGreaterThan(0);
 const retry=block.getByRole('button',{name:'Повторить загрузку маршрутов'});
 await expect(retry).toBeVisible();
 await search.fill('Абзаково');
 await block.getByRole('listbox').getByRole('option').filter({hasText:'ГЛЦ Абзаково'}).click();
 const [west,south,east,north]=catalog.find(p=>p.id==='abzakovo').bounds;
 await expect.poll(async()=>{
  const {bounds:[[s,w],[n,e]]}=await block.evaluate(adapter,'getCamera');
  return s<=south&&w<=west&&n>=north&&e>=east;
 }).toBe(true);
 unavailable=false;
 await retry.click();
 await expect(retry).toBeHidden();
 await block.getByRole('group',{name:'Трассы курорта'}).getByRole('button',{name:'№1',exact:true}).click();
 await expect.poll(()=>new URL(page.url()).searchParams.get('routeId')).toBe('abzakovo/trail/1');
 await page.reload();
 await expect.poll(async()=>(await block.evaluate(adapter,'getState'))?.routeId,{timeout:30000}).toBe('abzakovo/trail/1');
 await expect(block.locator('.vb-route-detail')).toContainText('Трасса №1');
});

test('ordinary Malinovaya keeps the 3D route choices above the map while changing routes',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/integration/entry-controls.html?placeId=malinovaya');
 const block=page.locator('.vb-map-complete'),choices=block.getByRole('group',{name:'Варианты маршрута',exact:true});
 await expect(choices.getByRole('button')).toHaveText(['Первая из Белорецка','Третья из Отнурка','Три вершины насквозь','Три вершины с возвратом']);
 await choices.getByRole('button',{name:'Три вершины насквозь',exact:true}).click();
 await expect(page).toHaveURL(/routeId=malinovaya-three-through/);
 await choices.getByRole('button',{name:'Три вершины с возвратом',exact:true}).click();
 await expect(page).toHaveURL(/routeId=malinovaya-three-return/);
 const details=block.locator('.vb-route-detail-toggle');
 await expect(details).toContainText('Три вершины с возвратом');
 await details.click();
 await expect(block.getByRole('button',{name:'Весь маршрут',exact:true})).toBeVisible();
 const layout=await block.evaluate(el=>{
  const rect=selector=>el.shadowRoot.querySelector(selector).getBoundingClientRect();
  return {controlsEnd:rect('.vb-location-controls').bottom,mapTop:rect('.vb-t1__map-container').top,mapEnd:rect('.vb-t1__map-container').bottom,cardTop:rect('.vb-route-detail').top};
 });
 expect(layout.controlsEnd).toBeLessThanOrEqual(layout.mapTop+1);
 expect(layout.mapEnd).toBeLessThanOrEqual(layout.cardTop+1);
});

test('a short 3D viewport fits all of Abzakovo and then the whole selected trail',async({page})=>{
 await page.setViewportSize({width:390,height:700});
 await page.goto('/?place=abzakovo&effects=0');
 const app=page.locator('mratkino-map');
 await expect(app).toHaveAttribute('data-abzakovo-state','ready',{timeout:60000});
 await expect.poll(()=>abzakovoFits(app),{timeout:20000}).toBe(true);
 await block.locator('[data-local-route="abzakovo/trail/1"]').click();
 await expect(app).toHaveAttribute('data-route','abzakovo/trail/1');
 await expect.poll(()=>abzakovoFits(app,'1'),{timeout:20000}).toBe(true);
});

test('the shared ordinary catalogue opens the new Beloretsk and Atysh cards',async({page})=>{
 await page.goto('/integration/entry-controls.html?placeId=beloretsk-district-administration');
 const block=page.locator('.vb-map-complete'),card=block.locator('#vbT1PanelBody');
 await expect(card.getByRole('heading',{name:'Администрация Белорецкого района'})).toBeVisible();
 await expect(card.getByText('Белорецк, улица Ленина, 71')).toBeVisible();
 await expect(card.getByRole('link',{name:'Как добраться'})).toHaveAttribute('href',/53\.973982,58\.413445/);
 for(const [id,name] of [
  ['beloretsk-uroki','Скала Уроки'],['medvezhya-cave','Медвежья пещера'],['beloretsk-pond-bathing','Берег у бани № 1'],
  ['tverdyshev-monument','Памятник Ивану Твёрдышеву'],['steelworker-monument','Памятник сталевару']
 ]){
  await block.evaluate((el,id)=>el.shadowRoot.VisitBeloretskYandex.openPlace(id),id);
  await expect(card.getByRole('heading',{name})).toBeVisible();
  if(id==='beloretsk-pond-bathing'){
   const photo=card.getByRole('img',{name:'Прорубь у плотины Белорецкого пруда зимой'});
   await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBe(960);
  }
 }
});

test('audited cards link to related places and direct hikers to the recorded start',async({page})=>{
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete'),card=block.locator('#vbT1PanelBody');
 await expect(block.locator('.vb-map-stats')).toContainText('74 места');
 await expect(block.locator('.vb-map-stats')).toContainText('43 пеших маршрута с треком');
 await expect.poll(()=>block.evaluate(el=>!!el.shadowRoot.VisitBeloretskYandex?.getState())).toBe(true);
 const open=id=>block.evaluate((el,id)=>el.shadowRoot.VisitBeloretskYandex.openPlace(id),id);
 await open('beloretsk-bath-1');
 await expect(card.getByRole('link',{name:'О бане',exact:true})).toHaveAttribute('href','https://visitbeloretsk.ru/banya-1');
 await card.getByRole('button',{name:'Берег у бани',exact:true}).click();
 await expect(card.getByRole('heading',{name:'Берег у бани № 1'})).toBeVisible();
 await expect(card.getByRole('link',{name:'Как добраться'})).toHaveCount(0);
 await open('small-iremel');
 await card.getByRole('button',{name:'Открыть трек',exact:true}).click();
 const route=block.locator('.vb-route-detail');
 await expect(route.getByRole('heading',{name:'Малый Иремель от КПП Тюлюк'})).toBeVisible();
 await expect(route.getByRole('link',{name:'До старта',exact:true})).toHaveAttribute('href',/54\.560988,58\.825775.*rtt=pd/);
 await page.goto('/?place=small-iremel&route=small-iremel-tyulyuk&effects=0');
 const app=page.locator('mratkino-map');
 await expect(app.getByRole('link',{name:'До старта',exact:true})).toHaveAttribute('href',/54\.560988,58\.825775.*rtt=pd/,{timeout:60000});
});

test('the archive train photo is first and captioned in both maps',async({page})=>{
 const caption='Поезд Белорецкой узкоколейки в скальной выемке у Тирлянского';
 await page.goto('/integration/entry-controls.html?placeId=narrowGauge2');
 const card=page.locator('.vb-map-complete').locator('#vbT1PanelBody');
 const photo=card.getByRole('img',{name:caption,exact:true});
 await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBe(462);
 await expect(card.getByText(caption,{exact:true})).toBeVisible();
 await card.getByRole('button',{name:'Вперёд'}).click();
 await expect(card.getByText(caption,{exact:true})).toBeHidden();
 await card.getByRole('button',{name:'Назад'}).click();
 await expect(card.getByText(caption,{exact:true})).toBeVisible();
 await page.goto('/?place=narrowGauge2&effects=0');
 const app=page.locator('mratkino-map');
 const nativePhoto=app.getByRole('img',{name:caption,exact:true});
 await expect.poll(()=>nativePhoto.evaluate(img=>img.naturalWidth),{timeout:60000}).toBe(462);
 await expect(app.getByText(caption,{exact:true})).toBeVisible();
});

test('the 3D bathing spot switches between ice and moving swimmers',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:1024,height:640});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/?place=beloretsk-pond-bathing&effects=1');
 const app=page.locator('mratkino-map');
 await expect(app).toHaveAttribute('data-landmark-beloretsk-pond-bathing','ready',{timeout:60000});
 const model=()=>app.evaluate(el=>{
  const m=el.region.landscape.scene.landmarks.get('beloretsk-pond-bathing').model;
  return {winter:m.winter.visible,summer:m.summer.visible};
 });
 const seasons=app.getByRole('group',{name:'Сезон у пруда'});
 await expect.poll(model).toEqual({winter:true,summer:false});
 const photo=app.getByRole('img',{name:'Прорубь у плотины Белорецкого пруда зимой'});
 await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBe(960);
 await seasons.getByRole('button',{name:'Лето'}).click();
 await expect.poll(model).toEqual({winter:false,summer:true});
 await expect.poll(()=>app.evaluate(el=>el.region.landscape.scene.landmarks.get('beloretsk-pond-bathing').model.elapsed),{timeout:15000}).toBeGreaterThan(0);
 await seasons.getByRole('button',{name:'Зима'}).evaluate(button=>button.click());
 await expect.poll(model).toEqual({winter:true,summer:false});
});

test('the 3D steelworker shows the city sign',async({page})=>{
 await page.goto('/?place=steelworker-monument&effects=0');
 const app=page.locator('mratkino-map');
 await expect(app).toHaveAttribute('data-landmark-steelworker-monument','ready',{timeout:60000});
 await expect.poll(()=>app.evaluate(el=>!!el.region.landscape.scene?.landmarks.get('steelworker-monument')?.model.group.getObjectByName('Белорецк')),{timeout:20000}).toBe(true);
});

test('both map modes keep the layout and camera when switching with route details open',async({page})=>{
 const app=page.frameLocator('iframe').locator('mratkino-map');
 const block=page.locator('.vb-map-complete');
 for(const width of [1240,390]){
  await page.setViewportSize({width,height:820});
  await page.goto('/integration/entry-controls.html?routeId=yalangas-a2');
  const route=block.locator('.vb-route-detail');
  await expect(route).toBeVisible();
  const ordinaryMap=block.locator('#vbT1MapContainer');
  if(width===390)await block.locator('.vb-route-detail-toggle').click();
  const readCamera=()=>block.evaluate(el=>el.shadowRoot.VisitBeloretskYandex?.getCamera());
  await expect.poll(async()=>(await readCamera())?.zoom||0).toBeGreaterThan(10);
  const camera=await readCamera(),before=await ordinaryMap.boundingBox(),oldCard=await route.boundingBox();
  await block.getByRole('button',{name:'3D-карта',exact:true}).click();
  await expect(app).toHaveAttribute('data-route','yalangas-a2',{timeout:60000});
  if(width===390)await expect(app.locator('.mratkino-detail-toggle')).toHaveAttribute('aria-expanded','true');
  await expect.poll(()=>app.evaluate((el,{lat,lng,zoom})=>{
   const center=el.map.getCenter();return Math.max(Math.abs(center.lat-lat),Math.abs(center.lng-lng),Math.abs(el.map.getZoom()-zoom));
  },{lat:camera.center[0],lng:camera.center[1],zoom:camera.zoom-1})).toBeLessThan(0.01);
  const after=await app.locator('.map-wrap').boundingBox(),card=await app.locator('.sidebar').boundingBox();
  expect(Math.abs(after.y-before.y)).toBeLessThan(3);
  expect(Math.abs(after.width-before.width)).toBeLessThan(3);
  if(width===390){expect(card.y).toBeGreaterThanOrEqual(after.y+after.height-1);expect(Math.abs(after.height-before.height)).toBeLessThan(3);}
  else{expect(Math.abs(card.width-oldCard.width)).toBeLessThan(3);expect(Math.abs(card.height-after.height)).toBeLessThan(3);}
  await block.getByRole('button',{name:'Карта',exact:true}).click();
  await expect(route).toBeVisible();
  if(width===390)await expect(block.locator('.vb-route-detail-toggle')).toHaveAttribute('aria-expanded','true');
  await expect.poll(async()=>Math.abs((await readCamera()).zoom-camera.zoom)).toBeLessThan(0.01);
 }
});

test('lifts are optional inside the resort card and a shared slope restores its map mode',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.sharedMapUrl=url;}}});
 });
 await page.setViewportSize({width:1240,height:840});
 await page.goto('/integration/entry-controls.html?placeId=mratkino');
 const block=page.locator('.vb-map-complete');
 await expect(block.getByText('Слои',{exact:true})).toHaveCount(0);
 await block.getByRole('button',{name:'Северный склон',exact:true}).click();
 const pane=block.locator('#vbT1PanelBody');
 const lifts=pane.getByRole('button',{name:'Показать подъёмники',exact:true});
 await expect(lifts).toHaveAttribute('aria-pressed','false');
 await lifts.click();
 await expect(pane.getByRole('button',{name:'Скрыть подъёмники',exact:true})).toHaveAttribute('aria-pressed','true');
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 const removeLifts=app.getByRole('button',{name:'Скрыть подъёмники',exact:true});
 await expect(removeLifts).toBeVisible({timeout:60000});
 await removeLifts.click();
 await expect(app.getByRole('button',{name:'Показать подъёмники',exact:true})).toBeVisible();
 await app.getByRole('button',{name:'Поделиться',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.sharedMapUrl)).toContain('mapMode=3d');
 const link=new URL(await page.evaluate(()=>window.sharedMapUrl));
 expect(link.searchParams.get('placeId')).toBe('mratkino');
 expect(link.searchParams.get('slope')).toBe('north');
 await page.goto(link.href);
 await expect(block.getByRole('button',{name:'3D-карта',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(block.getByRole('button',{name:'Северный склон',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(app).toHaveAttribute('data-place','mratkino',{timeout:60000});
 await expect(app).toHaveAttribute('data-ski-fit','ready',{timeout:60000});
 await expect.poll(()=>app.evaluate(el=>{
  const map=el.map,{clientWidth:w,clientHeight:h}=map.getContainer();
  return el.region.slopeView==='north'&&el.data.trails.features
   .filter(f=>f.properties.slope==='north'&&/^С[1-3]$/.test(f.properties.name)&&f.geometry.type==='LineString')
   .every(f=>f.geometry.coordinates.every(point=>{
    const {x,y}=map.project(point);return x>0&&x<w&&y>0&&y<h;
   }));
 })).toBe(true);
});

test('the mobile route card can open briefly, expand fully, and collapse',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/integration/entry-controls.html?routeId=yalangas-a2');
 const card=page.locator('.vb-map-complete .vb-route-detail');
 const toggle=card.locator('.vb-route-detail-toggle');
 await expect(card).toHaveAttribute('data-dock-level','0');
 await toggle.click();
 await expect(card).toHaveAttribute('data-dock-level','1');
 await expect(card.getByRole('link',{name:'До старта',exact:true})).toBeVisible();
 await toggle.click();
 await expect(card).toHaveAttribute('data-dock-level','2');
 await toggle.click();
 await expect(card).toHaveAttribute('data-dock-level','0');
 await expect(card.getByRole('link',{name:'До старта',exact:true})).toBeHidden();
 await toggle.scrollIntoViewIfNeeded();
 const {x,y,width,height}=await toggle.boundingBox();
 const touch=await page.context().newCDPSession(page);
 const center={x:x+width/2,y:y+height/2};
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...center,y:center.y-55}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(card).toHaveAttribute('data-dock-level','1');
});

test('a long-distance trail keeps its description and whole-trail action in 3D',async({page})=>{
 await page.setViewportSize({width:1120,height:700});
 await page.goto('/integration/entry-controls.html?routeId=long-distance%2Fgut');
 const block=page.locator('.vb-map-complete');
 await expect(block.locator('.vb-route-detail').getByRole('heading')).toContainText('Большая Уральская тропа');
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 await expect(app).toHaveAttribute('data-route','long-distance/gut',{timeout:60000});
 const card=app.locator('.sidebar');
 await expect(card.getByRole('heading',{name:'Большая Уральская тропа',exact:true})).toBeVisible();
 await card.getByRole('button',{name:'Показать весь маршрут',exact:true}).click();
 await expect.poll(()=>app.evaluate(el=>el.map.getPitch()),{timeout:20000}).toBe(0);
 await expect(card).toBeVisible();
});

test('Aygir GPX opens from the place card and keeps the selected track in mobile 3D',async({page})=>{
 await page.setViewportSize({width:1240,height:840});
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 const search=block.getByRole('combobox',{name:'Найти место или маршрут'});
 await search.fill('Айгир');
 await block.getByRole('option').filter({hasText:'Айгир'}).first().click();
 await block.getByRole('group',{name:'Варианты маршрута'}).getByRole('button',{name:'Айгир от станции (GPX)',exact:true}).click();
 await expect(page).toHaveURL(/routeId=aigir-station-gpx/);
 const route=block.locator('.vb-route-detail');
 await expect(route).toContainText('В одну сторону: ≈ 2,8 км');
 await expect(route.locator('.vb-route-description')).toHaveText(/Пеший маршрут от станции Айгир к Зубьям Шурале/);
 await expect(route.getByRole('link',{name:'Айгир на Visit Beloretsk',exact:true})).toHaveAttribute('href','https://visitbeloretsk.ru/aigir');
 await expect(route.getByRole('link',{name:'Исходный GPX ↗',exact:true})).toBeVisible();
 await expect(route.getByRole('link',{name:'До старта',exact:true})).toHaveAttribute('href',/54\.125736,57\.695802/);
 await page.setViewportSize({width:390,height:844});
 await route.locator('.vb-route-detail-toggle').click();
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 await expect(app).toHaveAttribute('data-route','aigir-station-gpx',{timeout:60000});
 await expect(app.locator('.mratkino-detail-toggle')).toHaveAttribute('aria-expanded','true');
 const fit=app.getByRole('button',{name:'Показать весь маршрут',exact:true});
 await fit.click();
 await expect(app).toHaveAttribute('data-route-fit','ready',{timeout:60000});
 await expect.poll(()=>app.evaluate(async el=>{
  const map=el.map,{clientWidth:w,clientHeight:h}=map.getContainer();
  const data=await map.getSource('direction-routes').getData();
  const features=data.features.filter(f=>f.properties.routeId==='aigir-station-gpx');
  return features.length>0&&features.every(f=>f.geometry.coordinates.every(coords=>{
   const point=map.project(coords);return point.x>0&&point.x<w&&point.y>0&&point.y<h;
  }));
 })).toBe(true);
 await expect(app.locator('.direction-description')).toHaveText(/Пеший маршрут от станции Айгир к Зубьям Шурале/);
 await expect(app.getByRole('link',{name:'Айгир на Visit Beloretsk',exact:true})).toHaveAttribute('href','https://visitbeloretsk.ru/aigir');
 await expect(app.getByRole('link',{name:'Исходный GPX ↗',exact:true})).toHaveAttribute('href',/\/region\/directions\/aigir-station-gpx\.gpx$/);
});

test('route coverage describes the map without warning labels in search or the card',async({page})=>{
 await page.setViewportSize({width:1240,height:840});
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 await block.getByRole('combobox',{name:'Найти место или маршрут'}).fill('Айгир — пик Уфа');
 const result=block.getByRole('option',{name:/Айгир/});
 await expect(result).not.toContainText(/неполн|не подтвержд/);
 await result.click();
 await block.getByRole('group',{name:'Варианты маршрута'}).getByRole('button',{name:'Айгир — пик Уфа',exact:true}).click();
 const card=block.locator('.vb-route-detail');
 await expect(card.locator('.vb-route-coverage')).toHaveText('Показан участок маршрута.');
 await expect(card.getByRole('link',{name:'Айгир на Visit Beloretsk',exact:true})).toBeVisible();
 await expect(card).not.toContainText(/неполн|не подтвержд|не проверен/);
});

test('search lists each place once and opens its route variants after selection',async({page})=>{
 await page.setViewportSize({width:1240,height:840});
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 const search=block.getByRole('combobox',{name:'Найти место или маршрут'});
 const results=block.getByRole('listbox',{name:'Места',exact:true});
 await search.click();
 const groups=results.getByRole('group');
 await expect(groups.last()).toHaveAttribute('aria-label','За пределами Белорецкого района');
 await expect.poll(()=>results.locator('[role=option] strong').evaluateAll(elements=>elements.slice(0,4).map(el=>el.textContent)))
  .toEqual(['Водонапорная башня Белорецка','Мраткино','Айгир','Большой Иремель']);
 await expect(results.getByRole('option')).toHaveCount(catalog.filter(place=>place.kind!=='stamp-point').length);
 await expect(groups.last().getByRole('option',{name:'Масим',exact:true})).toBeAttached();
 await expect(results.getByRole('option',{name:/Трасса|Подъёмник/})).toHaveCount(0);

 await search.fill('Ялангас');
 await expect(results.getByRole('option')).toHaveCount(1);
 await search.fill('Ялангас от А1');
 await expect(results.getByRole('option')).toHaveCount(1);
 await expect(results.locator('[role=option] strong')).toHaveText('Ялангас');
 await search.press('Escape');
 await expect(results).toBeHidden();
 await search.click();
 await results.getByRole('option').click();
 const alternatives=block.getByRole('group',{name:'Варианты маршрута'});
 await expect(alternatives.getByRole('button')).toHaveText(['Ялангас от А1','Ялангас от А2']);
 await expect(block.locator('.vb-route-detail')).toBeHidden();

 await page.setViewportSize({width:390,height:844});
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 await search.fill('Масим');
 await expect(results.getByRole('option')).toHaveCount(1);
 await expect(groups.last()).toHaveAttribute('aria-label','За пределами Белорецкого района');
 await results.getByRole('option').click();
 await expect(alternatives.getByRole('button')).toHaveCount(3);
});

test('standalone 3D search opens the place and shows its routes',async({page})=>{
 await page.setViewportSize({width:980,height:740});
 await page.goto('/?place=all&effects=0');
 const app=page.locator('mratkino-map');
 await expect(app).toHaveAttribute('data-map-state','ready',{timeout:60000});
 await app.getByRole('button',{name:'Поиск мест',exact:true}).click();
 await expect(app.locator('.search-results button').first()).toHaveText('Водонапорная башня Белорецка');
 await app.getByRole('searchbox',{name:'Поиск по названию'}).fill('Ялангас от А1');
 await expect(app.locator('.search-results button')).toHaveText(['Ялангас']);
 await app.locator('.search-results button').click();
 await expect(app).toHaveAttribute('data-place','yalangas');
 const alternatives=app.locator('.directions-panel .direction-choice');
 await expect(alternatives).toHaveText(['Ялангас от А1','Ялангас от А2']);
 await alternatives.filter({hasText:'Ялангас от А2'}).click();
 await expect(app).toHaveAttribute('data-route','yalangas-a2');
});

test('links to Pink Rocks and Ufa Peak open their points and website cards',async({page})=>{
 const block=page.locator('.vb-map-complete');
 for(const [id,title,path] of [['rozovye-skaly','Розовые скалы','rozovye-skaly'],['pik-ufa','Пик Уфа','pik-ufa']]){
  await page.setViewportSize({width:1240,height:840});
  await page.goto('/integration/entry-controls.html?placeId='+id+'#map');
  const card=block.locator('#vbT1PanelBody');
  await expect(card).toHaveAttribute('data-place-id',id);
  await expect(card.getByRole('link',{name:title+' на Visit Beloretsk',exact:true})).toHaveAttribute('href','https://visitbeloretsk.ru/'+path);
  await expect(block.locator('.vb-route-detail')).toBeHidden();
 }
 await page.setViewportSize({width:390,height:844});
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();
 const app=page.frameLocator('iframe').locator('mratkino-map');
 await expect(app).toHaveAttribute('data-place','pik-ufa',{timeout:60000});
 await app.locator('.mratkino-detail-toggle').click();
 await expect(app.getByRole('link',{name:'Пик Уфа на Visit Beloretsk',exact:true})).toHaveAttribute('href','https://visitbeloretsk.ru/pik-ufa');
 await app.getByRole('button',{name:'Маршрут от станции Айгир',exact:true}).click();
 await expect(app).toHaveAttribute('data-route','aigir-ufa',{timeout:15000});
 await page.setViewportSize({width:1240,height:840});
 for(const id of ['rozovye-skaly','pik-ufa']){
  await page.goto('/integration/entry-controls.html?scoped='+id);
  await expect(block.locator('#vbT1PanelBody')).toHaveAttribute('data-place-id',id);
 }
});

test('place cards open nearby destinations and show distances on walking choices',async({page})=>{
 await page.goto('/integration/entry-controls.html?placeId=rozovye-skaly');
 const block=page.locator('.vb-map-complete'),card=block.locator('#vbT1PanelBody');
 const nearby=card.locator('.vb-nearby-places');
 await expect(nearby.getByRole('button')).toHaveCount(3);
 await expect(nearby).toContainText('Расстояние по прямой');
 await nearby.getByRole('button').first().click();
 await expect(card).not.toHaveAttribute('data-place-id','rozovye-skaly');
 await page.goto('/integration/entry-controls.html?placeId=aygir&mapMode=yandex');
 const choice=block.getByRole('button',{name:'Айгир от станции (GPX)',exact:true});
 await expect(choice).toHaveAttribute('aria-description','2,8 км · в одну сторону');
});

test('ordinary scheme highlights nearby markers and traces ski and walking choices once',async({page})=>{
 await page.setViewportSize({width:1365,height:900});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.route('**/integration/osm-maplibre.js',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:await response.text()+`
   const mapPrototype=globalThis.__vbMapLibre.ml.Map.prototype;
   const addLayer=mapPrototype.addLayer;
   mapPrototype.addLayer=function(layer,...args){
    if(layer.id==='vb-ylines-pulse')window.testOrdinaryMap=this;
    return addLayer.call(this,layer,...args);
   };
   const paint=mapPrototype.setPaintProperty;
   mapPrototype.setPaintProperty=function(id,property,value,...args){
    if(id==='vb-ylines-pulse'&&property==='line-gradient')window.testPulseFrames=(window.testPulseFrames||0)+1;
    return paint.call(this,id,property,value,...args);
   };
  `});
 });
 const block=page.locator('.vb-map-complete'),card=block.locator('#vbT1PanelBody');
 await page.goto('/integration/entry-controls.html?placeId=rozovye-skaly');
 const nearby=card.locator('.vb-nearby-places button').first();
 await nearby.hover();
 await expect(block.locator('.vb-osm-nearby-halo')).toHaveCount(1);
 await page.mouse.move(0,0);
 await expect(block.locator('.vb-osm-nearby-halo')).toHaveCount(0);
 await nearby.click();
 await expect(card).not.toHaveAttribute('data-place-id','rozovye-skaly');
 await expect(block.locator('.vb-osm-nearby-halo')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>window.testOrdinaryMap?.getPaintProperty('vb-hillshade','hillshade-exaggeration'))).toBe(.49);

 for(const [place,name] of [['mratkino','Трасса С2'],['aygir','Айгир от станции (GPX)']]){
  await page.goto('/integration/entry-controls.html?placeId='+place);
  await block.getByRole('button',{name,exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>window.testPulseFrames||0)).toBeGreaterThan(1);
  await expect.poll(()=>page.evaluate(()=>window.testOrdinaryMap.getPaintProperty('vb-ylines-pulse','line-opacity'))).toBe(0);
  const frames=await page.evaluate(()=>window.testPulseFrames);
  await page.emulateMedia({reducedMotion:'reduce'});
  if(place==='mratkino'){
   await block.getByRole('button',{name:'Трасса С3',exact:true}).click();
   await expect(block.locator('.vb-route-detail')).toContainText('С3');
   await expect.poll(()=>page.evaluate(()=>window.testOrdinaryMap.getPaintProperty('vb-ylines-pulse','line-opacity'))).toBe(0);
   expect(await page.evaluate(()=>window.testPulseFrames)).toBe(frames);
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
 }
});

test('nearby place card opens from a touch viewport',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try {
  const page=await context.newPage();
  await page.route('https://tiles.openfreemap.org/styles/**',route=>route.fulfill({json:{version:8,sources:{},layers:[{id:'background',type:'background'}]}}));
  await page.route('https://tiles.mapterhorn.com/**',route=>route.fulfill({contentType:'image/png',body:dem}));
  const block=page.locator('.vb-map-complete'),card=block.locator('#vbT1McardBodyInner');
  await page.route('**/integration/entry-controls.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><div class=t-rec><script defer src=tilda-map-block.js></script></div>'}));
  await page.goto('/integration/entry-controls.html?placeId=rozovye-skaly');
  await expect(card).toHaveAttribute('data-place-id','rozovye-skaly');
  await block.locator('#vbT1McardToggle').tap();
  const nearby=card.locator('.vb-nearby-places button').first();
  const id=await nearby.getAttribute('data-visit-place');
  await nearby.tap();
  await expect(card).toHaveAttribute('data-place-id',id);
  await expect(block.locator('.vb-osm-nearby-halo')).toHaveCount(0);
 }finally{await context.close();}
});

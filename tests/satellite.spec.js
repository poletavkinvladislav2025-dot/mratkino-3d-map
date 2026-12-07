import {test,expect} from './tile-fixture.js';
async function imageryFixture(page){
 await page.goto('about:blank');const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#20332b';x.fillRect(0,0,128,256);x.fillStyle='#eee9dd';x.fillRect(128,0,128,256);x.fillStyle='#fff';x.font='14px Arial';x.fillText('LOCAL TEST TILE',4,120);return c.toDataURL('image/png').split(',')[1];});
 await page.route('**/integration/imagery.json',r=>r.fulfill({json:{schemaVersion:1,enabled:true,provider:'maptiler',publicKey:'LOCAL_TEST_ONLY'}}));
 await page.route('https://api.maptiler.com/**',r=>r.request().url().includes('/tiles.json?')?r.fulfill({json:{tilejson:'3.0.0',tiles:['https://api.maptiler.com/local-test/{z}/{x}/{y}.png'],minzoom:0,maxzoom:18,attribution:'LOCAL TEST FIXTURE'}}):r.fulfill({contentType:'image/png',body:Buffer.from(png,'base64')}));
}
test('native satellite preserves the route, camera, terrain and recovers from provider failure',async({page})=>{
 test.setTimeout(180000);await imageryFixture(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/?routeId=rassypnaya-shushpa&effects=0');const h=page.locator('mratkino-map');await expect(h).toHaveAttribute('data-route-fit','ready',{timeout:90000});await expect(h).toHaveAttribute('data-satellite-available','true');
 const before=await h.evaluate(e=>{window.satelliteMap=e.map;return {route:e.region.routeId,center:e.map.getCenter(),zoom:e.map.getZoom(),terrain:e.map.getTerrain(),data:JSON.stringify(e.map.getSource('direction-routes')._data)};});
 const tileResponse=page.waitForResponse(response=>response.url().startsWith('https://api.maptiler.com/local-test/')&&response.ok());
 await h.getByRole('button',{name:'Спутник',exact:true}).click();await tileResponse;await expect(h).toHaveAttribute('data-imagery-status','ready',{timeout:30000});const after=await h.evaluate(e=>({route:e.region.routeId,center:e.map.getCenter(),zoom:e.map.getZoom(),terrain:e.map.getTerrain(),data:JSON.stringify(e.map.getSource('direction-routes')._data),same:e.map===window.satelliteMap,visibility:e.map.getLayoutProperty('region-forest','visibility')}));expect(after).toEqual({...before,same:true,visibility:'none'});
 await expect(h.getByRole('link',{name:'MapTiler',exact:true})).toHaveAttribute('href','https://www.maptiler.com/');
 await expect(h.getByRole('button',{name:'Спутник',exact:true})).toHaveCSS('background-color','rgb(36, 75, 60)');
 await expect.poll(()=>h.evaluate(e=>e.map.getLayoutProperty('vb-satellite-route-outline','visibility'))).toBe('visible');
 expect(await h.evaluate(e=>e.map.getFilter('vb-satellite-route-outline'))).toEqual(['==',['get','selected'],true]);
 await expect.poll(()=>h.evaluate(e=>e.map.areTilesLoaded()),{timeout:30000}).toBe(true);
 await page.screenshot({path:'/tmp/visit-routeui-satellite-test.png'});
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await h.getByRole('button',{name:'Схема',exact:true}).click();await expect(h).toHaveAttribute('data-basemap','scheme');expect(await h.evaluate(e=>e.map.getLayoutProperty('vb-satellite','visibility'))).toBe('none');
 expect(await h.evaluate(e=>e.map.getLayoutProperty('vb-satellite-route-outline','visibility'))).toBe('none');
 await h.getByRole('button',{name:'Спутник',exact:true}).click();await h.evaluate(e=>e.map.fire('error',{sourceId:'vb-satellite',error:new Error('fixture outage')}));await expect(h).toHaveAttribute('data-basemap','scheme');await expect(h).toHaveAttribute('data-imagery-status','error');expect(await h.evaluate(e=>e.region.routeId)).toBe(before.route);expect(errors).toEqual([]);
});
test('one shared imagery choice follows ordinary and 3D modes on desktop and phone',async({page})=>{
 test.setTimeout(180000);await imageryFixture(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/integration/satellite-check.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="t-rec"><script defer src="tilda-map-block.js" data-route="rassypnaya-shushpa"></script></div>'}));await page.goto('/integration/satellite-check.html');const h=page.locator('.vb-map-complete'),app=page.frameLocator('.vb-map-complete iframe').locator('mratkino-map');await expect.poll(()=>h.evaluate(e=>!!e.shadowRoot.VisitBeloretskYandex?.getState()),{timeout:90000}).toBe(true);
 await expect(h.locator('.vb-map-switches')).toContainText('Вид карты');
 await expect(h.locator('.vb-map-switches')).toContainText('Подложка');
 for(const width of [1280,390,320]){
  await page.setViewportSize({width,height:844});
  const view=await h.getByRole('group',{name:'Способ отображения'}).boundingBox();
  const basemap=await h.getByRole('group',{name:'Подложка карты'}).boundingBox();
  const search=await h.getByRole('combobox',{name:'Найти место или маршрут'}).boundingBox();
  expect(Math.abs(view.y-basemap.y)).toBeLessThan(2);
  expect(basemap.x-(view.x+view.width)).toBeLessThan(12);
  expect(basemap.x).toBeGreaterThanOrEqual(view.x+view.width);
  if(width<=640){expect(search.y).toBeGreaterThan(basemap.y+basemap.height);expect(search.width).toBeGreaterThan(basemap.x+basemap.width-view.x-2);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 await page.setViewportSize({width:1280,height:844});
 await expect(h.getByRole('button',{name:'Спутник',exact:true})).toBeVisible({timeout:15000});await h.getByRole('button',{name:'Спутник',exact:true}).click();await expect.poll(()=>h.evaluate(e=>e.shadowRoot.VisitBeloretskYandex.getBasemap())).toBe('satellite');
 await expect(h.getByRole('link',{name:'MapTiler',exact:true})).toHaveAttribute('href','https://www.maptiler.com/');
 await h.getByRole('button',{name:'3D-карта',exact:true}).click();await expect(app).toHaveAttribute('data-basemap','satellite',{timeout:90000});await expect(app).toHaveAttribute('data-imagery-status','ready',{timeout:30000});expect(await app.evaluate(e=>e.region.routeId)).toBe('rassypnaya-shushpa');
 await page.setViewportSize({width:390,height:844});for(const b of await h.locator('.vb-basemap-group button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {height:r.height,right:r.right};}))){expect(b.height).toBeGreaterThanOrEqual(44);expect(b.right).toBeLessThanOrEqual(390);}expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await h.getByRole('button',{name:'Схема',exact:true}).click();await expect(app).toHaveAttribute('data-basemap','scheme');await h.getByRole('button',{name:'Карта',exact:true}).click();await expect.poll(()=>h.evaluate(e=>e.shadowRoot.VisitBeloretskYandex.getBasemap())).toBe('scheme');expect(errors).toEqual([]);
});
test('no key keeps the normal map and hides unavailable imagery controls',async({page})=>{
 await page.route('**/integration/imagery.json',r=>r.fulfill({json:{schemaVersion:1,provider:'maptiler',enabled:false,publicKey:''}}));
 await page.goto('/?place=all&effects=0&basemap=satellite');const h=page.locator('mratkino-map');await expect(h).toHaveAttribute('data-satellite-available','false',{timeout:90000});await expect(h).toHaveAttribute('data-basemap','scheme');await expect(h.getByRole('button',{name:'Спутник',exact:true})).toHaveCount(0);
});

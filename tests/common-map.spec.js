import {test,expect} from './tile-fixture.js';
test('shared search, place-specific cards and route selection stay consistent across engines and viewports',async({page})=>{
 test.setTimeout(240000);await page.emulateMedia({reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/integration/common-test.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="t-rec"><script src="tilda-map-block.js" defer></script></div>'}));await page.goto('/integration/common-test.html');const block=page.locator('.vb-map-complete'),search=block.getByRole('combobox',{name:'Найти место или маршрут'}),state=()=>block.evaluate(e=>e.shadowRoot.VisitBeloretskYandex?.getState());
 const find=async(query,label)=>{await search.fill(query);await block.getByRole('option').filter({hasText:label}).first().click();};
 await expect(block.locator('#vb-map-modes')).toHaveAttribute('data-mode','yandex');await expect.poll(async()=>!!(await state())).toBe(true);await block.evaluate(e=>e.shadowRoot.VisitBeloretskYandex.openRoute('yalangas/a1'));await expect.poll(async()=>(await state())?.routeId).toBe('yalangas/a1');await expect(block.locator('.vb-route-detail')).toContainText('Ялангас от А1');expect(await block.locator('.vb-route-picker').count()).toBe(0);await expect(block.locator('iframe')).not.toHaveAttribute('src',/.+/);
 await find('Айгир','Айгир');await expect.poll(async()=>(await state()).sourceId).toBe('aygir');await expect(block.locator('#vbT1Panel')).toHaveClass(/--open/);await expect(block.locator('.vb-location-choices [data-local-route]')).toHaveCount(3);
 await find('Ялангас','Ялангас');await expect(block.locator('#vbT1PanelBody')).toHaveAttribute('data-place-id','yalangas');const choices=block.locator('.vb-location-choices');await expect(choices).toBeVisible();const routeIds=await choices.locator('[data-local-route]').evaluateAll(es=>es.map(e=>e.dataset.localRoute));expect(routeIds).toEqual(['yalangas-a1','yalangas-a2']);await choices.locator('[data-local-route="yalangas-a2"]').click();await expect.poll(async()=>(await state()).routeId).toBe('yalangas-a2');
 await block.getByRole('button',{name:'3D-карта',exact:true}).click();const app=page.frameLocator('iframe').locator('mratkino-map');await expect.poll(()=>app.evaluate(e=>e.region?.routeId),{timeout:90000}).toBe('yalangas-a2');await expect(app.locator('.search-toggle')).toBeHidden();await expect(block.locator('.vb-route-detail')).toBeHidden();
 await find('Малиновая','Малиновая');await expect.poll(()=>app.evaluate(e=>e.region?.id),{timeout:60000}).toBe('malinovaya');await choices.getByRole('button',{name:'Три вершины насквозь',exact:true}).click();await expect.poll(()=>app.evaluate(e=>e.region?.routeId),{timeout:60000}).toBe('malinovaya-three-through');
 await app.evaluate(e=>e.region.openRoute('malinovaya/three-peaks-return',{focus:true}));await block.getByRole('button',{name:'Карта',exact:true}).click();await expect.poll(async()=>(await state()).routeId).toBe('malinovaya/three-peaks-return');await expect(block.locator('.vb-route-detail')).toContainText('возвращением');await block.getByRole('button',{name:'← К месту',exact:true}).click();await expect.poll(async()=>(await state()).sourceId).toBe('malinovaya1');await expect(choices.locator('[data-local-route]')).toHaveCount(4);
 for(const id of ['zavyaliha','sunny-valley']){
  await find(id==='zavyaliha'?'Завьялиха':'Солнечная долина',id==='zavyaliha'?'Завьялиха':'Солнечная долина');await expect.poll(async()=>(await state()).sourceId).toBe(id);await expect.poll(()=>block.locator('#vbT1PanelBody [data-route-id], .vb-location-choices [data-local-route]').count()).toBeGreaterThan(6);
  await expect.poll(()=>block.locator('#vbT1PanelBody [data-route-id], .vb-location-choices [data-local-route]').evaluateAll((es,id)=>es.length>0&&es.every(e=>(e.dataset.routeId||e.dataset.localRoute).startsWith(id+'/')),id)).toBe(true);
 }
 await page.screenshot({path:'/tmp/map-search-desktop.png'});
 await block.locator('#vb-map-modes [data-filter=stamps]').click();await search.fill('Малиновая');await expect(block.getByRole('option')).toHaveCount(0);await search.press('Escape');
 await block.locator('#vb-map-modes [data-filter=passport]').click();
 await expect(block.locator('.vb-osm-pm:visible')).toHaveCount(5);
 await block.locator('#vb-map-modes [data-filter=places]').click();
 for(const width of [390,768,1365]){await page.setViewportSize({width,height:844});await find('Ялангас','Ялангас');await expect(block.locator('#vbT1Mcard')).toHaveClass(width<=960?/--visible/:/vb-t1__mcard/);await choices.locator('[data-local-route="yalangas-a1"]').click();await expect(block.locator('.vb-route-detail')).toBeVisible();const card=await block.locator('.vb-route-detail').boundingBox(),map=await block.locator('.vb-t1__map').boundingBox();expect(card.x).toBeGreaterThanOrEqual(map.x);expect(card.x+card.width).toBeLessThanOrEqual(map.x+map.width+1);expect(card.y+card.height).toBeLessThanOrEqual(map.y+map.height+1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(width===390)await page.screenshot({path:'/tmp/map-search-mobile.png'});}
 await block.locator('.vb-trails summary').click();await block.locator('.vb-trails-list button').first().click();await expect.poll(async()=>(await state()).routeId).toMatch(/^long-distance\//);await expect(block.getByRole('button',{name:'← К месту',exact:true})).toHaveCount(0);
 await page.setViewportSize({width:390,height:844});await find('Ялангас','Ялангас');await block.getByRole('button',{name:'3D-карта',exact:true}).click();await expect.poll(()=>app.evaluate(e=>e.region?.id),{timeout:60000}).toBe('yalangas');const grip=app.locator('.card-grip');await expect(grip).toBeVisible();const g=await grip.boundingBox();await page.mouse.move(g.x+g.width/2,g.y+8);await page.mouse.down();await page.mouse.move(g.x+g.width/2,g.y+60,{steps:5});await page.mouse.up();await expect(app.locator('.sidebar')).toHaveClass(/collapsed/);await app.getByRole('button',{name:'Развернуть карточку',exact:true}).click();await expect(app.locator('.sidebar')).not.toHaveClass(/collapsed/);await page.screenshot({path:'/tmp/map-search-3d-mobile.png'});
 expect(errors).toEqual([]);
});

test('mobile search uses the map width and resetting a shared route clears its URL',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route(/\/integration\/review-ui\.html(?:\?.*)?$/,route=>route.fulfill({
  contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="t-rec"><script defer src="tilda-map-block.js"></script></div>'
 }));
 await page.goto('/integration/review-ui.html?basemap=scheme');
 const block=page.locator('.vb-map-complete'),search=block.getByRole('combobox',{name:'Найти место или маршрут'});
 const card=block.locator('.vb-route-detail'),teaser=block.getByRole('button',{name:'Посмотреть горы в 3D'});
 const reset=block.getByRole('button',{name:'Общий вид карты',exact:true});
 await expect(teaser).toBeVisible();
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  const field=await search.boundingBox(),map=await block.locator('.vb-t1__map').boundingBox();
  expect(field.width).toBeGreaterThanOrEqual(map.width-2);
  await block.getByText('Тропы',{exact:true}).click();
  const list=await block.locator('.vb-trails-list').boundingBox();
  expect(list.x).toBeGreaterThanOrEqual(0);expect(list.x+list.width).toBeLessThanOrEqual(width);
  await block.getByText('Тропы',{exact:true}).click();
 }
 await search.fill('Ялангас от А1');
 await block.getByRole('option').filter({hasText:'Ялангас'}).click();
 await block.getByRole('group',{name:'Варианты маршрута'}).getByRole('button',{name:'Ялангас от А1',exact:true}).click();
 await expect(page).toHaveURL(/routeId=yalangas-a1/);
 await page.reload();
 await card.locator('.vb-route-detail-toggle').click();
 await expect(card.locator('.vb-route-detail-toggle strong')).toHaveText('Ялангас от А1');
 await expect(card.locator('.vb-route-distance')).toContainText('км');
 await expect(card.getByRole('link',{name:'Ялангас на Visit Beloretsk'})).toHaveAttribute('href','https://visitbeloretsk.ru/yalangas');
 const fit=card.getByRole('button',{name:'Весь маршрут',exact:true});
 await expect(fit).toBeVisible();
 await fit.click();
 await expect.poll(()=>block.evaluate(host=>{
  const root=host.shadowRoot,map=root.querySelector('.vb-t1__map').getBoundingClientRect();
  const cardTop=root.querySelector('.vb-route-detail').getBoundingClientRect().top;
  const labels=[...root.querySelectorAll('.vb-osm-caption')];
  return labels.length===2&&labels.every(label=>{
   const bounds=label.getBoundingClientRect();
   return bounds.left>=map.left&&bounds.right<=map.right&&bounds.bottom<=cardTop;
  });
 })).toBe(true);
 await expect(teaser).toBeHidden();
 await expect(card.locator('details[open]')).toHaveCount(0);
 await expect(card.getByRole('link',{name:'Описание и источник ↗'})).toBeVisible();
 await reset.click();
 await expect(page).not.toHaveURL(/[?&](routeId|placeId)=/);
 await expect(card).toBeHidden();
 await page.reload();
 await expect(card).toBeHidden();
 await expect(teaser).toBeVisible();
});

import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';

const dem=readFileSync('public/live/dem/14/10853/5262.png');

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
  const scoped=new URL(route.request().url()).searchParams.get('scoped')==='mratkino';
  return route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div class="t-rec"><script defer src="tilda-map-block.js" ${scoped?'data-place="mratkino"':''}></script></div>`});
 });
});

test('ordinary resort controls are available from the main map and from the resort page',async({page})=>{
 for(const [width,entry] of [[1365,''],[390,'?scoped=mratkino']]){
  await page.setViewportSize({width,height:900});
  await page.goto('/integration/entry-controls.html'+entry);
  const block=page.locator('.vb-map-complete');
  const search=block.getByRole('combobox',{name:'Найти место или маршрут'});
  if(!entry){
   await search.fill('Мраткино');
   await block.getByRole('option').filter({hasText:'Мраткино'}).first().click();
  }
  const slopes=block.getByRole('group',{name:'Склоны Мраткино'});
  await slopes.getByRole('button',{name:'Северный склон'}).click();
  await expect(slopes.getByRole('button',{name:'Северный склон'})).toHaveAttribute('aria-pressed','true');
  const card=block.locator(width>960?'#vbT1Panel':'#vbT1Mcard');
  if(width<=960){await expect(card).toHaveClass(/--visible/);await block.locator('#vbT1McardToggle').click();}
  await expect(card.locator('[data-route-id^="mratkino/trail/north-"]')).toHaveCount(3);
  await expect(card.locator('[data-route-id^="mratkino/trail/south-"]')).toHaveCount(0);
  await card.locator('[data-route-id="mratkino/trail/north-2"]').click();
  await expect(block.locator('.vb-route-detail')).toContainText('С2');
  await slopes.getByRole('button',{name:'Южный склон'}).click();
  await expect(card.locator('[data-route-id^="mratkino/trail/south-"]')).toHaveCount(4);
  await expect(card.locator('[data-route-id^="mratkino/trail/north-"]')).toHaveCount(0);
  if(entry){
   await block.getByRole('button',{name:'3D-карта',exact:true}).click();
   const app=page.frameLocator('iframe').locator('mratkino-map');
   await expect(app.getByRole('button',{name:'Северный склон',exact:true})).toBeEnabled({timeout:60000});
  }
 }
});

test('3D switches slopes and walking routes without a place-specific entry URL',async({page})=>{
 test.setTimeout(150000);
 await page.setViewportSize({width:1365,height:900});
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
 const north=app.getByRole('button',{name:'Северный склон',exact:true});
 await expect(north).toBeEnabled();
 await app.evaluate(el=>el.map.jumpTo({pitch:0}));
 await north.click();
 await expect(north).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>app.evaluate(el=>el.map.getPitch())).toBeGreaterThan(30);
 await app.locator('.mratkino-trail-controls [data-trail-name="С2"]').click();
 await expect(app).toHaveAttribute('data-route','mratkino/trail/north-2');
 await choose('Ялангас');
 await expect(north).toBeHidden();
 await app.locator('[data-local-choice="yalangas-a2"]').click();
 await expect(app).toHaveAttribute('data-route','yalangas-a2');
 await choose('Абзаково');
 await app.locator('[data-local-choice="abzakovo/trail/1"]').click();
 await expect(app).toHaveAttribute('data-route','abzakovo/trail/1');
});

test('both maps load the satellite again after a provider failure',async({page})=>{
 let denied=true;
 await page.route('**/integration/imagery.json',r=>r.fulfill({json:{schemaVersion:1,provider:'maptiler',enabled:true,publicKey:'LOCAL_TEST_ONLY'}}));
 await page.route('https://api.maptiler.com/**',r=>{
  if(denied)return r.fulfill({status:403});
  if(r.request().url().includes('tiles.json'))return r.fulfill({json:{tilejson:'3.0.0',tiles:['https://api.maptiler.com/local/{z}/{x}/{y}.png'],maxzoom:18}});
  return r.fulfill({contentType:'image/png',body:dem});
 });
 await page.goto('/integration/entry-controls.html');
 const block=page.locator('.vb-map-complete');
 const satellite=block.getByRole('button',{name:'Спутник',exact:true});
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
});

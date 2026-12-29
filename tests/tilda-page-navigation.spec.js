import { expect, test } from '@playwright/test';

test('a shared route reveals the map while an update restores the reading position', async ({ page }) => {
  await page.route('**/map-navigation-test.html*', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><meta charset="utf-8"><title>Visit Beloretsk test</title>
      <div data-tilda-project-id="test">
        <div id="lead" style="height:600px"></div>
        <section id="reading" style="height:900px">Reading section</section>
        <div class="t-rec" id="map"><script src="/integration/tilda-map-block.js" defer></script></div>
        <div style="height:1000px"></div>
      </div>
      <script>
        if (performance.getEntriesByType('navigation')[0].type === 'reload') {
          setTimeout(() => {document.getElementById('lead').style.height='700px'}, 350);
        }
      </script>`,
  }));
  const plain = '/map-navigation-test.html?routeId=vishnevaya-lomovka&mapMode=yandex';
  await page.goto(plain);
  const map = page.locator('.vb-map-complete');
  await expect(map.locator('#vb-map-modes')).toHaveAttribute('data-route-id', 'vishnevaya-lomovka');
  expect(await page.evaluate(() => scrollY)).toBe(0);

  const shared = plain + '&mapFocus=1';
  await page.goto(shared);
  await expect.poll(() => map.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  await expect(page).toHaveURL(new RegExp('mapFocus=1$'));

  // Scrolling into the article cancels the initial reveal.
  await page.mouse.wheel(0, -800);
  const reading = page.locator('#reading');
  await expect.poll(() => reading.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(-300);
  await page.evaluate(() => scrollTo({ top: 740, behavior: 'instant' }));
  const before = await reading.evaluate(el => el.getBoundingClientRect().top);
  await page.reload();
  await expect(page.locator('#lead')).toHaveCSS('height', '700px');
  await expect.poll(() => reading.evaluate(el => el.getBoundingClientRect().top)).toBe(before);
  await expect(page).toHaveURL(new RegExp('mapFocus=1$'));
});

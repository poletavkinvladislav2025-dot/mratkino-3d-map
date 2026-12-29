// The map is loaded on multiple Tilda pages, so keep one reload snapshot per tab.
function bindTildaPageNavigation(holder, focusMap) {
  const storageKey = 'vb-page-scroll';
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  const url = location.href;
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // The browser can block session storage. Its native scroll restoration still works.
  }

  window.addEventListener('pagehide', () => {
    const anchor = document.elementFromPoint(innerWidth / 2, Math.min(120, innerHeight / 4))
      ?.closest('[id]:not(#allrecords)');
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        url: location.href,
        y: scrollY,
        anchorId: anchor?.id,
        anchorTop: anchor?.getBoundingClientRect().top,
      }));
    } catch {}
  });

  const restore = navigationType === 'reload' && saved?.url === url && Number.isFinite(saved.y);
  const reveal = navigationType === 'navigate' && focusMap && scrollY === 0;
  if (!restore && !reveal) return;

  const inputEvents = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
  let frame = 0;
  let deadline = setTimeout(stop, 6000);
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    observer.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('load', onLoad);
    window.removeEventListener('pagehide', stop);
    for (const event of inputEvents) window.removeEventListener(event, stop, true);
  }
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const anchor = restore && saved.y > 0 && saved.anchorId && Number.isFinite(saved.anchorTop) &&
        document.getElementById(saved.anchorId);
      const y = reveal ? scrollY + holder.getBoundingClientRect().top :
        anchor ? scrollY + anchor.getBoundingClientRect().top - saved.anchorTop : saved.y;
      const max = document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight;
      const target = Math.max(0, Math.min(y, max));
      if (Math.abs(scrollY - target) > 1) window.scrollTo({ top: target, behavior: 'instant' });
    });
  }
  function onLoad() {
    schedule();
    clearTimeout(deadline);
    deadline = setTimeout(stop, 1200);
  }

  const observer = new ResizeObserver(schedule);
  observer.observe(document.body);
  observer.observe(holder);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pagehide', stop, { once: true });
  for (const event of inputEvents) window.addEventListener(event, stop, { capture: true, passive: true });
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });
  schedule();
}

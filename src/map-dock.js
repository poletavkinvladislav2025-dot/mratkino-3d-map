export function nextDockLevel(level) {
 return (level + 1) % 3;
}

export function updateDockLevel(card, button, level) {
 card.dataset.dockLevel = String(level);
 button.setAttribute('aria-expanded', String(level > 0));
 const label = ['Подробнее', 'Развернуть', 'Свернуть'][level];
 const caption = button.querySelector('[data-dock-caption]');
 if (caption) caption.textContent = label;
 else button.setAttribute('aria-label', label);
}

export function bindDockSwipe(handle, getLevel, setLevel) {
 let start;
 handle.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary || handle.tagName !== 'BUTTON' && event.target.closest('button,a')) return;
  start = event.clientY;
  handle.setPointerCapture(event.pointerId);
 });
 handle.addEventListener('pointerup', event => {
  if (start === undefined) return;
  const delta = event.clientY - start;
  start = undefined;
  if (Math.abs(delta) < 24) return;
  setLevel(Math.min(2, Math.max(0, getLevel() + (delta < 0 ? 1 : -1))));
  const preventTap = event => event.stopImmediatePropagation();
  handle.addEventListener('click', preventTap, {capture:true,once:true});
  setTimeout(() => handle.removeEventListener('click', preventTap, true), 350);
 });
 handle.addEventListener('pointercancel', () => {start = undefined;});
}

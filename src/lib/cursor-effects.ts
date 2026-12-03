import { playGameSound } from './game-audio';

const interactive = 'button,a,[role="button"],input,select,textarea,label,summary,[data-game-object]';
function gameTarget(target: EventTarget | null) {
  if (!(target instanceof Element) || !target.closest('.dawn-app')) return null;
  const hit = target.closest(interactive);
  if (!hit || hit.matches(':disabled') || hit.getAttribute('aria-disabled') === 'true') return null;
  return hit;
}
/**
 * Drives the sword cursor states (press, drag) through a data attribute on <html> and plays
 * the matching cursor sounds. Presentation only: it never touches game state.
 */
export function installCursorEffects() {
  const root = document.documentElement;
  let press: { x: number; y: number } | null = null;
  let dragging = false;
  let hovered: Element | null = null;
  let hoveredAt = 0;
  const setState = (state?: 'click' | 'drag') => { if (state) root.dataset['dawnCursor'] = state; else delete root.dataset['dawnCursor']; };
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || !(event.target instanceof Element) || !event.target.closest('.dawn-app')) return;
    press = { x: event.clientX, y: event.clientY }; dragging = false; setState('click');
    if (gameTarget(event.target)) playGameSound('click');
  };
  const move = (event: PointerEvent) => {
    if (!press || dragging || event.pointerType === 'touch') return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 10) return;
    dragging = true; setState('drag'); playGameSound('drag');
  };
  const up = () => {
    if (dragging) playGameSound('drop');
    press = null; dragging = false; setState();
  };
  const over = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || press) return;
    const hit = gameTarget(event.target);
    if (hit === hovered) return;
    hovered = hit;
    const now = performance.now();
    if (hit && now - hoveredAt > 110) { hoveredAt = now; playGameSound('hover'); }
  };
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  window.addEventListener('blur', up);
  document.addEventListener('pointerover', over);
  return () => {
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', up);
    document.removeEventListener('pointerover', over);
    setState();
  };
}

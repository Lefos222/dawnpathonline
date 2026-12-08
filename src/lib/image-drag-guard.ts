/**
 * Keeps the game's artwork inside the game. Browsers let a player drag a plain <img>
 * out of the page (to the desktop, another tab or an editor); cancelling the native
 * dragstart on bare pictures stops that. Controls that are meant to be dragged carry
 * `draggable="true"` themselves, so moving gear between backpack and loadout still works.
 */
export function installImageDragGuard() {
  const block = (event: DragEvent) => {
    if (event.target instanceof HTMLImageElement && !event.target.closest('[draggable="true"]')) event.preventDefault();
  };
  document.addEventListener('dragstart', block);
  return () => document.removeEventListener('dragstart', block);
}

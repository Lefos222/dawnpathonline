import { playVampireGroan } from './game-audio';

/** A keeper groans at most once every five minutes, and only now and then even then. */
export const groanCooldownMs = 5 * 60 * 1000;
export const groanChance = 0.5;
const storageKey = 'dawn-vampire-groan';

function lastGroans(): Record<string, number> {
  if (typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function remember(location: string, at: number) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...lastGroans(), [location]: at }));
  } catch {
    /* Storage may be blocked; the cooldown then only holds for this visit. */
  }
}

export function groanReady(location: string, now = Date.now()) {
  return now - (lastGroans()[location] ?? 0) >= groanCooldownMs;
}

/** Plays a keeper's groan when the mood takes him. Returns false when cooling down, quiet or unlucky. */
export function maybeVampireGroan(location: string, now = Date.now(), roll = Math.random()) {
  if (roll > groanChance || !groanReady(location, now)) return false;
  if (!playVampireGroan()) return false;
  remember(location, now);
  return true;
}

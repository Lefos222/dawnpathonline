import { catacombFightCooldownSeconds } from './inn-rules';

// The Catacombs pace themselves: one fight, then a thirty-minute rest. The ready
// time is kept per device so the countdown survives a reload, and mirrored in
// memory for the rare browser that blocks storage.
const STORAGE_KEY = 'dawn-catacomb-ready-at';
let memoryReadyAt = 0;

export function catacombReadyAt(): number {
  let stored = 0;
  try { stored = Number(localStorage.getItem(STORAGE_KEY)) || 0; } catch { stored = 0; }
  return Math.max(stored, memoryReadyAt);
}

export function catacombSecondsLeft(now: number): number {
  return Math.max(0, Math.ceil((catacombReadyAt() - now) / 1000));
}

export function markCatacombFight(serverNow: number): void {
  memoryReadyAt = serverNow + catacombFightCooldownSeconds * 1000;
  try { localStorage.setItem(STORAGE_KEY, String(memoryReadyAt)); } catch { /* Storage may be blocked; the rest lasts for this visit. */ }
}

export const catacombCountdown = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

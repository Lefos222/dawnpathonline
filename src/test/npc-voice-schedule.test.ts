import { afterEach, describe, expect, it, vi } from 'vitest';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
afterEach(() => vi.useRealTimers());
describe('NPC ten-minute ambient voices', () => {
  it.each(['The Inn', 'The Armory', 'The Alchemist'])('speaks in %s after exactly ten minutes', (location) => {
    vi.useFakeTimers(); const speak = vi.fn(); const cancel = scheduleNpcVoices(location, speak);
    vi.advanceTimersByTime(599999); expect(speak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(speak).toHaveBeenCalledWith(location);
    vi.advanceTimersByTime(600000); expect(speak.mock.calls.filter(([npc]) => npc === location)).toHaveLength(2);
    cancel();
  });
  it('gives the Coinkeeper his own turn and cancels both voices when leaving', () => {
    vi.useFakeTimers(); const speak = vi.fn(); const cancel = scheduleNpcVoices('The Inn', speak);
    vi.advanceTimersByTime(600000); expect(speak).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(12000); expect(speak).toHaveBeenLastCalledWith('The Coinkeeper');
    cancel(); vi.advanceTimersByTime(1200000); expect(speak).toHaveBeenCalledTimes(2);
  });
});

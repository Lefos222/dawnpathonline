import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scheduleNpcVoices, resetNpcVoiceMemory, NPC_VOICE_LEAD_MS } from '@/lib/npc-voice-schedule';
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(Date.UTC(2026, 11, 7)); resetNpcVoiceMemory(); });
afterEach(() => vi.useRealTimers());
const TEN = 600000;
describe('NPC voices, once every ten minutes', () => {
  it.each(['The Armory', 'The Alchemist', 'Abyssal Catacombs', 'The Coven', 'Mail', 'Hall of Fame', 'Wheel of Fate', 'The Castle'])('%s greets on entering, then again after ten minutes', (location) => {
    const speak = vi.fn(); const cancel = scheduleNpcVoices(location, speak);
    vi.advanceTimersByTime(NPC_VOICE_LEAD_MS - 1); expect(speak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(speak).toHaveBeenCalledTimes(1); expect(speak).toHaveBeenCalledWith(location);
    vi.advanceTimersByTime(TEN - 1); expect(speak).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1); expect(speak).toHaveBeenCalledTimes(2);
    cancel();
  });
  it('stays quiet when you come straight back to a room', () => {
    const speak = vi.fn(); let cancel = scheduleNpcVoices('The Armory', speak);
    vi.advanceTimersByTime(NPC_VOICE_LEAD_MS); cancel();
    vi.advanceTimersByTime(60000);
    cancel = scheduleNpcVoices('The Armory', speak);
    vi.advanceTimersByTime(TEN - 61001); expect(speak).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(NPC_VOICE_LEAD_MS + 1001); expect(speak).toHaveBeenCalledTimes(2);
    cancel();
  });
  it('lets the Bone Dealer follow the Innkeeper and silences both on leaving', () => {
    const speak = vi.fn(); const cancel = scheduleNpcVoices('The Inn', speak);
    vi.advanceTimersByTime(NPC_VOICE_LEAD_MS); expect(speak).toHaveBeenCalledTimes(1); expect(speak).toHaveBeenLastCalledWith('The Inn');
    vi.advanceTimersByTime(12000); expect(speak).toHaveBeenLastCalledWith('The Coinkeeper');
    cancel(); vi.advanceTimersByTime(TEN * 3); expect(speak).toHaveBeenCalledTimes(2);
  });
  it('says nothing in rooms without a recorded keeper', () => {
    const speak = vi.fn(); scheduleNpcVoices('Inventory', speak);
    vi.advanceTimersByTime(TEN * 2); expect(speak).not.toHaveBeenCalled();
  });
});

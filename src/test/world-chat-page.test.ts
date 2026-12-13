import { describe, it, expect } from 'vitest';
import { chatStaysAtNewest } from '../components/game/world-chat';

describe('world chat list', () => {
  it('follows new messages while the reader is at the bottom', () => {
    expect(chatStaysAtNewest(780, 220, 1000)).toBe(true);
    expect(chatStaysAtNewest(760, 220, 1000)).toBe(true);
  });
  it('leaves the reader alone once they scroll up to older messages', () => {
    expect(chatStaysAtNewest(300, 220, 1000)).toBe(false);
  });
});

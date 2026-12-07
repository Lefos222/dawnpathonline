import { describe, expect, it } from 'vitest';
import { CHAT_PAGE_SIZE, chatPage } from '../components/game/world-chat';

describe('world chat pages', () => {
  const all = Array.from({ length: 12 }, (_, i) => i + 1);
  it('shows the newest messages together, oldest first', () => {
    expect(CHAT_PAGE_SIZE).toBe(5);
    expect(chatPage(all, 0)).toEqual([8, 9, 10, 11, 12]);
  });
  it('pages back through older messages without repeating any', () => {
    expect(chatPage(all, 1)).toEqual([3, 4, 5, 6, 7]);
    expect(chatPage(all, 2)).toEqual([1, 2]);
  });
});

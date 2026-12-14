import { describe, expect, it } from 'vitest';
import { friendBadge, type Friend } from '../lib/social-types';

const friend = (over: Partial<Friend>): Friend => ({ id: 'f', character_id: 'c', status: 'accepted', incoming: false, name: 'Mira', class: 'Mage', gender: 'female', level: 3, unread: 0, ...over });
describe('friends badge', () => {
  it('counts requests waiting for an answer plus unread chat messages', () => {
    expect(friendBadge([friend({ status: 'pending', incoming: true }), friend({ status: 'pending', incoming: false }), friend({ unread: 4 }), friend({})])).toBe(5);
  });
  it('is zero when nothing needs attention', () => { expect(friendBadge([friend({}), friend({ status: 'pending', incoming: false })])).toBe(0); });
});

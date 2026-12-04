import { describe, expect, it } from 'vitest';
import { navGroups, quickItems } from '@/lib/navigation';

describe('grouped realm navigation', () => {
  it('keeps every existing destination reachable', () => {
    const names = navGroups.flatMap((group) => group.items.map((item) => item.name));
    for (const name of ['The Inn', 'Blood Arena', 'The Armory', 'The Alchemist', 'The Stable', 'Abyssal Catacombs', 'The Coven', 'Mail', 'Hall of Fame']) {
      expect(names).toContain(name);
    }
  });

  it('adds the character, skill and travel screens without duplicates', () => {
    const labels = navGroups.flatMap((group) => group.items.map((item) => item.label));
    expect(labels).toContain('Character');
    expect(labels).toContain('Equipment & Pack');
    expect(labels).toContain('Bloodline Arts');
    expect(labels).toContain('Travel');
    expect(new Set(navGroups.map((group) => group.id)).size).toBe(navGroups.length);
  });

  it('offers four quick-access destinations', () => {
    expect(quickItems.map((item) => item.label)).toEqual(['Character', 'Pack', 'Arena', 'Travel']);
  });
});

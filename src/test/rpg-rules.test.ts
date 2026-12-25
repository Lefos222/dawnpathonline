import { describe, expect, it } from 'vitest';
import { chapterOf, chapters, nightfallOf, oathText, storyFoe, talentPoints, titanOf } from '@/lib/rpg-rules';
import { gearCatalog } from '@/lib/game-rules';
import { gearImages } from '@/lib/illustrated-assets';
import { fightScene } from '@/lib/foe-look';

describe('the Dawn Path and its rewards', () => {
  it('has ten chapters of six fights with a boss last, and no end', () => {
    expect(chapters).toHaveLength(10); expect(storyFoe(5).boss).toBe(true); expect(storyFoe(4).boss).toBe(false);
    expect(chapterOf(59)).toBe(9); expect(chapterOf(60)).toBe(0); expect(nightfallOf(60)).toBe(2); expect(storyFoe(600).level).toBeGreaterThan(storyFoe(59).level);
  });
  it('starts at the hero’s own first level', () => expect(storyFoe(0).level).toBe(1));
  it('gives talent points for levels, bosses and oaths', () => expect(talentPoints({ level: 21, story_step: 12, oath_total: 40, talents: { fury: 5 } })).toEqual({ total: 14, left: 9 }));
  it('sells and pictures every boss relic', () => { const relics = gearCatalog.slice(2206); expect(relics).toHaveLength(30); for (const relic of relics) { expect(relic.tier).toBe(3); expect(gearImages[relic.art]).toBeTruthy(); } });
  it('names an opponent and a battleground for every fight', () => {
    const base = { r: 0, h: { hp: 1, max: 1, atk: 1, level: 1 }, f: { hp: 1, max: 1, atk: 1, level: 1 }, log: [] };
    for (let step = 0; step < 60; step++) { const scene = fightScene({ ...base, kind: 'story', step }); expect(scene.image).toBeTruthy(); expect(scene.ground).toBeTruthy(); }
    expect(fightScene({ ...base, kind: 'foe', x: 6, y: 1 }).ground).toBeTruthy();
  });
  it('explains every oath', () => { for (const key of ['contracts', 'hunts', 'training', 'fate', 'path', 'depths', 'potion', 'market', 'salvage']) expect(oathText[key]?.task).toBeTruthy(); });
  it('raises a new Titan every Monday, the same one the game names', () => { expect(titanOf('2026-12-21')).toBe(2); expect(titanOf('2026-12-28')).toBe(3); expect(titanOf('2027-01-04')).toBe(0); });
});

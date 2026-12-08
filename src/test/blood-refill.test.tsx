import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TavernScene } from '@/components/game/tavern-scene';
import type { Character } from '@/lib/game-rules';

function character(overrides: Partial<Character> = {}): Character {
  return {
    id: 'c', name: 'Nyx', race: 'Human', class: 'Bloodwarrior', gender: 'Female', level: 5, xp: 0, gold: 100, bloodstones: 5,
    blood_energy: 40, attributes: { str: 20 }, bought: {}, attribute_points: 0, activity: null, completed_missions: 0,
    inventory: [], mount: null, daily_streak: 0, daily_date: null, shop_sold: [], refill_count: 0, equipment: {}, honor: 0,
    arena_ready_at: null, potion_inventory: {}, potion_buffs: {},
    ...overrides,
  };
}

function inn(overrides: Partial<Character> = {}, onRefill = vi.fn()) {
  render(<TavernScene character={character(overrides)} busy={false} act={vi.fn().mockResolvedValue(undefined)} boardOpen={false} onBoard={() => {}} onRefill={onRefill} />);
  return onRefill;
}

describe('refilling Blood in the Inn', () => {
  it('keeps the two free refills of 50 Blood for the day', () => {
    const onRefill = inn({ refill_count: 0, blood_energy: 40 });
    const refill = screen.getByLabelText('Refill 50 Blood');
    expect(refill).toBeEnabled();
    expect(refill).toHaveTextContent('2/2');
    refill.click();
    expect(onRefill).toHaveBeenCalledTimes(1);
  });

  it('asks one Red Petal for 20 Blood once the free refills are spent', () => {
    const onRefill = inn({ refill_count: 2, blood_energy: 40, bloodstones: 3 });
    const refill = screen.getByLabelText('Refill 20 Blood');
    expect(refill).toBeEnabled();
    expect(refill).toHaveTextContent('1 Petal');
    refill.click();
    expect(onRefill).toHaveBeenCalledTimes(1);
  });

  it('refuses the petal refill when the hero holds no Petals', () => {
    inn({ refill_count: 2, blood_energy: 40, bloodstones: 0 });
    expect(screen.getByLabelText('Refill 20 Blood')).toBeDisabled();
  });

  it('refuses any refill while Blood is already full', () => {
    inn({ refill_count: 2, blood_energy: 100 });
    expect(screen.getByLabelText('Refill 20 Blood')).toBeDisabled();
  });
});

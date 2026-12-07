import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TavernScene } from '@/components/game/tavern-scene';
import type { Character } from '@/lib/game-rules';

function character(): Character {
  return {
    id: 'c', name: 'Nyx', race: 'Human', class: 'Bloodwarrior', gender: 'Female', level: 5, xp: 0, gold: 100, bloodstones: 5,
    blood_energy: 100, attributes: { str: 20 }, bought: {}, attribute_points: 0, activity: null, completed_missions: 0,
    inventory: [], mount: null, daily_streak: 0, daily_date: null, shop_sold: [], refill_count: 0, equipment: {}, honor: 0,
    arena_ready_at: null, potion_inventory: {}, potion_buffs: {},
  };
}
function scene(onBoard = vi.fn()) {
  render(<TavernScene character={character()} busy={false} act={vi.fn().mockResolvedValue(undefined)} run={vi.fn().mockResolvedValue(undefined)} spins={0} boardOpen={false} onBoard={onBoard} onRefill={() => {}} />);
  return onBoard;
}

describe('the rebuilt Inn', () => {
  it('opens the cup game from the Bone Dealer', () => {
    scene();
    fireEvent.click(screen.getByLabelText('Play cups with the Bone Dealer'));
    expect(screen.getByRole('dialog', { name: 'The Bone Dealer' })).toBeInTheDocument();
    expect(screen.getByText('30% win chance')).toBeInTheDocument();
  });
  it('opens toilet guarding from the far door', () => {
    scene();
    fireEvent.click(screen.getByLabelText('Guard the toilet'));
    expect(screen.getByRole('dialog', { name: 'Toilet guarding' })).toBeInTheDocument();
  });
  it('opens the Wheel of Fate with a free first spin', () => {
    scene();
    fireEvent.click(screen.getByLabelText('Speak to Doctor Mortifex'));
    expect(screen.getByRole('dialog', { name: 'Wheel of Fate' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Free spin' })).toBeEnabled();
  });
  it('asks the Innkeeper for the contract board', () => {
    const onBoard = scene();
    fireEvent.click(screen.getByLabelText('Ask the Innkeeper for missions'));
    expect(onBoard).toHaveBeenCalledTimes(1);
  });
});

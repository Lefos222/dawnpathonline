import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InnGambler } from '@/components/game/inn-gambler';
import { ToiletGuard } from '@/components/game/toilet-guard';
import { NpcDialogue } from '@/components/game/npc-dialogue';
import type { Character } from '@/lib/game-rules';

function character(): Character {
  return {
    id: 'c', name: 'Nyx', race: 'Human', class: 'Bloodwarrior', gender: 'Female', level: 5, xp: 0, gold: 100, bloodstones: 5,
    blood_energy: 100, attributes: { str: 20 }, bought: {}, attribute_points: 0, activity: null, completed_missions: 0,
    inventory: [], mount: null, daily_streak: 0, daily_date: null, shop_sold: [], refill_count: 0, equipment: {}, honor: 0,
    arena_ready_at: null, potion_inventory: {}, potion_buffs: {},
  };
}

describe('Inn hotpots hide their names', () => {
  it('keeps the Coinkeeper nameless until pressed, then lights him with a red aura', () => {
    const act = vi.fn().mockResolvedValue(undefined);
    render(<InnGambler character={character()} busy={false} act={act} />);
    const figure = screen.getByLabelText('Speak to the Coinkeeper');
    expect(figure.className).not.toContain('inn-lit');
    expect(screen.queryByText('The Coinkeeper')).not.toBeInTheDocument();
    fireEvent.click(figure);
    expect(screen.getByLabelText('Speak to the Coinkeeper').className).toContain('inn-lit');
    expect(screen.getByRole('dialog', { name: 'The Coinkeeper' })).toBeInTheDocument();
  });

  it('keeps the toilet nameless until pressed, then lights it with a red aura', () => {
    const act = vi.fn().mockResolvedValue(undefined);
    render(<ToiletGuard character={character()} busy={false} act={act} />);
    const door = screen.getByLabelText('Guard the toilet');
    expect(screen.queryByText('The toilet')).not.toBeInTheDocument();
    fireEvent.click(door);
    expect(screen.getByLabelText('Guard the toilet').className).toContain('inn-lit');
    expect(screen.getByRole('dialog', { name: 'Toilet guarding' })).toBeInTheDocument();
  });

  it('hides the keeper name on the Inn but still shows it elsewhere', () => {
    const { rerender } = render(<NpcDialogue location="The Inn" />);
    expect(screen.queryByText('The Innkeeper')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Speak to The Innkeeper'));
    expect(screen.getByLabelText('Speak to The Innkeeper').className).toContain('inn-lit');
    rerender(<NpcDialogue location="The Armory" />);
    expect(screen.getByText('Graveforger')).toBeInTheDocument();
  });
});

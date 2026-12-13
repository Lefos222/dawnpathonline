import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TavernScene } from '@/components/game/tavern-scene';
import { guardGold } from '@/lib/tavern-rules';
import type { Character } from '@/lib/game-rules';

function character(): Character {
  return {
    id: 'c', name: 'Nyx', race: 'Human', class: 'Bloodwarrior', gender: 'Female', level: 5, xp: 0, gold: 100, bloodstones: 5,
    blood_energy: 100, attributes: { str: 20 }, bought: {}, attribute_points: 0, activity: null, completed_missions: 0,
    inventory: [], mount: null, daily_streak: 0, daily_date: null, shop_sold: [], refill_count: 0, equipment: {}, honor: 0,
    arena_ready_at: null, potion_inventory: {}, potion_buffs: {},
  };
}

function openRuler() {
  const act = vi.fn().mockResolvedValue(undefined);
  render(<TavernScene character={character()} busy={false} act={act} boardOpen={false} onBoard={() => {}} onRefill={() => {}} />);
  fireEvent.click(screen.getByLabelText('Guard the toilet'));
  const ruler = screen.getByRole('radiogroup', { name: 'Guard shift length in hours' });
  return { act, ruler, ticks: within(ruler).getAllByRole('radio') };
}

describe('the toilet shift ruler', () => {
  it('marks every hour from one to ten', () => {
    const { ticks } = openRuler();
    expect(ticks).toHaveLength(10);
    expect(ticks.map(tick => tick.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(ticks[0]).toHaveAttribute('aria-checked', 'true');
  });

  it('shows the chosen hours and pay, and sends them when the shift begins', () => {
    const { act, ticks } = openRuler();
    fireEvent.click(ticks[4]!);
    expect(ticks[4]).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('hours of guarding')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Toilet guarding' }).querySelector('.toilet-hours-readout strong')?.textContent).toBe('5');
    expect(screen.getByRole('dialog', { name: 'Toilet guarding' }).querySelector('.guard-pay .game-currency span')?.textContent).toBe(guardGold(5, 5).toLocaleString());
    fireEvent.click(screen.getByRole('button', { name: /Begin guarding/ }));
    expect(act).toHaveBeenCalledWith('watch', { hours: 5, post: 'toilet' });
  });

  it('steps along the ruler with the arrow keys', () => {
    const { ruler, ticks } = openRuler();
    fireEvent.keyDown(ruler, { key: 'ArrowRight' });
    expect(ticks[1]).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(ruler, { key: 'ArrowRight' });
    expect(ticks[2]).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(ruler, { key: 'ArrowLeft' });
    expect(ticks[1]).toHaveAttribute('aria-checked', 'true');
  });
});

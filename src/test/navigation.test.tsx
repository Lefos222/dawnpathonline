import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReferenceStage } from '@/components/game/reference-stage';
import type { Character } from '@/lib/game-rules';

function character(level: number): Character {
  return { id: 'c', name: 'Nyx', race: 'Human', class: 'Bloodwarrior', gender: 'Female', level, xp: 0, gold: 100, bloodstones: 5, blood_energy: 100, attributes: {}, bought: {}, attribute_points: 0, activity: null, completed_missions: 0, inventory: [], mount: null, daily_streak: 0, daily_date: null, shop_sold: [], refill_count: 0, equipment: {}, honor: 0, arena_ready_at: null, potion_inventory: {}, potion_buffs: {} };
}

function stage(level: number) {
  return render(<ReferenceStage location="The Inn" character={character(level)} characterArt="portrait.png" creation={false} signedIn worldLayer={undefined} onGo={() => {}} onCreation={() => {}} onSignIn={() => {}} onSettings={() => {}} onBoard={() => {}} onCloseCreation={() => {}} onRefill={() => {}} busy={false} />);
}

describe('navigation availability', () => {
  it('keeps every tab available from level one', () => {
    stage(1);
    for (const name of ['The Inn', 'Blood Arena', 'The Armory', 'The Alchemist', 'The Stable', 'Abyssal Catacombs', 'The Coven', 'Mail', 'Hall of Fame']) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    expect(screen.queryByLabelText(/unlocks at level/)).not.toBeInTheDocument();
  });
});

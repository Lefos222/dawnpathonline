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

describe('level-gated navigation', () => {
  it('locks every location except the tavern below level six', () => {
    stage(1);
    expect(screen.getByLabelText('The Inn')).toBeInTheDocument();
    for (const [name, unlock] of [['The Armory', 6], ['The Alchemist', 6], ['The Stable', 6], ['Blood Arena', 12], ['Abyssal Catacombs', 12], ['The Coven', 12], ['Mail', 12], ['Hall of Fame', 12]] as const) {
      expect(screen.getByLabelText(`${name} — unlocks at level ${unlock}`)).toBeInTheDocument();
    }
  });

  it('opens the shops at level six and everything else at level twelve', () => {
    stage(6);
    expect(screen.queryByLabelText(/The Armory — unlocks/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('The Armory')).toBeInTheDocument();
    expect(screen.getByLabelText('Blood Arena — unlocks at level 12')).toBeInTheDocument();
  });

  it('unlocks every tab at level twelve', () => {
    stage(12);
    for (const name of ['The Inn', 'Blood Arena', 'The Armory', 'The Alchemist', 'The Stable', 'Abyssal Catacombs', 'The Coven', 'Mail', 'Hall of Fame']) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HoodedPanel } from '@/components/game/hooded-panel';
import type { Character, GameResponse } from '@/lib/game-rules';

const hero = { level: 4, gold: 100, bloodstones: 5, hearts: 20 } as Character;
const paid = { result: { title: 'The Hooded One pays his gift', gift: { gold: 5000, petals: 5, hearts: 20 } } } as unknown as GameResponse;

describe('the Hooded One’s gift codes', () => {
  it('sends the typed code and reports what the gift paid', async () => {
    const redeem = vi.fn(async () => paid);
    render(<HoodedPanel character={hero} busy={false} redeem={redeem} />);
    fireEvent.change(screen.getByLabelText('Gift code'), { target: { value: ' dawnpathgift ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
    expect(redeem).toHaveBeenCalledWith('DAWNPATHGIFT');
    expect(await screen.findByRole('status')).toHaveTextContent('5,000 Gold, 5 Red Petals and 20 Hearts');
  });

  it('refuses a code the stall does not know without asking the database', () => {
    const redeem = vi.fn(async () => undefined);
    render(<HoodedPanel character={hero} busy={false} redeem={redeem} />);
    fireEvent.change(screen.getByLabelText('Gift code'), { target: { value: 'NOTACODE' } });
    fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
    expect(redeem).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('does not know that code');
  });
});

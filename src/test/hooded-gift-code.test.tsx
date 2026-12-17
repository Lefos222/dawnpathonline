import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HoodedPanel } from '@/components/game/hooded-panel';
import type { Character, GameResponse } from '@/lib/game-rules';

vi.mock('@/components/game/instagram-follow', () => ({ InstagramFollow: () => null }));

const hero = { level: 4, gold: 100, bloodstones: 5, hearts: 20 } as Character;
const paid = { result: { title: 'The Hooded One pays his gift', gift: { gold: 5000, petals: 5, hearts: 10 } } } as unknown as GameResponse;

describe('the Hooded One’s gift codes', () => {
  it('sends the typed code and reports what the gift paid', async () => {
    const redeem = vi.fn(async () => paid);
    render(<HoodedPanel character={hero} busy={false} redeem={redeem} />);
    fireEvent.change(screen.getByLabelText('Gift code'), { target: { value: ' dawnpathgift ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
    expect(redeem).toHaveBeenCalledWith('DAWNPATHGIFT');
    expect(await screen.findByRole('status')).toHaveTextContent('5,000 Gold, 5 Red Petals and 10 Hearts');
  });

  it('lets the game decide whether another code is valid', async () => {
    const redeem = vi.fn(async () => undefined);
    render(<HoodedPanel character={hero} busy={false} redeem={redeem} />);
    fireEvent.change(screen.getByLabelText('Gift code'), { target: { value: ' anothercode ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Redeem' }));
    expect(redeem).toHaveBeenCalledWith('ANOTHERCODE');
    expect(await screen.findByRole('status')).toHaveTextContent('refused that code');
  });
});

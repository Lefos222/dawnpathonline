import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeekendHerald } from '@/components/game/weekend-herald';

const saturday = Date.UTC(2026, 11, 5, 12);
const monday = Date.UTC(2026, 11, 7, 12);

describe('the weekend herald', () => {
  it('warns about the running event and its countdown', () => {
    render(<WeekendHerald now={saturday} onClose={() => {}} />);
    const herald = screen.getByRole('status', { name: 'Weekend event reminder' });
    expect(herald).toHaveTextContent('Blood Moon Weekend');
    expect(herald).toHaveTextContent('1d 12h left');
  });

  it('reminds the player before the next weekend', () => {
    render(<WeekendHerald now={monday} onClose={() => {}} />);
    const herald = screen.getByRole('status', { name: 'Weekend event reminder' });
    expect(herald).toHaveTextContent('Do not forget our weekend event');
    expect(herald).toHaveTextContent('begins in 4d 12h');
  });
});

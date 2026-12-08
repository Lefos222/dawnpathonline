import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeekendEvent } from '@/components/game/weekend-event';

const saturday = Date.UTC(2026, 11, 5, 12);
const monday = Date.UTC(2026, 11, 7, 12);

describe('the weekend event banner', () => {
  it('announces the live bonus and counts down to Monday', () => {
    render(<WeekendEvent now={saturday} />);
    const banner = screen.getByRole('status', { name: 'Weekend event' });
    expect(banner).toHaveTextContent('WEEKEND EVENT · LIVE');
    expect(banner).toHaveTextContent('Blood Moon Weekend');
    expect(banner).toHaveTextContent('+15% XP & Gold');
    expect(banner).toHaveTextContent('Hearts drop on victory');
    expect(banner).toHaveTextContent('Ends in 1d 12h');
  });

  it('counts down to the next weekend while it is quiet', () => {
    render(<WeekendEvent now={monday} />);
    const banner = screen.getByRole('status', { name: 'Weekend event' });
    expect(banner).toHaveTextContent('WEEKEND EVENT');
    expect(banner).not.toHaveTextContent('LIVE');
    expect(banner).toHaveTextContent('Starts in 4d 12h');
  });
});

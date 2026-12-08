import { Heart, Moon, Sparkles } from 'lucide-react';
import { weekendActive, weekendCountdown, weekendEndsIn, weekendEvent, weekendStartsIn } from '@/lib/weekend-rules';

/** The weekend event, shown above every location while it runs and counting down to the next one. */
export function WeekendEvent({ now }: { now: number }) {
  const live = weekendActive(now);
  const left = weekendCountdown(live ? weekendEndsIn(now) : weekendStartsIn(now));
  return <section className={`weekend-event${live ? ' live' : ''}`} role="status" aria-label="Weekend event">
    <Moon />
    <div>
      <span className="eyebrow">{live ? 'WEEKEND EVENT · LIVE' : 'WEEKEND EVENT'}</span>
      <h2>{weekendEvent.name}</h2>
      <p><Sparkles />+{weekendEvent.bonusPercent}% XP &amp; Gold<Heart />Hearts drop on victory</p>
    </div>
    <strong className="countdown">{live ? 'Ends in ' : 'Starts in '}{left}</strong>
  </section>;
}

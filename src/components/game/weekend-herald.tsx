import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { races } from '@/lib/game-assets';
import { weekendActive, weekendCountdown, weekendEndsIn, weekendEvent, weekendStartsIn } from '@/lib/weekend-rules';

const vampire = races.find(race => race.name === 'Vampire')?.image ?? '';

/**
 * The weekend event is a reminder, not a banner: the Count rises once when a hero
 * enters the world, says his piece about the Blood Moon, and leaves again. He never
 * follows the player from room to room, so no shop or panel carries the event.
 */
export function WeekendHerald({ now, onClose }: { now: number; onClose: () => void }) {
  const live = weekendActive(now);
  const left = weekendCountdown(live ? weekendEndsIn(now) : weekendStartsIn(now));
  useEffect(() => {
    const leave = setTimeout(onClose, 12000);
    return () => clearTimeout(leave);
  }, [onClose]);
  return <aside className={`weekend-herald${live ? ' live' : ''}`} role="status" aria-label="Weekend event reminder">
    <img className="herald-face" src={vampire} alt="" draggable={false} />
    <div className="herald-words">
      <span className="herald-name">The Count</span>
      <p>{live
        ? `“${weekendEvent.name} burns until dawn on Monday — ${left} left. Do not waste the night.”`
        : `“Do not forget our weekend event. ${weekendEvent.name} begins in ${left}.”`}</p>
    </div>
    <Button variant="ghost" size="icon" className="herald-close" aria-label="Dismiss the weekend reminder" onClick={onClose}><X /></Button>
  </aside>;
}

import { useState } from 'react';
import { Shield, Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { guardGold, guardHours } from '@/lib/tavern-rules';
import type { Character } from '@/lib/game-rules';

/** Guarding the Inn's privy: slide along the hour ruler, collect the Gold when the shift ends. */
export function ToiletShift({ character, busy, act, onClose }: { character: Character; busy: boolean; act: (action: 'watch', payload: Record<string, string | number>) => Promise<void>; onClose: () => void }) {
  const [hours, setHours] = useState(1);
  const step = (delta: number) => setHours(current => Math.max(1, Math.min(guardHours.length, current + delta)));
  return <section className="toilet-dialog tavern-dialog" role="dialog" aria-label="Toilet guarding">
    <header><h2>The quietest post in the Inn</h2><Button variant="ghost" size="icon" aria-label="Close toilet guarding" onClick={onClose}><X /></Button></header>
    <p>“Keep trouble away from this door. I’ll pay when your shift is over.”</p>
    <div className="toilet-hours">
      <div className="toilet-hours-readout" aria-live="polite"><Clock /><strong>{hours}</strong><span>{hours === 1 ? 'hour' : 'hours'} of guarding</span></div>
      <div className="toilet-ruler" role="radiogroup" aria-label="Guard shift length in hours"
        onKeyDown={event => { if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); step(1); } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); step(-1); } }}>
        {guardHours.map(hour => <button key={hour} type="button" role="radio" aria-checked={hour === hours} aria-label={`Guard for ${hour} ${hour === 1 ? 'hour' : 'hours'}`} className={`toilet-tick ${hour === hours ? 'selected' : ''}`} onClick={() => setHours(hour)}><span className="tick-line" aria-hidden="true" /><span className="tick-label">{hour}</span></button>)}
      </div>
    </div>
    <div className="guard-pay"><Currency amount={guardGold(character.level, hours)} /><span>Gold at the end of your shift</span></div>
    <Button className="gothic-button" disabled={busy || !!character.activity} onClick={async () => { await act('watch', { hours, post: 'toilet' }); onClose(); }}><Shield />{character.activity ? 'Finish your current activity' : 'Begin guarding'}</Button>
  </section>;
}

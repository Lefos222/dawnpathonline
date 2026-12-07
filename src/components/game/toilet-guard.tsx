import { useState } from 'react';
import { Shield, Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { guardGold } from '@/lib/tavern-rules';
import type { Character } from '@/lib/game-rules';

/** Guarding the Inn's privy: choose the hours, collect the Gold when the shift ends. */
export function ToiletShift({ character, busy, act, onClose }: { character: Character; busy: boolean; act: (action: 'watch', payload: Record<string, string | number>) => Promise<void>; onClose: () => void }) {
  const [hours, setHours] = useState(1);
  return <section className="toilet-dialog tavern-dialog" role="dialog" aria-label="Toilet guarding">
    <header><h2>The quietest post in the Inn</h2><Button variant="ghost" size="icon" aria-label="Close toilet guarding" onClick={onClose}><X /></Button></header>
    <p>“Keep trouble away from this door. I’ll pay when your shift is over.”</p>
    <label htmlFor="toilet-hours"><Clock />Guard for <strong>{hours} {hours === 1 ? 'hour' : 'hours'}</strong></label>
    <input id="toilet-hours" aria-label="Toilet guard hours" type="range" min={1} max={10} step={1} value={hours} onChange={event => setHours(Number(event.target.value))} />
    <div className="guard-pay"><Currency amount={guardGold(character.level, hours)} /><span>Gold at the end of your shift</span></div>
    <Button className="gothic-button" disabled={busy || !!character.activity} onClick={async () => { await act('watch', { hours, post: 'toilet' }); onClose(); }}><Shield />{character.activity ? 'Finish your current activity' : 'Begin guarding'}</Button>
  </section>;
}

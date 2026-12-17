import { RoomLife } from './room-life';
import { useEffect, useState } from 'react';
import { Droplets, Plus, CalendarDays, ScrollText, Dices, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { npcRecording } from '@/lib/npc-recordings';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';
import { dailyBloodRefills, petalRefillCost, refillEnergy, refillIsFree, type Character } from '@/lib/game-rules';
import { CupGame } from './inn-gambler';
import { ToiletShift } from './toilet-guard';

type Figure = 'keeper' | 'dealer';
const voiceKey: Record<Figure, string> = { keeper: 'The Inn', dealer: 'The Coinkeeper' };
/** Written tavern chatter; each figure mutters one of these now and then. */
export const tavernChatter: Record<Figure, string[]> = {
  keeper: ['Another glass? The cellar never runs dry… I made sure of it.', 'I have contracts for those who do not fear the dark.', 'Mind the stains, friend. Most of them are mine.'],
  dealer: ['Rattle, rattle… which cup, which cup?', 'I lost my flesh at this very table.', 'Gold in, gold out. Mostly in.'],
};
type Act = (action: 'gamble' | 'watch', payload: Record<string, string | number>) => Promise<void>;

/** The rebuilt Inn: living figures over the painted hall. Each one opens its own business. */
export function TavernScene({ character, busy, act, boardOpen, onBoard, onRefill, giftReady = false, onGifts }: { character: Character; busy: boolean; act: Act; boardOpen: boolean; onBoard: () => void; onRefill: () => void; giftReady?: boolean; onGifts?: () => void }) {
  const [open, setOpen] = useState<'cups' | 'toilet' | null>(null);
  const [bubble, setBubble] = useState<{ who: Figure; text: string } | null>({ who: 'keeper', text: tavernChatter.keeper[0]! });
  const [turn, setTurn] = useState(0);
  const quiet = open !== null || boardOpen;
  // The day's two free refills come first; once they are spent a Red Petal still buys 20 Blood.
  const freeRefill = refillIsFree(character.refill_count);
  const refillBlood = refillEnergy(character.refill_count);
  const refillBlocked = busy || character.blood_energy >= 100 || (freeRefill ? character.blood_energy > 50 : character.bloodstones < petalRefillCost);
  useEffect(() => {
    // Ambient chatter is written only; voices play when a figure is pressed or on the ten-minute bell.
    const order: Figure[] = ['dealer', 'keeper'];
    let tick = 0;
    const chatter = setInterval(() => { const who = order[tick % order.length]!; const lines = tavernChatter[who]; setBubble({ who, text: lines[Math.floor(tick / order.length) % lines.length]! }); tick++; }, 9000);
    const cancelVoices = scheduleNpcVoices('The Inn', npc => { if (document.visibilityState === 'visible') playNpcVoice(npc); });
    return () => { clearInterval(chatter); cancelVoices(); stopNpcVoice(); };
  }, []);
  useEffect(() => { if (!bubble) return; const hide = setTimeout(() => setBubble(null), 5200); return () => clearTimeout(hide); }, [bubble]);
  const greet = (who: Figure) => {
    const next = turn + 1; setTurn(next);
    const spoken = npcRecording(voiceKey[who], next);
    playNpcVoice(voiceKey[who], next);
    setBubble({ who, text: spoken?.line ?? tavernChatter[who][next % tavernChatter[who].length]! });
  };
  const bubbleFor = (who: Figure) => bubble?.who === who && !quiet && <span className="tavern-bubble" role="status">“{bubble.text}”</span>;
  return <>
    {/* The Innkeeper, the Bone Dealer at his far table and the toilet door are painted into the hall; this plane tracks the painting so their buttons stay on them. */}
    <div className="tavern-plane">
      <RoomLife scene="innWide" className="life-wide" /><RoomLife scene="innTall" className="life-tall" />
      <Button variant="ghost" data-game-object className="tavern-spot tavern-door" aria-label="Guard the toilet" onClick={() => setOpen('toilet')}><span className="tavern-sign" aria-hidden="true">Toilet</span></Button>
      <Button variant="ghost" data-game-object className="tavern-spot tavern-keeper" aria-label="Ask the Innkeeper for missions" onClick={() => { greet('keeper'); setOpen(null); onBoard(); }}><span className="tavern-sign" aria-hidden="true">Innkeeper</span>{bubbleFor('keeper')}</Button>
      <Button variant="ghost" data-game-object className="tavern-spot tavern-dealer" aria-label="Play cups with the Bone Dealer" onClick={() => { greet('dealer'); setOpen('cups'); }}><span className="tavern-sign" aria-hidden="true">Cups</span>{bubbleFor('dealer')}</Button>
    </div>
    {!quiet && <nav className="tavern-business" aria-label="Inn activities">
      <span className="tavern-business-heading">Business after dark<small>Choose your next venture</small></span>
      <Button variant="ghost" onClick={() => { greet('keeper'); setOpen(null); onBoard(); }}><ScrollText /><span>Contracts<small>Gold & experience</small></span></Button>
      <Button variant="ghost" onClick={() => { greet('dealer'); setOpen('cups'); }}><Dices /><span>Three cups<small>The Bone Dealer</small></span></Button>
      <Button variant="ghost" onClick={() => setOpen('toilet')}><Shield /><span>Guard the door<small>Earn Gold on duty</small></span></Button>
    </nav>}
    {onGifts && <Button variant="outline" className={`tavern-gifts ${giftReady ? 'is-ready' : ''}`} aria-label="Open the daily board" onClick={onGifts}><CalendarDays />Daily board{giftReady && <i aria-hidden="true" />}</Button>}
    <Button variant="outline" className={`blood-refill tavern-refill${freeRefill ? '' : ' paid-refill'}`} aria-label={`Refill ${refillBlood} Blood`} title={freeRefill ? 'Two free refills and your Blood reset daily at midnight, Greek time' : 'Your free refills are spent. One Red Petal restores 20 Blood until midnight, Greek time'} disabled={refillBlocked} onClick={onRefill}><Plus /><Droplets />{refillBlood} Blood <span>{freeRefill ? `${Math.max(0, dailyBloodRefills - character.refill_count)}/${dailyBloodRefills}` : `${petalRefillCost} Petal`}</span></Button>
    {open === 'cups' && <CupGame character={character} busy={busy} act={act} onClose={() => setOpen(null)} />}
    {open === 'toilet' && <ToiletShift character={character} busy={busy} act={act} onClose={() => setOpen(null)} />}
  </>;
}

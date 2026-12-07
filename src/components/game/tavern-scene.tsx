import { useEffect, useState } from 'react';
import { Droplets, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { tavernScene } from '@/lib/tavern-scene-assets';
import { npcRecording } from '@/lib/npc-recordings';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';
import type { Character, GameResponse } from '@/lib/game-rules';
import { CupGame } from './inn-gambler';
import { ToiletShift } from './toilet-guard';
import { WheelDialog } from './wheel-dialog';

type Figure = 'keeper' | 'dealer' | 'doctor';
const voiceKey: Record<Figure, string> = { keeper: 'The Inn', dealer: 'The Coinkeeper', doctor: 'Doctor Mortifex' };
/** Written tavern chatter; each figure mutters one of these now and then. */
export const tavernChatter: Record<Figure, string[]> = {
  keeper: ['Another round, darling? The cellar never runs dry.', 'I have contracts for those who do not fear the dark.', 'Mind the stains. They are older than you.'],
  dealer: ['Rattle, rattle… which cup, which cup?', 'I lost my flesh at this very table.', 'Gold in, gold out. Mostly in.'],
  doctor: ['Spin, spin! Fate is a generous liar.', 'Wood, Stone, Gold… or nothing but regret!', 'The wheel remembers every hand that turned it.'],
};
type Act = (action: 'gamble' | 'watch', payload: Record<string, string | number>) => Promise<void>;

/** The rebuilt Inn: living figures over the painted hall. Each one opens its own business. */
export function TavernScene({ character, busy, act, run, spins, boardOpen, onBoard, onRefill }: { character: Character; busy: boolean; act: Act; run: (action: 'wheel', payload: Record<string, string>) => Promise<GameResponse | undefined>; spins: number | undefined; boardOpen: boolean; onBoard: () => void; onRefill: () => void }) {
  const [open, setOpen] = useState<'cups' | 'wheel' | 'toilet' | null>(null);
  const [bubble, setBubble] = useState<{ who: Figure; text: string } | null>({ who: 'keeper', text: tavernChatter.keeper[0]! });
  const [turn, setTurn] = useState(0);
  const quiet = open !== null || boardOpen;
  useEffect(() => {
    // Ambient chatter is written only; voices play when a figure is pressed or on the ten-minute bell.
    const order: Figure[] = ['dealer', 'doctor', 'keeper'];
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
  const figure = (who: Figure, label: string, art: string, onPress: () => void) => <Button variant="ghost" data-game-object className={`tavern-figure tavern-${who}`} aria-label={label} onClick={() => { greet(who); onPress(); }}>
    <img src={art} alt="" draggable={false} />
    {bubble?.who === who && !quiet && <span className="tavern-bubble" role="status">“{bubble.text}”</span>}
  </Button>;
  return <>
    <div className="tavern-glow" aria-hidden="true"><i className="tavern-fire" /><i className="tavern-mote m1" /><i className="tavern-mote m2" /><i className="tavern-mote m3" /><i className="tavern-mote m4" /></div>
    <Button variant="ghost" data-game-object className="tavern-figure tavern-door" aria-label="Guard the toilet" onClick={() => setOpen('toilet')}><img src={tavernScene.door} alt="" draggable={false} /></Button>
    {figure('dealer', 'Play cups with the Bone Dealer', tavernScene.gambler, () => setOpen('cups'))}
    <Button variant="ghost" data-game-object className="tavern-figure tavern-wheel" aria-label="Spin the Wheel of Fate" onClick={() => { greet('doctor'); setOpen('wheel'); }}><img src={tavernScene.wheel} alt="" draggable={false} /></Button>
    {figure('doctor', 'Speak to Doctor Mortifex', tavernScene.doctor, () => setOpen('wheel'))}
    {figure('keeper', 'Ask the Innkeeper for missions', tavernScene.keeper, () => { setOpen(null); onBoard(); })}
    <Button variant="outline" className="blood-refill tavern-refill" aria-label="Refill 50 Blood" title="Two free refills reset daily at midnight UTC" disabled={busy || character.blood_energy > 50 || character.refill_count >= 2} onClick={onRefill}><Plus /><Droplets />50 Blood <span>{Math.max(0, 2 - character.refill_count)}/2</span></Button>
    {open === 'cups' && <CupGame character={character} busy={busy} act={act} onClose={() => setOpen(null)} />}
    {open === 'toilet' && <ToiletShift character={character} busy={busy} act={act} onClose={() => setOpen(null)} />}
    {open === 'wheel' && <WheelDialog character={character} spins={spins} run={run} onClose={() => setOpen(null)} />}
  </>;
}

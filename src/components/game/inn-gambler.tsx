import { useState } from 'react';
import { Dices, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { gambleMinStake, gambleMaxStake } from '@/lib/inn-rules';
import type { Character } from '@/lib/game-rules';
import { Currency } from './currency';
import { tavernScene } from '@/lib/tavern-scene-assets';

/** The Bone Dealer's three cups: pick one, stake Gold, and the game decides the 30% win. */
export function CupGame({ character, busy, act, onClose }: { character: Character; busy: boolean; act: (action: 'gamble', payload: Record<string, string | number>) => Promise<void>; onClose: () => void }) {
  const [stake, setStake] = useState(10);
  const [guess, setGuess] = useState(1);
  const [request, setRequest] = useState<string | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const invalid = !Number.isInteger(stake) || stake < gambleMinStake || stake > gambleMaxStake || stake > character.gold;
  const bet = async () => {
    const id = request ?? crypto.randomUUID();
    setRequest(id); setShuffling(true);
    try { await Promise.all([act('gamble', { stake, guess, request: id }), new Promise(done => setTimeout(done, 900))]); onClose(); }
    finally { setRequest(null); setShuffling(false); }
  };
  return <section className="gamble-dialog tavern-dialog" role="dialog" aria-label="The Bone Dealer">
    <header><h2>The Bone Dealer</h2><Button variant="ghost" size="icon" aria-label="Close gambling table" onClick={onClose}><X /></Button></header>
    <p>“Three cups. One coin. Which hides it, mortal?”</p>
    <div className="gamble-terms"><span>30% win chance</span><span>Win: 2× your stake returned</span></div>
    <div className={`guess-cups ${shuffling ? 'is-shuffling' : ''}`}>{[1, 2, 3].map(cup => <Button variant="outline" key={cup} className={`bone-cup cup-${cup}`} aria-label={`Guess cup ${cup}`} aria-pressed={guess === cup} disabled={shuffling} onClick={() => { setGuess(cup); setRequest(null); }}><img src={tavernScene.cup} alt="" draggable={false} /><span>{cup}</span></Button>)}</div>
    <label htmlFor="gamble-stake">Gold stake</label>
    <input id="gamble-stake" type="number" min={gambleMinStake} max={Math.min(gambleMaxStake, character.gold)} step={1} value={stake} onChange={e => { setStake(Number(e.target.value)); setRequest(null); }} />
    <div className="stake-presets">{[10, 50, 100, 500].map(amount => <Button variant="ghost" key={amount} disabled={amount > character.gold} onClick={() => { setStake(amount); setRequest(null); }}><Currency amount={amount} /></Button>)}</div>
    <Button className="gothic-button" disabled={busy || shuffling || invalid} onClick={bet}><Dices />{shuffling ? 'The cups dance…' : 'Place bet'}<Currency amount={stake} /></Button>
    <small>Gold only · Losing costs your stake</small>
  </section>;
}

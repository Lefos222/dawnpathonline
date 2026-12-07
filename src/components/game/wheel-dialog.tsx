import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Droplets, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { tavernScene } from '@/lib/tavern-scene-assets';
import { castleArt } from '@/lib/castle-assets';
import { currencyArt } from '@/lib/polished-assets';
import { playGameSound } from '@/lib/game-audio';
import { wheelSegments, wheelCost, wheelSpinsLeft, wheelStopAngle, wheelPrizeName, type WheelPrize, type WheelSpin } from '@/lib/wheel-rules';
import type { Character, GameResponse } from '@/lib/game-rules';

const SPIN_MS = 4200;
function PrizeIcon({ prize }: { prize: WheelPrize }) {
  if (prize === 'xp') return <Sparkles aria-label="Experience" />;
  if (prize === 'blood') return <Droplets aria-label="Blood" />;
  const src = prize === 'gold' ? currencyArt.gold : prize === 'petals' ? currencyArt.petals : prize === 'wood' ? castleArt.wood : castleArt.stone;
  return <img src={src} alt={wheelPrizeName[prize]} />;
}

/** Doctor Mortifex's wheel. The game picks the prize; the wheel only turns to show it. */
export function WheelDialog({ character, spins, run, onClose }: { character: Character; spins: number | undefined; run: (action: 'wheel', payload: Record<string, string>) => Promise<GameResponse | undefined>; onClose: () => void }) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [prize, setPrize] = useState<WheelSpin | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const known = spins !== undefined;
  const cost = wheelCost(spins ?? 0);
  const left = wheelSpinsLeft(spins ?? 0);
  const spin = async () => {
    if (spinning) return;
    setSpinning(true); setPrize(null);
    const response = await run('wheel', { request: crypto.randomUUID() });
    const won = response?.result?.spin;
    if (!won) { setSpinning(false); return; }
    setAngle(current => Math.ceil(current / 360) * 360 + wheelStopAngle(won.segment));
    timer.current = setTimeout(() => { setPrize(won); setSpinning(false); playGameSound(won.prize === 'petals' && won.amount >= 25 ? 'levelup' : 'reward'); }, SPIN_MS);
  };
  return <section className="wheel-dialog tavern-dialog" role="dialog" aria-label="Wheel of Fate">
    <header><h2>The Wheel of Fate</h2><Button variant="ghost" size="icon" aria-label="Close the Wheel of Fate" disabled={spinning} onClick={onClose}><X /></Button></header>
    <div className="wheel-layout">
      <div className="wheel-stage">
        <img className="wheel-pointer" src={tavernScene.pointer} alt="" />
        <div className={`wheel-disc ${spinning ? 'is-spinning' : ''}`} style={{ transform: `rotate(${angle}deg)` }}>
          <img className="wheel-face" src={tavernScene.wheel} alt="Wheel of Fate" />
          {wheelSegments.map((segment, i) => <span className="wheel-prize" key={i} style={{ transform: `translate(-50%,-50%) rotate(${i * 45 + 22.5}deg) translateY(-29cqw)` }}><PrizeIcon prize={segment.prize} /><b>{segment.amount(character.level).toLocaleString()}</b></span>)}
        </div>
      </div>
      <div className="wheel-side">
        <p className="wheel-quote">“{prize ? 'Fate has spoken. Dare you ask her again?' : 'One spin a night is my gift. The rest… cost a few petals.'}”</p>
        <div className="wheel-result" role="status">{prize ? <><span>You won</span><strong><PrizeIcon prize={prize.prize} />{prize.amount.toLocaleString()} {wheelPrizeName[prize.prize]}</strong></> : <span>{spinning ? 'The wheel turns…' : 'Eight fates. One is yours.'}</span>}</div>
        <Button className="gothic-button wheel-spin" disabled={spinning || !known || left === 0 || character.bloodstones < cost} onClick={spin}><RotateCw />{left === 0 ? 'The wheel rests until tomorrow' : cost === 0 ? 'Free spin' : <>Spin again <Currency kind="petals" amount={cost} /></>}</Button>
        <small>{known ? `${left} of 10 spins left today · first spin each day is free` : 'Reading the wheel…'}</small>
      </div>
    </div>
  </section>;
}

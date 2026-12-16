import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openingArt } from '@/lib/opening-art';

type Beat = { scene: 'forest' | 'sanctuary'; hooded: boolean; text: (name: string) => string };

/** The story every new hero walks through once, right after creation. It holds no game state. */
const beats: Beat[] = [
  { scene: 'forest', hooded: false, text: () => 'You wake among black trees. No road, no moon, no memory of how you came here.' },
  { scene: 'forest', hooded: false, text: () => 'Something breathes between the trunks. It has been following you for a while.' },
  { scene: 'forest', hooded: true, text: name => `“Stand still, ${name}. It is dangerous to wander out here like this.”` },
  { scene: 'forest', hooded: true, text: () => '“These woods have already tasted you. Another hour and there would be nothing left to save.”' },
  { scene: 'sanctuary', hooded: true, text: () => '“Come. I know a place the night cannot follow — the Sanctuary. Stay close to my lantern.”' },
  { scene: 'sanctuary', hooded: true, text: () => '“Rest by the Innkeeper’s fire, take his contracts and grow strong. And remember: every Saturday and Sunday the Blood Moon doubles your Gold and Experience.”' },
];

export function HeroOpening({ name, onDone }: { name: string; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const beat = beats[step];
  if (!beat) return null;
  const last = step === beats.length - 1;
  return <div className="hero-opening" role="dialog" aria-modal="true" aria-label="The Hooded One finds you">
    <img className={`opening-art${beat.scene === 'forest' ? ' shown' : ''}`} src={openingArt.forest} alt="" draggable={false} />
    <img className={`opening-art${beat.scene === 'sanctuary' ? ' shown' : ''}`} src={openingArt.sanctuary} alt="" draggable={false} />
    <div className="opening-shade" aria-hidden="true" />
    <Button variant="ghost" className="opening-skip" onClick={onDone}>Skip</Button>
    <div className={`opening-box${beat.hooded ? ' spoken' : ''}`} key={step}>
      {beat.hooded && <img className="opening-face" src={openingArt.hooded} alt="" draggable={false} />}
      <div className="opening-words">
        {beat.hooded && <span>The Hooded One</span>}
        <p>{beat.text(name)}</p>
      </div>
      <Button className="gothic-button opening-next" onClick={() => (last ? onDone() : setStep(step + 1))}>{last ? 'Enter the Sanctuary' : 'Continue'}<ChevronRight /></Button>
    </div>
    <div className="opening-dots" aria-hidden="true">{beats.map((_, i) => <i key={i} className={i <= step ? 'lit' : ''} />)}</div>
  </div>;
}

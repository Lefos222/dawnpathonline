import { Check, Plus, Rabbit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { gearImages } from '@/lib/game-assets';
import { steeds, type Character, type GameResponse } from '@/lib/game-rules';
import { Currency } from './currency';

type StableRun = (action: 'mount', payload?: Record<string, string | number | boolean>) => Promise<GameResponse | undefined>;

/** The Stable rents steeds that shorten mission time; the game checks the price and the rental. */
export function StablePanel({ character, busy, run }: { character: Character | null; busy: boolean; run: StableRun }) {
  if (!character) return null;
  return <section className="content-section stable-screen">
    <div className="section-header"><div><Rabbit /><h2>The Midnight Stable</h2></div><span className="section-count">14-day rentals</span></div>
    {character.mount && <div className="mount-active"><Check />{character.mount.name}<span>Active until {new Date(character.mount.expires).toLocaleDateString()}</span></div>}
    <div className="shop-grid">{steeds.map(mount => <article className="shop-item" key={mount.name}>
      <img className="equipment-image" loading="lazy" src={gearImages[mount.art]} alt={mount.name} />
      <h3>{mount.name}</h3><p>{mount.speed}% shorter mission time</p>
      <div className="shop-price">{mount.gold > 0 && <span><Currency amount={mount.gold} /></span>}{mount.stones > 0 && <span><Currency kind="petals" amount={mount.stones} /></span>}</div>
      <Button className="gothic-button" disabled={busy} onClick={() => void run('mount', { mount: mount.name })}>Rent mount<Plus /></Button>
    </article>)}</div>
  </section>;
}

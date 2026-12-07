import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { currencyArt } from '@/lib/polished-assets';
import { heartPacks, heartPackBonus, hoodedWares, hoodedAmount, hoodedPackName, type HoodedWare } from '@/lib/hooded-rules';
import type { Character } from '@/lib/game-rules';

/** The Hooded One's stall: a price list only. Nothing here can be bought until payments are verified, so it has no buy controls. */
export function HoodedPanel({ character }: { character: Character | null }) {
  const [ware, setWare] = useState<HoodedWare>('hearts');
  const shown = hoodedWares.find(w => w.ware === ware) ?? hoodedWares[0]!;
  const level = character?.level ?? 1;
  const owned = ware === 'hearts' ? character?.hearts ?? 0 : ware === 'petals' ? character?.bloodstones ?? 0 : character?.gold ?? 0;
  return <section className={`hooded-screen hooded-${ware}`} aria-label="The Hooded One’s prices">
    <header><div><h2>{shown.title}</h2><p>{shown.blurb}</p></div>{character && <Currency kind={ware} amount={owned} />}</header>
    <div className="collection-tabs hooded-tabs" role="tablist" aria-label="Wares">{hoodedWares.map(w => <Button key={w.ware} variant="ghost" role="tab" aria-selected={ware === w.ware} onClick={() => setWare(w.ware)}><img src={currencyArt[w.ware]} alt="" draggable={false} />{w.label}</Button>)}</div>
    <ul className="hooded-packs">{heartPacks.map((pack, i) => { const bonus = heartPackBonus(pack); return <li key={pack.euros} className={i === heartPacks.length - 1 ? 'is-hoard' : ''}>
      <img src={currencyArt[ware]} alt="" draggable={false} />
      <strong>{hoodedAmount(ware, pack, level).toLocaleString()}</strong>
      <span>{hoodedPackName(ware, i)}</span>
      <b>{pack.euros} €</b>
      {bonus > 0 && <em>+{bonus}% more</em>}
    </li>; })}</ul>
    <p className="hooded-note" role="note">The Hooded One is only showing his prices tonight. His stall is not open for trade yet.</p>
  </section>;
}

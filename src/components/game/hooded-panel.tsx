import { Currency } from './currency';
import { currencyArt } from '@/lib/polished-assets';
import { heartPacks, heartPackBonus } from '@/lib/hooded-rules';
import type { Character } from '@/lib/game-rules';

/** The Hooded One's stall: a price list only. Nothing here can be bought until payments are verified, so it has no buy controls. */
export function HoodedPanel({ character }: { character: Character | null }) {
  return <section className="hooded-screen" aria-label="The Hooded One’s prices">
    <header><div><h2>Hearts for the desperate</h2><p>Hearts let you finish a quest without waiting.</p></div>{character && <Currency kind="hearts" amount={character.hearts ?? 0} />}</header>
    <ul className="hooded-packs">{heartPacks.map((pack, i) => { const bonus = heartPackBonus(pack); return <li key={pack.euros} className={i === heartPacks.length - 1 ? 'is-hoard' : ''}>
      <img src={currencyArt.hearts} alt="" draggable={false} />
      <strong>{pack.hearts.toLocaleString()}</strong>
      <span>{pack.name}</span>
      <b>{pack.euros} €</b>
      {bonus > 0 && <em>+{bonus}% more</em>}
    </li>; })}</ul>
    <p className="hooded-note" role="note">The Hooded One is only showing his prices tonight. His stall is not open for trade yet.</p>
  </section>;
}

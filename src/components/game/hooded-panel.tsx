import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { currencyArt } from '@/lib/polished-assets';
import { Crown } from 'lucide-react';
import { heartPacks, heartPackBonus, hoodedWares, hoodedAmount, hoodedPackName, vipPacks, vipPetals, type HoodedWare } from '@/lib/hooded-rules';
import { normalizeGiftCode } from '@/lib/redeem-rules';
import { InstagramFollow } from './instagram-follow';
import type { Character, GameResponse } from '@/lib/game-rules';

/** The Hooded One's stall: a price list only, plus the gift codes he honours. Nothing here can be bought until payments are verified, so it has no buy controls. */
export function HoodedPanel({ character, busy, redeem }: { character: Character | null; busy: boolean; redeem: (code: string) => Promise<GameResponse | undefined> }) {
  const [ware, setWare] = useState<HoodedWare>('hearts');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [vip, setVip] = useState(false);
  const giftLine = (paid: { gold: number; petals: number; hearts: number }) => { const parts = [paid.gold ? `${paid.gold.toLocaleString()} Gold` : '', paid.petals ? `${paid.petals} Red Petals` : '', paid.hearts ? `${paid.hearts} Hearts` : ''].filter(Boolean); return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] ?? 'nothing'; };
  const shown = hoodedWares.find(w => w.ware === ware) ?? hoodedWares[0]!;
  const level = character?.level ?? 1;
  const owned = ware === 'hearts' ? character?.hearts ?? 0 : ware === 'petals' ? character?.bloodstones ?? 0 : character?.gold ?? 0;
  /** The database alone knows every active code, pays the gift and refuses repeat claims. */
  async function claim(event: FormEvent) {
    event.preventDefault();
    const normalized = normalizeGiftCode(code);
    setNote('');
    if (!normalized) return;
    const response = await redeem(normalized);
    const paid = response?.result?.gift;
    if (paid) { setCode(''); setNote(`The Hooded One pays ${giftLine(paid)}.`); }
    else { setNote('The Hooded One refused that code. Check the spelling or whether this hero already claimed it.'); }
  }
  return <section className={`hooded-screen hooded-${vip ? 'vip-tab' : ware}`} aria-label="The Hooded One’s prices">
    <header><div><h2>{vip ? 'The Hooded One’s favour' : shown.title}</h2><p>{vip ? 'VIP packs last a set number of days and bring daily comforts.' : shown.blurb}</p></div>{character && !vip && <Currency kind={ware} amount={owned} />}</header>
    <div className="collection-tabs hooded-tabs" role="tablist" aria-label="Wares">{hoodedWares.map(w => <Button key={w.ware} variant="ghost" role="tab" aria-selected={!vip && ware === w.ware} onClick={() => { setVip(false); setWare(w.ware); }}><img src={currencyArt[w.ware]} alt="" draggable={false} />{w.label}</Button>)}<Button variant="ghost" role="tab" aria-selected={vip} onClick={() => setVip(true)}><Crown aria-hidden />VIP</Button></div>
    {vip ? <ul className="hooded-vip">{vipPacks.map(pack => <li key={pack.name}>
      <h3><Crown aria-hidden />{pack.name}</h3>
      <p className="hooded-vip-term">{pack.days} days</p>
      <ul>{pack.perks.map(perk => <li key={perk}>{perk}</li>)}</ul>
      {vipPetals(pack) > 0 && <em>{vipPetals(pack).toLocaleString()} Red Petals in all</em>}
      <b>{pack.euros.toFixed(2)} €</b>
    </li>)}</ul> : <ul className="hooded-packs">{heartPacks.map((pack, i) => { const bonus = heartPackBonus(pack); return <li key={pack.euros} className={i === heartPacks.length - 1 ? 'is-hoard' : ''}>
      <img src={currencyArt[ware]} alt="" draggable={false} />
      <strong>{hoodedAmount(ware, pack, level).toLocaleString()}</strong>
      <span>{hoodedPackName(ware, i)}</span>
      <b>{pack.euros} €</b>
      {bonus > 0 && <em>+{bonus}% more</em>}
    </li>; })}</ul>}
    <footer className="hooded-footer">
      {character && <InstagramFollow characterId={character.id} />}
      {character && <form className="hooded-redeem" onSubmit={claim}>
        <input aria-label="Gift code" value={code} onChange={e => setCode(normalizeGiftCode(e.target.value))} placeholder="Enter a gift code" maxLength={24} autoComplete="off" spellCheck={false} />
        <Button className="gothic-button" type="submit" disabled={busy || !code}>{busy ? 'Redeeming…' : 'Redeem'}</Button>
      </form>}
      {note && <p className="hooded-redeem-note" role="status">{note}</p>}
      <p className="hooded-note" role="note">“Try DAWNPATHGIFT, for example… it might work.” Each of your heroes can claim every gift code once. The Hooded One is only showing his prices tonight; his stall is not open for trade yet.</p>
    </footer>
  </section>;
}

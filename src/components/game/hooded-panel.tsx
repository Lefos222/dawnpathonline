import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { currencyArt } from '@/lib/polished-assets';
import { heartPacks, heartPackBonus, hoodedWares, hoodedAmount, hoodedPackName, type HoodedWare } from '@/lib/hooded-rules';
import { normalizeGiftCode, instagramReward } from '@/lib/redeem-rules';
import type { Character, GameResponse } from '@/lib/game-rules';

/** The Hooded One's stall: a price list only, plus the gift codes he honours. Nothing here can be bought until payments are verified, so it has no buy controls. */
export function HoodedPanel({ character, busy, redeem }: { character: Character | null; busy: boolean; redeem: (code: string) => Promise<GameResponse | undefined> }) {
  const [ware, setWare] = useState<HoodedWare>('hearts');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [visited, setVisited] = useState(false);
  const giftLine = (paid: { gold: number; petals: number; hearts: number }) => { const parts = [paid.gold ? `${paid.gold.toLocaleString()} Gold` : '', paid.petals ? `${paid.petals} Red Petals` : '', paid.hearts ? `${paid.hearts} Hearts` : ''].filter(Boolean); return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] ?? 'nothing'; };
  /** Instagram cannot tell the game who follows, so the reward is paid on trust after the page is opened — once per account. */
  async function claimFollow() {
    setNote('');
    const response = await redeem(instagramReward.code);
    const paid = response?.result?.gift;
    setNote(paid ? `Thank you for following. The Hooded One pays ${giftLine(paid)}.` : 'This account has already claimed the Instagram reward.');
  }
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
    else { setNote('The Hooded One refused that code. Check the spelling or whether this account already claimed it.'); }
  }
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
    <footer className="hooded-footer">
      {character && <div className="hooded-follow"><p><strong>Follow DawnPath on Instagram</strong><span>{instagramReward.gold.toLocaleString()} Gold, once per account</span></p><a className="hooded-follow-link" href={instagramReward.url} target="_blank" rel="noopener noreferrer" onClick={() => setVisited(true)}>Open Instagram</a><Button className="gothic-button" type="button" disabled={busy || !visited} title={visited ? undefined : 'Open our Instagram page first'} onClick={() => void claimFollow()}>Claim</Button></div>}
      {character && <form className="hooded-redeem" onSubmit={claim}>
        <input aria-label="Gift code" value={code} onChange={e => setCode(normalizeGiftCode(e.target.value))} placeholder="Enter a gift code" maxLength={24} autoComplete="off" spellCheck={false} />
        <Button className="gothic-button" type="submit" disabled={busy || !code}>{busy ? 'Redeeming…' : 'Redeem'}</Button>
      </form>}
      {note && <p className="hooded-redeem-note" role="status">{note}</p>}
      <p className="hooded-note" role="note">Each gift code can be claimed once per account. The Hooded One is only showing his prices tonight; his stall is not open for trade yet.</p>
    </footer>
  </section>;
}

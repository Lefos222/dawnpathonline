import { useState } from 'react';
import { X, Pickaxe, Flame, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { arcaneArt, gemArt } from '@/lib/arcane-assets';
import { equipmentSlots, type Character, type GameResponse } from '@/lib/game-rules';
import { darkFavor, favorPetals, gemAttribute, gemBonus, gemDefinitions, gemDigCost, gemDigsToday, gemFreeDigs, gemFuseCount, gemFuseGold, gemKinds, gemMaxDigs, gemMineLevel, gemPouch, gemPrice, gemUnlockLevel, isGemKind, riteBlood, riteDone, riteGold, riteKinds, riteNextStreak, riteXp, ritesToFavor, type GemKind, type RiteKind } from '@/lib/gem-rules';

export type ArcaneAction = 'gemdig' | 'gembuy' | 'gemfuse' | 'gemsocket' | 'gemunsocket' | 'rite';
type ArcaneRun = (action: ArcaneAction, payload?: Record<string, string | number>) => Promise<GameResponse | undefined>;
type PanelProps = { character: Character; busy: boolean; now: number; run: ArcaneRun; onClose: () => void };
const gemLabel = (kind: GemKind, level: number) => `${gemDefinitions[kind].name} · level ${level}`;
const gemGift = (kind: GemKind, level: number) => `+${gemBonus(level)} ${gemAttribute(kind)}`;

/** The Gemwright (hero level 50): mine, buy and fuse gems, and set them into the ten sockets. The game decides every find, price and bonus. */
export function GemwrightPanel({ character, busy, now, run, onClose }: PanelProps) {
  const [tab, setTab] = useState<'mine' | 'forge' | 'sockets'>('mine');
  const [found, setFound] = useState<{ id: number; kind: GemKind; level: number; did: string } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const locked = character.level < gemUnlockLevel;
  const digs = gemDigsToday(character, now);
  const digPetals = gemDigCost(digs);
  const held = gemPouch(character.gems);
  const sockets = character.gem_sockets ?? {};
  const mineLevel = gemMineLevel(character.level);
  const price = gemPrice(character.level);
  const pick = held.find(gem => gem.key === chosen);
  const act = async (action: ArcaneAction, payload: Record<string, string | number> = {}) => {
    const answer = (await run(action, payload))?.result?.arcane;
    if (answer && isGemKind(answer.kind) && answer.level) setFound({ id: Date.now(), kind: answer.kind, level: answer.level, did: answer.did });
  };
  return <section className="castle-inspector arcane-panel" role="dialog" aria-label="The Gemwright">
    <header><img src={arcaneArt.gemwright} alt="" /><div><h2>The Gemwright</h2><span>{locked ? `Opens at level ${gemUnlockLevel}` : `The mine yields level ${mineLevel} gems`}</span></div><Button variant="ghost" size="icon" aria-label="Close the Gemwright" onClick={onClose}><X /></Button></header>
    {locked ? <>
      <p>“Come back when the dark has tempered you, fledgling. My mine eats the weak.”</p>
      <div className="castle-timer"><Lock />Level {character.level} of {gemUnlockLevel}: the Gemwright opens his mine at level {gemUnlockLevel}.</div>
    </> : <>
      <div className="arcane-tabs" role="tablist" aria-label="Gemwright">
        {([['mine', 'Mine'], ['forge', 'Forge'], ['sockets', 'Sockets']] as const).map(([key, label]) => <Button variant="ghost" key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</Button>)}
      </div>
      {found && tab !== 'sockets' && <div className="arcane-find" key={found.id} role="status"><img src={gemArt[found.kind]} alt="" /><span>{found.did === 'fuse' ? 'Fused' : found.did === 'buy' ? 'Bought' : 'Unearthed'}: {gemLabel(found.kind, found.level)}<small>{gemGift(found.kind, found.level)} when set in a socket</small></span></div>}
      {tab === 'mine' && <>
        <p>Swing the pick in the vein beneath the Keep. {gemFreeDigs} digs a day are free; the mine grows richer as you level, without end.</p>
        <Button className="gothic-button" disabled={busy || digs >= gemMaxDigs || character.bloodstones < digPetals} onClick={() => void act('gemdig')}><Pickaxe />{digs >= gemMaxDigs ? 'The vein is spent until tomorrow' : digPetals ? <>Dig deeper <Currency kind="petals" amount={digPetals} /></> : `Dig (${gemFreeDigs - digs} free left today)`}</Button>
        <small className="arcane-note">Digs today: {digs} of {gemMaxDigs}</small>
        <h3>Buy a gem</h3>
        <div className="arcane-list">{gemKinds.map(kind => <div className="arcane-row" key={kind}>
          <img src={gemArt[kind]} alt="" />
          <span>{gemLabel(kind, mineLevel)}<small>{gemGift(kind, mineLevel)}</small></span>
          <Button variant="outline" aria-label={`Buy a ${gemDefinitions[kind].name}`} disabled={busy || character.gold < price} onClick={() => void act('gembuy', { kind })}><Currency amount={price} /></Button>
        </div>)}</div>
      </>}
      {tab === 'forge' && <>
        <p>Three gems of the same kind and level melt into one of the next level. No gem is ever the last.</p>
        {held.length ? <div className="arcane-list">{held.map(gem => { const gold = gemFuseGold(character.level, gem.level); return <div className="arcane-row" key={gem.key}>
          <img src={gemArt[gem.kind]} alt="" />
          <span>{gemLabel(gem.kind, gem.level)} × {gem.count}<small>{gemGift(gem.kind, gem.level)}</small></span>
          <Button variant="outline" aria-label={`Fuse three ${gemLabel(gem.kind, gem.level)}`} disabled={busy || gem.count < gemFuseCount || character.gold < gold} onClick={() => void act('gemfuse', { kind: gem.kind, level: gem.level })}>{gem.count < gemFuseCount ? `Needs ${gemFuseCount}` : <>Fuse <Currency amount={gold} /></>}</Button>
        </div>; })}</div> : <div className="castle-timer">Your pouch is empty. Dig or buy a gem first.</div>}
      </>}
      {tab === 'sockets' && <>
        <p>Each of your ten equipment places has one socket. The gem stays there when you change gear.</p>
        {held.length ? <div className="arcane-chips" role="group" aria-label="Gems in your pouch">{held.map(gem => <Button variant="ghost" key={gem.key} aria-pressed={chosen === gem.key} aria-label={`${gemLabel(gem.kind, gem.level)}, ${gem.count} held`} onClick={() => setChosen(chosen === gem.key ? null : gem.key)}><img src={gemArt[gem.kind]} alt="" />Lv {gem.level} × {gem.count}</Button>)}</div> : <small className="arcane-note">No loose gems in your pouch.</small>}
        <small className="arcane-note">{pick ? `Chosen: ${gemLabel(pick.kind, pick.level)} (${gemGift(pick.kind, pick.level)}). Press a socket to set it.` : 'Choose a gem above, then press a socket.'}</small>
        <div className="arcane-list">{equipmentSlots.map(slot => { const set = sockets[slot]; const kind = set && isGemKind(set.kind) ? set.kind : null; return <div className="arcane-row" key={slot}>
          {kind && set ? <img src={gemArt[kind]} alt="" /> : <i className="arcane-empty" aria-hidden="true" />}
          <span>{slot}<small>{kind && set ? `${gemLabel(kind, set.level)} · ${gemGift(kind, set.level)}` : 'Empty socket'}</small></span>
          {pick ? <Button variant="outline" aria-label={`Set the chosen gem in ${slot}`} disabled={busy} onClick={() => { const left = pick.count; void act('gemsocket', { slot, kind: pick.kind, level: pick.level }); if (left <= 1) setChosen(null); }}>Set</Button>
            : <Button variant="outline" aria-label={`Take the gem out of ${slot}`} disabled={busy || !kind} onClick={() => void act('gemunsocket', { slot })}>Remove</Button>}
        </div>; })}</div>
      </>}
    </>}
  </section>;
}

const riteText: Record<RiteKind, { name: string; blurb: string }> = {
  greed: { name: 'Rite of Greed', blurb: 'Burn a coin, receive a purse.' },
  lore: { name: 'Rite of Lore', blurb: 'Whispers from beyond the veil.' },
  vigor: { name: 'Rite of Vigor', blurb: 'The altar returns Blood to your veins.' },
};

/** The Dark Altar: one rite a day, growing with the streak; the game pays and counts it. */
export function AltarPanel({ character, busy, now, run, onClose }: PanelProps) {
  const [told, setTold] = useState('');
  const done = riteDone(character, now);
  const total = character.rite_total ?? 0;
  const next = riteNextStreak(character, now);
  const streak = done ? character.rite_streak ?? 0 : next - 1;
  const perform = async (rite: RiteKind) => {
    const answer = (await run('rite', { rite }))?.result?.arcane;
    if (!answer) return;
    const gift = rite === 'greed' ? `${(answer.amount ?? 0).toLocaleString()} Gold` : rite === 'lore' ? `${(answer.amount ?? 0).toLocaleString()} Experience` : `${answer.amount ?? riteBlood} Blood`;
    setTold(`The altar grants ${gift}.${answer.favor ? ` Dark Favor rises: +1 to every attribute and ${favorPetals} Petals.` : ''}`);
  };
  return <section className="castle-inspector arcane-panel" role="dialog" aria-label="The Dark Altar">
    <header><img src={arcaneArt.altar} alt="" /><div><h2>The Dark Altar</h2><span>Streak {streak} {streak === 1 ? 'day' : 'days'} · Dark Favor {darkFavor(total)}</span></div><Button variant="ghost" size="icon" aria-label="Close the Dark Altar" onClick={onClose}><X /></Button></header>
    <p>One rite each day. Return daily and the gift grows by 5% a day, up to thirty days; miss a day and the streak begins again.</p>
    {told && <div className="arcane-find" role="status"><Flame /><span>{told}</span></div>}
    <div className="arcane-list">{riteKinds.map(rite => <Button variant="outline" className="arcane-rite" key={rite} disabled={busy || done} onClick={() => void perform(rite)}>
      <span>{riteText[rite].name}<small>{riteText[rite].blurb}</small></span>
      <strong>{rite === 'greed' ? <Currency amount={riteGold(character.level, next)} /> : rite === 'lore' ? `${riteXp(character.level, next).toLocaleString()} XP` : `+${riteBlood} Blood`}</strong>
    </Button>)}</div>
    <div className="castle-timer"><Flame />{done ? 'The altar is sated. Return tomorrow to keep your streak.' : 'The altar hungers: choose today’s rite.'}</div>
    <small className="arcane-note">Dark Favor in {ritesToFavor(total)} more {ritesToFavor(total) === 1 ? 'rite' : 'rites'}: +1 to every attribute for good and {favorPetals} Petals. It never stops rising.</small>
  </section>;
}

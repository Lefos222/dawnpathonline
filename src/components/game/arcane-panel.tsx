import { useState } from 'react';
import { Hammer, Pickaxe, Lock, Sparkles, Flame } from 'lucide-react';
import { dawnIcons } from '@/lib/dawn-path-assets';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { arcaneArt, gemArt } from '@/lib/arcane-assets';
import { gearImages } from '@/lib/illustrated-assets';
import { equipmentSlots, itemPower, itemStatLabel, type Character, type GameResponse } from '@/lib/game-rules';
import { enchantGain, enchantGold, forgedStats, gemMeldLevels, rarityTier, reforgeCost, salvageIron, temperCost, gemAttribute, gemBonus, gemDefinitions, gemDigCost, gemDigsToday, gemFreeDigs, gemFuseCount, gemFuseGold, gemKinds, gemMaxDigs, gemMineLevel, gemPouch, gemPrice, gemSockets, gemUnlockLevel, isGemKind, type GemKind } from '@/lib/gem-rules';

export type ArcaneAction = 'gemdig' | 'gembuy' | 'gemfuse' | 'gemsocket' | 'gemunsocket' | 'gemmeld' | 'enchant' | 'smithsalvage' | 'smithreforge' | 'smithtemper';
type ArcaneRun = (action: ArcaneAction, payload?: Record<string, string | number>) => Promise<GameResponse | undefined>;
type Tab = 'mine' | 'forge' | 'sockets' | 'enchant' | 'anvil';
const gemLabel = (kind: GemKind, level: number) => `${gemDefinitions[kind].name} · level ${level}`;
const gemGift = (kind: GemKind, level: number) => `+${gemBonus(level)} ${gemAttribute(kind)}`;

/** The Gemwright's room: enchant the worn weapon at any level; from hero level 50 mine, buy and fuse gems and set them into the sockets. The game decides every find, price and bonus. */
export function GemwrightPanel({ character, busy, now, run }: { character: Character; busy: boolean; now: number; run: ArcaneRun }) {
  const locked = character.level < gemUnlockLevel;
  const [tab, setTab] = useState<Tab>(locked ? 'anvil' : 'mine');
  const [breaking, setBreaking] = useState<string | null>(null);
  const iron = character.iron ?? 0;
  const melds = gemMeldLevels(gemPouch(character.gems));
  const [found, setFound] = useState<{ id: number; kind: GemKind; level: number; did: string } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const digs = gemDigsToday(character, now);
  const digPetals = gemDigCost(digs);
  const held = gemPouch(character.gems);
  const sockets = character.gem_sockets ?? {};
  const mineLevel = gemMineLevel(character.level);
  const price = gemPrice(character.level);
  const pick = held.find(gem => gem.key === chosen);
  const weapon = character.equipment['Main Hand'];
  const act = async (action: ArcaneAction, payload: Record<string, string | number> = {}) => {
    const answer = (await run(action, payload))?.result?.arcane;
    if (answer && isGemKind(answer.kind) && answer.level) setFound({ id: Date.now(), kind: answer.kind, level: answer.level, did: answer.did });
  };
  const tabs: [Tab, string][] = [['mine', 'Mine'], ['forge', 'Fuse'], ['sockets', 'Sockets'], ['enchant', 'Enchant'], ['anvil', 'Anvil']];
  return <section className="castle-inspector arcane-panel gem-room" aria-label="The Gemwright">
    <header><img src={arcaneArt.gemwrightPortrait} alt="" /><div><h2>The Gemwright</h2><span>{locked ? `His mine opens at level ${gemUnlockLevel}` : `The mine yields level ${mineLevel} gems`}</span></div></header>
    <div className="arcane-tabs" role="tablist" aria-label="Gemwright">
      {tabs.map(([key, label]) => <Button variant="ghost" key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</Button>)}
    </div>
    {tab !== 'enchant' && tab !== 'anvil' && locked && <>
      <p>“Come back when the dark has tempered you, fledgling. My mine eats the weak. Your weapon, though… that I will enchant.”</p>
      <div className="castle-timer"><Lock />Level {character.level} of {gemUnlockLevel}: gems and sockets open at level {gemUnlockLevel}.</div>
    </>}
    {found && !locked && (tab === 'mine' || tab === 'forge') && <div className="arcane-find" key={found.id} role="status"><img src={gemArt[found.kind]} alt="" /><span>{found.did === 'fuse' ? 'Fused' : found.did === 'buy' ? 'Bought' : 'Unearthed'}: {gemLabel(found.kind, found.level)}<small>{gemGift(found.kind, found.level)} when set in a socket</small></span></div>}
    {tab === 'mine' && !locked && <>
      <p>Swing the pick in the vein. {gemFreeDigs} digs a day are free; the mine grows richer as you level, without end.</p>
      <Button className="gothic-button" disabled={busy || digs >= gemMaxDigs || character.bloodstones < digPetals} onClick={() => void act('gemdig')}><Pickaxe />{digs >= gemMaxDigs ? 'The vein is spent until tomorrow' : digPetals ? <>Dig deeper <Currency kind="petals" amount={digPetals} /></> : `Dig (${gemFreeDigs - digs} free left today)`}</Button>
      <small className="arcane-note">Digs today: {digs} of {gemMaxDigs}</small>
      <h3>Buy a gem</h3>
      <div className="arcane-list">{gemKinds.map(kind => <div className="arcane-row" key={kind}>
        <img src={gemArt[kind]} alt="" />
        <span>{gemLabel(kind, mineLevel)}<small>{gemGift(kind, mineLevel)}</small></span>
        <Button variant="outline" aria-label={`Buy a ${gemDefinitions[kind].name}`} disabled={busy || character.gold < price} onClick={() => void act('gembuy', { kind })}><Currency amount={price} /></Button>
      </div>)}</div>
    </>}
    {tab === 'forge' && !locked && <>
      <p>Three gems of the same kind and level melt into one of the next level. No gem is ever the last.</p>
      {melds.length > 0 && <div className="arcane-meld"><span>Odd gems? Any three of one level meld into a random gem of the next.</span>{melds.map(level => <Button variant="outline" key={level} disabled={busy || character.gold < gemFuseGold(character.level, level)} onClick={() => void act('gemmeld', { level })}><Flame />Meld level {level} <Currency amount={gemFuseGold(character.level, level)} /></Button>)}</div>}
      {held.length ? <div className="arcane-list">{held.map(gem => { const gold = gemFuseGold(character.level, gem.level); return <div className="arcane-row" key={gem.key}>
        <img src={gemArt[gem.kind]} alt="" />
        <span>{gemLabel(gem.kind, gem.level)} × {gem.count}<small>{gemGift(gem.kind, gem.level)}</small></span>
        <Button variant="outline" aria-label={`Fuse three ${gemLabel(gem.kind, gem.level)}`} disabled={busy || gem.count < gemFuseCount || character.gold < gold} onClick={() => void act('gemfuse', { kind: gem.kind, level: gem.level })}>{gem.count < gemFuseCount ? `Needs ${gemFuseCount}` : <>Fuse <Currency amount={gold} /></>}</Button>
      </div>; })}</div> : <div className="castle-timer">Your pouch is empty. Dig or buy a gem first.</div>}
    </>}
    {tab === 'sockets' && !locked && <>
      <p>Your weapon holds two gems; every other equipment place holds one. A gem stays in its place when you change gear.</p>
      {held.length ? <div className="arcane-chips" role="group" aria-label="Gems in your pouch">{held.map(gem => <Button variant="ghost" key={gem.key} aria-pressed={chosen === gem.key} aria-label={`${gemLabel(gem.kind, gem.level)}, ${gem.count} held`} onClick={() => setChosen(chosen === gem.key ? null : gem.key)}><img src={gemArt[gem.kind]} alt="" />Lv {gem.level} × {gem.count}</Button>)}</div> : <small className="arcane-note">No loose gems in your pouch.</small>}
      <small className="arcane-note">{pick ? `Chosen: ${gemLabel(pick.kind, pick.level)} (${gemGift(pick.kind, pick.level)}). Press a socket to set it.` : 'Choose a gem above, then press a socket.'}</small>
      <div className="arcane-list">{gemSockets.map(({ slot, label }) => { const set = sockets[slot]; const kind = set && isGemKind(set.kind) ? set.kind : null; return <div className="arcane-row" key={slot}>
        {kind && set ? <img src={gemArt[kind]} alt="" /> : <i className="arcane-empty" aria-hidden="true" />}
        <span>{label}<small>{kind && set ? `${gemLabel(kind, set.level)} · ${gemGift(kind, set.level)}` : 'Empty socket'}</small></span>
        {pick ? <Button variant="outline" aria-label={`Set the chosen gem in ${label}`} disabled={busy} onClick={() => { const left = pick.count; void act('gemsocket', { slot, kind: pick.kind, level: pick.level }); if (left <= 1) setChosen(null); }}>Set</Button>
          : <Button variant="outline" aria-label={`Take the gem out of ${label}`} disabled={busy || !kind} onClick={() => void act('gemunsocket', { slot })}>Remove</Button>}
      </div>; })}</div>
    </>}
    {tab === 'enchant' && <>
      <p>Gold and old words make a blade bite deeper. Each enchantment strengthens every attribute on the weapon you are wearing; the finer the weapon, the higher the price. There is no last enchantment.</p>
      {weapon ? <>
        <div className="arcane-row">
          <img src={gearImages[weapon.art ?? '']} alt="" />
          <span>{weapon.name}{weapon.enchant ? ` +${weapon.enchant}` : ''}<small>{itemStatLabel(weapon)}</small><small>Next: +{Object.values(forgedStats(weapon, weapon.level, rarityTier(weapon))).reduce((sum, value) => sum + enchantGain(value), 0)} attribute points in all</small></span>
          <Sparkles aria-hidden="true" />
        </div>
        <Button className="gothic-button" disabled={busy || character.gold < enchantGold(weapon)} onClick={() => void act('enchant')}>Enchant to +{(weapon.enchant ?? 0) + 1} <Currency amount={enchantGold(weapon)} /></Button>
      </> : <div className="castle-timer">Wear a weapon first, then bring it here.</div>}
    </>}
    {tab === 'anvil' && <>
      <div className="arcane-iron"><img src={dawnIcons.iron} alt="" /><span>{iron} Blood Iron<small>Break spare gear to earn more</small></span></div>
      <p>Raise what you wear to your own level, or beat it into a rarer make. Enchantments stay.</p>
      <h3>Worn gear</h3>
      <div className="arcane-list">{equipmentSlots.flatMap(slot => { const item = character.equipment[slot]; if (!item) return []; const tier = rarityTier(item), raise = reforgeCost(character.level, tier), temper = temperCost(character.level, tier), next = { ...item, stats: forgedStats(item, character.level, tier) }; return <div className="arcane-row anvil-row" key={slot}>
        <img src={gearImages[item.art ?? '']} alt="" /><span>{item.name}<small>{item.rarity} · level {item.level} · {itemStatLabel(item)}</small></span>
        <div className="anvil-actions">
          <Button variant="outline" disabled={busy || item.level >= character.level || iron < raise.iron || character.gold < raise.gold} aria-label={`Raise ${item.name} to level ${character.level}`} onClick={() => void act('smithreforge', { slot })}>{item.level >= character.level ? 'At your level' : <>To level {character.level}{itemPower(next) > itemPower(item) ? ` (+${itemPower(next) - itemPower(item)})` : ''}<span className="anvil-cost"><Currency amount={raise.gold} /><img src={dawnIcons.iron} alt="Blood Iron" />{raise.iron}</span></>}</Button>
          <Button variant="outline" disabled={busy || tier >= 3 || iron < temper.iron || character.gold < temper.gold} aria-label={`Raise the rarity of ${item.name}`} onClick={() => void act('smithtemper', { slot })}>{tier >= 3 ? 'Epic' : <>To {['Uncommon', 'Rare', 'Epic'][tier]}<span className="anvil-cost"><Currency amount={temper.gold} /><img src={dawnIcons.iron} alt="Blood Iron" />{temper.iron}</span></>}</Button>
        </div></div>; })}</div>
      {!Object.keys(character.equipment).length && <div className="castle-timer">You are wearing nothing yet.</div>}
      <h3>Spare gear in your backpack</h3>
      {character.inventory.length ? <div className="arcane-list">{character.inventory.map(item => <div className="arcane-row" key={item.id}><img src={gearImages[item.art ?? '']} alt="" /><span>{item.name}<small>{item.rarity} · level {item.level} · {itemStatLabel(item)}</small></span>
        <Button variant="outline" aria-label={`${breaking === item.id ? 'Confirm breaking' : 'Break'} ${item.name}`} disabled={busy} onClick={() => { if (breaking === item.id) { setBreaking(null); void act('smithsalvage', { id: item.id }); } else setBreaking(item.id); }}><Hammer />{breaking === item.id ? 'Sure?' : <>+{salvageIron(rarityTier(item))}</>}</Button></div>)}</div> : <div className="castle-timer">Your backpack is empty.</div>}
    </>}
  </section>;
}

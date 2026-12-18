import { yuleActive } from '@/lib/yule-rules';
import { playGameSound } from '@/lib/game-audio';
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { X, Hammer, Minus, Plus, Clock, Sparkles, ArrowRight, LoaderCircle, Wheat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { castleArt, castleBuildingArt, soldierArt } from '@/lib/castle-assets';
import { currencyArt } from '@/lib/polished-assets';
import type { Character, GameResponse } from '@/lib/game-rules';
import { RaidMap } from './raid-map';
import { AltarPanel, GemwrightPanel } from './arcane-panel';
import { arcaneArt, gemArt } from '@/lib/arcane-assets';
import { gemDigsToday, gemFreeDigs, gemUnlockLevel, riteDone } from '@/lib/gem-rules';
import { mapEmblem } from '@/lib/map-exploration';
import batFlight from '@/assets/castle/life/bat-flight.webp.asset.json';
import { castleBuildings, castleDefinitions, castleLevel, castleCost, castleBuildSeconds, castleStorageCap, castleFinishPetals, castlePending, castleBlocker, castleEffect, castleMaxLevel, castleRate, caravanGold, caravanLoad, caravanLoadsReady, caravanXp, isProducer, producerYield, armyOf, armyTotal, armyCapacity, armyAttackPercent, armyPlunderPercent, soldierKinds, soldierDefinitions, soldierGold, soldierResourceCost, traderLoad, traderRate, traderGoldPrice, type CastleBuilding, type CastleState, type CastleGain } from '@/lib/castle-rules';

export type CastleAction = 'raidmap' | 'raidattack' | 'foestate' | 'foefight' | 'castle' | 'castlecollectall' | 'castlecollect' | 'castlebuild' | 'castlefinish' | 'castletribute' | 'castlerecruit' | 'castletrade' | 'gemdig' | 'gembuy' | 'gemfuse' | 'gemsocket' | 'gemunsocket' | 'rite';
export type CastleRun = (action: CastleAction, payload?: Record<string, string | number>) => Promise<GameResponse | undefined>;
const BRICKS = 14;
/** Where each building stands on the yard painted from above: centre and size in percent of the picture. Change picture and places together. */
const yardPlots: Record<CastleBuilding, { x: number; y: number; w: number; h: number }> = {
  academy: { x: 16.7, y: 22, w: 13, h: 34 }, barracks: { x: 33.8, y: 21.5, w: 15, h: 26 }, keep: { x: 50.4, y: 40, w: 22, h: 46 },
  quarters: { x: 65.4, y: 22, w: 15, h: 26 }, vault: { x: 83.3, y: 21.5, w: 13, h: 28 }, lumber: { x: 18, y: 48, w: 18, h: 20 },
  quarry: { x: 80.4, y: 46.7, w: 20, h: 22 }, farm: { x: 16.3, y: 70, w: 18, h: 22 }, store: { x: 35, y: 68, w: 16, h: 22 },
  walls: { x: 50.4, y: 81, w: 16, h: 18 }, trader: { x: 77.5, y: 70.4, w: 20, h: 22 },
};
/** Life on the yard painting, in percent of the picture: torches, chimneys, lantern-bearers on the paths and bats. Looks only. */
const yardFires: [number, number][] = [[40, 56], [57.5, 59.3], [61.2, 55], [36.4, 48.2], [64.2, 48.2], [48.1, 73], [52.5, 73], [76.1, 28.1], [79.8, 31.6], [72.5, 64.5]];
const yardSmoke: [number, number][] = [[62, 8], [70, 12], [62, 8], [70, 12]];
/** from x, from y, to x, to y, seconds for the walk there and back */
const yardWalkers: [number, number, number, number, number][] = [[50.3, 77, 50.3, 63, 26], [41, 51, 25, 35, 34], [60, 53, 74, 66, 30], [33, 62, 46, 68, 38]];
/** start x, start y, end x, end y, size, seconds of flight, delay: the first six burst from the Keep's spire, the rest cross the sky */
const yardBats: [number, number, number, number, number, number, number][] = [
  [50.4, 14, -8, -6, 5, 9, 0], [50.4, 14, 108, 2, 5.5, 10, 0.6], [50.4, 14, 20, -10, 4, 8, 1.3], [50.4, 14, 86, -10, 4.5, 9, 2.1], [50.4, 14, -8, 40, 6, 11, 3], [50.4, 14, 108, 46, 6, 12, 3.8],
  [106, 20, -8, 34, 3.6, 17, -4], [-6, 70, 106, 52, 4.2, 21, -11], [104, 84, -8, 62, 3.2, 19, -2], [-6, 8, 106, 26, 3, 23, -15],
];
const plotStyle = (name: CastleBuilding) => { const p = yardPlots[name]; return { '--x': `${p.x}%`, '--y': `${p.y}%`, '--w': `${p.w}%`, '--h': `${p.h}%` } as CSSProperties; };
export const castleClock = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; };
function YieldIcon({ kind }: { kind: CastleGain['kind'] }) {
  if (kind === 'xp') return <Sparkles aria-label="Experience" />;
  return <img src={kind === 'gold' ? currencyArt.gold : kind === 'wood' ? castleArt.wood : castleArt.stone} alt={kind === 'gold' ? 'Gold' : kind === 'wood' ? 'Wood' : 'Stone'} />;
}

/** The Castle: buildings stand on the painted grounds; the game decides every cost, timer and yield. */
export function CastlePanel({ character, castle, busy, now, run }: { character: Character; castle: CastleState | undefined; busy: boolean; now: number; run: CastleRun }) {
  const [selected, setSelected] = useState<CastleBuilding | null>(null);
  const [float, setFloat] = useState<{ id: number; at: string; gain: CastleGain } | null>(null);
  const [caravan, setCaravan] = useState(false);
  const [loads, setLoads] = useState(1);
  const [mapOpen, setMapOpen] = useState(false);
  const [arcane, setArcane] = useState<'gems' | 'altar' | null>(null);
  const [haul, setHaul] = useState<{ id: number; text: string } | null>(null);
  const settled = useRef('');
  const [raised, setRaised] = useState<{ id: number; at: CastleBuilding; level: number } | null>(null);
  const seenLevels = useRef<CastleState['buildings'] | null>(null);
  // The yard is larger than the screen on phones and wide monitors: it opens centred and is dragged like a map.
  const yard = useRef<HTMLDivElement | null>(null);
  const centreYard = useCallback((el: HTMLDivElement | null) => { yard.current = el; if (el) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; } }, []);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const dragStart = (event: ReactPointerEvent<HTMLDivElement>) => { if (event.pointerType !== 'mouse' || !yard.current) return; drag.current = { x: event.clientX, y: event.clientY, left: yard.current.scrollLeft, top: yard.current.scrollTop, moved: false }; };
  const dragMove = (event: ReactPointerEvent<HTMLDivElement>) => { const d = drag.current; if (!d || !yard.current) return; const dx = event.clientX - d.x, dy = event.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 6) return; d.moved = true; yard.current.scrollLeft = d.left - dx; yard.current.scrollTop = d.top - dy; };
  const dragEnd = () => { const d = drag.current; if (d) setTimeout(() => { if (drag.current === d) drag.current = null; }, 0); };
  const swallowDrag = (event: ReactMouseEvent<HTMLDivElement>) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); } drag.current = null; };
  // Phones: the building bar brings a building into view and opens its card, so small buildings need no precise tap.
  const goTo = (name: CastleBuilding) => { const el = yard.current; const plot = yardPlots[name]; if (el) el.scrollTo({ left: plot.x / 100 * el.scrollWidth - el.clientWidth / 2, top: plot.y / 100 * el.scrollHeight - el.clientHeight / 2, behavior: 'smooth' }); setCaravan(false); setSelected(name); };
  const construction = castle?.construction ?? null;
  const buildLeft = construction ? (Date.parse(construction.ends) - now) / 1000 : 0;
  useEffect(() => {
    // A finished construction is settled by the game the moment its timer runs out.
    if (construction && now > 0 && buildLeft <= 0 && settled.current !== construction.ends) { settled.current = construction.ends; void run('castle'); }
  }, [construction, buildLeft, now, run]);
  // A building that gains a level while the yard is open is celebrated on its plot.
  const levels = castle?.buildings;
  useEffect(() => {
    if (!levels) return;
    const before = seenLevels.current; seenLevels.current = levels;
    if (!before) return;
    const grown = castleBuildings.find(name => (levels[name] ?? 0) > (before[name] ?? 0));
    if (grown) { setRaised({ id: Date.now(), at: grown, level: levels[grown] ?? 0 }); playGameSound('levelup'); }
  }, [levels]);
  useEffect(() => { if (!raised) return; const clear = setTimeout(() => setRaised(null), 2600); return () => clearTimeout(clear); }, [raised]);
  useEffect(() => { if (!haul) return; const clear = setTimeout(() => setHaul(null), 2600); return () => clearTimeout(clear); }, [haul]);
  useEffect(() => { if (!float) return; const clear = setTimeout(() => setFloat(null), 1700); return () => clearTimeout(clear); }, [float]);
  if (!castle) return <div className="castle-loading" role="status"><LoaderCircle className="animate-spin" />Surveying your lands…</div>;

  const cap = castleStorageCap(castleLevel(castle, 'store'));
  const gained = async (at: string, job: Promise<GameResponse | undefined>) => { const gain = (await job)?.result?.gain; if (gain) setFloat({ id: Date.now(), at, gain }); };
  // One press empties every working building; the game applies the same limits as collecting one by one.
  const waiting = castleBuildings.some(name => isProducer(name) && castleLevel(castle, name) > 0 && castlePending(castle, name, character.level, now) >= 1);
  const gatherAll = async () => { const gains = (await run('castlecollectall'))?.result?.gains; if (!gains) return; const text = ([['wood', 'Wood'], ['stone', 'Stone'], ['gold', 'Gold'], ['xp', 'XP']] as const).filter(([kind]) => gains[kind] > 0).map(([kind, label]) => `+${gains[kind].toLocaleString()} ${label}`).join(' · '); if (text) setHaul({ id: Date.now(), text }); };
  const ready = caravanLoadsReady(castle);
  const sending = Math.max(1, Math.min(loads, ready));
  const pick = castle && selected;
  const level = pick ? castleLevel(castle, pick) : 0;
  const building = pick && construction?.building === pick;
  const cost = pick ? castleCost(pick, level + 1) : null;
  const blocker = pick ? castleBlocker(castle, pick, character.gold) : null;
  const army = armyOf(castle);
  const troops = armyTotal(army);
  const capacity = armyCapacity(castle);
  const tradeRate = traderRate(castleLevel(castle, 'trader'));
  const tradePrice = traderGoldPrice(castleLevel(castle, 'trader'), character.level);
  const progress = construction ? Math.max(0, Math.min(1, (now - Date.parse(construction.started)) / Math.max(1, Date.parse(construction.ends) - Date.parse(construction.started)))) : 0;

  return <>
    <div className="castle-scroll" role="region" aria-label="Castle grounds and buildings">
    <div className="castle-scene">
    <div className="castle-stock" aria-label="Castle stock">
      {(['wood', 'stone'] as const).map(kind => <div className="castle-resource" key={kind}>
        <img src={castleArt[kind]} alt="" />
        <span className="castle-amount"><strong className="castle-count" key={castle[kind]}>{castle[kind].toLocaleString()}</strong><small>/ {cap.toLocaleString()} {kind === 'wood' ? 'Wood' : 'Stone'}</small></span>
        {float?.at === kind && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
      </div>)}
      <Button variant="ghost" className="castle-gatherall" disabled={busy || !waiting} onClick={() => void gatherAll()}><Wheat />Gather all</Button>
      {haul && <b className="castle-float castle-haul" key={haul.id}>{haul.text}</b>}
    </div>
    <div className="castle-gates">
      <Button variant="ghost" data-game-object className={`castle-mapgate castle-arcgate ${now > 0 && !riteDone(character, now) ? 'is-ready' : ''}`} aria-label="Open the Dark Altar" onClick={() => { setSelected(null); setCaravan(false); setArcane('altar'); }}><img src={arcaneArt.altar} alt="" /><span>Dark Altar</span><small>{now > 0 && riteDone(character, now) ? 'Sated until tomorrow' : 'Today’s rite awaits'}</small></Button>
      <Button variant="ghost" data-game-object className={`castle-mapgate castle-arcgate ${character.level < gemUnlockLevel ? 'is-locked' : now > 0 && gemDigsToday(character, now) < gemFreeDigs ? 'is-ready' : ''}`} aria-label="Open the Gemwright" onClick={() => { setSelected(null); setCaravan(false); setArcane('gems'); }}><img src={gemArt['ruby']} alt="" /><span>Gemwright</span><small>{character.level < gemUnlockLevel ? `Opens at level ${gemUnlockLevel}` : 'Gems and sockets'}</small></Button>
      <Button variant="ghost" data-game-object className="castle-mapgate" aria-label="Open the world map" onClick={() => { setSelected(null); setCaravan(false); setArcane(null); setMapOpen(true); }}><img src={mapEmblem} alt="" /><span>World Map</span><small>Explore the realm</small></Button>
    </div>
    <div className="castle-aerial" ref={centreYard} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerLeave={dragEnd} onClickCapture={swallowDrag}>
      <div className="castle-yard">
        <img className="castle-yard-art" src={yuleActive(now) ? castleArt.yardSnow : castleArt.yard} alt="" draggable={false} />
        <div className="castle-life" aria-hidden="true" style={{ '--bat': `url(${batFlight.url})` } as CSSProperties}>
          <i className="castle-moonglow" /><i className="castle-keepglow" />
          {yardFires.map(([x, y], i) => <i className="castle-fire" key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-(i * 0.37) % 2}s` }} />)}
          {yardSmoke.map(([x, y], i) => <i className="castle-smoke" key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 2.3}s` }} />)}
          {yardWalkers.map((walk, i) => <i className="castle-walker" key={i} style={{ '--ax': `${walk[0]}%`, '--ay': `${walk[1]}%`, '--bx': `${walk[2]}%`, '--by': `${walk[3]}%`, animationDuration: `${walk[4]}s`, animationDelay: `${-i * 5}s` } as CSSProperties} />)}
          <i className="castle-mist" /><i className="castle-mist is-low" />
          {yardBats.map((bat, i) => <i className="castle-bat" key={i} style={{ '--sx': `${bat[0]}%`, '--sy': `${bat[1]}%`, '--ex': `${bat[2]}%`, '--ey': `${bat[3]}%`, '--flip': bat[2] > bat[0] ? -1 : 1, '--size': `${bat[4]}%`, animationDuration: `.26s, ${bat[5]}s`, animationDelay: `${-i * 0.07}s, ${bat[6]}s` } as CSSProperties} />)}
        </div>
        {castleBuildings.map(name => {
          const built = castleLevel(castle, name);
          const rising = construction?.building === name;
          const pending = isProducer(name) ? castlePending(castle, name, character.level, now) : 0;
          return <div className={`castle-plot castle-${name} ${built ? '' : 'is-ruin'} ${rising ? 'is-rising' : ''} ${selected === name ? 'is-selected' : ''}`} style={plotStyle(name)} key={name}>
            <Button variant="ghost" data-game-object className="castle-building" aria-label={`${castleDefinitions[name].name}, level ${built}`} aria-pressed={selected === name} onClick={() => { setCaravan(false); setSelected(name); }}>
              {rising && <img className="castle-scaffold" src={castleArt.scaffold} alt="" draggable={false} />}
              {rising && <span className="castle-works" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>}
              <span className="castle-tag"><b>{castleDefinitions[name].name}</b>{rising ? <><Hammer />{castleClock(buildLeft)}</> : built ? <>Lv {built}</> : <><Hammer />Build</>}</span>
            </Button>
            {isProducer(name) && pending >= Math.max(1, Math.floor(castleRate(name, built, character.level) / 6)) && <Button variant="ghost" className="castle-bubble" aria-label={`Collect from ${castleDefinitions[name].name}`} disabled={busy} onClick={() => void gained(name, run('castlecollect', { building: name }))}><YieldIcon kind={producerYield[name]} />{pending.toLocaleString()}</Button>}
            {float?.at === name && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
            {raised?.at === name && <span className="castle-raised" key={raised.id} aria-hidden="true"><i /><i /><b>Level {raised.level}</b></span>}
          </div>;
        })}
        <Button variant="ghost" data-game-object className={`castle-caravan ${ready ? 'is-ready' : ''}`} aria-label="Open the caravan" aria-pressed={caravan} onClick={() => { setSelected(null); setCaravan(!caravan); }}>
          <img src={castleArt.caravan} alt="" draggable={false} />
          <span className="castle-tag">Caravan{ready ? ` · ${ready}` : ''}</span>
      {float?.at === 'caravan' && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
        </Button>
      </div>
    </div>
    </div>
    <nav className="castle-quickbar" aria-label="Castle buildings">
      {castleBuildings.map(name => { const built = castleLevel(castle, name); return <Button variant="ghost" key={name} className={selected === name ? 'is-selected' : ''} aria-label={`Go to ${castleDefinitions[name].name}`} aria-pressed={selected === name} onClick={() => goTo(name)}><img src={castleBuildingArt[name]} alt="" /><span>{castleDefinitions[name].name}</span><small>{built ? `Lv ${built}` : 'Build'}</small></Button>; })}
    </nav>
    </div>
    {mapOpen && <RaidMap character={character} castle={castle} busy={busy} now={now} run={run} onClose={() => setMapOpen(false)} />}
    {arcane === 'gems' && !pick && !caravan && <GemwrightPanel character={character} busy={busy} now={now} run={run} onClose={() => setArcane(null)} />}
    {arcane === 'altar' && !pick && !caravan && <AltarPanel character={character} busy={busy} now={now} run={run} onClose={() => setArcane(null)} />}
    {caravan && !pick && <section className="castle-inspector" role="dialog" aria-label="The Caravan">
      <header><img src={castleArt.caravan} alt="" /><div><h2>The Caravan</h2><span>Trade away your surplus</span></div><Button variant="ghost" size="icon" aria-label="Close caravan" onClick={() => setCaravan(false)}><X /></Button></header>
      <p>When your walls need no more timber, the skeletal caravan hauls it to the valley markets. Each load is {caravanLoad} Wood and {caravanLoad} Stone, and pays more as you grow.</p>
      <div className="castle-loads">
        <Button variant="outline" size="icon" aria-label="Fewer loads" disabled={sending <= 1} onClick={() => setLoads(sending - 1)}><Minus /></Button>
        <strong>{ready ? sending : 0}<small>{ready ? `of ${ready} loads ready` : 'no full load yet'}</small></strong>
        <Button variant="outline" size="icon" aria-label="More loads" disabled={sending >= ready} onClick={() => setLoads(sending + 1)}><Plus /></Button>
        <Button variant="outline" disabled={sending >= ready} onClick={() => setLoads(ready)}>All</Button>
      </div>
      <div className="castle-cost">
        <span className={ready ? '' : 'lacking'}><img src={castleArt.wood} alt="Wood" />{(sending * caravanLoad).toLocaleString()}</span>
        <span className={ready ? '' : 'lacking'}><img src={castleArt.stone} alt="Stone" />{(sending * caravanLoad).toLocaleString()}</span>
      </div>
      <div className="castle-effect"><span>Returns</span><ArrowRight /><strong><Currency amount={caravanGold(character.level, sending)} /> · {caravanXp(character.level, sending).toLocaleString()} XP</strong></div>
      <Button className="gothic-button" disabled={busy || !ready} onClick={() => void gained('caravan', run('castletribute', { loads: sending }))}>{ready ? `Send ${sending} ${sending === 1 ? 'load' : 'loads'}` : `Needs ${caravanLoad} Wood and ${caravanLoad} Stone`}</Button>
    </section>}
    {pick && cost && <section className="castle-inspector" role="dialog" aria-label={castleDefinitions[pick].name}>
      <header><img src={castleBuildingArt[pick]} alt="" /><div><h2>{castleDefinitions[pick].name}</h2><span>{level ? `Level ${level}` : 'Unbuilt ruin'}</span></div><Button variant="ghost" size="icon" aria-label="Close building" onClick={() => setSelected(null)}><X /></Button></header>
      <p>{castleDefinitions[pick].blurb}</p>
      <div className="castle-effect"><span>{castleEffect(pick, level, character.level)}</span>{level < castleMaxLevel && <><ArrowRight /><strong>{castleEffect(pick, level + 1, character.level)}</strong></>}</div>
      {building && construction ? <>
        <div className="castle-bricks" role="progressbar" aria-label="Construction progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>{Array.from({ length: BRICKS }, (_, i) => <i key={i} className={i < Math.floor(progress * BRICKS) ? 'laid' : i === Math.floor(progress * BRICKS) ? 'laying' : ''} />)}</div>
        <div className="castle-timer"><Clock />Level {construction.level} rises in <strong>{castleClock(buildLeft)}</strong></div>
        <Button className="gothic-button castle-finish" disabled={busy || buildLeft <= 0 || character.bloodstones < castleFinishPetals(buildLeft)} onClick={() => void run('castlefinish')}>Finish now <Currency kind="petals" amount={castleFinishPetals(buildLeft)} /></Button>
      </> : level >= castleMaxLevel ? <div className="castle-timer">This building stands complete.</div> : <>
        <div className="castle-cost">
          <span className={castle.wood < cost.wood ? 'lacking' : ''}><img src={castleArt.wood} alt="Wood" />{cost.wood.toLocaleString()}</span>
          <span className={castle.stone < cost.stone ? 'lacking' : ''}><img src={castleArt.stone} alt="Stone" />{cost.stone.toLocaleString()}</span>
          {cost.gold > 0 && <span className={character.gold < cost.gold ? 'lacking' : ''}><img src={currencyArt.gold} alt="Gold" />{cost.gold.toLocaleString()}</span>}
          <span><Clock />{castleClock(castleBuildSeconds(level + 1, castleLevel(castle, 'quarters')))}</span>
        </div>
        <Button className="gothic-button" disabled={busy || !!blocker} onClick={() => void run('castlebuild', { building: pick })}><Hammer />{blocker ?? (level ? `Raise to level ${level + 1}` : 'Lay the first bricks')}</Button>
      </>}
      {pick === 'barracks' && level > 0 && <div className="castle-army" aria-label="Soldiers">
        <strong>Army {troops} / {capacity}<small>+{armyAttackPercent(army)}% raid attack · +{armyPlunderPercent(army)}% plunder</small></strong>
        {soldierKinds.map(kind => { const d = soldierDefinitions[kind]; const gold = soldierGold(kind, character.level); return <div className="castle-soldier" key={kind}>
          <img src={soldierArt[kind]} alt="" />
          <span>{d.name} × {army[kind]}<small>{d.blurb}</small></span>
          <Button variant="outline" aria-label={`Recruit one ${d.name}`} disabled={busy || troops >= capacity || character.gold < gold || castle[d.resource] < soldierResourceCost} onClick={() => void run('castlerecruit', { kind, count: 1 })}><Currency amount={gold} /><img src={castleArt[d.resource]} alt={d.resource === 'wood' ? 'Wood' : 'Stone'} />{soldierResourceCost}</Button>
        </div>; })}
        <small>{troops >= capacity ? 'Raise the Blood Farm or the Barracks to keep more soldiers.' : 'Soldiers ride with every raid. A quarter fall in a victory, half in a defeat.'}</small>
      </div>}
      {pick === 'trader' && level > 0 && <div className="castle-trade" aria-label="Trade">
        {(['wood', 'stone'] as const).map(want => { const give = want === 'wood' ? 'stone' : 'wood'; const label = (kind: 'wood' | 'stone') => kind === 'wood' ? 'Wood' : 'Stone'; return <Fragment key={want}>
          <Button variant="outline" disabled={busy || castle[give] < traderLoad || castle[want] + tradeRate > cap} onClick={() => void gained('trader', run('castletrade', { give, want, loads: 1 }))}><img src={castleArt[give]} alt={label(give)} />{traderLoad}<ArrowRight /><img src={castleArt[want]} alt={label(want)} />{tradeRate}</Button>
          <Button variant="outline" disabled={busy || character.gold < tradePrice || castle[want] + traderLoad > cap} onClick={() => void gained('trader', run('castletrade', { give: 'gold', want, loads: 1 }))}><Currency amount={tradePrice} /><ArrowRight /><img src={castleArt[want]} alt={label(want)} />{traderLoad}</Button>
        </Fragment>; })}
      </div>}
    </section>}
  </>;
}

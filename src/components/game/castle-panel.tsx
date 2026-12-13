import { yuleActive } from '@/lib/yule-rules';
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { X, Hammer, Minus, Plus, Clock, Sparkles, Droplets, ArrowRight, LoaderCircle, Axe, Pickaxe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { castleArt, castleBuildingArt, soldierArt } from '@/lib/castle-assets';
import { currencyArt } from '@/lib/polished-assets';
import type { Character, GameResponse } from '@/lib/game-rules';
import { RaidMap } from './raid-map';
import { mapEmblem } from '@/lib/map-exploration';
import { castleBuildings, castleDefinitions, castleLevel, castleCost, castleBuildSeconds, castleStorageCap, castleGatherAmount, castleGatherBlood, castleFinishPetals, castlePending, castleBlocker, castleEffect, castleMaxLevel, castleRate, caravanGold, caravanLoad, caravanLoadsReady, caravanXp, isProducer, producerYield, armyOf, armyCapacity, armyAttackPercent, armyPlunderPercent, soldierKinds, soldierDefinitions, soldierGold, soldierResourceCost, traderLoad, traderRate, traderGoldPrice, type CastleBuilding, type CastleState, type CastleGain } from '@/lib/castle-rules';

export type CastleAction = 'raidmap' | 'raidattack' | 'foestate' | 'foefight' | 'castle' | 'castlegather' | 'castlecollect' | 'castlebuild' | 'castlefinish' | 'castletribute' | 'castlerecruit' | 'castletrade';
export type CastleRun = (action: CastleAction, payload?: Record<string, string | number>) => Promise<GameResponse | undefined>;
const BRICKS = 14;
/** Where each building stands on the yard painted from above: centre and size in percent of the picture. Change picture and places together. */
const yardPlots: Record<CastleBuilding, { x: number; y: number; w: number; h: number }> = {
  academy: { x: 16.7, y: 22, w: 13, h: 34 }, barracks: { x: 33.8, y: 21.5, w: 15, h: 26 }, keep: { x: 50.4, y: 40, w: 22, h: 46 },
  quarters: { x: 65.4, y: 22, w: 15, h: 26 }, vault: { x: 83.3, y: 21.5, w: 13, h: 28 }, lumber: { x: 18, y: 48, w: 18, h: 20 },
  quarry: { x: 80.4, y: 46.7, w: 20, h: 22 }, farm: { x: 16.3, y: 70, w: 18, h: 22 }, store: { x: 35, y: 68, w: 16, h: 22 },
  walls: { x: 50.4, y: 81, w: 16, h: 18 }, trader: { x: 77.5, y: 70.4, w: 20, h: 22 },
};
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
  const settled = useRef('');
  // The yard is larger than the screen on phones and wide monitors: it opens centred and is dragged like a map.
  const yard = useRef<HTMLDivElement | null>(null);
  const centreYard = useCallback((el: HTMLDivElement | null) => { yard.current = el; if (el) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; } }, []);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const dragStart = (event: ReactPointerEvent<HTMLDivElement>) => { if (event.pointerType !== 'mouse' || !yard.current) return; drag.current = { x: event.clientX, y: event.clientY, left: yard.current.scrollLeft, top: yard.current.scrollTop, moved: false }; };
  const dragMove = (event: ReactPointerEvent<HTMLDivElement>) => { const d = drag.current; if (!d || !yard.current) return; const dx = event.clientX - d.x, dy = event.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 6) return; d.moved = true; yard.current.scrollLeft = d.left - dx; yard.current.scrollTop = d.top - dy; };
  const dragEnd = () => { const d = drag.current; if (d) setTimeout(() => { if (drag.current === d) drag.current = null; }, 0); };
  const swallowDrag = (event: ReactMouseEvent<HTMLDivElement>) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); } drag.current = null; };
  const construction = castle?.construction ?? null;
  const buildLeft = construction ? (Date.parse(construction.ends) - now) / 1000 : 0;
  useEffect(() => {
    // A finished construction is settled by the game the moment its timer runs out.
    if (construction && now > 0 && buildLeft <= 0 && settled.current !== construction.ends) { settled.current = construction.ends; void run('castle'); }
  }, [construction, buildLeft, now, run]);
  useEffect(() => { if (!float) return; const clear = setTimeout(() => setFloat(null), 1700); return () => clearTimeout(clear); }, [float]);
  if (!castle) return <div className="castle-loading" role="status"><LoaderCircle className="animate-spin" />Surveying your lands…</div>;

  const cap = castleStorageCap(castleLevel(castle, 'store'));
  const gained = async (at: string, job: Promise<GameResponse | undefined>) => { const gain = (await job)?.result?.gain; if (gain) setFloat({ id: Date.now(), at, gain }); };
  const ready = caravanLoadsReady(castle);
  const sending = Math.max(1, Math.min(loads, ready));
  const pick = castle && selected;
  const level = pick ? castleLevel(castle, pick) : 0;
  const building = pick && construction?.building === pick;
  const cost = pick ? castleCost(pick, level + 1) : null;
  const blocker = pick ? castleBlocker(castle, pick, character.gold) : null;
  const army = armyOf(castle);
  const troops = army.vampire + army.werewolf;
  const capacity = armyCapacity(castle);
  const tradeRate = traderRate(castleLevel(castle, 'trader'));
  const tradePrice = traderGoldPrice(castleLevel(castle, 'trader'), character.level);
  const progress = construction ? Math.max(0, Math.min(1, (now - Date.parse(construction.started)) / Math.max(1, Date.parse(construction.ends) - Date.parse(construction.started)))) : 0;

  return <>
    <div className="castle-stock" aria-label="Castle stock">
      {(['wood', 'stone'] as const).map(kind => <div className="castle-resource" key={kind}>
        <img src={castleArt[kind]} alt="" />
        <span className="castle-amount"><strong>{castle[kind].toLocaleString()}</strong><small>/ {cap.toLocaleString()} {kind === 'wood' ? 'Wood' : 'Stone'}</small></span>
        <Button variant="ghost" className="castle-gather" aria-label={`Gather ${kind === 'wood' ? 'Wood' : 'Stone'}`} title={`Spend ${castleGatherBlood} Blood to gather by hand`} disabled={busy || character.blood_energy < castleGatherBlood || castle[kind] >= cap} onClick={() => void gained(kind, run('castlegather', { resource: kind }))}>
          {kind === 'wood' ? <Axe /> : <Pickaxe />}+{Math.min(castleGatherAmount(castleLevel(castle, kind === 'wood' ? 'lumber' : 'quarry')), Math.max(0, cap - castle[kind]))}<span><Droplets />{castleGatherBlood}</span>
        </Button>
        {float?.at === kind && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
      </div>)}
    </div>
    <Button variant="ghost" data-game-object className="castle-mapgate" aria-label="Open the world map" onClick={() => { setSelected(null); setCaravan(false); setMapOpen(true); }}><img src={mapEmblem} alt="" /><span>World Map</span><small>Explore the realm</small></Button>
    {mapOpen && <RaidMap character={character} castle={castle} busy={busy} now={now} run={run} onClose={() => setMapOpen(false)} />}
    <div className="castle-aerial" ref={centreYard} onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerLeave={dragEnd} onClickCapture={swallowDrag}>
      <div className="castle-yard">
        <img className="castle-yard-art" src={yuleActive(now) ? castleArt.yardSnow : castleArt.yard} alt="" draggable={false} />
        {castleBuildings.map(name => {
          const built = castleLevel(castle, name);
          const rising = construction?.building === name;
          const pending = isProducer(name) ? castlePending(castle, name, character.level, now) : 0;
          return <div className={`castle-plot castle-${name} ${built ? '' : 'is-ruin'} ${rising ? 'is-rising' : ''} ${selected === name ? 'is-selected' : ''}`} style={plotStyle(name)} key={name}>
            <Button variant="ghost" data-game-object className="castle-building" aria-label={`${castleDefinitions[name].name}, level ${built}`} aria-pressed={selected === name} onClick={() => { setCaravan(false); setSelected(name); }}>
              {rising && <img className="castle-scaffold" src={castleArt.scaffold} alt="" draggable={false} />}
              <span className="castle-tag"><b>{castleDefinitions[name].name}</b>{rising ? <><Hammer />{castleClock(buildLeft)}</> : built ? <>Lv {built}</> : <><Hammer />Build</>}</span>
            </Button>
            {isProducer(name) && pending >= Math.max(1, Math.floor(castleRate(name, built, character.level) / 6)) && <Button variant="ghost" className="castle-bubble" aria-label={`Collect from ${castleDefinitions[name].name}`} disabled={busy} onClick={() => void gained(name, run('castlecollect', { building: name }))}><YieldIcon kind={producerYield[name]} />{pending.toLocaleString()}</Button>}
            {float?.at === name && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
          </div>;
        })}
        <Button variant="ghost" data-game-object className={`castle-caravan ${ready ? 'is-ready' : ''}`} aria-label="Open the caravan" aria-pressed={caravan} onClick={() => { setSelected(null); setCaravan(!caravan); }}>
          <img src={castleArt.caravan} alt="" draggable={false} />
          <span className="castle-tag">Caravan{ready ? ` · ${ready}` : ''}</span>
      {float?.at === 'caravan' && <b className="castle-float" key={float.id}>+{float.gain.amount}</b>}
        </Button>
      </div>
    </div>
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
        <Button className="gothic-button" disabled={busy || buildLeft <= 0 || character.bloodstones < castleFinishPetals(buildLeft)} onClick={() => void run('castlefinish')}>Finish now <Currency kind="petals" amount={castleFinishPetals(buildLeft)} /></Button>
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

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { X, Swords, ShieldHalf, LoaderCircle, Skull, Trophy, LocateFixed, BookOpen, Compass, Check, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { castleArt, castleBuildingArt, raidRegionArt, mapFindArt, soldierArt } from '@/lib/castle-assets';
import { characterPortrait } from '@/lib/game-assets';
import { gameAction } from '@/lib/game.functions';
import type { Character } from '@/lib/game-rules';
import { castleLevel, armyOf, armyLosses, armyTotal, armyAttackPercent, soldierKinds, soldierDefinitions, type Army, type CastleState } from '@/lib/castle-rules';
import { raidsPerDay, raidOdds, raidChance, raidWarband, raidCanMarch, raidClock, raidShieldHours, raidSite, raidBounds, raidWithin, raidCentreOn, raidZoomAt, raidWheelZoom, raidFarZoom, raidWindowLimit, raidRegionsIn, raidRegionOf, raidCell, type RaidBounds, type RaidCell, type RaidState, type RaidOutcome, type RaidEntry, type RaidTarget, type RaidView } from '@/lib/raid-rules';
import type { CastleRun } from './castle-panel';
import { graveHuntPetals, graveHuntsBought } from '@/lib/grave-rules';
import { monsters } from '@/lib/game-assets';
import { nightMonsters } from '@/lib/monsters-v3';
import { foesPerDay, foesIn, foeDropChance, foeRankNames, chestGold, chestDropChance, chestPetalChance, siteStrength, siteSpoils, campDropChance, lairDropChance, type FoeState, type FoeOutcome, type MapFoe } from '@/lib/foe-rules';
import { mapEmblem, mapLandmarks, type MapLandmark } from '@/lib/map-exploration';

const CACHE_LIMIT = 4000;
const foeLooks = [...monsters, ...nightMonsters];
const foeLook = (foe: MapFoe) => foeLooks[foe.look % foeLooks.length] ?? foeLooks[0];
const foeTitle = (foe: MapFoe) => foe.kind === 'chest' ? 'Treasure Chest' : foe.kind === 'mine' ? 'Guarded Gold Mine' : foe.kind === 'camp' ? 'Bandit Camp' : foe.kind === 'lair' ? `Lair of ${foeLook(foe)?.name ?? 'the Beast'}` : foe.rank === 4 ? `Dread Lord ${foeLook(foe)?.name ?? ''}`.trim() : foeLook(foe)?.name ?? 'Enemy';
const foeImage = (foe: MapFoe) => foe.kind === 'chest' ? mapFindArt.chest : foe.kind === 'mine' ? mapFindArt.mine : foe.kind === 'camp' ? soldierArt.knight : foe.kind === 'lair' ? mapFindArt.dread : foe.rank === 4 ? mapFindArt.dread : foeLook(foe)?.image;
const foeOddsText = { sure: 'An easy kill', even: 'An even fight', hopeless: 'Too strong — train or find better gear' } as const;
const oddsText = { sure: 'Their walls will fall', even: 'An even fight', hopeless: 'Their walls are too strong' } as const;
const place = (cell: RaidCell): CSSProperties => { const site = raidSite(cell); return { left: site.x, top: site.y }; };
function chronicle(entry: RaidEntry) {
  if (entry.mine) return entry.won ? `You sacked ${entry.defender}: +${entry.wood} Wood, +${entry.stone} Stone, +${entry.gold} Gold` : `${entry.defender} threw your warband back`;
  return entry.won ? `${entry.attacker} sacked your castle: −${entry.wood} Wood, −${entry.stone} Stone` : `Your walls held against ${entry.attacker}`;
}

/** The world map: an endless land of rival castles that the player drags and zooms; the game decides every fight and all plunder. */
export function RaidMap({ character, castle, busy, now, run, onClose }: { character: Character; castle: CastleState; busy: boolean; now: number; run: CastleRun; onClose: () => void }) {
  const [raids, setRaids] = useState<RaidState>();
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<RaidOutcome | null>(null);
  const [panning, setPanning] = useState(false);
  const [sight, setSight] = useState<MapLandmark | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [sendCount, setSendCount] = useState<Army | null>(null);
  const [foes, setFoes] = useState<FoeState>();
  const [foe, setFoe] = useState<MapFoe | null>(null);
  const [foeOutcome, setFoeOutcome] = useState<FoeOutcome | null>(null);
  const foePending = useRef<{ id: string; request: string } | null>(null);
  const [discoveries, setDiscoveries] = useState<string[]>([]);
  useEffect(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem(`dawn-map-journal:${character.id}`) ?? '[]'); if (Array.isArray(saved)) setDiscoveries(saved.filter((id): id is string => typeof id === 'string')); } catch { /* Travel notes are optional. */ }
  }, [character.id]);
  const discover = (landmark: MapLandmark) => {
    setSight(landmark); setPicked(null); setFoe(null); setOutcome(null); setJournalOpen(false);
    setDiscoveries(previous => {
      if (previous.includes(landmark.id)) return previous;
      const next = [...previous, landmark.id].slice(-2000);
      try { localStorage.setItem(`dawn-map-journal:${character.id}`, JSON.stringify(next)); } catch { /* The map remains usable without storage. */ }
      return next;
    });
  };
  // The view the castles were last drawn for; the live view moves the painted layer directly while dragging.
  const [seen, setSeen] = useState<{ view: RaidView; width: number; height: number } | null>(null);
  const [known, setKnown] = useState<Map<string, RaidTarget>>(() => new Map());
  const survey = useServerFn(gameAction);
  // One request id per attack, reused if the answer is lost, so a retry never fights twice.
  const pending = useRef<{ target: string; request: string } | null>(null);
  const port = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const view = useRef<RaidView>({ x: 0, y: 0, z: 1 });
  const home = useRef<RaidCell | null>(null);
  const settle = useRef<number | null>(null);
  const loaded = useRef<{ bounds: RaidBounds; full: boolean } | null>(null);
  const asking = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const learn = (state: RaidState) => {
    setRaids(state);
    setKnown(previous => {
      const next = previous.size + state.targets.length > CACHE_LIMIT ? new Map<string, RaidTarget>() : new Map(previous);
      for (const rival of state.targets) next.set(rival.id, rival);
      return next;
    });
  };
  const size = () => { const box = port.current?.getBoundingClientRect(); return { width: box?.width ?? 0, height: box?.height ?? 0 }; };
  /** Moves the painted land and the castle layer without re-drawing every castle; the castles catch up shortly after. */
  const paint = () => {
    const { x, y, z } = view.current;
    if (world.current) { world.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`; world.current.style.setProperty('--raid-z', String(z)); }
    if (settle.current === null) settle.current = window.setTimeout(() => { settle.current = null; setSeen({ view: { ...view.current }, ...size() }); }, 160);
  };
  const move = (next: RaidView) => { view.current = next; paint(); };
  const zoomBy = (factor: number) => { const { width, height } = size(); move(raidZoomAt(view.current, view.current.z * factor, width / 2, height / 2)); };
  const findHome = () => { const { width, height } = size(); if (home.current) move(raidCentreOn(home.current, Math.max(view.current.z, 0.6), width, height)); };

  // First look: the game answers with the land around the player's own castle, and the map opens centred on it.
  const firstLook = async () => {
    setFailed(false);
    try {
      const answer = await survey({ data: { action: 'raidmap', payload: {} } });
      if (!answer.raids) { setFailed(true); return; }
      const had = home.current;
      home.current = answer.raids.home;
      learn(answer.raids);
      // The land is already drawn around the castle; only move if the game places it somewhere else.
      if (!had || had.x !== answer.raids.home.x || had.y !== answer.raids.home.y) {
        const { width, height } = size();
        view.current = raidCentreOn(answer.raids.home, width < 640 ? 0.6 : 0.85, width, height);
        paint();
      }
    } catch { setFailed(true); }
  };
  // Open at once on the player's own land, before the scouts answer, so the map never flashes empty or jumps.
  useLayoutEffect(() => {
    const { width, height } = size();
    const start = { x: castle.map_x ?? 0, y: castle.map_y ?? 0 };
    if (castle.map_x !== undefined && castle.map_y !== undefined) home.current = start;
    view.current = raidCentreOn(start, width < 640 ? 0.6 : 0.85, width, height);
    if (world.current) { world.current.style.transform = `translate3d(${view.current.x}px, ${view.current.y}px, 0) scale(${view.current.z})`; world.current.style.setProperty('--raid-z', String(view.current.z)); }
    setSeen({ view: { ...view.current }, width, height });
  }, []);
  useEffect(() => { void survey({ data: { action: 'foestate', payload: {} } }).then(answer => { if (answer.foes) setFoes(answer.foes); }).catch(() => undefined); }, []);
  useEffect(() => { void firstLook(); return () => { if (settle.current !== null) window.clearTimeout(settle.current); }; }, []);
  // Whenever the window settles on land that has not been scouted, ask the game for the castles standing there.
  useEffect(() => {
    if (!seen || !home.current || seen.width < 1) return;
    const visible = raidBounds(seen.view, seen.width, seen.height);
    if (loaded.current && !loaded.current.full && raidWithin(visible, loaded.current.bounds)) return;
    const wanted = raidBounds(seen.view, seen.width, seen.height, 0.5);
    const ticket = ++asking.current;
    const timer = window.setTimeout(() => {
      void survey({ data: { action: 'raidmap', payload: { ...wanted } } }).then(answer => {
        if (!answer.raids) return;
        if (ticket === asking.current) loaded.current = { bounds: wanted, full: answer.raids.targets.length >= raidWindowLimit };
        learn(answer.raids);
      }).catch(() => undefined);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [seen]);
  // The wheel zooms around the pointer. React's own wheel handler cannot stop the page from scrolling, so listen natively.
  useEffect(() => {
    const el = port.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = el.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      move(raidZoomAt(view.current, raidWheelZoom(view.current.z, delta), event.clientX - box.left, event.clientY - box.top));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  // One finger or the mouse drags the land; two fingers pinch to zoom around the point between them.
  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    drag.current = pointers.current.size === 1 ? { x: event.clientX, y: event.clientY, moved: false } : { x: 0, y: 0, moved: true };
    if (pointers.current.size > 1) dragged.current = true;
  };
  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(event.pointerId), el = port.current;
    if (!last || !el || !drag.current) return;
    const here = { x: event.clientX, y: event.clientY };
    if (pointers.current.size >= 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
      if (!other) return;
      const box = el.getBoundingClientRect();
      const before = Math.hypot(last.x - other.x, last.y - other.y), after = Math.hypot(here.x - other.x, here.y - other.y);
      const midBefore = { x: (last.x + other.x) / 2, y: (last.y + other.y) / 2 }, midAfter = { x: (here.x + other.x) / 2, y: (here.y + other.y) / 2 };
      const zoomed = raidZoomAt(view.current, before > 0 ? view.current.z * (after / before) : view.current.z, midBefore.x - box.left, midBefore.y - box.top);
      pointers.current.set(event.pointerId, here);
      move({ ...zoomed, x: zoomed.x + midAfter.x - midBefore.x, y: zoomed.y + midAfter.y - midBefore.y });
      return;
    }
    if (!drag.current.moved) {
      if (Math.hypot(here.x - drag.current.x, here.y - drag.current.y) < 6) return;
      drag.current.moved = true; dragged.current = true; setPanning(true);
      try { el.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
    }
    pointers.current.set(event.pointerId, here);
    move({ ...view.current, x: view.current.x + here.x - last.x, y: view.current.y + here.y - last.y });
  };
  const pointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size === 0) { drag.current = null; setPanning(false); window.setTimeout(() => { dragged.current = false; }, 0); }
  };
  // Letting go after a drag must not press the castle that happens to be under the pointer.
  const swallowDragClick = (event: ReactMouseEvent<HTMLDivElement>) => { if (dragged.current) { event.preventDefault(); event.stopPropagation(); } };

  const far = (seen?.view.z ?? 1) < raidFarZoom;
  const shown = useMemo(() => {
    if (!seen) return [] as RaidTarget[];
    const reach = raidBounds(seen.view, seen.width, seen.height, 1);
    const list: RaidTarget[] = [];
    for (const rival of known.values()) if (rival.x >= reach.x0 && rival.x <= reach.x1 && rival.y >= reach.y0 && rival.y <= reach.y1) list.push(rival);
    return list;
  }, [known, seen]);
  // The lands under the window: each region paints its own kind of ground, so the map never repeats like a carpet.
  const regions = useMemo(() => seen ? raidRegionsIn(raidBounds(seen.view, seen.width, seen.height, 0.5)) : [], [seen]);
  // Enemies roam between the castles everywhere; they are drawn only for the land in view and hidden when zoomed far out.
  const roaming = useMemo(() => {
    if (!seen || !foes || seen.view.z < raidFarZoom) return [] as MapFoe[];
    const slain = new Set(foes.slain);
    return foesIn(raidBounds(seen.view, seen.width, seen.height, 0.5)).filter(each => !slain.has(each.id));
  }, [seen, foes]);
  const landmarks = useMemo(() => regions.flatMap(mapLandmarks), [regions]);
  const nearbySights = useMemo(() => {
    if (!seen) return [];
    const cx = (seen.width / 2 - seen.view.x) / seen.view.z, cy = (seen.height / 2 - seen.view.y) / seen.view.z;
    return [...landmarks].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, 6);
  }, [landmarks, seen]);
  const seek = (landmark: MapLandmark) => {
    const { width, height } = size(); const z = Math.max(view.current.z, 0.8);
    move({ x: width / 2 - landmark.x * z, y: height / 2 - landmark.y * z, z });
    setJournalOpen(false);
  };
  const here = seen ? raidRegionOf({ x: Math.round((seen.width / 2 - seen.view.x) / seen.view.z / raidCell), y: Math.round((seen.height / 2 - seen.view.y) / seen.view.z / raidCell) }) : null;
  const target = (picked && known.get(picked)) || null;
  const shieldLeft = target?.shield ? (Date.parse(target.shield) - now) / 1000 : 0;
  const ownShield = castle.shield_until ? (Date.parse(castle.shield_until) - now) / 1000 : 0;
  async function attack() {
    if (!target) return;
    if (pending.current?.target !== target.id) pending.current = { target: target.id, request: crypto.randomUUID() };
    const { width, height } = size();
    const answer = await run('raidattack', { ...pending.current, ...sending, ...raidBounds(view.current, width, height, 0.5) });
    if (!answer) return;
    pending.current = null;
    if (answer.raids) learn(answer.raids);
    if (answer.result?.raid) setOutcome(answer.result.raid);
  }
  async function fight() {
    if (!foe) return;
    if (foePending.current?.id !== foe.id) foePending.current = { id: foe.id, request: crypto.randomUUID() };
    const answer = await run('foefight', { x: foe.x, y: foe.y, request: foePending.current.request });
    if (!answer) return;
    foePending.current = null;
    if (answer.foes) setFoes(answer.foes);
    if (answer.result?.foe) setFoeOutcome(answer.result.foe);
  }
  const hunts = foes?.left ?? 0;
  /** Twice a day, three Petals bring five spent hunts back; the game checks both limits. */
  async function moreHunts() {
    if (!(await run('gravehunts'))) return;
    const answer = await run('foestate');
    if (answer?.foes) setFoes(answer.foes);
  }
  const foeMight = foe ? siteStrength(foe.kind, character.level, foe.rank) : 0;
  const foeSpoils = foe ? siteSpoils(foe.kind, character.level, foe.rank) : null;
  const army = armyOf(castle);
  // The warband for this raid: every soldier by default, fewer if the player holds some back.
  const sending = Object.fromEntries(soldierKinds.map(kind => [kind, Math.min(army[kind], sendCount?.[kind] ?? army[kind])])) as Army;
  const canMarch = raidCanMarch(armyTotal(sending));
  const warband = raids ? raidWarband(raids.base ?? raids.power, armyAttackPercent(sending)) : 0;
  const left = raids?.left ?? 0;

  return <section className={`raid-map ${panning ? 'is-panning' : ''} ${far ? 'is-far' : ''}`} role="dialog" aria-label="World map">
    <div className="raid-viewport" ref={port} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onClickCapture={swallowDragClick}>
      <div className="raid-world" ref={world}>
        {regions.map(region => <div key={`${region.rx}:${region.ry}`} className={`raid-region is-${region.biome}`} style={{ left: region.x, top: region.y, width: region.size, height: region.size }}>
          <i style={{ backgroundImage: `url(${raidRegionArt[region.biome]})`, transform: `scale(${region.flipX ? -1 : 1}, ${region.flipY ? -1 : 1})` }} />
          <span>{region.name}</span>
        </div>)}
        {landmarks.map(landmark => <Button variant="ghost" key={landmark.id} data-game-object className={`raid-landmark ${discoveries.includes(landmark.id) ? 'is-discovered' : ''} ${sight?.id === landmark.id ? 'is-selected' : ''}`} style={{ left: landmark.x, top: landmark.y }} aria-label={`Explore ${landmark.name}`} title={landmark.name} onClick={() => discover(landmark)}>
          <img src={landmark.art} alt="" draggable={false} />
          <span>{discoveries.includes(landmark.id) ? <Check /> : <Compass />}{landmark.name}</span>
        </Button>)}
        {roaming.map(each => <Button variant="ghost" data-game-object key={each.id} className={`raid-foe is-rank-${each.rank} is-kind-${each.kind} ${foe?.id === each.id ? 'is-selected' : ''}`} style={{ left: each.px, top: each.py }} aria-label={each.kind === 'foe' ? `${foeRankNames[each.rank]} ${foeTitle(each)}` : foeTitle(each)} onClick={() => { setFoe(each); setFoeOutcome(null); setPicked(null); setSight(null); setOutcome(null); setJournalOpen(false); }}>
          <img src={foeImage(each)} alt="" draggable={false} />
          <span>{each.kind === 'foe' && <Skull />}{foeTitle(each)}</span>
        </Button>)}
        {raids && <div className="raid-site raid-home" style={place(raids.home)}>
          <img src={castleBuildingArt.keep} alt="" draggable={false} />
          <span className="castle-tag">{ownShield > 0 ? <><ShieldHalf />{raidClock(ownShield)}</> : <>Your castle · Lv {castleLevel(castle, 'keep')}</>}</span>
        </div>}
        {raids && shown.map(rival => {
          if (rival.own) return <div key={rival.id} className="raid-site raid-own" style={place(rival)}>
            <img src={castleBuildingArt.keep} alt="" draggable={false} />
            <span className="castle-tag">Your hero {rival.name}</span>
          </div>;
          const shielded = !!rival.shield && Date.parse(rival.shield) > now;
          return <Button variant="ghost" data-game-object key={rival.id} className={`raid-site is-${raidOdds(raids.power, rival.defence)} ${shielded ? 'is-shielded' : ''} ${picked === rival.id ? 'is-selected' : ''}`} style={place(rival)} aria-pressed={picked === rival.id} aria-label={`Castle of ${rival.name}, level ${rival.level}${shielded ? ', rebuilding' : ''}`} onClick={() => { setOutcome(null); setFoe(null); setPicked(rival.id); }}>
            <img src={castleBuildingArt.keep} alt="" draggable={false} />
            <span className="castle-tag">{shielded ? <ShieldHalf /> : <Skull />}{rival.name} · {rival.level}</span>
          </Button>;
        })}
      </div>
    </div>
    <header className="raid-head">
      <img className="raid-emblem" src={mapEmblem} alt="" />
      <div><h2>{here && raids ? here.name : 'World Map'}</h2><span>{raids ? `${raids.total.toLocaleString()} ${raids.total === 1 ? 'castle' : 'castles'} in the realm · ` : ''}{raidsPerDay} raids each day</span></div>
      <div className="raid-pips" role="img" aria-label={`${left} of ${raidsPerDay} raids left today`}>{Array.from({ length: raidsPerDay }, (_, i) => <i key={i} className={i < left ? '' : 'is-spent'}><Swords /></i>)}</div>
      <span className="raid-hunts" role="img" aria-label={`${hunts} of ${foesPerDay} hunts left today`}><Skull />{hunts}/{foesPerDay}</span>
      {hunts <= foesPerDay - graveHuntsBought && <Button variant="outline" className="raid-more-hunts" disabled={busy || character.bloodstones < graveHuntPetals} onClick={() => void moreHunts()}>+{graveHuntsBought} hunts <Currency kind="petals" amount={graveHuntPetals} /></Button>}
      <Button variant="ghost" size="icon" aria-label="Back to the castle" onClick={onClose}><X /></Button>
    </header>
    <div className="raid-zoom" role="group" aria-label="Map controls">
      <Button variant="ghost" size="icon" aria-label="Zoom in" title="Zoom in" onClick={() => zoomBy(1.5)}><Plus /></Button>
      <Button variant="ghost" size="icon" aria-label="Zoom out" title="Zoom out" onClick={() => zoomBy(1 / 1.5)}><Minus /></Button>
      <Button variant="ghost" size="icon" aria-label="Centre on your castle" title="Centre on your castle" onClick={findHome}><LocateFixed /></Button>
      <Button variant="ghost" size="icon" aria-label="Explorer’s journal" title="Explorer’s journal" aria-pressed={journalOpen} onClick={() => { setJournalOpen(!journalOpen); setSight(null); setPicked(null); }}><BookOpen /></Button>
    </div>
    {raids && !target && !sight && !foe && <span className="raid-hint"><Compass />{discoveries.length} landmarks discovered</span>}
    {journalOpen && <section className="raid-journal" aria-label="Explorer’s journal">
      <header><BookOpen /><h3>Explorer’s Journal</h3><Button variant="ghost" size="icon" aria-label="Close journal" onClick={() => setJournalOpen(false)}><X /></Button></header>
      <p>{discoveries.length} places recorded · Nearby landmarks</p>
      <ol>{nearbySights.map(landmark => <li key={landmark.id}><img src={landmark.art} alt="" /><div><strong>{landmark.name}</strong><small>{landmark.region}</small></div><Button variant="ghost" size="icon" aria-label={`Find ${landmark.name}`} title={`Find ${landmark.name}`} onClick={() => seek(landmark)}><LocateFixed /></Button></li>)}</ol>
    </section>}
    {sight && !target && !foe && <section className="castle-inspector raid-inspector raid-sight" aria-label={sight.name}>
      <header><img src={sight.art} alt="" /><div><h2>{sight.name}</h2><span>{sight.region}</span></div><Button variant="ghost" size="icon" aria-label="Close landmark" onClick={() => setSight(null)}><X /></Button></header>
      <img className="raid-sight-art" src={sight.art} alt={sight.name} /><p>{sight.lore}</p><small><Check />Recorded in your travel journal on this device</small>
    </section>}
    {!raids && !failed && <div className="castle-loading" role="status"><LoaderCircle className="animate-spin" />Scouts are riding out…</div>}
    {failed && <div className="castle-loading" role="alert">The scouts did not return.<Button variant="outline" disabled={busy} onClick={() => void firstLook()}>Send them again</Button></div>}
    {foe && foes && <section className="castle-inspector raid-inspector raid-foe-card" role="dialog" aria-label={foeTitle(foe)}>
      <header><img src={foeImage(foe)} alt="" /><div><h2>{foeTitle(foe)}</h2><span>{foe.kind === 'chest' ? 'Unguarded' : foe.kind === 'mine' ? 'Held by guards' : foe.kind === 'camp' ? 'Held by bandits' : foe.kind === 'lair' ? 'A monster far above a Dread Lord' : `${foeRankNames[foe.rank]} · Level ${character.level}`} · {raidRegionOf({ x: foe.x, y: foe.y }).name}</span></div><Button variant="ghost" size="icon" aria-label="Close" onClick={() => { setFoe(null); setFoeOutcome(null); }}><X /></Button></header>
      {foeOutcome ? <div className={`raid-outcome ${foeOutcome.won ? 'is-won' : 'is-lost'}`} role="status">
        <strong>{foeOutcome.won ? <><Trophy />{foe.kind === 'chest' ? 'Chest opened' : foe.kind === 'mine' ? 'Mine plundered' : foe.kind === 'camp' ? 'Camp burned' : foe.kind === 'lair' ? 'Lair cleared' : 'Enemy slain'}</> : <><Skull />You were driven off</>}</strong>
        {foe.kind !== 'chest' && <span>Your power {foeOutcome.attack.toLocaleString()} against {foeOutcome.defence.toLocaleString()}</span>}
        {foeOutcome.won && <div className="castle-cost"><span>+<Currency amount={foeOutcome.gold} /></span>{foeOutcome.wood > 0 && <span><img src={castleArt.wood} alt="Wood" />+{foeOutcome.wood}</span>}{foeOutcome.stone > 0 && <span><img src={castleArt.stone} alt="Stone" />+{foeOutcome.stone}</span>}{(foeOutcome.petals ?? 0) > 0 && <span>+<Currency kind="petals" amount={foeOutcome.petals ?? 0} /></span>}</div>}
        {foeOutcome.loot && <span className="raid-loot">Found: <b>{foeOutcome.loot.name}</b> ({foeOutcome.loot.rarity}) — it is in your backpack</span>}
      </div> : foe.kind === 'chest' ? <>
        <p>Nobody guards it. Break the lock for Gold, often a piece of equipment, and now and then a Red Petal.</p>
        <div className="castle-cost" aria-label="Inside the chest"><span><Currency amount={chestGold(character.level)} /></span></div>
      </> : <>
        <div className="raid-versus"><span>Your power<strong>{foes.power.toLocaleString()}</strong></span><Swords /><span>{foe.kind === 'mine' || foe.kind === 'camp' ? 'The guards' : 'Its strength'}<strong>{foeMight.toLocaleString()}</strong></span></div>
        <div className="castle-effect"><span>{foeOddsText[raidOdds(foes.power, foeMight)]}</span><strong>{raidChance(foes.power, foeMight)}% to win</strong></div>
        {foeSpoils && <div className="castle-cost" aria-label="Spoils if you win"><span><Currency amount={foeSpoils.gold} /></span>{foeSpoils.wood > 0 && <span><img src={castleArt.wood} alt="Wood" />{foeSpoils.wood}</span>}{foeSpoils.stone > 0 && <span><img src={castleArt.stone} alt="Stone" />{foeSpoils.stone}</span>}{foeSpoils.petals > 0 && <span><Currency kind="petals" amount={foeSpoils.petals} /></span>}</div>}
      </>}
      {foeOutcome?.won
        ? <Button className="gothic-button" onClick={() => { setFoe(null); setFoeOutcome(null); }}><Compass />Hunt on · {hunts} left</Button>
        : <Button className="gothic-button" disabled={busy || hunts < 1} onClick={() => void fight()}><Swords />{hunts < 1 ? 'No hunts left today' : foe.kind === 'chest' ? `Open the chest · ${hunts} left` : foeOutcome ? `Fight again · ${hunts} left` : `Fight · ${hunts} left`}</Button>}
      <small className="raid-note">{foe.kind === 'chest' ? `${Math.round(chestDropChance * 100)}% chance of equipment and ${Math.round(chestPetalChance * 100)}% chance of a Red Petal. Opening it uses one hunt.` : foe.kind === 'mine' ? 'A gold mine pays six bounties and Stone, but never drops equipment.' : foe.kind === 'camp' ? `A bandit camp pays four bounties and Wood. ${Math.round(campDropChance * 100)}% chance of equipment.` : foe.kind === 'lair' ? `The hardest fight on the map: twelve bounties, Wood, Stone and a Red Petal. ${Math.round(lairDropChance * 100)}% chance of equipment.` : `Your power is your level and every attribute, gear included. ${Math.round(foeDropChance(foe.rank) * 100)}% chance this enemy drops equipment.`}</small>
    </section>}
    {raids && raids.total <= 1 && <p className="raid-empty">No rival castles stand within reach yet. They appear here as other players join the realm.</p>}
    {raids && raids.log.length > 0 && <ol className="raid-log" aria-label="Recent raids">{raids.log.slice(0, 4).map(entry => <li key={entry.id} className={entry.mine === entry.won ? 'is-good' : 'is-bad'}>{chronicle(entry)}</li>)}</ol>}
    {raids && target && !foe && <section className="castle-inspector raid-inspector" role="dialog" aria-label={`Castle of ${target.name}`}>
      <header><img src={characterPortrait(target.class, target.gender)} alt="" /><div><h2>{target.name}</h2><span>Level {target.level} {target.class} · Keep {target.keep} · {raidRegionOf(target).name}</span></div><Button variant="ghost" size="icon" aria-label="Close castle" onClick={() => { setPicked(null); setOutcome(null); }}><X /></Button></header>
      {outcome ? <div className={`raid-outcome ${outcome.won ? 'is-won' : 'is-lost'}`} role="status">
        <strong>{outcome.won ? <><Trophy />The gates fell</> : <><Skull />The walls held</>}</strong>
        <span>Your warband {outcome.attack.toLocaleString()} against {outcome.defence.toLocaleString()}</span>
        {(outcome.fallen ?? 0) > 0 && <span>{outcome.fallen} of your soldiers fell.</span>}
        {outcome.won && <div className="castle-cost"><span><img src={castleArt.wood} alt="Wood" />+{outcome.wood.toLocaleString()}</span><span><img src={castleArt.stone} alt="Stone" />+{outcome.stone.toLocaleString()}</span><span>+<Currency amount={outcome.gold} /></span></div>}
      </div> : <>
        <div className="raid-troops" aria-label="Soldiers to send">
          {soldierKinds.filter(kind => army[kind] > 0).map(kind => <div className="raid-troop" key={kind}>
            <img src={soldierArt[kind]} alt="" />
            <span>{soldierDefinitions[kind].name}s<small>{sending[kind]} of {army[kind]} · lose {armyLosses(sending[kind], true)} if you win, {armyLosses(sending[kind], false)} if you lose</small></span>
            <Button variant="outline" size="icon" aria-label={`Send fewer ${soldierDefinitions[kind].name}s`} disabled={sending[kind] < 1} onClick={() => setSendCount({ ...sending, [kind]: sending[kind] - 1 })}><Minus /></Button>
            <strong>{sending[kind]}</strong>
            <Button variant="outline" size="icon" aria-label={`Send more ${soldierDefinitions[kind].name}s`} disabled={sending[kind] >= army[kind]} onClick={() => setSendCount({ ...sending, [kind]: sending[kind] + 1 })}><Plus /></Button>
          </div>)}
        </div>
        <div className="raid-versus"><span>Your warband<strong>{warband.toLocaleString()}</strong></span><Swords /><span>Their walls<strong>{target.defence.toLocaleString()}</strong></span></div>
        <div className="castle-effect"><span>{canMarch ? oddsText[raidOdds(warband, target.defence)] : 'No soldiers chosen'}</span>{canMarch && <strong>{raidChance(warband, target.defence)}% to win</strong>}</div>
        {!canMarch && <small className="raid-note">A raid is fought by your soldiers, never by your hero alone. Recruit soldiers in your Barracks.</small>}
        <div className="castle-cost" aria-label="Plunder if you win"><span><img src={castleArt.wood} alt="Wood" />{target.wood.toLocaleString()}</span><span><img src={castleArt.stone} alt="Stone" />{target.stone.toLocaleString()}</span><span><Currency amount={target.gold} /></span></div>
      </>}
      {shieldLeft > 0
        ? <div className="castle-timer"><ShieldHalf />Rebuilding for <strong>{raidClock(shieldLeft)}</strong></div>
        : <Button className="gothic-button" disabled={busy || left < 1 || !canMarch} onClick={() => void attack()}><Swords />{!canMarch ? 'Send at least one soldier' : left < 1 ? 'No raids left today' : outcome ? `Attack again · ${left} left` : `Attack · ${left} left`}</Button>}
      <small className="raid-note">A sacked castle rebuilds for {raidShieldHours} hours before it can be raided again.</small>
    </section>}
  </section>;
}

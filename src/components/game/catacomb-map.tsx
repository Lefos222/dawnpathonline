import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Flame, Heart, ScrollText, Shield, Sparkles, Swords, Map as MapIcon, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { monsters } from '@/lib/game-assets';
import { monsterLore } from '@/lib/bestiary';
import { dungeonRegions } from '@/lib/inn-rules';
import { catacombMapArt } from '@/lib/path-art';
import { catacombBlood, catacombNodeState, catacombPageOf, catacombPageSize, catacombStage, catacombStages, catacombMilestonePetals, heroHealth } from '@/lib/catacomb-rules';
import { catacombCountdown } from '@/lib/catacomb-cooldown';
import { backpackHasSpace, type Character } from '@/lib/game-rules';
import { weekendGold, weekendXp } from '@/lib/weekend-rules';
import { Currency } from './currency';
import { BestiaryPanel } from './bestiary-panel';

/** Node places on the map, in percent: a winding road when wide, a switchback when upright. */
const wideRoad = [[9, 70], [25, 34], [41, 68], [58, 32], [74, 66], [90, 34]] as const;
const tallRoad = [[27, 12], [73, 26], [27, 42], [73, 56], [27, 72], [73, 86]] as const;
const roadPoints = (road: readonly (readonly [number, number])[]) => road.map(([x, y]) => `${x},${y}`).join(' ');

/** The Catacombs as a map: defeat the next enemy on the road to open the one after it. The game decides every fight. */
export function CatacombMap({ character, busy, rest, onFight }: { character: Character; busy: boolean; rest: number; onFight: (stage: number) => void }) {
  const progress = character.catacomb_stage ?? 0;
  const [view, setView] = useState<'path' | 'bestiary'>('path');
  const [page, setPage] = useState(() => catacombPageOf(progress));
  const [picked, setPicked] = useState(progress);
  // A victory moves the road on: follow the hero to the new enemy.
  useEffect(() => { const at = Math.min(progress, catacombStages - 1); setPicked(at); setPage(catacombPageOf(at)); }, [progress]);
  const first = page * catacombPageSize;
  const stages = Array.from({ length: catacombPageSize }, (_, i) => first + i).filter(stage => stage < catacombStages);
  const info = catacombStage(picked, character.race);
  const spoils = { gold: weekendGold(info.gold, Date.now()), xp: weekendXp(info.xp, Date.now()) };
  const foe = monsters[info.monster];
  const state = catacombNodeState(picked, progress);
  const region = dungeonRegions[Math.floor(info.monster / 3)] ?? 'The Elder Abyss';
  const pageInfo = catacombStage(first);
  const pageRegions = [dungeonRegions[Math.floor(pageInfo.monster / 3)], dungeonRegions[Math.floor(catacombStage(first + catacombPageSize - 1).monster / 3)]].filter(Boolean).join(' · ');
  const blocker = state !== 'next' ? null : character.activity ? 'Finish your current activity' : rest > 0 ? `Resting ${catacombCountdown(rest)}` : character.blood_energy < catacombBlood ? 'Not enough Blood' : null;

  return <section className="catacomb-map" aria-label="Catacombs map">
    <img className="catacomb-map-art" src={catacombMapArt.map} alt="" draggable={false} />
    <header className="catacomb-head">
      <h2>Abyssal Catacombs</h2>
      <div className="catacomb-tabs" role="tablist" aria-label="Catacomb views">
        <Button variant="ghost" role="tab" aria-selected={view === 'path'} onClick={() => setView('path')}><MapIcon />Map</Button>
        <Button variant="ghost" role="tab" aria-selected={view === 'bestiary'} onClick={() => setView('bestiary')}><ScrollText />Bestiary</Button>
      </div>
    </header>
    {view === 'bestiary' ? <div className="catacomb-book"><BestiaryPanel progress={progress} /></div> : <>
      <div className="catacomb-road">
        <svg className="catacomb-trail trail-wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={roadPoints(wideRoad)} /></svg>
        <svg className="catacomb-trail trail-tall" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={roadPoints(tallRoad)} /></svg>
        {stages.map((stage, i) => {
          const s = catacombStage(stage);
          const nodeState = catacombNodeState(stage, progress);
          const monster = monsters[s.monster];
          return <Button key={stage} variant="ghost" data-game-object className={`catacomb-node node-${i} is-${nodeState} ${picked === stage ? 'is-picked' : ''}`} aria-pressed={picked === stage} aria-label={`Stage ${stage + 1}: ${nodeState === 'locked' ? 'unknown enemy, locked' : `${monster?.name ?? 'Enemy'}, ${nodeState === 'beaten' ? 'defeated' : 'next enemy'}`}`} onClick={() => setPicked(stage)}>
            <span className="catacomb-medal">
              <img className="catacomb-face" src={monster?.image} alt="" draggable={false} />
              <img className="catacomb-ring" src={catacombMapArt.ring} alt="" draggable={false} />
              {nodeState === 'locked' && <img className="catacomb-lock" src={catacombMapArt.lock} alt="" draggable={false} />}
              {nodeState === 'beaten' && <img className="catacomb-seal" src={catacombMapArt.seal} alt="" draggable={false} />}
            </span>
            <span className="catacomb-label"><b>{stage + 1}</b>{nodeState === 'locked' ? '???' : monster?.name}</span>
          </Button>;
        })}
      </div>
      <nav className="catacomb-pages" aria-label="Map pages">
        <Button variant="ghost" size="icon" aria-label="Earlier part of the road" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
        <span>{pageRegions}<small>{pageInfo.depth > 1 ? `Depth ${pageInfo.depth} · ` : ''}Stages {first + 1}–{first + catacombPageSize} · endless road · {progress} defeated</small></span>
        <Button variant="ghost" size="icon" aria-label="Further along the road" disabled={first + catacombPageSize > progress || first + catacombPageSize >= catacombStages} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
      </nav>
      <aside className={`catacomb-brief is-${state}`} aria-live="polite">
        <div className="catacomb-brief-head">
          <span className="catacomb-medal"><img className="catacomb-face" src={foe?.image} alt="" /><img className="catacomb-ring" src={catacombMapArt.ring} alt="" /></span>
          <div><span className="eyebrow">Stage {picked + 1} · {region}{info.depth > 1 ? ` · Depth ${info.depth}` : ''}{catacombMilestonePetals(picked) && state !== 'beaten' ? ` · +${catacombMilestonePetals(picked)} Petals` : ''}</span><h3>{state === 'locked' ? 'Unknown enemy' : foe?.name}</h3></div>
        </div>
        <p className="catacomb-lore">{state === 'locked' ? 'The road ahead is dark. Defeat the enemy before it to see what waits here.' : monsterLore[info.monster]}</p>
        {state !== 'locked' && <dl className="catacomb-stats">
          <div><dt><Heart />Enemy health</dt><dd>{info.health.toLocaleString()}</dd></div>
          <div><dt><Swords />Enemy strike</dt><dd>~{info.attack.toLocaleString()}</dd></div>
          <div><dt><Shield />Your health</dt><dd>{Math.floor(heroHealth(character.attributes['vit'] ?? 10, character.level, character.class, character.race) * (1 + 0.02 * (character.talents?.['blood'] ?? 0))).toLocaleString()}</dd></div>
        </dl>}
        {state === 'next' && <>
          <div className="catacomb-spoils"><Currency amount={spoils.gold} /><span><Sparkles />{spoils.xp.toLocaleString()} XP</span><span><Gift />Gear</span><span><Flame />{catacombBlood} Blood</span><span><Clock />{catacombCountdown(info.seconds)}</span></div>
          {!backpackHasSpace(character.inventory.length) && <p className="catacomb-note">Your backpack is full — make room to carry the gear home.</p>}
          <Button className="gothic-button" disabled={busy || !!blocker} onClick={() => onFight(picked)}>{rest > 0 ? <Clock /> : <Swords />}{blocker ?? 'Descend and fight'}</Button>
        </>}
        {state === 'beaten' && <p className="catacomb-note is-done">Defeated. Its seal is on your map.</p>}
      </aside>
    </>}
  </section>;
}

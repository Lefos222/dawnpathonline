import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Clock, Ghost, Hammer, Shovel, Skull, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { gameAction } from '@/lib/game.functions';
import { graveArt } from '@/lib/grave-assets';
import type { Character, GameResponse } from '@/lib/game-rules';
import { graveBlocker, graveBuildings, graveBuildSeconds, graveCost, graveDefinitions, graveDigGold, graveDigPetals, graveDigSouls, graveEffect, graveFinishPetals, graveFreeDigs, graveLevel, graveMaxLevel, gravePaidDigs, gravePending, graveRiteCost, graveRiteLimit, type GraveGain } from '@/lib/grave-rules';
import { Currency } from './currency';

export type GraveAction = 'gravebuild' | 'gravefinish' | 'gravecollect' | 'gravedig' | 'graverite';
type GraveRun = (action: GraveAction, payload?: Record<string, string | number | boolean>) => Promise<GameResponse | undefined>;
type GraveTab = 'graves' | 'crypt' | 'rites';

const clock = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); const h = Math.floor(s / 3600); const m = Math.floor(s / 60) % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`; };
const gainLine = (gain: GraveGain) => gain.rite ? `Rite ${gain.rite} is done: every attribute rose by 1, for ever.` : `You carried off ${[gain.souls ? `${gain.souls.toLocaleString()} Souls` : '', gain.gold ? `${gain.gold.toLocaleString()} Gold` : '', gain.xp ? `${gain.xp.toLocaleString()} Experience` : '', gain.petals ? `${gain.petals} Red Petal` : ''].filter(Boolean).join(', ')}.`;

/** The Grave Digger's graveyard: dig graves for Souls, deepen the crypt, and spend Souls on Rites that last for ever. The game decides every payout. */
export function GravePanel({ character, busy, now, run }: { character: Character | null; busy: boolean; now: number; run: GraveRun }) {
  const [tab, setTab] = useState<GraveTab>('graves');
  const [note, setNote] = useState('');
  const read = useServerFn(gameAction);
  const qc = useQueryClient();
  const key = ['dawn-grave', character?.id];
  const query = useQuery({ queryKey: key, queryFn: () => read({ data: { action: 'gravestate', payload: {} } }), enabled: !!character, refetchOnWindowFocus: false });
  if (!character) return null;
  const grave = query.data?.grave;
  async function act(action: GraveAction, payload: Record<string, string | number | boolean> = {}) {
    const response = await run(action, payload);
    if (!response) return;
    if (response.grave) qc.setQueryData(key, response);
    setNote(response.result?.grave ? gainLine(response.result.grave) : '');
  }
  if (!grave) return <section className="content-section grave-screen">{query.error ? <div className="game-error" role="alert">The graveyard could not be reached.<Button variant="outline" onClick={() => void query.refetch()}>Try again</Button></div> : <p className="grave-wait">The gate creaks open…</p>}</section>;

  const building = grave.construction;
  const buildLeft = building ? Math.max(0, (Date.parse(building.ends) - now) / 1000) : 0;
  const buildTotal = building ? Math.max(1, (Date.parse(building.ends) - Date.parse(building.started)) / 1000) : 1;
  const waiting = { souls: gravePending(grave, 'well', character.level, now), gold: gravePending(grave, 'pit', character.level, now), xp: gravePending(grave, 'cell', character.level, now) };
  const anyWaiting = waiting.souls + waiting.gold + waiting.xp > 0;
  const freeLeft = Math.max(0, graveFreeDigs - grave.digs);
  const paidLeft = Math.max(0, gravePaidDigs - grave.paidDigs);
  const heart = graveLevel(grave, 'heart');
  const altar = graveLevel(grave, 'altar');
  const riteLimit = graveRiteLimit(altar);
  const riteCost = graveRiteCost(grave.rites);

  return <section className="content-section grave-screen">
    <header className="grave-head">
      <div><Skull /><h2>The Grave Digger</h2></div>
      <span className="grave-souls" title="Souls"><Ghost />{grave.souls.toLocaleString()} Souls</span>
      <Button className="gothic-button" disabled={busy || !anyWaiting} onClick={() => void act('gravecollect')}>{anyWaiting ? `Collect ${[waiting.souls ? `${waiting.souls} Souls` : '', waiting.gold ? `${waiting.gold.toLocaleString()} Gold` : '', waiting.xp ? `${waiting.xp.toLocaleString()} XP` : ''].filter(Boolean).join(' · ')}` : 'Nothing to collect'}</Button>
    </header>
    {building && <div className="grave-works" role="status">
      <Hammer /><span><strong>{graveDefinitions[building.building].name}</strong> is being dug to level {graveLevel(grave, building.building) + 1}</span>
      <progress aria-label="Digging progress" value={buildTotal - buildLeft} max={buildTotal} />
      <b><Clock />{buildLeft > 0 ? clock(buildLeft) : 'Finished'}</b>
      {buildLeft > 0
        ? <Button className="gothic-button" disabled={busy || character.bloodstones < graveFinishPetals(buildLeft)} onClick={() => void act('gravefinish')}>Finish now <Currency kind="petals" amount={graveFinishPetals(buildLeft)} /></Button>
        : <Button className="gothic-button" disabled={busy} onClick={() => void query.refetch()}>Open it</Button>}
    </div>}
    <div className="collection-tabs grave-tabs" role="tablist" aria-label="Graveyard">
      <Button variant="ghost" role="tab" aria-selected={tab === 'graves'} onClick={() => setTab('graves')}><Shovel />Graves</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'crypt'} onClick={() => setTab('crypt')}><Hammer />The Crypt</Button>
      <Button variant="ghost" role="tab" aria-selected={tab === 'rites'} onClick={() => setTab('rites')}><Sparkles />Rites</Button>
    </div>
    {note && <p className="grave-note" role="status">{note}</p>}

    {tab === 'graves' && <div className="grave-dig">
      <p>Old Morrow lets you open {graveFreeDigs} graves a day for nothing. Each one gives up Souls and Gold, and now and then a Red Petal.</p>
      <div className="grave-plots" role="img" aria-label={`${freeLeft} of ${graveFreeDigs} free graves left today`}>{Array.from({ length: graveFreeDigs }, (_, i) => <i key={i} className={i < freeLeft ? '' : 'is-dug'}><Skull /></i>)}</div>
      <div className="grave-yield"><span><Ghost />{graveDigSouls(graveLevel(grave, 'hut'))}+ Souls</span><Currency amount={graveDigGold(character.level, heart)} /></div>
      {freeLeft > 0
        ? <Button className="gothic-button grave-main" disabled={busy} onClick={() => void act('gravedig')}><Shovel />Dig a grave · {freeLeft} left</Button>
        : <Button className="gothic-button grave-main" disabled={busy || paidLeft < 1 || character.bloodstones < graveDigPetals} onClick={() => void act('gravedig', { paid: true })}><Shovel />{paidLeft < 1 ? 'Every grave is dug for today' : <>Dig one more <Currency kind="petals" amount={graveDigPetals} /> · {paidLeft} left</>}</Button>}
      <small>Free graves return at midnight, Greek time.</small>
    </div>}

    {tab === 'crypt' && <div className="grave-grid">{graveBuildings.map(kind => {
      const level = graveLevel(grave, kind);
      const cost = graveCost(kind, level + 1, character.level);
      const blocker = graveBlocker(grave, kind, character.level, character.gold);
      const digging = building?.building === kind;
      return <article className={`grave-card ${digging ? 'is-digging' : ''}`} key={kind}>
        <img loading="lazy" width={320} height={320} src={graveArt[kind]} alt="" />
        <div className="grave-card-copy">
          <h3>{graveDefinitions[kind].name}<span>Level {level}</span></h3>
          <p>{graveDefinitions[kind].text}</p>
          <small>{level > 0 ? graveEffect(kind, level, character.level) : 'Not dug yet'}{level < graveMaxLevel && <> → {graveEffect(kind, level + 1, character.level)}</>}</small>
        </div>
        {level >= graveMaxLevel ? <span className="grave-cost">As deep as it goes</span> : <>
          <span className="grave-cost"><span className={grave.souls < cost.souls ? 'lacking' : ''}><Ghost />{cost.souls.toLocaleString()}</span><span className={character.gold < cost.gold ? 'lacking' : ''}><Currency amount={cost.gold} /></span><span><Clock />{clock(graveBuildSeconds(level + 1))}</span></span>
          <Button className="gothic-button" disabled={busy || !!blocker} onClick={() => void act('gravebuild', { building: kind })}>{digging ? 'Digging…' : blocker || (level ? 'Dig deeper' : 'Dig it')}</Button>
        </>}
      </article>;
    })}</div>}

    {tab === 'rites' && <div className="grave-rite">
      <img loading="lazy" width={320} height={320} src={graveArt.altar} alt="" />
      <div>
        <h3>Rite of the Restless Dead</h3>
        <p>Burn Souls on the Ossuary Altar and every one of your attributes rises by 1, for ever. Each Rite costs more Souls than the last, and each Altar level allows three more.</p>
        <div className="grave-rite-count"><strong>{grave.rites}</strong> Rites performed · {riteLimit} allowed</div>
        <Button className="gothic-button grave-main" disabled={busy || grave.rites >= riteLimit || grave.souls < riteCost} onClick={() => void act('graverite')}><Sparkles />{altar < 1 ? 'Dig the Ossuary Altar first' : grave.rites >= riteLimit ? 'Raise the Altar for more Rites' : <>Perform the Rite · <Ghost />{riteCost.toLocaleString()} Souls</>}</Button>
      </div>
    </div>}
  </section>;
}

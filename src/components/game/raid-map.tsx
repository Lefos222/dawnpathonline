import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { X, Swords, ShieldHalf, LoaderCircle, Skull, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { castleArt, castleBuildingArt } from '@/lib/castle-assets';
import { characterPortrait } from '@/lib/game-assets';
import type { Character } from '@/lib/game-rules';
import { castleLevel, type CastleState } from '@/lib/castle-rules';
import { raidsPerDay, raidSites, raidHome, raidOdds, raidClock, raidShieldHours, type RaidState, type RaidOutcome, type RaidEntry } from '@/lib/raid-rules';
import type { CastleRun } from './castle-panel';

const oddsText = { sure: 'Their walls will fall', even: 'An even fight', hopeless: 'Their walls are too strong' } as const;
const place = (site: { wide: readonly [number, number]; tall: readonly [number, number] }) => ({ '--x': `${site.wide[0]}%`, '--y': `${site.wide[1]}%`, '--tx': `${site.tall[0]}%`, '--ty': `${site.tall[1]}%` }) as CSSProperties;
function chronicle(entry: RaidEntry) {
  if (entry.mine) return entry.won ? `You sacked ${entry.defender}: +${entry.wood} Wood, +${entry.stone} Stone, +${entry.gold} Gold` : `${entry.defender} threw your warband back`;
  return entry.won ? `${entry.attacker} sacked your castle: −${entry.wood} Wood, −${entry.stone} Stone` : `Your walls held against ${entry.attacker}`;
}

/** The world map: rival castles stand on the painted lands; the game decides every fight and all plunder. */
export function RaidMap({ character, castle, busy, now, run, onClose }: { character: Character; castle: CastleState; busy: boolean; now: number; run: CastleRun; onClose: () => void }) {
  const [raids, setRaids] = useState<RaidState>();
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<RaidOutcome | null>(null);
  const asked = useRef(false);
  // One request id per attack, reused if the answer is lost, so a retry never fights twice.
  const pending = useRef<{ target: string; request: string } | null>(null);
  const survey = async () => { setFailed(false); const answer = await run('raidmap'); if (answer?.raids) setRaids(answer.raids); else setFailed(true); };
  useEffect(() => { if (asked.current) return; asked.current = true; void survey(); });
  const target = raids?.targets.find(t => t.id === picked) ?? null;
  const shieldLeft = target?.shield ? (Date.parse(target.shield) - now) / 1000 : 0;
  const ownShield = castle.shield_until ? (Date.parse(castle.shield_until) - now) / 1000 : 0;
  async function attack() {
    if (!target) return;
    if (pending.current?.target !== target.id) pending.current = { target: target.id, request: crypto.randomUUID() };
    const answer = await run('raidattack', pending.current);
    if (!answer) return;
    pending.current = null;
    if (answer.raids) setRaids(answer.raids);
    if (answer.result?.raid) setOutcome(answer.result.raid);
  }
  const left = raids?.left ?? 0;

  return <section className="raid-map" role="dialog" aria-label="World map">
    <img className="raid-map-art raid-map-wide" src={castleArt.raidMap} alt="" draggable={false} />
    <img className="raid-map-art raid-map-tall" src={castleArt.raidMapTall} alt="" draggable={false} />
    <header className="raid-head">
      <div><h2>World Map</h2><span>{raidsPerDay} raids each day</span></div>
      <div className="raid-pips" role="img" aria-label={`${left} of ${raidsPerDay} raids left today`}>{Array.from({ length: raidsPerDay }, (_, i) => <i key={i} className={i < left ? '' : 'is-spent'}><Swords /></i>)}</div>
      <Button variant="ghost" size="icon" aria-label="Back to the castle" onClick={onClose}><X /></Button>
    </header>
    {!raids && !failed && <div className="castle-loading" role="status"><LoaderCircle className="animate-spin" />Scouts are riding out…</div>}
    {failed && <div className="castle-loading" role="alert">The scouts did not return.<Button variant="outline" disabled={busy} onClick={() => void survey()}>Send them again</Button></div>}
    {raids && <>
      <div className="raid-site raid-home" style={place(raidHome)}>
        <img src={castleBuildingArt.keep} alt="" draggable={false} />
        <span className="castle-tag">{ownShield > 0 ? <><ShieldHalf />{raidClock(ownShield)}</> : <>Your castle · Lv {castleLevel(castle, 'keep')}</>}</span>
      </div>
      {raids.targets.map((rival, index) => {
        const site = raidSites[index];
        if (!site) return null;
        const shielded = !!rival.shield && Date.parse(rival.shield) > now;
        return <Button variant="ghost" data-game-object key={rival.id} className={`raid-site is-${raidOdds(raids.power, rival.defence)} ${shielded ? 'is-shielded' : ''} ${picked === rival.id ? 'is-selected' : ''}`} style={place(site)} aria-pressed={picked === rival.id} aria-label={`Castle of ${rival.name}, level ${rival.level}${shielded ? ', rebuilding' : ''}`} onClick={() => { setOutcome(null); setPicked(rival.id); }}>
          <img src={castleBuildingArt.keep} alt="" draggable={false} />
          <span className="castle-tag">{shielded ? <ShieldHalf /> : <Skull />}{rival.name} · {rival.level}</span>
        </Button>;
      })}
      {raids.targets.length === 0 && <p className="raid-empty">No rival castles stand within reach yet. They appear here as other players join the realm.</p>}
      {raids.log.length > 0 && <ol className="raid-log" aria-label="Recent raids">{raids.log.slice(0, 4).map(entry => <li key={entry.id} className={entry.mine === entry.won ? 'is-good' : 'is-bad'}>{chronicle(entry)}</li>)}</ol>}
    </>}
    {raids && target && <section className="castle-inspector raid-inspector" role="dialog" aria-label={`Castle of ${target.name}`}>
      <header><img src={characterPortrait(target.class, target.gender)} alt="" /><div><h2>{target.name}</h2><span>Level {target.level} {target.class} · Keep {target.keep}</span></div><Button variant="ghost" size="icon" aria-label="Close castle" onClick={() => { setPicked(null); setOutcome(null); }}><X /></Button></header>
      {outcome ? <div className={`raid-outcome ${outcome.won ? 'is-won' : 'is-lost'}`} role="status">
        <strong>{outcome.won ? <><Trophy />The gates fell</> : <><Skull />The walls held</>}</strong>
        <span>Your warband {outcome.attack.toLocaleString()} against {outcome.defence.toLocaleString()}</span>
        {outcome.won && <div className="castle-cost"><span><img src={castleArt.wood} alt="Wood" />+{outcome.wood.toLocaleString()}</span><span><img src={castleArt.stone} alt="Stone" />+{outcome.stone.toLocaleString()}</span><span>+<Currency amount={outcome.gold} /></span></div>}
      </div> : <>
        <div className="raid-versus"><span>Your warband<strong>{raids.power.toLocaleString()}</strong></span><Swords /><span>Their walls<strong>{target.defence.toLocaleString()}</strong></span></div>
        <div className="castle-effect"><span>{oddsText[raidOdds(raids.power, target.defence)]}</span></div>
        <div className="castle-cost" aria-label="Plunder if you win"><span><img src={castleArt.wood} alt="Wood" />{target.wood.toLocaleString()}</span><span><img src={castleArt.stone} alt="Stone" />{target.stone.toLocaleString()}</span><span><Currency amount={target.gold} /></span></div>
      </>}
      {shieldLeft > 0
        ? <div className="castle-timer"><ShieldHalf />Rebuilding for <strong>{raidClock(shieldLeft)}</strong></div>
        : <Button className="gothic-button" disabled={busy || left < 1} onClick={() => void attack()}><Swords />{left < 1 ? 'No raids left today' : outcome ? `Attack again · ${left} left` : `Attack · ${left} left`}</Button>}
      <small className="raid-note">A sacked castle rebuilds for {raidShieldHours} hours before it can be raided again.</small>
    </section>}
  </section>;
}

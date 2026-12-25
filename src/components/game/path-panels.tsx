import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Lock, Plus, RotateCcw, Skull, Sparkles, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Currency } from './currency';
import { characterPortrait, equipmentImage, monsters } from '@/lib/game-assets';
import { nightMonsters } from '@/lib/monsters-v3';
import { chapterBoss, chapterScene, dawnIcons, talentArt, titanArt } from '@/lib/dawn-path-assets';
import { dawnGear } from '@/lib/equipment-dawn';
import { chapterOf, chapters, nightfallOf, oathChest, oathCountdown, oathGold, oathText, oathXp, stepsPerChapter, storyFoe, talentPaths, talentPoints, talentResetPetals, titanAssaults, titanChests, titanRealmChest, titanRounds, titans, type Oath, type OathState, type TitanState } from '@/lib/rpg-rules';
import type { Character, GameResponse } from '@/lib/game-rules';

type Run = (action: 'fightstart' | 'talent' | 'talentreset' | 'oathstate' | 'oathclaim' | 'titanstate' | 'titanclaim', payload?: Record<string, string | number>) => Promise<GameResponse | undefined>;
type Props = { character: Character; busy: boolean; run: Run };
const looks = [...monsters, ...nightMonsters];
/** Starts a battle. The same request id is sent again until the game answers, so a lost answer never costs a second fight. */
const useBattle = (run: Run) => { const pending = useRef<string | null>(null); return async (kind: 'story' | 'titan') => { pending.current ??= crypto.randomUUID(); if (await run('fightstart', { kind, request: pending.current })) pending.current = null; }; };
const roman = (n: number) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n - 1] ?? String(n);

/** The Dawn Path: ten chapters of six battles each, then the same road again under a deeper night. */
export function StoryPanel({ character, busy, run, now: clock }: Props & { now: number }) {
  const [titan, setTitan] = useState(false);
  const begin = useBattle(run);
  const step = character.story_step ?? 0, now = Math.floor(step / stepsPerChapter);
  const [page, setPage] = useState(now);
  useEffect(() => setPage(now), [now]);
  const chapter = chapters[page % 10] ?? chapters[0]!, current = page === now, first = page * stepsPerChapter;
  const foe = storyFoe(step), c = chapterOf(step);
  const relics = dawnGear().slice((page % 10) * 3, (page % 10) * 3 + 3);
  return <section className="castle-inspector arcane-panel gem-room dawn-panel story-panel" aria-label="The Dawn Path">
    <div className="arcane-tabs" role="tablist" aria-label="Battles"><Button variant="ghost" role="tab" aria-selected={!titan} onClick={() => setTitan(false)}>The Path</Button><Button variant="ghost" role="tab" aria-selected={titan} onClick={() => setTitan(true)}>Blood Titan</Button></div>
    {titan ? <TitanView character={character} busy={busy} run={run} now={clock} /> : <>
    <figure className="dawn-scene"><img src={chapterScene[page % 10]} alt="" /><figcaption><small>{nightfallOf(first) > 1 ? `Nightfall ${roman(nightfallOf(first))} · ` : ''}Chapter {roman(page % 10 + 1)}</small><h2>{chapter.name}</h2></figcaption>
      <Button variant="ghost" size="icon" aria-label="Previous chapter" disabled={page < 1} onClick={() => setPage(page - 1)}><ChevronLeft /></Button><Button variant="ghost" size="icon" aria-label="Next chapter" disabled={page >= now} onClick={() => setPage(page + 1)}><ChevronRight /></Button></figure>
    <p className="dawn-tale">{chapter.tale}</p>
    <ol className="dawn-steps" aria-label="Battles of this chapter">{Array.from({ length: stepsPerChapter }, (_, i) => { const each = storyFoe(first + i), state = first + i < step ? 'beaten' : first + i === step ? 'next' : 'locked'; return <li key={i} className={`is-${state} ${each.boss ? 'is-boss' : ''}`}><img src={each.boss ? chapterBoss[page % 10] : looks[each.monster]?.image} alt={`${each.boss ? chapter.boss : looks[each.monster]?.name}, level ${each.level}, ${state === 'beaten' ? 'defeated' : state === 'next' ? 'next' : 'locked'}`} />{state === 'beaten' ? <Check /> : state === 'locked' ? <Lock /> : <Swords />}</li>; })}</ol>
    {current ? <>
      <div className="dawn-foe"><img src={foe.boss ? chapterBoss[c] : looks[foe.monster]?.image} alt="" /><div><h3>{foe.boss ? chapter.boss : looks[foe.monster]?.name}</h3><span>Level {foe.level} · {foe.health.toLocaleString()} health · {foe.attack.toLocaleString()} attack</span>{foe.boss && <em>“{chapter.taunt}”</em>}</div></div>
      <div className="castle-cost" aria-label="Spoils if you win"><span><Currency amount={foe.gold} /></span><span><Sparkles />{foe.xp.toLocaleString()} XP</span>{foe.petals > 0 && <><span><Currency kind="petals" amount={foe.petals} /></span><span><img src={dawnIcons.iron} alt="Blood Iron" />6</span></>}</div>
      <Button className="gothic-button" disabled={busy} onClick={() => void begin('story')}><Swords />{foe.boss ? `Face ${chapter.boss}` : 'Walk on and fight'}</Button>
      <small className="arcane-note">Fights on the Path cost no Blood. If you fall, train and try again. {character.level + 3 < foe.level ? `This enemy is ${foe.level - character.level} levels above you.` : ''}</small>
    </> : <p className="dawn-tale dawn-ending"><BookOpen />{chapter.ending}</p>}
    <h3>The boss may drop one of these</h3>
    <div className="dawn-relics">{relics.map(item => <figure key={item.name}><img src={equipmentImage(item)} alt="" /><figcaption>{item.name}</figcaption></figure>)}</div></>}
  </section>;
}

/** Talents: endless ranks bought with points from levels, chapter bosses and kept oaths. */
export function TalentsPanel({ character, busy, run }: Props) {
  const points = talentPoints(character), ranks = character.talents ?? {};
  return <section className="castle-inspector arcane-panel gem-room dawn-panel" aria-label="Talents">
    <header><img src={dawnIcons.talents} alt="" /><div><h2>The Blood Tree</h2><span>{points.left} {points.left === 1 ? 'point' : 'points'} to spend · {points.total} earned</span></div></header>
    <p>A point every second level, one from every chapter boss and one for every twenty oaths kept. The tree has no last leaf.</p>
    {talentPaths.map(path => <div className="talent-path" key={path.name}><h3>{path.name}</h3>{path.talents.map(t => { const rank = ranks[t.key] ?? 0, full = t.max > 0 && rank >= t.max; return <div className="arcane-row" key={t.key}>
      <img src={talentArt[t.key]} alt="" /><span>{t.name}<small>+{rank * t.step}% {t.effect}{full ? '' : ` → +${(rank + 1) * t.step}%`}</small></span>
      <Button variant="outline" aria-label={`Learn ${t.name}`} disabled={busy || full || points.left < 1} onClick={() => void run('talent', { key: t.key })}>{full ? 'Full' : <><Plus />{rank}{t.max ? `/${t.max}` : ''}</>}</Button></div>; })}</div>)}
    <Button variant="outline" disabled={busy || character.bloodstones < talentResetPetals || !Object.keys(ranks).length} onClick={() => void run('talentreset')}><RotateCcw />Forget everything <Currency kind="petals" amount={talentResetPetals} /></Button>
  </section>;
}

/** Blood Oaths: four tasks a day and three a week, counted by the game from what the hero really did. */
export function OathsPanel({ character, busy, run, now, onGo }: Props & { now: number; onGo: (name: string) => void }) {
  const [oaths, setOaths] = useState<OathState>();
  const [scope, setScope] = useState<'day' | 'week'>('day');
  const load = async () => { const answer = await run('oathstate'); if (answer?.oaths) setOaths(answer.oaths); };
  useEffect(() => { void load(); }, [character.id]);
  const claim = async (key: string) => { const answer = await run('oathclaim', { scope, key }); if (answer?.oaths) setOaths(answer.oaths); };
  const list = oaths?.list.filter(each => each.scope === scope) ?? [], chest = oathChest[scope], opened = oaths?.[scope], ready = list.length > 0 && list.every(each => each.claimed);
  const row = (oath: Oath) => { const text = oathText[oath.key], done = oath.have >= oath.goal; return <div className={`arcane-row oath-row ${oath.claimed ? 'is-kept' : done ? 'is-ready' : ''}`} key={oath.key}>
    <i className="oath-seal" aria-hidden="true">{oath.claimed ? <Check /> : <Skull />}</i>
    <span>{text?.name}<small>{text?.task} · {oath.have}/{oath.goal}</small><i className="oath-bar"><i style={{ width: `${oath.have / oath.goal * 100}%` }} /></i><small className="oath-pay"><Currency amount={oathGold(scope, character.level)} /> · {oathXp(scope, character.level).toLocaleString()} XP</small></span>
    {oath.claimed ? <b>Kept</b> : done ? <Button className="gothic-button" disabled={busy} aria-label={`Claim ${text?.name}`} onClick={() => void claim(oath.key)}>Claim</Button> : <Button variant="outline" aria-label={`Go to ${text?.go}`} onClick={() => onGo(text?.go ?? 'The Inn')}>Go<ChevronRight /></Button>}
  </div>; };
  return <section className="castle-inspector arcane-panel gem-room dawn-panel" aria-label="Blood Oaths">
    <header><img src={dawnIcons.oaths} alt="" /><div><h2>Blood Oaths</h2><span>{oaths ? `${oaths.total} kept in this life` : 'Unrolling the scroll…'}</span></div></header>
    <div className="arcane-tabs" role="tablist" aria-label="Oaths"><Button variant="ghost" role="tab" aria-selected={scope === 'day'} onClick={() => setScope('day')}>Tonight</Button><Button variant="ghost" role="tab" aria-selected={scope === 'week'} onClick={() => setScope('week')}>This week</Button></div>
    {oaths && <small className="arcane-note">New oaths in {oathCountdown(scope === 'day' ? oaths.dayEnds : oaths.weekEnds, now)}</small>}
    <div className="arcane-list">{list.map(row)}</div>
    {oaths && <div className={`oath-chest ${ready && !opened ? 'is-ready' : ''}`}><div><h3>{scope === 'day' ? 'Keep all four' : 'Keep all three'}</h3><div className="castle-cost"><span><Currency kind="petals" amount={chest.petals} /></span><span><Currency kind="hearts" amount={chest.hearts} /></span><span><img src={dawnIcons.iron} alt="Blood Iron" />{chest.iron}</span></div></div><Button className="gothic-button" disabled={busy || !ready || !!opened} onClick={() => void claim('chest')}>{opened ? 'Opened' : 'Open the chest'}</Button></div>}
    {!oaths && !busy && <Button variant="outline" onClick={() => void load()}>Read the scroll again</Button>}
  </section>;
}

/** The weekly Blood Titan: three ten-round assaults a day, chests for wounds, and one chest the whole realm earns together. */
function TitanView({ character, busy, run, now }: Props & { now: number }) {
  const [state, setState] = useState<TitanState>();
  const begin = useBattle(run);
  const fighting = !!character.fight;
  useEffect(() => { if (!fighting) void run('titanstate').then(answer => { if (answer?.titan) setState(answer.titan); }); }, [character.id, fighting]);
  const claim = async (tier: number) => { const answer = await run('titanclaim', { tier }); if (answer?.titan) setState(answer.titan); };
  if (!state) return <div className="castle-timer">The ground is shaking…{!busy && <Button variant="outline" onClick={() => void run('titanstate').then(answer => { if (answer?.titan) setState(answer.titan); })}>Look again</Button>}</div>;
  const it = titans[state.index] ?? titans[0], realmReady = state.realm >= state.goal && state.wounds >= 300;
  const chest = (tier: number, label: string, ready: boolean, pay: { petals: number; hearts: number; iron: number; epic?: boolean }) => { const got = state.claimed.includes(tier); return <div className={`arcane-row oath-row ${got ? 'is-kept' : ready ? 'is-ready' : ''}`} key={tier}>
    <i className="oath-seal" aria-hidden="true">{got ? <Check /> : <Skull />}</i>
    <span>{label}<small className="oath-pay"><Currency kind="petals" amount={pay.petals} />{pay.hearts > 0 && <Currency kind="hearts" amount={pay.hearts} />}<img src={dawnIcons.iron} alt="Blood Iron" />{pay.iron}{pay.epic && ' · Epic gear'}</small></span>
    {got ? <b>Taken</b> : <Button variant={ready ? 'default' : 'outline'} className={ready ? 'gothic-button' : ''} disabled={busy || !ready} aria-label={`Open the chest: ${label}`} onClick={() => void claim(tier)}>Open</Button>}</div>; };
  return <>
    <figure className="dawn-scene titan-scene"><img src={titanArt[state.index]} alt="" /><figcaption><small>Leaves in {oathCountdown(state.ends, now)}</small><h2>{it.name}</h2></figcaption></figure>
    <p className="dawn-tale">{it.tale} No one hero can fell it. Each assault lasts {titanRounds} rounds, {titanAssaults} times a day, and the whole realm’s blows add up.</p>
    <Button className="gothic-button" disabled={busy || state.left < 1} onClick={() => void begin('titan')}><Swords />{state.left < 1 ? 'Rest until midnight' : `Assault the Titan · ${state.left} left today`}</Button>
    <small className="arcane-note">Your wounds this week: {state.wounds.toLocaleString()} · best assault {state.best.toLocaleString()}</small>
    <div className="arcane-list">{titanChests.map((each, tier) => chest(tier, `${each.wounds.toLocaleString()} wounds`, state.wounds >= each.wounds, each))}{chest(4, `The realm: ${state.realm.toLocaleString()} of ${state.goal.toLocaleString()}`, realmReady, titanRealmChest)}</div>
    <small className="arcane-note">The realm’s chest also needs 300 wounds of your own.</small>
    {state.board.length > 0 && <><h3>Deepest wounds</h3><ol className="titan-board">{state.board.map((each, i) => <li key={`${each.name}-${i}`} className={each.mine ? 'is-mine' : ''}><b>{i + 1}</b><img src={characterPortrait(each.class, each.gender)} alt="" /><span>{each.name}<small>Level {each.level}</small></span><strong>{each.wounds.toLocaleString()}</strong></li>)}</ol></>}
  </>;
}

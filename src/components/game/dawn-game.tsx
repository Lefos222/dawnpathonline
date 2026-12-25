import { useCallback, useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { Castle, Swords, Wine, Shield, FlaskConical, Skull, Rabbit, Users, Trophy, Backpack, Settings, ChevronRight, ChevronLeft, ChevronDown, Coins, Gem, Flame, Clock, Sparkles, Crosshair, Moon, Menu, X, Volume2, VolumeX, LogOut, Plus, Dices, Check, ArrowLeft, ScrollText, Eye, LoaderCircle, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { art, races, classes, referenceArt, monsters, characterPortrait } from '@/lib/game-assets';
import { AttributePanel } from './attribute-panel';
import { BattlePanel } from './battle-panel';
import { Currency } from './currency';
import { ReferenceStage } from './reference-stage';
import { WorldPanel } from './world-panels';
import { WorldChat } from './world-chat';
import { gameAction } from '@/lib/game.functions';
import { attributeCost, statDefinitions, classPrimaryStats, instantCost, missionDefinitions, validName, cleanName, xpRequired, missionAwaitingSpace, type Character, type GameResponse } from '@/lib/game-rules';
import { catacombSecondsLeft, markCatacombFight } from '@/lib/catacomb-cooldown';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { ProgressionPanel } from './progression-panels';
import { playGameSound, setAudioLevels, startAmbientMusic, stopAmbientMusic, setAmbientTrack, setRoomAmbience, scheduleWolfHowls } from '@/lib/game-audio';
import { installCursorEffects } from '@/lib/cursor-effects';
import { installImageDragGuard } from '@/lib/image-drag-guard';
import { uiArt } from '@/lib/crafted-assets';
import {InnContracts} from './inn-contracts';
import { GemwrightPanel } from './arcane-panel';
import { LiveBattle } from './live-battle';
import { talentPoints } from '@/lib/rpg-rules';
import { OathsPanel, StoryPanel, TalentsPanel } from './path-panels';
import { TavernScene } from './tavern-scene';
import { WheelRoom } from './wheel-room';
import { DailyBoard } from './daily-board';
import { WeekendHerald } from './weekend-herald';
import { HoodedHerald } from './hooded-herald';
import { CharacterCreation } from './character-creation';
import { HeroOpening } from './hero-opening';
import { boardClaimable } from '@/lib/board-rules';
import { CastlePanel } from './castle-panel';
import { CatacombMap } from './catacomb-map';
import { QuestJourney } from './quest-journey';
import { StablePanel } from './stable-panel';
import { LoginGate, GateNotice, CharacterGate } from './gate-screens';
import { rosterAction } from '@/lib/game.functions';
import type { RosterEntry } from '@/lib/game-rules';
import { GameSettings, defaultPreferences, readPreferences, type GamePreferences } from './game-settings';
import { readWornTitle, writeWornTitle } from '@/lib/achievements';

const locations = [
  { name: 'Cathedral', subtitle: 'The heart of the eternal night', icon: Castle },
  { name: 'The Inn', subtitle: 'A warm hearth. A darker bargain.', icon: Wine },
  { name: 'The Dawn Path', subtitle: 'Ten shards. One sunrise.', icon: Castle },
  { name: 'Blood Oaths', subtitle: 'Promises kept in red', icon: Castle },
  { name: 'Talents', subtitle: 'The tree that never stops growing', icon: Castle },
  { name: 'The Sanctum', subtitle: 'Your power, forged in blood', icon: Shield },
  { name: 'Blood Arena', subtitle: 'Only the strong are remembered', icon: Swords },
  { name: 'The Armory', subtitle: 'Steel for the coming darkness', icon: Crosshair },
  { name: 'The Alchemist', subtitle: 'A remedy for every curse', icon: FlaskConical },
  { name: 'The Stable', subtitle: 'Ride beyond the black gates', icon: Rabbit },
  { name: 'Abyssal Catacombs', subtitle: 'What lies below should stay below', icon: Skull },
  { name: 'The Castle', subtitle: 'Raised brick by brick', icon: Castle },
  { name: 'Wheel of Fate', subtitle: 'Eight fates. One is yours.', icon: Castle },
  { name: 'The Hooded One', subtitle: 'Every heart has a price', icon: Castle },
  { name: 'The Gemwright', subtitle: 'Every stone remembers blood', icon: Castle },
  { name: 'The Coven', subtitle: 'Bound by blood, stronger together', icon: Users },
  { name: 'Hall of Fame', subtitle: 'Legends of the eternal night', icon: Trophy },
] as const;

function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }

export function DawnGame() {
  const [authReady,setAuthReady]=useState(false);
  const [contract,setContract]=useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState('The Inn');
  const [menu, setMenu] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [creationOpen, setCreationOpen] = useState(false);
  const [opening, setOpening] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences,setPreferences]=useState<GamePreferences>(defaultPreferences);
  const [preferencesReady,setPreferencesReady]=useState(false);
  const [wornTitle,setWornTitle]=useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(false);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<GameResponse['result']>();
  const [enteredUser,setEnteredUser]=useState<string|null>(null);
  const [newHero,setNewHero]=useState(false);
  const [pickedHero,setPickedHero]=useState('');
  const [gateBusy,setGateBusy]=useState(false);
  const [gateError,setGateError]=useState('');
  const rosterCall = useServerFn(rosterAction);
  const call = useServerFn(gameAction);
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['dawn-character', user?.id], queryFn: () => call({ data: { action: 'state', payload: {} } }), enabled: !!user, refetchInterval: 30000 });
  const character = state.data?.character ?? null;
  const roster = useQuery({ queryKey: ['dawn-roster', user?.id], queryFn: () => rosterCall({ data: { action: 'list' } }), enabled: !!user, refetchOnWindowFocus: false });
  const heroes = roster.data ?? [];
  const lands = useQuery({ queryKey: ['dawn-castle', user?.id], queryFn: () => call({ data: { action: 'wheelstate', payload: {} } }), enabled: !!user && !!character, refetchOnWindowFocus: false });
  const characterArt = characterPortrait(character?.class??'Shadow Assassin',character?.gender??'Female');
  const current = locations.find(l => l.name === location);
  const remaining = character?.activity ? Math.max(0, Math.ceil((Date.parse(character.activity.ends) - now - offset) / 1000)) : 0;
  const missionPaused = missionAwaitingSpace(character?.activity ?? null, remaining, character?.inventory.length ?? 0);
  const heartsReady = character?.hearts !== undefined;
  const catacombRest = now ? catacombSecondsLeft(now + offset) : 0;
  // A quest in progress takes over the Inn (and the Catacombs) with its travel screen.
  const onJourney = !!character && character.activity?.type === 'mission' && !creationOpen && ['The Inn','Abyssal Catacombs'].includes(location);
  const [gifts, setGifts] = useState(false);
  const greeted = useRef(false);
  const giftReady = !!character && now > 0 && boardClaimable(character, now + offset);
  // The board greets the player once per visit while today's gift is unclaimed.
  useEffect(() => { if (giftReady && enteredUser && !greeted.current) { greeted.current = true; setGifts(true); } }, [giftReady, enteredUser]);
  const [herald, setHerald] = useState(false);
  const heralded = useRef(false);
  const [whisper, setWhisper] = useState(false);
  const whispered = useRef(false);
  // When the Count leaves, the Hooded One whispers once per visit about the codes and surprises at his stall.
  const closeHerald = useCallback(() => { setHerald(false); if (!whispered.current) { whispered.current = true; setWhisper(true); } }, []);
  const closeWhisper = useCallback(() => setWhisper(false), []);
  // The Count rises once per visit to remind the player about the weekend event, then leaves.
  useEffect(() => {
    if (!enteredUser) { heralded.current = false; whispered.current = false; return; }
    if (!character || now <= 0 || heralded.current) return;
    heralded.current = true;
    setHerald(true);
  }, [character, enteredUser, now]);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) =>  {setUser(data.user);setAuthReady(true);});
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setUser(session?.user ?? null); setAuthOpen(false);if(event==='SIGNED_OUT')setEnteredUser(null);
        if (event !== 'SIGNED_OUT') void qc.invalidateQueries({ queryKey: ['dawn-character'] });
      }
    });
    const timer = setInterval(() => setNow(Date.now()), 1000); setNow(Date.now());
    return () => { data.subscription.unsubscribe(); clearInterval(timer); };
  }, [qc]);
  useEffect(()=>{ startAmbientMusic(); return stopAmbientMusic; },[]);
  useEffect(()=>{ setRoomAmbience(character && !creationOpen ? location : undefined); },[location,character?.id,creationOpen]);
  useEffect(()=>scheduleWolfHowls(),[]);
  useEffect(()=>installCursorEffects(),[]);
  useEffect(()=>installImageDragGuard(),[]);
  useEffect(()=>{ setWornTitle(readWornTitle()); },[]);
  useEffect(()=>{let raw:string|null=null;try{raw=localStorage.getItem('dawn-preferences');}catch{/* Storage may be blocked; the defaults apply. */}setPreferences(readPreferences(raw));setPreferencesReady(true);},[]);
  useEffect(()=>{if(!preferencesReady)return;setAmbientTrack(preferences.track);setAudioLevels({audio:preferences.audio,voices:preferences.voices,master:60,music:preferences.music,effects:preferences.effects,fire:preferences.fire??100,wind:preferences.wind??100,cave:preferences.cave??100,rain:preferences.rain??70});try{localStorage.setItem('dawn-preferences',JSON.stringify(preferences));}catch{/* Storage may be blocked; the settings then last for this visit. */}},[preferences,preferencesReady]);
  useEffect(() => { if (state.data) { setOffset(Date.parse(state.data.serverTime)-Date.now()); if (!state.data.character && user) setCreationOpen(true); } }, [state.data,user]);


  /** Character-screen actions: switch hero, park the active one to start another, or delete one. The game state is reloaded afterwards. */
  async function rosterDo(action: 'select'|'release'|'delete', hero?: RosterEntry, name?: string): Promise<boolean> {
    if (!user) return false;
    setGateBusy(true); setGateError('');
    try {
      const next = await rosterCall({ data: { action, id: hero?.id, name } });
      qc.setQueryData(['dawn-roster', user.id], next);
      qc.removeQueries({ queryKey: ['dawn-castle', user.id] });
      await state.refetch();
      return true;
    } catch (e) { setGateError(e instanceof Error ? e.message : 'The night is restless. Please try again.'); return false; }
    finally { setGateBusy(false); }
  }
  async function enterAs(hero: RosterEntry) {
    if (!user) return;
    if (!hero.active && !(await rosterDo('select', hero))) return;
    setNewHero(false); setCreationOpen(false); setResult(undefined); setEnteredUser(user.id); setLocation('The Inn'); startAmbientMusic();
  }
  type Action = Parameters<typeof call>[0]['data']['action'];
  /** Sends one game action and returns what the game answered, or nothing when it refused. */
  async function run(action: Action, payload: Record<string,string|number|boolean> = {}): Promise<GameResponse | undefined> {
    if (!user) { setAuthOpen(true); return undefined; }
    if (!character && action !== 'create') { setCreationOpen(true); return undefined; }
    // A resolved Catacomb battle starts the thirty-minute rest; missions are unaffected.
    const catacombFight = action === 'battle' && state.data?.character?.activity?.stage !== undefined;
    setBusy(true); setError('');
    try {
      const response = await call({ data: { action, payload } });
      qc.setQueryData(['dawn-character',user.id],response);
      // Heart drops land in the database through the reward transaction, so pull the settled character back in.
      if (['battle','hunt','arena','redeem'].includes(action)) void qc.invalidateQueries({ queryKey: ['dawn-character', user.id] });
      if (response.castle) qc.setQueryData<GameResponse>(['dawn-castle',user.id],previous=>({...response,wheel:response.wheel??previous?.wheel??{spins:0}}));
      setOffset(Date.parse(response.serverTime)-Date.now());
      if (catacombFight) markCatacombFight(Date.parse(response.serverTime));
      if (response.result?.title) { setResult(response.result); playGameSound(response.result.log?.length?'battle':response.result.victory===false?'defeat':'reward'); }
      const beforeLevel = state.data?.character?.level ?? 1;
      const afterLevel = response.character?.level ?? beforeLevel;
      if (afterLevel > beforeLevel) playGameSound('levelup',location);
      else if (action==='potionbuy') playGameSound('potion');
      else if (['gearbuy','mount','castlebuild','castlefinish','castlerecruit'].includes(action)) playGameSound('purchase');
      else if (response.result?.foe) playGameSound(response.result.foe.loot ? 'loot' : response.result.foe.won ? 'victory' : 'defeat', location);
      else if (response.result?.raid) playGameSound(response.result.raid.won ? 'victory' : 'defeat', location);
      else if (response.result?.gain) playGameSound(response.result.gain.kind === 'wood' ? 'gatherWood' : response.result.gain.kind === 'stone' ? 'gatherStone' : response.result.gain.kind === 'gold' ? 'gatherGold' : 'reward');
      else if (response.result?.gains) playGameSound(response.result.gains.gold ? 'gatherGold' : response.result.gains.wood ? 'gatherWood' : response.result.gains.stone ? 'gatherStone' : 'reward');
      else if (response.result?.loot) playGameSound('loot',location);
      if (action === 'create') { setOpening(response.character?.name ?? String(payload['name'] ?? 'stranger')); setCreationOpen(false);setNewHero(false);setEnteredUser(user.id); setLocation('The Inn'); void qc.invalidateQueries({ queryKey: ['dawn-roster', user.id] }); }
      return response;
    } catch (e) { setError(e instanceof Error ? e.message : 'The night is restless. Please try again.'); playGameSound('error',location); return undefined; }
    finally { setBusy(false); }
  }
  async function act(action: Action, payload: Record<string,string|number|boolean> = {}) { await run(action, payload); }
  function go(name: string) {
    playGameSound(name==='Inventory'?'inventory':'navigate');setLocation(name); setMenu(false); setError('');
  }
  function wearTitle(next: string) { setWornTitle(next); writeWornTitle(next); }
  async function signIn() {
    setBusy(true); setError('');
    try { const response = await lovable.auth.signInWithOAuth('google',{ redirect_uri: window.location.origin }); if (response.error) setError(response.error.message); }
    catch { setError('Google sign-in could not open. Please try again.'); }
    finally { setBusy(false); }
  }
  const time = `${Math.floor(remaining/3600) ? `${Math.floor(remaining/3600)}:` : ''}${String(Math.floor(remaining/60)%60).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;

  if(!authReady||!user)return <LoginGate ready={authReady} busy={busy} error={error} onSignIn={()=>void signIn()}/>;
  if(state.isPending||roster.isPending)return <GateNotice title="Finding your bloodline…"><LoaderCircle className="animate-spin gate-spinner"/></GateNotice>;
  if(state.isError&&!character)return <GateNotice title="The realm did not answer"><p role="alert">Your character could not be loaded. The night may be restless.</p><Button className="gothic-button" disabled={state.isFetching} onClick={()=>void state.refetch()}>{state.isFetching?<LoaderCircle className="animate-spin"/>:<ChevronRight/>}Try again</Button><Button variant="ghost" onClick={()=>void supabase.auth.signOut()}><LogOut/>Sign out</Button></GateNotice>;
  if(enteredUser!==user.id&&heroes.length>0&&!newHero)return <CharacterGate roster={heroes} picked={pickedHero} title={wornTitle} busy={gateBusy} error={gateError} onPick={id=>{setGateError('');setPickedHero(id);}} onEnter={hero=>void enterAs(hero)} onNew={()=>{void (async()=>{if(await rosterDo('release')){setNewHero(true);setCreationOpen(true);}})();}} onDelete={(hero,typed)=>{void (async()=>{if(await rosterDo('delete',hero,typed))setPickedHero('');})();}} onSwitch={()=>void supabase.auth.signOut()}/>;
  return <div className={`dawn-app${preferences.largeText?' text-large':''}${preferences.motion?'':' calm-effects'}`}>
    {opening&&<HeroOpening name={opening} onDone={()=>setOpening('')}/>}
    <ReferenceStage location={location} character={character} characterArt={characterArt} creation={creationOpen} signedIn={!!user} onGo={name=>{if(character){setCreationOpen(false);go(name);}}} onCreation={()=>setCreationOpen(true)} onSignIn={()=>setAuthOpen(true)} onSettings={()=>setSettingsOpen(true)} onCloseCreation={()=>{if(character)setCreationOpen(false);}} onRefill={()=>act('refill')} busy={busy} title={wornTitle} effects={preferences.motion} alerts={[...(character?.activity&&remaining===0&&!missionPaused?['The Inn']:[]),...(character&&talentPoints(character).left>0?['Talents']:[])]} worldLayer={creationOpen||!character||result?undefined:<>{herald&&!character.fight&&<WeekendHerald now={now+offset} onClose={closeHerald}/>}{whisper&&!herald&&!character.fight&&location!=='The Hooded One'&&<HoodedHerald name={character.name} onVisit={()=>{setWhisper(false);go('The Hooded One');}} onClose={closeWhisper}/>}{gifts&&!character.fight&&<DailyBoard character={character} now={now+offset} busy={busy} run={action=>run(action)} onClose={()=>setGifts(false)}/>}{location==='The Inn'?<TavernScene character={character} busy={busy} act={act} boardOpen={board} onBoard={()=>setBoard(open=>!open)} giftReady={giftReady} onGifts={()=>setGifts(true)} onRefill={()=>act('refill')}/>:location==='The Castle'?<CastlePanel character={character} castle={lands.data?.castle} busy={busy} now={now+offset} run={run}/>:location==='Wheel of Fate'?<WheelRoom character={character} spins={lands.data?.wheel?.spins} run={run} onLeave={()=>go('The Inn')}/>:undefined}</>} creationChildren={<CharacterCreation busy={busy} error={error} onCreate={payload=>act('create',payload)} onBack={heroes.length>0?()=>{setError('');setNewHero(false);setEnteredUser(null);}:undefined}/>}>
    <div key={location} className={`reference-content ${creationOpen?'hidden':''} ${['The Inn','The Castle','Wheel of Fate','Cathedral'].includes(location)?'scene-clear':''}`}>
      {error && <div role="alert" className="game-error">{error}<Button variant="ghost" size="icon" aria-label="Dismiss error" onClick={() => setError('')}><X/></Button></div>}
      {state.error && <div className="game-error" role="alert">Your character could not be loaded.<Button variant="ghost" onClick={() => state.refetch()}>Try again</Button></div>}
      {character?.activity && !onJourney && <section className="active-mission"><div className="active-icon"><Clock/></div><div><span className="eyebrow">{remaining ? 'ACTIVITY IN PROGRESS' : 'ACTIVITY COMPLETE'}</span><h2>{character.activity.name}</h2></div><strong className="countdown">{time}</strong>{remaining ? character.activity.type==='mission' ? <Button className="gothic-button" disabled={busy || (heartsReady && (character.hearts ?? 0) < instantCost(remaining))} onClick={() => act('instant')}>Finish now <Currency kind={heartsReady ? 'hearts' : 'petals'} amount={instantCost(remaining)}/></Button> : <Button variant="outline" disabled={busy} onClick={() => act('cancel')}>Abandon shift</Button> : missionPaused ? <div className="mission-paused" role="status"><Backpack/><span>Backpack full — the mission is paused<small>Sell or equip an item and it resumes by itself.</small></span></div> : <Button className="gothic-button" disabled={busy} onClick={() => act(character.activity?.type==='mission' ? 'battle' : 'complete')}>{character.activity.type==='mission' ? 'Enter battle' : 'Collect Gold'}<Swords/></Button>}</section>}
      {location === 'The Inn' && board && character && <InnContracts character={character} busy={busy} onRefill={()=>void act('refill')} onClose={()=>setBoard(false)} onAccept={(id,contract)=>{void act('mission',{id,name:contract.name,look:contract.look,lean:contract.lean});setBoard(false);}}/>}
      {location === 'The Sanctum' && character && <AttributePanel character={character} busy={busy} act={act}/>}
      {['Inventory','The Armory'].includes(location)&&<ProgressionPanel location={location} character={character} busy={busy} act={act}/>}
      {location==='The Gemwright'&&character&&<GemwrightPanel character={character} busy={busy} now={now+offset} run={run}/>}
      {location==='The Dawn Path'&&character&&<StoryPanel character={character} busy={busy} run={run} now={now+offset}/>}
      {location==='Talents'&&character&&<TalentsPanel character={character} busy={busy} run={run}/>}
      {location==='Blood Oaths'&&character&&<OathsPanel character={character} busy={busy} run={run} now={now+offset} onGo={go}/>}
      {location==='The Stable'&&<StablePanel character={character} busy={busy} run={run}/>}

      <WorldPanel location={location} character={character} busy={busy} act={act} redeem={code=>run('redeem',{code})} userId={user?.id??null} onSignIn={()=>setAuthOpen(true)} now={now+offset} onGo={go} title={wornTitle} onTitle={wearTitle}/>
      {location==='Cathedral'&&character&&<section className="daily-section"><div><CalendarDays/><div><h2>The daily board</h2><p>{giftReady?'Today’s gift is waiting.':'Today’s gift is claimed. Return tomorrow.'}</p></div></div><Button className="gothic-button" onClick={()=>setGifts(true)}>Open the board</Button></section>}
    </div>
    {!creationOpen&&!['The Coven','Mail','Hall of Fame','The Castle','Wheel of Fate','Inventory','The Gemwright','The Dawn Path','Blood Oaths','Talents'].includes(location)&&!character?.fight&&<WorldChat userId={user?.id??null} onSignIn={()=>setAuthOpen(true)}/>}
    {character&&!creationOpen&&!result&&location==='Abyssal Catacombs'&&!onJourney&&<CatacombMap character={character} busy={busy} rest={catacombRest} onFight={stage=>void act('hunt',{slot:stage})}/>}
    {character?.fight&&!creationOpen&&!result&&<LiveBattle key={`${character.fight.kind}:${character.fight.step??character.fight.week??`${character.fight.x}:${character.fight.y}`}`} fight={character.fight} character={character} busy={busy} error={error} onMove={(move,turn)=>void run('fightturn',{move,turn})} onClose={()=>void run('fightclose')}/>}
    {character&&onJourney&&!result&&!character.fight&&<QuestJourney character={character} remaining={remaining} paused={missionPaused} busy={busy} hearts={heartsReady} onSkip={()=>void act('instant')} onBattle={()=>void act('battle')}/>}
    {result&&character&&(result.log?.length?<BattlePanel key={result.title+String(result.maxHp)} result={result} character={character} onClose={()=>setResult(undefined)} onRepeat={undefined}/>:<div className="in-frame-result" role="dialog" aria-label={result.title??'Reward'}><h2>{result.title}</h2><div className="result-rewards">{result.gift?<><Currency kind="gold" amount={result.gift.gold}/><Currency kind="petals" amount={result.gift.petals}/><Currency kind="hearts" amount={result.gift.hearts}/></>:<><Currency amount={result.gold??0}/><span><Sparkles/>{result.xp??0} XP</span></>}</div><Button className="gothic-button" onClick={()=>setResult(undefined)}>Continue<ChevronRight/></Button></div>)}
    {authOpen&&<div className="in-frame-result auth-modal" role="dialog" aria-label="Sign in"><Button variant="ghost" size="icon" className="result-close" aria-label="Close sign in" onClick={()=>setAuthOpen(false)}><X/></Button><h2>Answer the night’s call</h2><p>Your bloodline. Your character. Your destiny.</p><img src={art.logo} alt="DAWN PATH"/><p className="modal-copy">The cathedral gates await. Enter the eternal night with your Google account.</p><Button className="google-button" disabled={busy} onClick={signIn}>{busy ? <LoaderCircle className="animate-spin"/> : <GoogleMark/>}Continue with Google</Button>{error && <p role="alert" className="text-destructive">{error}</p>}<span className="auth-footnote"><Shield size={13}/> One account. Three characters. One shared world.</span></div>}

    {settingsOpen&&<GameSettings hero={character?`${character.name}, level ${character.level}`:undefined} preferences={preferences} onChange={setPreferences} onClose={()=>setSettingsOpen(false)} onCharacters={()=>{setSettingsOpen(false);setResult(undefined);setGateError('');setPickedHero('');setEnteredUser(null);void roster.refetch();}} onSignOut={()=>{void (async()=>{await qc.cancelQueries();qc.clear();await supabase.auth.signOut();setSettingsOpen(false);setCreationOpen(false);setResult(undefined);setLocation('Cathedral');})();}}/>}
    </ReferenceStage>

  </div>;
}

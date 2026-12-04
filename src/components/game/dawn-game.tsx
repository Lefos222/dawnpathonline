import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { ChevronRight, Clock, Dices, LoaderCircle, LogOut, Shield, Sparkles, Swords, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { art, races, classes, referenceArt, monsters, characterPortrait } from '@/lib/game-assets';
import { BattlePanel } from './battle-panel';
import { Currency } from './currency';
import { ReferenceStage } from './reference-stage';
import { WorldPanel } from './world-panels';
import { WorldChat } from './world-chat';
import { gameAction } from '@/lib/game.functions';
import { attributeCost, statDefinitions, classPrimaryStats, instantCost, missionDefinitions, validName, xpRequired, type Character, type GameResponse } from '@/lib/game-rules';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { ProgressionPanel, DailyReward } from './progression-panels';
import { CharacterSheet } from './character-sheet';
import { SkillsPanel } from './skills-panel';
import { TravelPanel } from './travel-panel';
import { playGameSound, setAudioLevels, startAmbientMusic, stopAmbientMusic, setAmbientTrack } from '@/lib/game-audio';
import { installCursorEffects } from '@/lib/cursor-effects';
import { uiArt } from '@/lib/crafted-assets';
import { InnGambler } from './inn-gambler';
import {InnContracts} from './inn-contracts';
import {ToiletGuard} from './toilet-guard';
import { GameSettings, defaultPreferences, type GamePreferences } from './game-settings';
import { readWornTitle, writeWornTitle } from '@/lib/achievements';

const LAST_LOCATION_KEY = 'dawn-last-location';
const RECENT_LOCATIONS_KEY = 'dawn-recent-travels';
const DESTINATIONS = new Set(['The Inn', 'Cathedral', 'The Sanctum', 'Blood Arena', 'The Armory', 'The Alchemist', 'The Stable', 'Abyssal Catacombs', 'The Coven', 'Hall of Fame', 'Mail', 'Inventory', 'Skills', 'Travel']);

function readLastLocation() {
  try {
    const saved = localStorage.getItem(LAST_LOCATION_KEY);
    return saved && DESTINATIONS.has(saved) ? saved : 'The Inn';
  } catch {
    return 'The Inn';
  }
}

function readRecentLocations() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_LOCATIONS_KEY) ?? '[]') as unknown;
    return Array.isArray(saved) ? saved.filter((name): name is string => typeof name === 'string' && DESTINATIONS.has(name)).slice(0, 6) : [];
  } catch {
    return [];
  }
}

function storeRecentLocations(next: string[]) {
  try {
    localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; recent travel is a convenience, not progress.
  }
}

function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }

export function DawnGame() {
  const [authReady,setAuthReady]=useState(false);
  const [contract,setContract]=useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState('The Inn');
  const [menu, setMenu] = useState(false);
  const [recent, setRecent] = useState<string[]>(readRecentLocations);
  const [authOpen, setAuthOpen] = useState(false);
  const [creationOpen, setCreationOpen] = useState(false);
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
  const call = useServerFn(gameAction);
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['dawn-character', user?.id], queryFn: () => call({ data: { action: 'state', payload: {} } }), enabled: !!user, refetchInterval: 30000 });
  const character = state.data?.character ?? null;
  const characterArt = characterPortrait(character?.class??'Shadow Assassin',character?.gender??'Female');
  const remaining = character?.activity ? Math.max(0, Math.ceil((Date.parse(character.activity.ends) - now - offset) / 1000)) : 0;
  const dailyClaimed = !!character && character.daily_date === new Date(now + offset).toISOString().slice(0, 10);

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
  useEffect(()=>installCursorEffects(),[]);
  useEffect(()=>{ setWornTitle(readWornTitle()); },[]);
  useEffect(()=>{try{const raw=localStorage.getItem('dawn-preferences');if(raw){const saved=JSON.parse(raw);setPreferences({audio:saved.audio!==false,music:typeof saved.music==='number'?Math.max(0,Math.min(100,saved.music)):35,effects:typeof saved.effects==='number'?Math.max(0,Math.min(100,saved.effects)):60,track:saved.track==='original'?'original':'legend'});}}catch{/* Unreadable preferences fall back to the defaults. */}setPreferencesReady(true);},[]);
  useEffect(()=>{if(!preferencesReady)return;setAmbientTrack(preferences.track);setAudioLevels({audio:preferences.audio,master:60,music:preferences.music,effects:preferences.effects});try{localStorage.setItem('dawn-preferences',JSON.stringify(preferences));}catch{/* Storage may be blocked; the settings then last for this visit. */}},[preferences,preferencesReady]);
  useEffect(() => { if (state.data) { setOffset(Date.parse(state.data.serverTime)-Date.now()); if (!state.data.character && user) setCreationOpen(true); } }, [state.data,user]);


  async function act(action: Parameters<typeof call>[0]['data']['action'], payload: Record<string,string|number|boolean> = {}) {
    if (!user) { setAuthOpen(true); return; }
    if (!character && action !== 'create') { setCreationOpen(true); return; }
    setBusy(true); setError('');
    try {
      const response = await call({ data: { action, payload } });
      qc.setQueryData(['dawn-character',user.id],response);
      setOffset(Date.parse(response.serverTime)-Date.now());
      if (response.result?.title) { setResult(response.result); playGameSound(response.result.log?.length?'battle':response.result.victory===false?'defeat':'reward'); }
      const beforeLevel = state.data?.character?.level ?? 1;
      const afterLevel = response.character?.level ?? beforeLevel;
      if (afterLevel > beforeLevel) playGameSound('levelup',location);
      else if (action==='potionbuy') playGameSound('potion');
      else if (['gearbuy','mount'].includes(action)) playGameSound('purchase');
      else if (response.result?.loot) playGameSound('loot',location);
      if (action === 'create') { setCreationOpen(false);setEnteredUser(user.id); setLocation('The Inn'); }
    } catch (e) { setError(e instanceof Error ? e.message : 'The night is restless. Please try again.'); playGameSound('error',location); }
    finally { setBusy(false); }
  }
  function go(name: string, missions = false) {
    playGameSound(name==='Inventory'?'inventory':'navigate');
    setLocation(name);
    setBoard(missions && name === 'The Inn');
    setMenu(false);
    setError('');
    try { localStorage.setItem(LAST_LOCATION_KEY, name); } catch { /* Storage may be blocked; the last screen simply resets. */ }
    if (name !== 'Travel' && DESTINATIONS.has(name)) {
      setRecent(previous => {
        const next = [name, ...previous.filter(entry => entry !== name)].slice(0, 6);
        storeRecentLocations(next);
        return next;
      });
    }
  }
  function wearTitle(next: string) { setWornTitle(next); writeWornTitle(next); }
  async function signIn() {
    setBusy(true); setError('');
    try { const response = await lovable.auth.signInWithOAuth('google',{ redirect_uri: window.location.origin }); if (response.error) setError(response.error.message); }
    catch { setError('Google sign-in could not open. Please try again.'); }
    finally { setBusy(false); }
  }
  const time = `${Math.floor(remaining/3600) ? `${Math.floor(remaining/3600)}:` : ''}${String(Math.floor(remaining/60)%60).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;

  if(!authReady||!user)return <div className="dawn-app login-screen"><img className="login-world" src={referenceArt.hub} alt="Moonlit DAWN PATH cathedral"/><div className="login-vignette"/><div className="login-content"><img className="login-logo" src={art.logo} alt="DAWN PATH"/><h1>DAWN PATH</h1>{!authReady?<LoaderCircle className="animate-spin" aria-label="Opening the gates"/>:<><p>The eternal night awaits.</p><Button className="google-button" disabled={busy} onClick={signIn}>{busy?<LoaderCircle className="animate-spin"/>:<GoogleMark/>}Continue with Google</Button>{error&&<p role="alert" className="text-destructive">{error}</p>}</>}</div></div>;
  if(state.isPending)return <div className="dawn-app login-screen"><img className="login-world" src={referenceArt.hub} alt="Moonlit cathedral"/><div className="login-content"><LoaderCircle className="animate-spin"/><h2>Finding your bloodline…</h2></div></div>;
  if(state.isError&&!character)return <div className="dawn-app login-screen"><img className="login-world" src={referenceArt.hub} alt="Moonlit cathedral"/><div className="login-vignette"/><div className="login-content"><h1>DAWN PATH</h1><h2>The realm did not answer</h2><p role="alert">Your character could not be loaded. The night may be restless.</p><Button className="gothic-button" disabled={state.isFetching} onClick={()=>void state.refetch()}>{state.isFetching?<LoaderCircle className="animate-spin"/>:<ChevronRight/>}Try again</Button><Button variant="ghost" onClick={()=>void supabase.auth.signOut()}><LogOut/>Sign out</Button></div></div>;
  if(character&&enteredUser!==user.id)return <div className="dawn-app login-screen character-selection"><img className="login-world" src={referenceArt.hub} alt="Moonlit cathedral"/><div className="login-vignette"/><div className="selection-content"><img className="selection-logo" src={art.logo} alt="DAWN PATH"/><h1>Choose your character</h1><div className="selection-portrait"><img src={characterArt} alt={`${character.gender} ${character.class}`}/><div className="portrait-ornament"/></div><h2>{character.name}</h2><p>Level {character.level} · {character.race} · {character.class}</p><Button className="gothic-button" onClick={()=>{setEnteredUser(user.id);setLocation(readLastLocation());startAmbientMusic();}}>Enter the realm<ChevronRight/></Button><Button variant="ghost" onClick={()=>supabase.auth.signOut()}><LogOut/>Switch account</Button></div></div>;
  return <div className="dawn-app">
    <ReferenceStage location={location} character={character} characterArt={characterArt} creation={creationOpen} signedIn={!!user} boardOpen={board} onGo={(name,missions)=>{if(character){setCreationOpen(false);go(name,missions);}}} onCreation={()=>setCreationOpen(true)} onSignIn={()=>setAuthOpen(true)} onSettings={()=>setSettingsOpen(true)} onBoard={()=>{setBoard(!board);}} onCloseCreation={()=>{if(character)setCreationOpen(false);}} onRefill={()=>act('refill')} busy={busy} title={wornTitle} worldLayer={location==='The Inn'&&!creationOpen&&!board&&character&&!result?<><InnGambler character={character} busy={busy} act={act}/><ToiletGuard character={character} busy={busy} act={act}/></>:undefined} creationChildren={<CharacterCreation busy={busy} error={error} onCreate={payload=>act('create',payload)}/>}>
    <div key={location} className={`reference-content ${creationOpen?'hidden':''} ${location==='The Inn'?'inn-live-scene':location==='Cathedral'?'scene-clear':''}`}>
      {error && <div role="alert" className="game-error">{error}<Button variant="ghost" size="icon" aria-label="Dismiss error" onClick={() => setError('')}><X/></Button></div>}
      {state.error && <div className="game-error" role="alert">Your character could not be loaded.<Button variant="ghost" onClick={() => state.refetch()}>Try again</Button></div>}
      {character?.activity && <section className="active-mission"><div className="active-icon"><Clock/></div><div><span className="eyebrow">{remaining ? 'ACTIVITY IN PROGRESS' : 'ACTIVITY COMPLETE'}</span><h2>{character.activity.name}</h2></div><strong className="countdown">{time}</strong>{remaining ? character.activity.type==='mission' ? <Button className="gothic-button" disabled={busy} onClick={() => act('instant')}>Finish now <Currency kind="petals" amount={instantCost(remaining)}/></Button> : <Button variant="outline" disabled={busy} onClick={() => act('cancel')}>Abandon shift</Button> : <Button className="gothic-button" disabled={busy} onClick={() => act(character.activity?.type==='mission' ? 'battle' : 'complete')}>{character.activity.type==='mission' ? 'Enter battle' : 'Collect Gold'}<Swords/></Button>}</section>}
      {location === 'The Inn' && board && character && <InnContracts character={character} busy={busy} onClose={()=>setBoard(false)} onAccept={id=>{void act('mission',{id});setBoard(false);}}/>}
      {location === 'The Sanctum' && character && <CharacterSheet character={character} busy={busy} title={wornTitle} act={act} onGo={go}/>}
      {location === 'Skills' && character && <SkillsPanel character={character} onGo={go}/>}
      {location === 'Travel' && <TravelPanel location={location} recent={recent} onGo={go} onMissions={()=>go('The Inn', true)}/>}
      {['Inventory','The Armory','The Stable'].includes(location)&&<ProgressionPanel location={location} character={character} busy={busy} act={act}/>}

      <WorldPanel location={location} character={character} busy={busy} act={act} userId={user?.id??null} onSignIn={()=>setAuthOpen(true)} now={now+offset} onGo={go} title={wornTitle} onTitle={wearTitle}/>
      {location==='Cathedral'&&character&&<DailyReward character={character} busy={busy} claimable={!dailyClaimed} onClaim={()=>act('daily')}/>}
    </div>
    {!creationOpen&&!['The Coven','Mail','Hall of Fame','Skills','Travel'].includes(location)&&<WorldChat userId={user?.id??null} onSignIn={()=>setAuthOpen(true)}/>}
    {result&&character&&(result.log?.length?<BattlePanel key={result.title+String(result.maxHp)} result={result} character={character} onClose={()=>setResult(undefined)} onRepeat={location==='Abyssal Catacombs'&&result.monster!==undefined?()=>{const slot=result.monster??0;setResult(undefined);void act('hunt',{slot});}:undefined}/>:<div className="in-frame-result" role="dialog" aria-label={result.title??'Reward'}><h2>{result.title}</h2><div className="result-rewards"><Currency amount={result.gold??0}/><span><Sparkles/>{result.xp??0} XP</span></div><Button className="gothic-button" onClick={()=>setResult(undefined)}>Continue<ChevronRight/></Button></div>)}
    {authOpen&&<div className="in-frame-result auth-modal" role="dialog" aria-label="Sign in"><Button variant="ghost" size="icon" className="result-close" aria-label="Close sign in" onClick={()=>setAuthOpen(false)}><X/></Button><h2>Answer the night’s call</h2><p>Your bloodline. Your character. Your destiny.</p><img src={art.logo} alt="DAWN PATH"/><p className="modal-copy">The cathedral gates await. Enter the eternal night with your Google account.</p><Button className="google-button" disabled={busy} onClick={signIn}>{busy ? <LoaderCircle className="animate-spin"/> : <GoogleMark/>}Continue with Google</Button>{error && <p role="alert" className="text-destructive">{error}</p>}<span className="auth-footnote"><Shield size={13}/> One account. One character. One shared world.</span></div>}

    {settingsOpen&&<GameSettings preferences={preferences} onChange={setPreferences} onClose={()=>setSettingsOpen(false)} onSignOut={()=>{void (async()=>{await qc.cancelQueries();qc.clear();await supabase.auth.signOut();setSettingsOpen(false);setCreationOpen(false);setResult(undefined);setLocation('Cathedral');})();}}/>}
    </ReferenceStage>

  </div>;
}

function CharacterCreation({busy,error,onCreate}:{busy:boolean;error:string;onCreate:(payload:Record<string,string>)=>void}) {
  const [race,setRace]=useState('Human'); const [chosenClass,setClass]=useState('Plague Bringer'); const [gender,setGender]=useState('Female'); const [name,setName]=useState('');
  const selected=classes.find(c=>c.name===chosenClass) ?? classes[2];
  const orderedRaces=[races[0],races[1],races[3],races[2]];
  const orderedClasses=[classes[2],classes[0],classes[1],classes[3]];
  const preview=characterPortrait(chosenClass,gender);
  return <form className="reference-character-form" onSubmit={e=>{e.preventDefault();if(validName(name))onCreate({name,race,class:chosenClass,gender});}}>
    <div className="reference-creation-title"><img src={uiArt.title} alt=""/><h2>CHOOSE YOUR NAME AND CHARACTER!</h2></div>
    <div className="reference-selections">
      <h3>RACE</h3><div className="reference-choice-grid">{orderedRaces.map(r=><Button key={r.name} variant="ghost" type="button" className={`reference-choice ${race===r.name?'selected':''}`} onClick={()=>setRace(r.name)} aria-pressed={race===r.name}><img src={r.image} alt=""/><span>{r.name}</span></Button>)}</div>
      <h3>CLASS</h3><div className="reference-choice-grid">{orderedClasses.map(c=><Button key={c.name} variant="ghost" type="button" className={`reference-choice ${chosenClass===c.name?'selected':''}`} onClick={()=>setClass(c.name)} aria-pressed={chosenClass===c.name}><img src={characterPortrait(c.name,gender)} alt=""/><span>{c.name}</span></Button>)}</div>
      <div className="reference-class-copy"><strong>{selected.name.toUpperCase()}:</strong><p>{selected.description.toUpperCase()}</p></div>
    </div>
    <div className="reference-character-preview"><h3>YOUR CHARACTER</h3><div className="reference-portrait"><div className="portrait-ornament"/><img className="reference-portrait-face" src={preview} alt={`${gender} ${race} ${chosenClass}`}/><div className="reference-gender">{['Female','Male'].map(g=><Button key={g} variant="ghost" type="button" className={gender===g?'selected':''} aria-label={g} aria-pressed={gender===g} onClick={()=>setGender(g)}>{g==='Female'?'♀':'♂'}</Button>)}</div></div><label htmlFor="character-name">YOUR NAME</label><div className="reference-name"><img src={referenceArt.name} alt=""/><input id="character-name" aria-label="YOUR NAME" value={name} onChange={e=>setName(e.target.value)} minLength={3} maxLength={16} pattern="[A-Za-z0-9]{3,16}" required autoComplete="off"/><Button variant="ghost" type="button" aria-label="Generate character name" onClick={()=>setName(['Nyx','Vesper','Morrigan','Ashborn'][Math.floor(Math.random()*4)]??'Nyx')}><Dices/></Button></div></div>
    {error&&<p className="reference-creation-error" role="alert">{error}</p>}
    <Button variant="ghost" className="reference-save" type="submit" aria-label="Save & enter" disabled={busy||!validName(name)}><img src={referenceArt.save} alt="Save & enter"/></Button>
  </form>;
}

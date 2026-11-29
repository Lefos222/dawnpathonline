import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { Castle, Swords, Wine, Shield, FlaskConical, Skull, Rabbit, Users, Trophy, Backpack, Settings, ChevronRight, ChevronDown, Coins, Gem, Flame, Clock, Sparkles, Crosshair, Moon, Menu, X, Volume2, VolumeX, LogOut, Plus, Dices, Check, ArrowLeft, ScrollText, Eye, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { art, races, classes, referenceArt, monsters, characterPortrait } from '@/lib/game-assets';
import { ReferenceStage } from './reference-stage';
import { WorldPanel } from './world-panels';
import { WorldChat } from './world-chat';
import { gameAction } from '@/lib/game.functions';
import { attributeCost, statDefinitions, classPrimaryStats, instantCost, missionDefinitions, validName, xpRequired, type Character, type GameResponse } from '@/lib/game-rules';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { ProgressionPanel, DailyReward } from './progression-panels';
import { playGameSound, setAudioLevels } from '@/lib/game-audio';

const locations = [
  { name: 'Cathedral', subtitle: 'The heart of the eternal night', icon: Castle },
  { name: 'The Inn', subtitle: 'A warm hearth. A darker bargain.', icon: Wine },
  { name: 'The Sanctum', subtitle: 'Your power, forged in blood', icon: Shield },
  { name: 'Blood Arena', subtitle: 'Only the strong are remembered', icon: Swords },
  { name: 'Night Watch', subtitle: 'Keep watch until the dawn', icon: Eye },
  { name: 'The Armory', subtitle: 'Steel for the coming darkness', icon: Crosshair },
  { name: 'The Alchemist', subtitle: 'A remedy for every curse', icon: FlaskConical },
  { name: 'The Stable', subtitle: 'Ride beyond the black gates', icon: Rabbit },
  { name: 'Abyssal Catacombs', subtitle: 'What lies below should stay below', icon: Skull },
  { name: 'The Coven', subtitle: 'Bound by blood, stronger together', icon: Users },
  { name: 'Hall of Fame', subtitle: 'Legends of the eternal night', icon: Trophy },
] as const;

function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }

export function DawnGame() {
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState('Cathedral');
  const [menu, setMenu] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [creationOpen, setCreationOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(false);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<GameResponse['result']>();
  const [battleStep, setBattleStep] = useState(0);
  const [hours, setHours] = useState(1);
  const call = useServerFn(gameAction);
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['dawn-character', user?.id], queryFn: () => call({ data: { action: 'state', payload: {} } }), enabled: !!user, refetchInterval: 30000 });
  const character = state.data?.character ?? null;
  const characterArt = characterPortrait(character?.class??'Shadow Assassin',character?.gender??'Female');
  const current = locations.find(l => l.name === location);
  const remaining = character?.activity ? Math.max(0, Math.ceil((Date.parse(character.activity.ends) - now - offset) / 1000)) : 0;
  const turns = result?.log ?? [];
  const turn = turns[Math.max(0,battleStep-1)];
  const battleFinished = !turns.length || battleStep >= turns.length;

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setUser(data.user));
    void supabase.from('profiles').select('settings').maybeSingle().then(({data})=>{ if(data?.settings && typeof data.settings==='object' && !Array.isArray(data.settings)) setSound(data.settings['audio'] !== false); });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setUser(session?.user ?? null); setAuthOpen(false);
        if (event !== 'SIGNED_OUT') void qc.invalidateQueries({ queryKey: ['dawn-character'] });
      }
    });
    const timer = setInterval(() => setNow(Date.now()), 1000); setNow(Date.now());
    return () => { data.subscription.unsubscribe(); clearInterval(timer); };
  }, [qc]);
  useEffect(()=>{ setAudioLevels({audio:sound,master:60,music:35,effects:60}); },[sound]);
  useEffect(() => { if (state.data) { setOffset(Date.parse(state.data.serverTime)-Date.now()); if (!state.data.character && user) setCreationOpen(true); } }, [state.data,user]);
  useEffect(() => {
    if (!turns.length || battleFinished) return;
    const timer = setInterval(() => setBattleStep(s => Math.min(turns.length,s+1)),800);
    return () => clearInterval(timer);
  }, [turns.length,battleFinished]);

  async function act(action: Parameters<typeof call>[0]['data']['action'], payload: Record<string,string|number|boolean> = {}) {
    playGameSound('click',location);
    if (!user) { setAuthOpen(true); return; }
    if (!character && action !== 'create') { setCreationOpen(true); return; }
    setBusy(true); setError('');
    try {
      const response = await call({ data: { action, payload } });
      qc.setQueryData(['dawn-character',user.id],response);
      setOffset(Date.parse(response.serverTime)-Date.now());
      if (response.result?.title) { setResult(response.result); setBattleStep(0); playGameSound(action==='battle'||action==='arena'?'battle':'reward',location); }
      if (action === 'create') { setCreationOpen(false); setLocation('Cathedral'); }
    } catch (e) { setError(e instanceof Error ? e.message : 'The night is restless. Please try again.'); playGameSound('error',location); }
    finally { setBusy(false); }
  }
  function go(name: string) { playGameSound('click',name);setLocation(name); setMenu(false); setError(''); }
  async function signIn() {
    setBusy(true); setError('');
    try { const response = await lovable.auth.signInWithOAuth('google',{ redirect_uri: window.location.origin }); if (response.error) setError(response.error.message); }
    catch { setError('Google sign-in could not open. Please try again.'); }
    finally { setBusy(false); }
  }
  const time = `${Math.floor(remaining/3600) ? `${Math.floor(remaining/3600)}:` : ''}${String(Math.floor(remaining/60)%60).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;

  return <div className="dawn-app">
    <ReferenceStage location={location} character={character} characterArt={characterArt} creation={creationOpen} signedIn={!!user} sound={sound} onGo={name=>{setCreationOpen(false);go(name);}} onCreation={()=>{setCreationOpen(true);setLocation('Cathedral');}} onSignIn={()=>setAuthOpen(true)} onSettings={()=>setSettingsOpen(true)} onSound={()=>setSound(!sound)} onBoard={()=>{setBoard(!board);}} onCloseCreation={()=>setCreationOpen(false)} creationChildren={<CharacterCreation busy={busy} error={error} onCreate={payload=>act('create',payload)}/>}>
    <div key={location} className={`reference-content ${creationOpen?'hidden':''} ${location==='Cathedral'||location==='The Inn'&&!board?'scene-clear':''}`}>
      {error && <div role="alert" className="game-error">{error}<Button variant="ghost" size="icon" aria-label="Dismiss error" onClick={() => setError('')}><X/></Button></div>}
      {state.error && <div className="game-error" role="alert">Your character could not be loaded.<Button variant="ghost" onClick={() => state.refetch()}>Try again</Button></div>}
      {character?.activity && <section className="active-mission"><div className="active-icon"><Clock/></div><div><span className="eyebrow">{remaining ? 'ACTIVITY IN PROGRESS' : 'ACTIVITY COMPLETE'}</span><h2>{character.activity.name}</h2></div><strong className="countdown">{time}</strong>{remaining ? character.activity.type==='mission' ? <Button className="gothic-button" disabled={busy} onClick={() => act('instant')}>Finish now <Gem size={14}/>{instantCost(remaining)}</Button> : <Button variant="outline" disabled={busy} onClick={() => act('cancel')}>Abandon shift</Button> : <Button className="gothic-button" disabled={busy} onClick={() => act(character.activity?.type==='mission' ? 'battle' : 'complete')}>{character.activity.type==='mission' ? 'Enter battle' : 'Collect Gold'}<Swords/></Button>}</section>}
      {location === 'The Inn' && board && <section className="mission-section"><div className="section-header"><div><ScrollText/><h2>The Mission Board</h2><span className="section-count">3 contracts</span></div><span className="section-aside"><Moon size={13}/> The night rewards the brave</span></div><div className="mission-grid">{missionDefinitions.map((m,i) => <article className="mission-card" key={m.id}><div className="mission-top"><img src={monsters[i]?.image} alt={m.image==='spirit' ? 'Crypt spirit' : m.image==='human' ? 'Inquisition scout' : 'Vampire enemy'}/><div><span className={`difficulty difficulty-${i}`}><span/> {m.tier.toUpperCase()}</span><h3>{m.name}</h3></div></div><p>{m.description}</p><div className="mission-rewards"><span title="Guaranteed Gold"><Coins/>{Math.floor(m.gold*(character?.level ?? 1)*(character?.race==='Human' ? 1.03 : 1))}<small>Gold</small></span><span title="Guaranteed XP"><Sparkles/>{m.xp*(character?.level ?? 1)}<small>XP</small></span><span title="Possible equipment drop"><Backpack/><small>Loot chance</small></span></div><div className="mission-footer"><div><span><Clock/>{m.minutes} min</span><span><Flame/>{m.energy} energy</span></div><Button className="mission-accept" disabled={busy || !!character?.activity} onClick={() => act('mission',{id:m.id})}>Accept <ChevronRight/></Button></div></article>)}</div><div className="mission-note"><Shield size={13}/> All contracts are sealed in blood. Energy is spent when a mission begins.</div></section>}
      {location === 'The Sanctum' && <section className="content-section"><div className="section-header"><div><Shield/><h2>{character?.name ?? 'Your Character'}</h2></div><span>{character?.attribute_points ?? 0} attribute points</span></div>{character ? <div className="sanctum-layout"><div className="character-portrait"><img src={characterArt} alt={character.class}/><h2>{character.name}</h2><p>{character.race} · {character.class}</p><span>LEVEL {character.level}</span><progress max={xpRequired(character.level)} value={character.xp}/><small>{character.xp} / {xpRequired(character.level)} XP</small></div><div className="attributes">{statDefinitions.map(stat=><div className={`attribute-row ${classPrimaryStats[character.class]?.includes(stat.key)?'class-affinity':''}`} key={stat.key}><div><span>{stat.name}</span><small>{stat.effect}</small></div><strong>{character.attributes[stat.key]??10}</strong><Button className="attribute-buy" title={`Train ${stat.name} with Gold`} aria-label={`Train ${stat.name}`} disabled={busy} onClick={()=>act('attribute',{attribute:stat.key})}><Plus/><Coins/>{attributeCost(character.bought[stat.key]??0)}</Button><Button variant="outline" size="icon" title={`Spend one point on ${stat.name}`} aria-label={`Use point on ${stat.name}`} disabled={busy||character.attribute_points<1} onClick={()=>act('point',{attribute:stat.key})}><Plus/></Button></div>)}</div></div> : <div className="empty-state"><Shield/><h2>A destiny not yet written</h2><Button className="gothic-button" onClick={()=>user ? setCreationOpen(true) : setAuthOpen(true)}>Create your character<ChevronRight/></Button></div>}</section>}
      {location === 'Night Watch' && <section className="content-section"><div className="section-header"><div><Eye/><h2>Stand watch over the realm</h2></div></div><div className="watch-panel"><Moon size={42}/><h2>Until the morning bells</h2><p>The cathedral needs eyes on the walls. Return at the end of your shift to collect your pay.</p><label htmlFor="watch-hours">Shift duration <strong>{hours} {hours===1?'hour':'hours'}</strong></label><input id="watch-hours" type="range" min="1" max="10" value={hours} onChange={e=>setHours(Number(e.target.value))}/><div className="watch-reward"><Coins/>{(character?.level ?? 1)*35*hours}<span>Gold</span></div><Button className="gothic-button" disabled={busy || !!character?.activity} onClick={()=>act('watch',{hours})}><Eye/>Begin shift</Button></div></section>}
      {['Inventory','The Armory','The Stable'].includes(location)&&<ProgressionPanel location={location} character={character} busy={busy} act={act}/>}

      <WorldPanel location={location} character={character} busy={busy} act={act} userId={user?.id??null} onSignIn={()=>setAuthOpen(true)} now={now+offset}/>
      {location==='Cathedral'&&character&&<DailyReward character={character} busy={busy} onClaim={()=>act('daily')}/>}
    </div>
    {!creationOpen&&!['The Coven','Mail','Hall of Fame'].includes(location)&&<WorldChat userId={user?.id??null} onSignIn={()=>setAuthOpen(true)}/>}
    {result&&<div className="in-frame-result" role="dialog" aria-label={result.title??'Battle'}><Button variant="ghost" size="icon" className="result-close" aria-label="Close battle" onClick={()=>setResult(undefined)}><X/></Button><h2>{battleFinished?result.title:'Blood meets steel'}</h2><p>{battleFinished?'The night has passed judgment.':`Round ${turn?.round??1} · ${turn?.ability??'Drawing blades'}`}</p>{turns.length>0&&<><div className="battle-fighters"><div><img src={characterArt} alt="Your character"/><span>{character?.name}</span><progress max={result.maxHp??100} value={turn?.playerHp??result.maxHp??100}/></div><Swords/><div><img src={result.opponent?characterPortrait(result.opponent.class,result.opponent.gender):monsters[result.monster??0]?.image} alt={result.opponent?.name??monsters[result.monster??0]?.name??'Enemy'}/><span>{result.opponent?.name??monsters[result.monster??0]?.name}</span><progress max={result.enemyMaxHp??100} value={turn?.enemyHp??result.enemyMaxHp??100}/></div></div><div className="battle-action">{turn?<><strong>{turn.damage===0?'DODGE':`−${turn.damage}`}</strong><span>{turn.ability}</span></>:<span>Drawing blades…</span>}</div></>}{battleFinished?<><div className="result-rewards"><span><Coins/>{result.gold??0} Gold</span><span><Sparkles/>{result.xp??0} XP</span>{result.honor!==undefined&&<span>{result.honor>0?'+':''}{result.honor} Honor</span>}</div>{result.loot&&<p>{result.loot.rarity} loot: {result.loot.name}</p>}<Button className="gothic-button" onClick={()=>setResult(undefined)}>Continue<ChevronRight/></Button></>:<Button variant="outline" onClick={()=>setBattleStep(turns.length)}>Skip battle<ChevronRight/></Button>}</div>}
    {authOpen&&<div className="in-frame-result auth-modal" role="dialog" aria-label="Sign in"><Button variant="ghost" size="icon" className="result-close" aria-label="Close sign in" onClick={()=>setAuthOpen(false)}><X/></Button><h2>Answer the night’s call</h2><p>Your bloodline. Your character. Your destiny.</p><img src={art.logo} alt="DAWN PATH"/><p className="modal-copy">The cathedral gates await. Enter the eternal night with your Google account.</p><Button className="google-button" disabled={busy} onClick={signIn}>{busy ? <LoaderCircle className="animate-spin"/> : <GoogleMark/>}Continue with Google</Button>{error && <p role="alert" className="text-destructive">{error}</p>}<span className="auth-footnote"><Shield size={13}/> One account. One character. One shared world.</span></div>}

    {settingsOpen&&<div className="in-frame-result" role="dialog" aria-label="Settings"><Button variant="ghost" size="icon" className="result-close" aria-label="Close settings" onClick={()=>setSettingsOpen(false)}><X/></Button><h2>Settings</h2><p>The sounds of the eternal night.</p><label className="setting-toggle"><span>Audio enabled</span><input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/></label><p>{user ? 'Signed in with Google' : 'Not signed in'}</p>{user && <Button variant="outline" onClick={async()=>{await supabase.auth.signOut();setSettingsOpen(false);}}><LogOut/>Sign out</Button>}</div>}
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
    <div className="reference-creation-title"><img src={referenceArt.title} alt=""/><h2>CHOOSE YOUR NAME AND CHARACTER!</h2></div>
    <div className="reference-selections">
      <h3>RACE</h3><div className="reference-choice-grid">{orderedRaces.map(r=><Button key={r.name} variant="ghost" type="button" className={`reference-choice ${race===r.name?'selected':''}`} onClick={()=>setRace(r.name)} aria-pressed={race===r.name}><img src={r.image} alt=""/><span>{r.name}</span></Button>)}</div>
      <h3>CLASS</h3><div className="reference-choice-grid">{orderedClasses.map(c=><Button key={c.name} variant="ghost" type="button" className={`reference-choice ${chosenClass===c.name?'selected':''}`} onClick={()=>setClass(c.name)} aria-pressed={chosenClass===c.name}><img src={c.image} alt=""/><span>{c.name}</span></Button>)}</div>
      <div className="reference-class-copy"><strong>{selected.name.toUpperCase()}:</strong><p>{selected.description.toUpperCase()}</p></div>
    </div>
    <div className="reference-character-preview"><h3>YOUR CHARACTER</h3><div className="reference-portrait"><div className="portrait-ornament"/><img className="reference-portrait-face" src={preview} alt={`${gender} ${race} ${chosenClass}`}/><div className="reference-gender">{['Female','Male'].map(g=><Button key={g} variant="ghost" type="button" className={gender===g?'selected':''} aria-label={g} aria-pressed={gender===g} onClick={()=>setGender(g)}>{g==='Female'?'♀':'♂'}</Button>)}</div></div><label htmlFor="character-name">YOUR NAME</label><div className="reference-name"><img src={referenceArt.name} alt=""/><input id="character-name" aria-label="YOUR NAME" value={name} onChange={e=>setName(e.target.value)} minLength={3} maxLength={16} pattern="[A-Za-z0-9]{3,16}" required autoComplete="off"/><Button variant="ghost" type="button" aria-label="Generate character name" onClick={()=>setName(['Nyx','Vesper','Morrigan','Ashborn'][Math.floor(Math.random()*4)]??'Nyx')}><Dices/></Button></div></div>
    {error&&<p className="reference-creation-error" role="alert">{error}</p>}
    <Button variant="ghost" className="reference-save" type="submit" aria-label="Save & enter" disabled={busy||!validName(name)}><img src={referenceArt.save} alt="Save & enter"/></Button>
  </form>;
}

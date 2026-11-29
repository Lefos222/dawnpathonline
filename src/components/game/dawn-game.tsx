import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { Castle, Swords, Wine, Shield, FlaskConical, Skull, Rabbit, Users, Trophy, Backpack, Settings, ChevronRight, ChevronDown, Coins, Gem, Flame, Clock, Sparkles, Crosshair, Moon, Menu, X, Volume2, VolumeX, LogOut, Plus, Dices, Check, ArrowLeft, ScrollText, Eye, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { art, races, classes } from '@/lib/game-assets';
import { gameAction } from '@/lib/game.functions';
import { attributeCost, instantCost, missionDefinitions, validName, xpRequired, type Character, type GameResponse } from '@/lib/game-rules';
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
  const [location, setLocation] = useState('The Inn');
  const [menu, setMenu] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [creationOpen, setCreationOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(true);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<GameResponse['result']>();
  const [battleStep, setBattleStep] = useState(0);
  const [hours, setHours] = useState(1);
  const call = useServerFn(gameAction);
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['dawn-character', user?.id], queryFn: () => call({ data: { action: 'state', payload: {} } }), enabled: !!user, refetchInterval: 30000 });
  const character = state.data?.character ?? null;
  const characterArt = character?.class === 'Shadow Assassin' && character.gender === 'Female' ? art.portrait : classes.find(c => c.name === character?.class)?.image ?? art.portrait;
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
      if (response.result?.title) { setResult(response.result); setBattleStep(0); playGameSound(action==='battle'?'battle':'reward',location); }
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
    {menu && <div className="mobile-scrim" onClick={() => setMenu(false)} />}
    <aside className={`game-sidebar ${menu ? 'is-open' : ''}`}>
      <Button variant="ghost" className="brand" onClick={() => go('Cathedral')} aria-label="DAWN PATH Cathedral"><img src={art.logo} alt="DAWN PATH" /></Button>
      <div className="world-tag"><span className="live-dot"/> THE ETERNAL NIGHT <span>WORLD I</span></div>
      <div className="sidebar-player">
        <img src={characterArt} alt={character?.class ?? 'Shadow Assassin'} />
        <div><h3>{character?.name ?? 'Wanderer'}</h3><p>{character ? `${character.race} · ${character.class}` : 'Your destiny awaits'}</p><span className="level-label">{character ? `LEVEL ${character.level}` : 'NOT YET AWAKENED'}</span></div>
      </div>
      <div className="nav-label">THE REALM</div>
      <nav aria-label="Game locations">{locations.map(({ name,icon: Icon },i) => <Button key={name} variant="ghost" className={`realm-link ${location === name ? 'active' : ''}`} onClick={() => go(name)}><Icon /><span>{name}</span>{location === name ? <ChevronRight className="nav-arrow"/> : i===8 ? <span className="nav-badge">10</span> : null}</Button>)}</nav>
      <div className="sidebar-bottom"><Button variant="ghost" className="realm-link" onClick={() => go('Inventory')}><Backpack/><span>Inventory</span><span className="nav-badge">{character?.inventory?.length ?? 0} / 15</span></Button><Button variant="ghost" className="realm-link" onClick={() => setSettingsOpen(true)}><Settings/><span>Settings</span></Button></div>
      <div className="sidebar-footer"><Moon size={13}/><span>The dawn will not save you.</span></div>
    </aside>
    <main className="game-main">
      <header className="resource-header">
        <div className="breadcrumb"><Button variant="ghost" size="icon" className="mobile-menu" onClick={() => setMenu(true)} aria-label="Open navigation"><Menu/></Button><Castle size={15}/><span>The Realm</span><ChevronRight size={13}/><strong>{location}</strong></div>
        <div className="resources"><div className="currency"><Coins/><span>{character ? character.gold.toLocaleString() : '—'}</span><small>GOLD</small></div><div className="currency bloodstone"><Gem/><span>{character ? character.bloodstones : '—'}</span><small>BLOODSTONES</small></div><Button variant="ghost" size="icon" title={sound ? 'Mute audio' : 'Enable audio'} aria-label={sound ? 'Mute audio' : 'Enable audio'} onClick={() => setSound(!sound)}>{sound ? <Volume2/> : <VolumeX/>}</Button>{!user && <Button className="enter-button" onClick={() => setAuthOpen(true)}>Enter the realm <ChevronRight/></Button>}</div>
      </header>
      <div className="energy-strip"><div className="energy-title"><Flame size={15}/><span>BLOOD ENERGY</span></div><div className="energy-track"><progress value={character?.blood_energy ?? 100} max="100"/><span>{character?.blood_energy ?? 100} / 100</span></div><span className="energy-regen"><Clock size={12}/> +1 every 5 min</span>{character&&<Button variant="ghost" size="icon" className="energy-refill" title={`Restore 50 energy · 5 Bloodstones · ${3-(character.refill_count ?? 0)} refills left today`} aria-label="Refill Blood Energy" disabled={busy||character.blood_energy===100} onClick={()=>act('refill')}><Plus/></Button>}</div>
      <section className={`location-scene ${location === 'The Inn' ? 'inn-scene' : 'cathedral-scene'}`}>
        <img className="scene-art" src={location === 'The Inn' ? art.inn : art.cathedral} alt={location === 'The Inn' ? 'The vampire Inn Owner welcomes travelers in a candlelit gothic tavern' : 'The gothic cathedral and its moonlit graveyard'} />
        <div className="scene-shade"/>
        <div className="scene-heading"><div className="heading-ornament">◆ <span>DAWN PATH</span> ◆</div><h1>{location}</h1><p>{current?.subtitle ?? 'Treasures carried through the night'}</p><div className="heading-rule"><span/>✦<span/></div></div>
        <div className="scene-status"><span className="live-dot"/> {location === 'The Inn' ? 'SAFE HAVEN' : 'ETERNAL NIGHT'} <Moon size={13}/></div>
        {location === 'The Inn' && <>
          <div className="inn-owner-label"><span>THE INNKEEPER</span><strong>Vlad the Unquenched</strong></div>
          <div className="inn-dialogue"><div className="dialogue-emblem"><Wine size={26}/></div><div><h2>“Ah, a new face in the night...”</h2><p>Warm yourself by the fire, traveler. There’s coin to be earned...<br className="desktop-break"/> if you’re not afraid of what waits beyond these walls.</p></div><Button className="gothic-button" onClick={() => setBoard(!board)}><ScrollText/>{board ? 'Speak to the Innkeeper' : 'Show me available missions'}<ChevronDown/></Button></div>
        </>}
        {location === 'Cathedral' && <div className="hub-actions"><Button className="gothic-button" onClick={() => go('The Inn')}><Wine/> Enter the Inn <ChevronRight/></Button><Button className="gothic-button secondary-gothic" onClick={() => character ? go('The Sanctum') : user ? setCreationOpen(true) : setAuthOpen(true)}><Shield/>{character ? 'Visit the Sanctum' : 'Choose your destiny'}<ChevronRight/></Button></div>}
      </section>
      {error && <div role="alert" className="game-error">{error}<Button variant="ghost" size="icon" aria-label="Dismiss error" onClick={() => setError('')}><X/></Button></div>}
      {state.error && <div className="game-error" role="alert">Your character could not be loaded.<Button variant="ghost" onClick={() => state.refetch()}>Try again</Button></div>}
      {character?.activity && <section className="active-mission"><div className="active-icon"><Clock/></div><div><span className="eyebrow">{remaining ? 'ACTIVITY IN PROGRESS' : 'ACTIVITY COMPLETE'}</span><h2>{character.activity.name}</h2></div><strong className="countdown">{time}</strong>{remaining ? character.activity.type==='mission' ? <Button className="gothic-button" disabled={busy} onClick={() => act('instant')}>Finish now <Gem size={14}/>{instantCost(remaining)}</Button> : <Button variant="outline" disabled={busy} onClick={() => act('cancel')}>Abandon shift</Button> : <Button className="gothic-button" disabled={busy} onClick={() => act(character.activity?.type==='mission' ? 'battle' : 'complete')}>{character.activity.type==='mission' ? 'Enter battle' : 'Collect Gold'}<Swords/></Button>}</section>}
      {location === 'The Inn' && board && <section className="mission-section"><div className="section-header"><div><ScrollText/><h2>The Mission Board</h2><span className="section-count">3 contracts</span></div><span className="section-aside"><Moon size={13}/> The night rewards the brave</span></div><div className="mission-grid">{missionDefinitions.map((m,i) => <article className="mission-card" key={m.id}><div className="mission-top"><img src={races.find(r=>r.name.toLowerCase()===m.image)?.image} alt={m.image==='spirit' ? 'Crypt spirit' : m.image==='human' ? 'Inquisition scout' : 'Vampire enemy'}/><div><span className={`difficulty difficulty-${i}`}><span/> {m.tier.toUpperCase()}</span><h3>{m.name}</h3></div></div><p>{m.description}</p><div className="mission-rewards"><span title="Guaranteed Gold"><Coins/>{Math.floor(m.gold*(character?.level ?? 1)*(character?.race==='Human' ? 1.03 : 1))}<small>Gold</small></span><span title="Guaranteed XP"><Sparkles/>{m.xp*(character?.level ?? 1)}<small>XP</small></span><span title="Possible equipment drop"><Backpack/><small>Loot chance</small></span></div><div className="mission-footer"><div><span><Clock/>{m.minutes} min</span><span><Flame/>{m.energy} energy</span></div><Button className="mission-accept" disabled={busy || !!character?.activity} onClick={() => act('mission',{id:m.id})}>Accept <ChevronRight/></Button></div></article>)}</div><div className="mission-note"><Shield size={13}/> All contracts are sealed in blood. Energy is spent when a mission begins.</div></section>}
      {location === 'The Sanctum' && <section className="content-section"><div className="section-header"><div><Shield/><h2>{character?.name ?? 'Your Character'}</h2></div><span>{character?.attribute_points ?? 0} attribute points</span></div>{character ? <div className="sanctum-layout"><div className="character-portrait"><img src={characterArt} alt={character.class}/><h2>{character.name}</h2><p>{character.race} · {character.class}</p><span>LEVEL {character.level}</span><progress max={xpRequired(character.level)} value={character.xp}/><small>{character.xp} / {xpRequired(character.level)} XP</small></div><div className="attributes">{['str','agi','mag','vit','lck'].map((k,i)=><div className="attribute-row" key={k}><div><span>{['Strength','Agility','Magic','Vitality','Luck'][i]}</span><small>{['Physical attack & defense','Finesse damage & evasion','Spell damage & resistance','Maximum health','Critical strike chance'][i]}</small></div><strong>{character.attributes[k]}</strong><Button className="attribute-buy" disabled={busy} onClick={()=>act('attribute',{attribute:k})}><Plus/><Coins/>{attributeCost(character.bought[k] ?? 0)}</Button></div>)}</div></div> : <div className="empty-state"><Shield/><h2>A destiny not yet written</h2><Button className="gothic-button" onClick={()=>user ? setCreationOpen(true) : setAuthOpen(true)}>Create your character<ChevronRight/></Button></div>}</section>}
      {location === 'Night Watch' && <section className="content-section"><div className="section-header"><div><Eye/><h2>Stand watch over the realm</h2></div></div><div className="watch-panel"><Moon size={42}/><h2>Until the morning bells</h2><p>The cathedral needs eyes on the walls. Return at the end of your shift to collect your pay.</p><label htmlFor="watch-hours">Shift duration <strong>{hours} {hours===1?'hour':'hours'}</strong></label><input id="watch-hours" type="range" min="1" max="10" value={hours} onChange={e=>setHours(Number(e.target.value))}/><div className="watch-reward"><Coins/>{(character?.level ?? 1)*35*hours}<span>Gold</span></div><Button className="gothic-button" disabled={busy || !!character?.activity} onClick={()=>act('watch',{hours})}><Eye/>Begin shift</Button></div></section>}
      {['Inventory','The Armory','The Stable'].includes(location)&&<ProgressionPanel location={location} character={character} busy={busy} act={act}/>}
      {location==='Cathedral'&&<DailyReward character={character} busy={busy} onClaim={()=>act('daily')}/>}
      {!['The Inn','Cathedral','The Sanctum','Night Watch','Inventory','The Armory','The Stable'].includes(location) && <section className="content-section"><div className="empty-state"><Skull/><h2>The gates are sealed</h2><p>{location} is not open yet.</p><Button className="gothic-button" onClick={()=>go('The Inn')}><ArrowLeft/>Return to the Inn</Button></div></section>}
      <footer className="game-footer"><span>DAWN PATH <span>·</span> THE ETERNAL NIGHT</span><span><Shield size={12}/> One world. Countless destinies.</span><span>v0.1 · Foundation</span></footer>
    </main>
    <Dialog open={authOpen} onOpenChange={setAuthOpen}><DialogContent className="game-modal auth-modal"><DialogTitle>Answer the night’s call</DialogTitle><DialogDescription>Your bloodline. Your character. Your destiny.</DialogDescription><img src={art.logo} alt="DAWN PATH"/><p className="modal-copy">The cathedral gates await. Enter the eternal night with your Google account.</p><Button className="google-button" disabled={busy} onClick={signIn}>{busy ? <LoaderCircle className="animate-spin"/> : <GoogleMark/>}Continue with Google</Button>{error && <p role="alert" className="text-destructive">{error}</p>}<span className="auth-footnote"><Shield size={13}/> One account. One character. One shared world.</span></DialogContent></Dialog>
    <Dialog open={creationOpen} onOpenChange={setCreationOpen}><DialogContent className="game-modal creation-modal"><DialogTitle>Choose your destiny</DialogTitle><DialogDescription>The night remembers the name you choose.</DialogDescription><CharacterCreation busy={busy} error={error} onCreate={payload=>act('create',payload)}/></DialogContent></Dialog>
    <Dialog open={!!result} onOpenChange={open=>{if(!open) setResult(undefined);}}><DialogContent className="game-modal battle-modal"><DialogTitle>{battleFinished ? result?.title : 'Blood meets steel'}</DialogTitle><DialogDescription>{battleFinished ? 'The night has passed judgment.' : `Round ${turn?.round ?? 1} · ${turn?.ability ?? 'The battle begins'}`}</DialogDescription>{turns.length>0 && <><div className="battle-fighters"><div><img src={characterArt} alt="Your character"/><span>{character?.name}</span><progress max={result?.maxHp ?? 100} value={turn?.playerHp ?? result?.maxHp ?? 100}/></div><Swords/><div><img src={races[0].image} alt="Mission enemy"/><span>Enemy</span><progress max={result?.enemyMaxHp ?? 100} value={turn?.enemyHp ?? result?.enemyMaxHp ?? 100}/></div></div><div className="battle-action">{turn ? <><strong>{turn.damage===0 ? 'DODGE' : `−${turn.damage}`}</strong><span>{turn.actor==='player' ? character?.name : 'Enemy'} · {turn.ability}</span></> : <span>Drawing blades...</span>}</div></>}{battleFinished ? <><div className="result-rewards"><span><Coins/>{result?.gold ?? 0} Gold</span><span><Sparkles/>{result?.xp ?? 0} XP</span></div><Button className="gothic-button" onClick={()=>setResult(undefined)}>Return to the Inn<ChevronRight/></Button></> : <Button variant="outline" onClick={()=>setBattleStep(turns.length)}>Skip battle<ChevronRight/></Button>}</DialogContent></Dialog>
    <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}><DialogContent className="game-modal"><DialogTitle>Settings</DialogTitle><DialogDescription>The sounds of the eternal night.</DialogDescription><label className="setting-toggle"><span>Audio enabled</span><input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/></label><p>{user ? 'Signed in with Google' : 'Not signed in'}</p>{user && <Button variant="outline" onClick={async()=>{await supabase.auth.signOut();setSettingsOpen(false);}}><LogOut/>Sign out</Button>}</DialogContent></Dialog>
  </div>;
}

function CharacterCreation({busy,error,onCreate}:{busy:boolean;error:string;onCreate:(payload:Record<string,string>)=>void}) {
  const [race,setRace]=useState('Vampire'); const [chosenClass,setClass]=useState('Shadow Assassin'); const [gender,setGender]=useState('Female'); const [name,setName]=useState('');
  const selected=classes.find(c=>c.name===chosenClass) ?? classes[3];
  return <form onSubmit={e=>{e.preventDefault(); if(validName(name)) onCreate({name,race,class:chosenClass,gender});}}><div className="creation-layout"><div><h3 className="choice-label">BLOODLINE</h3><div className="choice-grid">{races.map(r=><Button key={r.name} variant="ghost" type="button" className={`character-choice ${race===r.name?'selected':''}`} onClick={()=>setRace(r.name)}><img src={r.image} alt=""/><span>{r.name}</span>{race===r.name&&<Check className="choice-check"/>}</Button>)}</div><p className="racial-passive">{races.find(r=>r.name===race)?.passive}</p><h3 className="choice-label">CLASS</h3><div className="choice-grid">{classes.map(c=><Button key={c.name} variant="ghost" type="button" className={`character-choice ${chosenClass===c.name?'selected':''}`} onClick={()=>setClass(c.name)}><img src={c.image} alt=""/><span>{c.name}</span>{chosenClass===c.name&&<Check className="choice-check"/>}</Button>)}</div><h3 className="class-name">{selected.name}</h3><p className="class-description">{selected.description}</p><small>{selected.passive}</small><div className="class-ability"><Swords/><span>{selected.ability}</span></div></div><div className="creation-preview"><img src={selected.image} alt={selected.name}/><div className="gender-select">{['Female','Male'].map(g=><Button type="button" variant="outline" key={g} className={gender===g?'selected':''} onClick={()=>setGender(g)}>{g==='Female'?'♀':'♂'}<span>{g}</span></Button>)}</div><label htmlFor="character-name">YOUR NAME</label><div className="name-input"><input id="character-name" value={name} onChange={e=>setName(e.target.value)} minLength={3} maxLength={16} pattern="[A-Za-z0-9]{3,16}" required autoComplete="off" placeholder="Name your legend"/><Button variant="ghost" size="icon" type="button" aria-label="Generate character name" onClick={()=>setName(['Nyx','Vesper','Morrigan','Ashborn'][Math.floor(Math.random()*4)] ?? 'Nyx')}><Dices/></Button></div></div></div>{error&&<p className="text-destructive" role="alert">{error}</p>}<Button className="gothic-button create-submit" type="submit" disabled={busy || !validName(name)}>{busy?<LoaderCircle className="animate-spin"/>:<Flame/>}Save & enter<ChevronRight/></Button></form>;
}
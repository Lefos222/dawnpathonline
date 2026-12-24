import { useEffect, useState } from 'react';
import { Maximize, Minimize, LogOut, X, Music, Users, Volume2, Eye, UserRound, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ambientTracks } from '@/lib/game-audio';

export type GamePreferences={audio:boolean;voices:boolean;music:number;effects:number;fire?:number;wind?:number;cave?:number;rain?:number;track:string;largeText:boolean;motion:boolean};
export const defaultPreferences:GamePreferences={audio:true,voices:true,music:35,effects:60,fire:100,wind:100,cave:100,rain:70,track:'legend',largeText:false,motion:true};
/** Reads saved preferences, falling back to the defaults for anything missing or unreadable. */
export function readPreferences(raw:string|null):GamePreferences{
 try{
  if(!raw)return defaultPreferences;
  const saved=JSON.parse(raw) as Record<string,unknown>;
  const level=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback;
  return {audio:saved['audio']!==false,voices:saved['voices']!==false,music:level(saved['music'],35),effects:level(saved['effects'],60),fire:level(saved['fire'],100),wind:level(saved['wind'],100),cave:level(saved['cave'],100),rain:level(saved['rain'],70),track:saved['track']==='original'?'original':'legend',largeText:saved['largeText']===true,motion:saved['motion']!==false};
 }catch{return defaultPreferences;}
}
type Tab='sound'|'display'|'account';
/** Settings in three clear tabs: Sound, Display and Account. Everything here is kept on this device only. */
export function GameSettings({preferences,onChange,onClose,onSignOut,onCharacters,hero}:{onCharacters:()=>void;preferences:GamePreferences;onChange:(next:GamePreferences)=>void;onClose:()=>void;onSignOut:()=>void;hero?:string|undefined}){
 const [fullscreen,setFullscreen]=useState(false);const [error,setError]=useState('');const [tab,setTab]=useState<Tab>('sound');
 useEffect(()=>{const sync=()=>setFullscreen(Boolean(document.fullscreenElement));sync();document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync);},[]);
 useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key!=='Escape'||event.defaultPrevented)return;event.preventDefault();onClose();};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close);},[onClose]);
 return <div className="in-frame-result game-settings" role="dialog" aria-label="Settings">
  <Button variant="ghost" size="icon" className="result-close" aria-label="Close settings" onClick={onClose}><X/></Button>
  <header className="settings-heading"><span className="settings-seal"><Settings2 aria-hidden="true"/></span><div><small>DAWN PATH · YOUR PREFERENCES</small><h2>Settings</h2><p>Make the realm feel your own.</p></div></header>
  <div className="settings-tabs" role="tablist" aria-label="Settings sections">
   <Button variant="ghost" role="tab" aria-selected={tab==='sound'} onClick={()=>setTab('sound')}><Volume2/>Sound</Button>
   <Button variant="ghost" role="tab" aria-selected={tab==='display'} onClick={()=>setTab('display')}><Eye/>Display</Button>
   <Button variant="ghost" role="tab" aria-selected={tab==='account'} onClick={()=>setTab('account')}><UserRound/>Account</Button>
  </div>
  {tab==='sound'&&<div className="settings-group" role="tabpanel">
   <div className="settings-section-heading"><h3>Sound & atmosphere</h3><p>Music, voices and the sounds of the realm.</p></div>
   <div className="settings-quick-actions" aria-label="Quick sound controls">
    <Button variant="outline" onClick={()=>onChange({...preferences,audio:!preferences.audio})}>{preferences.audio?'Mute all sound':'Unmute all sound'}</Button>
    <Button variant="outline" onClick={()=>onChange({...preferences,audio:defaultPreferences.audio,voices:defaultPreferences.voices,music:defaultPreferences.music,effects:defaultPreferences.effects,fire:100,wind:100,cave:100,rain:70,track:defaultPreferences.track})}>Restore sound defaults</Button>
   </div>
   <label className="setting-toggle"><span>All sound<small>Music, effects and voices</small></span><Switch checked={preferences.audio} onCheckedChange={audio=>onChange({...preferences,audio})}/></label>
   <label className="setting-toggle"><span>Character voice lines<small>Speech bubbles stay either way</small></span><Switch aria-label="Character voice lines" checked={preferences.voices} onCheckedChange={voices=>onChange({...preferences,voices})}/></label>
   <div className="settings-track"><label id="music-track-label"><Music/>Music track</label><Select value={preferences.track} onValueChange={track=>onChange({...preferences,track})}><SelectTrigger aria-labelledby="music-track-label"><SelectValue/></SelectTrigger><SelectContent>{ambientTracks.map(t=><SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
   <label className="music-volume">Music volume <output>{preferences.music}%</output><input aria-label="Music volume" type="range" min="0" max="100" value={preferences.music} onChange={e=>onChange({...preferences,music:Number(e.target.value)})}/></label>
   <label className="music-volume">Sound effects <output>{preferences.effects}%</output><input aria-label="Sound effects volume" type="range" min="0" max="100" value={preferences.effects} onChange={e=>onChange({...preferences,effects:Number(e.target.value)})}/><small>Overall effects level, including environmental sounds.</small></label>
   <fieldset className="settings-environment"><legend>Environmental sounds</legend><small>Balance each effect against your music. Set an effect to 0 to mute it.</small>
    <div className="settings-quick-actions">
     <Button variant="outline" onClick={()=>onChange({...preferences,fire:0,wind:0,cave:0,rain:0})}>Mute environment</Button>
     <Button variant="outline" onClick={()=>onChange({...preferences,fire:100,wind:100,cave:100,rain:70})}>Restore environment</Button>
    </div>
    {([{key:'fire',label:'Fire',fallback:100},{key:'wind',label:'Wind',fallback:100},{key:'cave',label:'Cave drips',fallback:100},{key:'rain',label:'Rain',fallback:70}] as const).map(({key,label,fallback})=><label className="music-volume" key={key}>{label}<output>{preferences[key]??fallback}%</output><input aria-label={`${label} volume`} type="range" min="0" max="100" value={preferences[key]??fallback} onChange={e=>onChange({...preferences,[key]:Number(e.target.value)})}/></label>)}
   </fieldset>
  </div>}
  {tab==='display'&&<div className="settings-group" role="tabpanel">
   <div className="settings-section-heading"><h3>Your view of the realm</h3><p>Choose comfortable text and a calmer scene.</p></div>
   <label className="setting-toggle"><span>Larger text<small>Bigger words and icons everywhere</small></span><Switch aria-label="Larger text" checked={preferences.largeText} onCheckedChange={largeText=>onChange({...preferences,largeText})}/></label>
   <label className="setting-toggle"><span>Living rooms<small>Embers, mist, snow and other moving effects</small></span><Switch aria-label="Living rooms" checked={preferences.motion} onCheckedChange={motion=>onChange({...preferences,motion})}/></label>
   <Button variant="outline" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();setError('');}catch{setError('Fullscreen is not available in this browser.');}}}>{fullscreen?<Minimize/>:<Maximize/>}{fullscreen?'Exit fullscreen':'Enter fullscreen'}</Button>
   <Button variant="outline" onClick={()=>onChange({...preferences,largeText:false,motion:true})}>Restore display defaults</Button>
   {error&&<p role="alert">{error}</p>}
  </div>}
  {tab==='account'&&<div className="settings-group" role="tabpanel">
   <div className="settings-section-heading"><h3>Your heroes</h3><p>Change character or leave the realm.</p></div>
   {hero&&<p className="settings-hero">Playing as <strong>{hero}</strong></p>}
   <Button variant="outline" onClick={onCharacters}><Users/>Change character</Button>
   <Button variant="outline" onClick={onSignOut}><LogOut/>Sign out</Button>
   <small className="settings-footnote">Sound and display choices are saved on this device.</small>
  </div>}
  <footer className="settings-status"><span>Saved automatically on this device</span><Button variant="ghost" onClick={onClose}>Done</Button></footer>
 </div>;
}

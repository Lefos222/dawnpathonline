import { useEffect, useState } from 'react';
import { Maximize, Minimize, LogOut, X, Music, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ambientTracks } from '@/lib/game-audio';

export type GamePreferences={audio:boolean;voices:boolean;music:number;effects:number;track:string};
export const defaultPreferences:GamePreferences={audio:true,voices:true,music:35,effects:60,track:'nocturne'};
export function GameSettings({preferences,onChange,onClose,onSignOut,onCharacters}:{onCharacters:()=>void;preferences:GamePreferences;onChange:(next:GamePreferences)=>void;onClose:()=>void;onSignOut:()=>void}){
 const [fullscreen,setFullscreen]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{const sync=()=>setFullscreen(Boolean(document.fullscreenElement));sync();document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync);},[]);
 return <div className="in-frame-result game-settings" role="dialog" aria-label="Settings">
  <Button variant="ghost" size="icon" className="result-close" aria-label="Close settings" onClick={onClose}><X/></Button><h2>Settings</h2>
  <label className="setting-toggle"><span>Audio enabled</span><Switch checked={preferences.audio} onCheckedChange={audio=>onChange({...preferences,audio})}/></label>
  <label className="setting-toggle"><span>Character voice lines</span><Switch aria-label="Character voice lines" checked={preferences.voices} onCheckedChange={voices=>onChange({...preferences,voices})}/></label>
  <div className="settings-track"><label id="music-track-label"><Music/>Music track</label><Select value={preferences.track} onValueChange={track=>onChange({...preferences,track})}><SelectTrigger aria-labelledby="music-track-label"><SelectValue/></SelectTrigger><SelectContent>{ambientTracks.map(t=><SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></div>
  <label className="music-volume">Music volume <output>{preferences.music}%</output><input aria-label="Music volume" type="range" min="0" max="100" value={preferences.music} onChange={e=>onChange({...preferences,music:Number(e.target.value)})}/></label>
  <label className="music-volume">Sound effects <output>{preferences.effects}%</output><input aria-label="Sound effects volume" type="range" min="0" max="100" value={preferences.effects} onChange={e=>onChange({...preferences,effects:Number(e.target.value)})}/></label>
  <Button variant="outline" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();setError('');}catch{setError('Fullscreen is not available in this browser.');}}}>{fullscreen?<Minimize/>:<Maximize/>}{fullscreen?'Exit fullscreen':'Enter fullscreen'}</Button>
  {error&&<p role="alert">{error}</p>}<Button variant="outline" onClick={onCharacters}><Users/>Change character</Button><Button variant="outline" onClick={onSignOut}><LogOut/>Sign out</Button>
 </div>;
}
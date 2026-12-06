import {useState} from 'react';
import {Shield,Clock,X} from 'lucide-react';
import toiletIcon from '@/assets/inn-update/toilet-icon.png.asset.json';
import {Button} from '@/components/ui/button';
import {Currency} from './currency';
import {guardGold} from '@/lib/tavern-rules';
import type {Character} from '@/lib/game-rules';
export function ToiletGuard({character,busy,act}:{character:Character;busy:boolean;act:(action:'watch',payload:Record<string,string|number>)=>Promise<void>}){
 const [open,setOpen]=useState(false);const [hours,setHours]=useState(1);const [lit,setLit]=useState(false);
 return <><Button variant="ghost" className={`inn-toilet-sign inn-small-icon ${lit?'inn-lit':''}`} aria-label="Guard the toilet" title="Toilet" onClick={()=>{setLit(true);setOpen(true);}}><img src={toiletIcon.url} width={32} height={32} alt="" aria-hidden="true"/></Button>{open&&<section className="toilet-dialog" role="dialog" aria-label="Toilet guarding"><header><h2>The quietest post in the Inn</h2><Button variant="ghost" size="icon" aria-label="Close toilet guarding" onClick={()=>setOpen(false)}><X/></Button></header><p>“Keep trouble away from this door. I’ll pay when your shift is over.”</p><label htmlFor="toilet-hours"><Clock/>Guard for <strong>{hours} {hours===1?'hour':'hours'}</strong></label><input id="toilet-hours" aria-label="Toilet guard hours" type="range" min={1} max={10} step={1} value={hours} onChange={event=>setHours(Number(event.target.value))}/><div className="guard-pay"><Currency amount={guardGold(character.level,hours)}/><span>Gold at the end of your shift</span></div><Button className="gothic-button" disabled={busy||!!character.activity} onClick={async()=>{await act('watch',{hours,post:'toilet'});setOpen(false);}}><Shield/>{character.activity?'Finish your current activity':'Begin guarding'}</Button></section>}</>;
}
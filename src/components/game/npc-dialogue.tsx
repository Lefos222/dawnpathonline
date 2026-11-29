import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
const voices:Record<string,{name:string;lines:string[]}>= {
  'Cathedral':{name:'The Bellkeeper',lines:['The bells remember every soul that passes these gates.','Choose your path. The night has no mercy for the undecided.','Even the darkest bloodline may rise without end.']},
  'The Inn':{name:'The Innkeeper',lines:['A warm hearth, a cold blade. Which will it be tonight?','There is always another contract for a willing soul.','Keep your blood close, and your bargains closer.']},
  'The Armory':{name:'Graveforger',lines:['Steel does not care what blood runs through your veins.','A blade is only as strong as the hand that trains with it.','Bring me gold, and I shall give the darkness something to fear.']},
  'The Alchemist':{name:'Mistress Vesper',lines:['Every relic has a price. Some prices are written in blood.','Power can be distilled. Wisdom cannot.','A little soulglass can turn a whisper into a storm.']},
  'The Stable':{name:'The Stablemaster',lines:['These beasts fear neither graves nor the dawn.','Your mount will shorten the road, not the danger.','The pale mare knows the way through the blackwood.']},
  'Abyssal Catacombs':{name:'The Ferryman',lines:['The deeper you go, the louder the dead become.','Another monster waits beyond every victory.','Do not spend your last breath bargaining with the abyss.']},
  'Blood Arena':{name:'The Marshal',lines:['Your rivals are flesh and blood. Let their names be remembered.','Challenge another bloodline. The Arena belongs to players.','Armor keeps you standing. Precision ends the fight.']},
  'The Sanctum':{name:'The Bloodwarden',lines:['Train according to your hunger, not another soul’s command.','Twelve paths of power. None are closed to you.','Your class is a beginning, never a cage.']},
  'The Coven':{name:'Elder Draven',lines:['The realm speaks with many voices. Listen.','Blood binds us. Ambition divides us.','A lone wanderer need not remain alone.']},
  'Hall of Fame':{name:'The Archivist',lines:['No final chapter is written for the ambitious.','History favors those who return from the darkness.','Names fade. Deeds remain.']},
};
export function NpcDialogue({location,onSpeak}:{location:string;onSpeak?:()=>void}){
 const [line,setLine]=useState(0);const [visible,setVisible]=useState(true);
 const voice=voices[location]??{name:location==='Inventory'?'The Bloodwarden':'The Keeper',lines:['The night is listening.','There is always another road to power.']};
 useEffect(()=>{setLine(0);setVisible(true);let hide=setTimeout(()=>setVisible(false),8500);const interval=setInterval(()=>{setLine(n=>n+1);setVisible(true);clearTimeout(hide);hide=setTimeout(()=>setVisible(false),8500);},24000);return()=>{clearInterval(interval);clearTimeout(hide);};},[location]);
 return <div className="npc-dialogue"><Button variant="ghost" className="npc-speak" aria-label={`Speak to ${voice.name}`} onClick={()=>{setLine(n=>n+1);setVisible(true);onSpeak?.();}}><MessageCircle/>{voice.name}</Button>{visible&&<p key={`${location}-${line}`} role="status">“{voice.lines[line%voice.lines.length]}”</p>}</div>;
}
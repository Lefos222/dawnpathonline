import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { npcVoiceFor } from '@/lib/npc-lines';
import { npcRecording } from '@/lib/npc-recordings';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';
import { paintedKeepers } from '@/lib/room-art';

/** Shopkeepers greet out loud as you walk in. */
const greeters = ['The Armory', 'The Alchemist'];

/** The keeper of a room: a written quote that opens the room, and a spoken one when pressed. */
export function NpcDialogue({ location }: { location: string }) {
  const [line, setLine] = useState(0);
  const [visible, setVisible] = useState(true);
  const [spoken, setSpoken] = useState<string | null>(null);
  const voice = npcVoiceFor(location);
  useEffect(() => {
    setLine(0);
    setVisible(true);
    setSpoken(null);
    let hide = setTimeout(() => setVisible(false), 8500);
    const greeting = greeters.includes(location) ? setTimeout(() => { const first = npcRecording(location, 0); if (!first) return; playNpcVoice(location, 0); setSpoken(first.line); }, 900) : undefined;
    const cancelVoices = scheduleNpcVoices(location, (npc) => {
      if (document.visibilityState !== 'visible') return;
      const recording = npcRecording(npc);
      if (!recording) return;
      playNpcVoice(npc);
      setSpoken(recording.line);
      setVisible(true);
      clearTimeout(hide);
      hide = setTimeout(() => setVisible(false), 8500);
    });
    return () => {
      cancelVoices();
      clearTimeout(greeting);
      stopNpcVoice();
      clearTimeout(hide);
    };
  }, [location]);
  const speak = () => {
    const next = line + 1;
    setLine(next);
    setSpoken(npcRecording(location, next)?.line ?? null);
    playNpcVoice(location, next);
    setVisible(true);
  };
  return (<>
    {paintedKeepers.includes(location) && <button type="button" data-game-object className="keeper-hit" aria-label={`Greet ${voice.name}`} onClick={speak} />}
    <div className="npc-dialogue">
      <Button variant="ghost" className="npc-speak" aria-label={`Speak to ${voice.name}`} onClick={speak}>
        <MessageCircle />
        {voice.name}
      </Button>
      {visible && (
        <p key={`${location}-${line}`} role="status">
          “{spoken ?? voice.lines[line % voice.lines.length]}”
        </p>
      )}
    </div>
  </>);
}

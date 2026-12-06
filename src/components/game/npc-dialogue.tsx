import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { npcVoiceFor } from '@/lib/npc-lines';
import { npcRecordings } from '@/lib/npc-recordings';
import { scheduleNpcVoices } from '@/lib/npc-voice-schedule';
import { playNpcVoice, stopNpcVoice } from '@/lib/game-audio';

export function NpcDialogue({ location, onSpeak }: { location: string; onSpeak?: () => void }) {
  const [line, setLine] = useState(0);
  const [visible, setVisible] = useState(true);
  const [spoken, setSpoken] = useState<string | null>(null);
  // The Inn keeps its names hidden; a press wakes the keeper with a red aura.
  const [lit, setLit] = useState(false);
  const isInn = location === 'The Inn';
  const voice = npcVoiceFor(location);
  useEffect(() => {
    setLine(0);
    setVisible(true);
    setLit(false);
    setSpoken(null);
    let hide = setTimeout(() => setVisible(false), 8500);
    const cancelVoices = scheduleNpcVoices(location, (npc) => {
      if (document.visibilityState !== 'visible') return;
      const recording = npcRecordings[npc];
      if (!recording) return;
      playNpcVoice(npc);
      setSpoken(recording.line);
      setVisible(true);
      clearTimeout(hide);
      hide = setTimeout(() => setVisible(false), 8500);
    });
    return () => {
      cancelVoices();
      stopNpcVoice();
      clearTimeout(hide);
    };
  }, [location]);
  const speak = () => {
    const next = line + 1;
    setLine(next);
    setSpoken(npcRecordings[location]?.line ?? null);
    playNpcVoice(location);
    setVisible(true);
  };
  return (
    <div className="npc-dialogue">
      <Button
        variant="ghost"
        className={`npc-speak ${lit ? 'inn-lit' : ''}`}
        aria-label={`Speak to ${voice.name}`}
        onClick={() => {
          setLit(true);
          speak();
          onSpeak?.();
        }}
      >
        <MessageCircle />
        {isInn ? null : voice.name}
      </Button>
      {visible && (
        <p key={`${location}-${line}`} role="status">
          “{spoken ?? voice.lines[line % voice.lines.length]}”
        </p>
      )}
    </div>
  );
}

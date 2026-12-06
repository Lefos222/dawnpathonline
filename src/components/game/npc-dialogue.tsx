import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { npcVoiceFor } from '@/lib/npc-lines';

export function NpcDialogue({ location, onSpeak }: { location: string; onSpeak?: () => void }) {
  const [line, setLine] = useState(0);
  const [visible, setVisible] = useState(true);
  // The Inn keeps its names hidden; a press wakes the keeper with a red aura.
  const [lit, setLit] = useState(false);
  const isInn = location === 'The Inn';
  const voice = npcVoiceFor(location);
  useEffect(() => {
    setLine(0);
    setVisible(true);
    setLit(false);
    let hide = setTimeout(() => setVisible(false), 8500);
    const interval = setInterval(() => {
      setLine((n) => n + 1);
      setVisible(true);
      clearTimeout(hide);
      hide = setTimeout(() => setVisible(false), 8500);
    }, 24000);
    return () => {
      clearInterval(interval);
      clearTimeout(hide);
    };
  }, [location]);
  const speak = () => {
    const next = line + 1;
    setLine(next);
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
          “{voice.lines[line % voice.lines.length]}”
        </p>
      )}
    </div>
  );
}

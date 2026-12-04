import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { npcVoiceFor } from '@/lib/npc-lines';

export function NpcDialogue({ location, onSpeak }: { location: string; onSpeak?: () => void }) {
  const [line, setLine] = useState(0);
  const [visible, setVisible] = useState(true);
  const voice = npcVoiceFor(location);
  useEffect(() => {
    setLine(0);
    setVisible(true);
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
        className="npc-speak"
        aria-label={`Speak to ${voice.name}`}
        onClick={() => {
          speak();
          onSpeak?.();
        }}
      >
        <MessageCircle />
        {voice.name}
      </Button>
      {visible && (
        <p key={`${location}-${line}`} role="status">
          “{voice.lines[line % voice.lines.length]}”
        </p>
      )}
    </div>
  );
}

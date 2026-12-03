import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { npcVoiceFor } from '@/lib/npc-lines';
import { maybeVampireGroan } from '@/lib/vampire-groan';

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
  // Arriving at a keeper's counter may earn a groan from the dark, at most every five minutes.
  useEffect(() => {
    const greeting = setTimeout(() => maybeVampireGroan(location), 900);
    return () => clearTimeout(greeting);
  }, [location]);
  const speak = () => {
    const next = line + 1;
    setLine(next);
    setVisible(true);
    maybeVampireGroan(location);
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

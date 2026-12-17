import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openingArt } from '@/lib/opening-art';

/**
 * The Hooded One's whisper: once per visit, after the Count has spoken, he invites the hero to his
 * stall for gift codes, the Instagram reward and other surprises. A reminder only; it pays nothing.
 */
export function HoodedHerald({ name, onVisit, onClose }: { name: string; onVisit: () => void; onClose: () => void }) {
  useEffect(() => {
    const leave = setTimeout(onClose, 14000);
    return () => clearTimeout(leave);
  }, [onClose]);
  return <aside className="weekend-herald live hooded-herald" role="status" aria-label="The Hooded One’s invitation">
    <img className="herald-face" src={openingArt.hooded} alt="" draggable={false} />
    <div className="herald-words">
      <span className="herald-name">The Hooded One</span>
      <p>“Psst, {name}. Come to my stall. I keep gift codes, a reward for following us on Instagram, and other surprises. Try DAWNPATHGIFT, for example… it might work.”</p>
      <Button className="gothic-button herald-visit" onClick={onVisit}>Visit the Hooded One</Button>
    </div>
    <Button variant="ghost" size="icon" className="herald-close" aria-label="Dismiss the Hooded One’s invitation" onClick={onClose}><X /></Button>
  </aside>;
}

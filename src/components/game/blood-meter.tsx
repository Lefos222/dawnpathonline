import { referenceArt } from '@/lib/game-assets';

const MAX = 100;

/** A small animated blood meter: the supplied dragon frame with a pulsing fill and an energy label. */
export function BloodMeter({ value }: { value: number }) {
  const energy = Math.max(0, Math.min(MAX, Math.round(value)));
  return (
    <div className="blood-meter" role="img" aria-label={`Blood energy ${energy} of ${MAX}`}>
      <img className="blood-meter-frame" src={referenceArt.blood} alt="" />
      <progress className="blood-meter-fill" value={energy} max={MAX} />
      <span className="blood-meter-value">ENERGY <strong>{energy}</strong> / {MAX}</span>
    </div>
  );
}

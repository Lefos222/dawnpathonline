import { useEffect, useState } from 'react';
import garland from '@/assets/yule/garland.webp.asset.json';
import wreath from '@/assets/castle/finds/yule-wreath.webp.asset.json';
import { yuleActive } from '@/lib/yule-rules';

const flakes = Array.from({ length: 28 }, (_, i) => ({ left: (i * 37) % 100, delay: -((i * 1.7) % 14), duration: 9 + (i * 5) % 9, size: 3 + (i * 3) % 5 }));

/** Christmas dress for the whole game while the winter festival runs: a garland, a wreath and falling snow. Looks only; nothing here can be pressed. */
export function YuleOverlay() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => setOn(yuleActive(Date.now()));
    check();
    const timer = setInterval(check, 600000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('yule', on); return () => document.documentElement.classList.remove('yule'); }, [on]);
  if (!on) return null;
  return <div className="yule-layer" aria-hidden="true">
    <div className="yule-snow">{flakes.map((flake, i) => <i key={i} style={{ left: `${flake.left}%`, width: flake.size, height: flake.size, animationDelay: `${flake.delay}s`, animationDuration: `${flake.duration}s` }} />)}</div>
    <div className="yule-garland" style={{ backgroundImage: `url(${garland.url})` }} />
    <img className="yule-wreath" src={wreath.url} alt="" draggable={false} />
  </div>;
}

const MAX = 100;

/**
 * The Inn's blood meter: a riveted glass tube of blood with gothic end caps,
 * a pulsing meniscus and quarter ticks. Value is 0–100.
 */
export function InnBloodBar({ value }: { value: number }) {
  const blood = Math.max(0, Math.min(MAX, Math.round(value)));
  const ratio = blood / MAX;
  const well = { x: 84, y: 28, w: 732, h: 52 };
  const fillWidth = Math.max(8, ratio * well.w);
  const meniscus = well.x + fillWidth;
  const tick = (fraction: number) => well.x + fraction * well.w;

  return (
    <div
      className="reference-blood inn-blood"
      aria-label={`Blood Energy ${blood} of ${MAX}`}
      role="img"
    >
      <svg viewBox="0 0 900 108" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="innBloodFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff6a7c" />
            <stop offset="0.3" stopColor="#cf1230" />
            <stop offset="0.72" stopColor="#7d0616" />
            <stop offset="1" stopColor="#39020a" />
          </linearGradient>
          <linearGradient id="innBloodChrome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0d5a2" />
            <stop offset="0.42" stopColor="#9a7434" />
            <stop offset="1" stopColor="#33240f" />
          </linearGradient>
          <linearGradient id="innBloodGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000000" stopOpacity="0.92" />
            <stop offset="0.55" stopColor="#160a0d" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.96" />
          </linearGradient>
          <radialGradient id="innBloodPulse">
            <stop offset="0" stopColor="#ff4d5e" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ff4d5e" stopOpacity="0" />
          </radialGradient>
        </defs>

        <path
          d="M4 54L42 10H86V98H42Z"
          fill="#1a1410"
          stroke="url(#innBloodChrome)"
          strokeWidth="4"
        />
        <path
          d="M896 54L858 10H814V98H858Z"
          fill="#1a1410"
          stroke="url(#innBloodChrome)"
          strokeWidth="4"
        />
        <g fill="#e8c68a" opacity="0.85">
          <circle cx="62" cy="26" r="3" />
          <circle cx="62" cy="82" r="3" />
          <circle cx="838" cy="26" r="3" />
          <circle cx="838" cy="82" r="3" />
        </g>
        <path d="M46 34c0 0-10 12-10 19a10 10 0 0 0 20 0c0-7-10-19-10-19z" fill="#ff4d5e" />
        <path d="M856 30l11 24-11 24-11-24z" fill="#e8c68a" opacity="0.8" />

        <rect
          x="76"
          y="20"
          width="748"
          height="68"
          rx="34"
          fill="url(#innBloodGlass)"
          stroke="url(#innBloodChrome)"
          strokeWidth="4"
        />
        <rect x={well.x} y={well.y} width={well.w} height={well.h} rx="26" fill="#1d0509" />

        <g clipPath="none">
          <rect
            x={well.x}
            y={well.y}
            width={fillWidth}
            height={well.h}
            rx="26"
            fill="url(#innBloodFill)"
          />
          <circle cx={meniscus} cy={well.y + well.h / 2} r="26" fill="url(#innBloodFill)" />
          <circle
            cx={meniscus}
            cy={well.y + well.h / 2}
            r="40"
            fill="url(#innBloodPulse)"
            className="inn-blood-pulse"
          />
          <rect
            x={well.x + 10}
            y={well.y + 8}
            width={Math.max(0, fillWidth - 20)}
            height="7"
            rx="4"
            fill="#ffffff"
            opacity="0.22"
          />
        </g>

        <g stroke="#e8c68a" strokeOpacity="0.32" strokeWidth="3">
          <path d={`M${tick(0.25)} 34V74`} />
          <path d={`M${tick(0.5)} 34V74`} />
          <path d={`M${tick(0.75)} 34V74`} />
        </g>
        <rect
          x="76"
          y="20"
          width="748"
          height="68"
          rx="34"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <path
          d="M110 30H790"
          stroke="#ffffff"
          strokeOpacity="0.12"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
      <span className="inn-blood-value">
        BLOOD <strong>{blood}</strong> / {MAX}
      </span>
    </div>
  );
}

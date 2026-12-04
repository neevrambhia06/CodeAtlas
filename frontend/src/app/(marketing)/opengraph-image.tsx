import { ImageResponse } from 'next/og';
import { brandColors as c } from '@/lib/brand-colors';

export const alt = 'CodeAtlas: Scan. Understand. Ship.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Shared card for every marketing page that doesn't set its own.
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '56px 80px',
        backgroundColor: c.navy800,
        backgroundImage: `radial-gradient(${c.navy500} 2px, transparent 2px)`,
        backgroundSize: '32px 32px',
        color: c.cloud,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <svg width="56" height="56" viewBox="0 0 120 120">
          <path d="M60 12 L16 104 H36 L60 46 Z" fill={c.cloud} />
          <path
            d="M60 12 L104 104 H84 L60 46 Z"
            fill={c.cloud}
            fillOpacity={0.75}
          />
          <path
            d="M50 104 L62 84 L56 72 L60 46"
            stroke={c.lime}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="60" cy="46" r="6" fill={c.lime} />
        </svg>
        <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>
          CodeAtlas
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 100,
          fontWeight: 700,
          letterSpacing: -4,
          lineHeight: 1,
        }}
      >
        <span>Scan.</span>
        <span style={{ color: c.lime }}>Understand.</span>
        <span>Ship.</span>
      </div>

      <span style={{ fontSize: 28, color: c.cloudMuted }}>
        Capabilities, security flaws and missing logic, pinned to file and line.
      </span>
    </div>,
    size
  );
}

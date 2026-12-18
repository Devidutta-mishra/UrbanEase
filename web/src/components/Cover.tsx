// Artwork for listings that have no photos yet: a calm skyline in the site's palette.
const PALETTES = [['#efe3cf', '#d2b387'], ['#e9e6d8', '#b3bfa2'], ['#f0e2d6', '#d3a58d'], ['#e4e7e8', '#a9b8c3']]
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const TOWERS = [{ x: 30, w: 76, h: 120 }, { x: 116, w: 96, h: 176 }, { x: 222, w: 66, h: 112 }, { x: 298, w: 74, h: 148 }]

export default function Cover({ seed }: { seed: string }) {
  const h = hash(seed || 'x'), [a, b] = PALETTES[h % 4], id = `cv${h}`
  return (
    <svg className="cover" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      <circle cx={310 - (h % 5) * 34} cy="64" r="32" fill="#fff" opacity=".4" />
      {TOWERS.map((t, i) => (
        <g key={i}>
          <rect x={t.x} y={300 - t.h} width={t.w} height={t.h} rx="6" fill="#fff" opacity={0.55 + i * 0.06} />
          {Array.from({ length: Math.floor((t.h - 30) / 24) }, (_, r) => Array.from({ length: Math.floor((t.w - 14) / 18) }, (_, c) => (
            <rect key={`${r}-${c}`} x={t.x + 10 + c * 18} y={300 - t.h + 16 + r * 24} width="9" height="13" rx="2" fill="#2b231d" opacity={(h + r * 3 + c * 5 + i) % 4 ? 0.1 : 0.32} />
          )))}
        </g>
      ))}
      <rect y="264" width="400" height="36" fill="#2b231d" opacity=".12" />
    </svg>
  )
}

export const Thumb = ({ url, seed }: { url?: string; seed: string }) => (url ? <img src={url} alt="" loading="lazy" /> : <Cover seed={seed} />)

const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zm9 2l-4-4',
  shield: 'M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3zm-3 9l2 2 4-4',
  send: 'M4 12l16-8-6 16-2.5-6.5L4 12z',
  phone: 'M6 3h3l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v3a3 3 0 01-3 3A16 16 0 013 6a3 3 0 013-3z',
  key: 'M14 10a4 4 0 11-8 0 4 4 0 018 0zm0 0h7m-3 0v3m-3-3v2',
  home: 'M4 11l8-7 8 7v9H4v-9zm6 9v-6h4v6',
  arrow: 'M5 12h14m-5-5l5 5-5 5',
  bed: 'M3 18V7m0 7h18v4m0-4v-2a3 3 0 00-3-3h-8v5',
  bath: 'M4 12h16v2a5 5 0 01-5 5H9a5 5 0 01-5-5v-2zm2 0V6a2 2 0 014 0',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5L4 9.7 9.6 9 12 4z',
}

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}

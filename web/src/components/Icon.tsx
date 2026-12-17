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
  heart: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13',
  upload: 'M12 16V4m-5 5l5-5 5 5M4 16v4h16v-4',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9a8 8 0 0116 0',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4m8-4v4',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  plus: 'M12 5v14M5 12h14',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  inbox: 'M4 13l2-8h12l2 8v6H4v-6zm0 0h5l1 2h4l1-2h5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  back: 'M19 12H5m5-5l-5 5 5 5',
}

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 18, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}

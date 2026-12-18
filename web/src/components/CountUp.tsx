import { useEffect, useState } from 'react'
import { still } from '../lib/motion'

/** Counts up to a number once, so dashboards feel alive. */
export default function CountUp({ n }: { n: number }) {
  const [v, setV] = useState(still ? n : 0)
  useEffect(() => {
    if (still) { setV(n); return }
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 900)
      setV(Math.round(n * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [n])
  return <>{v}</>
}

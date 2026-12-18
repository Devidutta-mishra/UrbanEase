import { useEffect, useRef, useState, type ReactNode } from 'react'
import { gsap, useGSAP, still } from '../lib/motion'
import { useFeed } from '../pages/Browse'
import Icon, { type IconName } from './Icon'
import CountUp from './CountUp'

const FEATURES: { icon: IconName; title: string; text: string; photo: string; chip: ReactNode }[] = [
  { icon: 'shield', title: 'Reviewed listings', text: 'Every new or updated listing is checked by our team before any tenant can see it.', photo: 'hero-1',
    chip: <><span className="pill"><Icon name="check" size={13} /> Live</span> Reviewed by UrbanEase</> },
  { icon: 'phone', title: 'Direct contact', text: 'Pay ₹49 once and get the owner’s real name and phone number. No forms, no waiting.', photo: 'hero-3',
    chip: <><Icon name="phone" size={16} /> +91 98•••• ••210 <span className="pill">Unlocked</span></> },
  { icon: 'home', title: 'No brokerage', text: 'Owners list their own homes, so there is no broker and no commission to pay.', photo: 'hero-4',
    chip: <>Brokerage <strong>₹0</strong> · Owner contact <strong>₹49</strong></> },
  { icon: 'star', title: 'Genuine reviews', text: 'Only tenants who paid to view a home can rate it, so every review comes from a real enquiry.', photo: 'hero-2',
    chip: <><span className="stars-row">{[0, 1, 2, 3, 4].map((k) => <Icon key={k} name="star" size={15} filled />)}</span> From verified tenants</> },
]
const HOLD = 6000

export default function Why() {
  const root = useRef<HTMLElement>(null)
  const { homes } = useFeed()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (still || paused) return
    const t = setTimeout(() => setI((n) => (n + 1) % FEATURES.length), HOLD)
    return () => clearTimeout(t)
  }, [i, paused])

  useGSAP(() => {
    if (still) return
    const st = { trigger: root.current, start: 'top 75%' }
    gsap.fromTo('.why2-media', { clipPath: 'inset(12% 10% 12% 10% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 32px)', duration: 1.4, ease: 'expo.out', scrollTrigger: st })
    gsap.fromTo('.why2-stack', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    gsap.from('.why2-copy > *, .why2-list li', { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: st })
    gsap.from('.why2-count', { y: -16, autoAlpha: 0, duration: 0.8, delay: 0.6, ease: 'power3.out', scrollTrigger: st })
  }, { scope: root })

  const f = FEATURES[i]
  return (
    <section className={paused ? 'section why2 paused' : 'section why2'} id="why" ref={root}>
      <div className="why2-media">
        <div className="why2-stack">
          {FEATURES.map((x, n) => (
            <img key={x.photo} className={n === i ? 'on' : ''} src={`/photos/${x.photo}-sm.jpg`}
              srcSet={`/photos/${x.photo}-sm.jpg 900w, /photos/${x.photo}.jpg 1900w`} sizes="(max-width: 860px) 100vw, 50vw" alt="" loading="lazy" />
          ))}
        </div>
        {homes.length > 0 && <div className="why2-count glass"><span className="live-dot" /> <strong><CountUp n={homes.length} /></strong> verified homes live</div>}
        <div className="why2-chip glass" key={i}>{f.chip}</div>
      </div>

      <div className="why2-copy">
        <p className="kicker">Why UrbanEase</p>
        <h2>A safer, simpler way to rent.</h2>
        <p className="lede">Built for students and working bachelors who want a real home without brokers, fake listings or surprises.</p>
        <ol className="why2-list" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {FEATURES.map((x, n) => (
            <li key={x.title} className={n === i ? 'on' : ''}>
              <button onClick={() => setI(n)} onFocus={() => setI(n)} aria-pressed={n === i}>
                <span className="ico"><Icon name={x.icon} size={20} /></span>
                <span><strong>{x.title}</strong><small>{x.text}</small></span>
              </button>
              {n === i && <i className="bar" key={`${i}-${paused}`} style={{ animationDuration: `${HOLD}ms` }} />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

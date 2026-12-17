import { useEffect, useState } from 'react'
import { goTo, startSmoothScroll, ScrollTrigger } from './lib/motion'
import { NO_FILTERS, type Filters } from './lib/listings'
import Hero from './components/Hero'
import Why from './components/Why'
import Homes from './components/Homes'
import Steps from './components/Steps'
import Owners from './components/Owners'
import Faq from './components/Faq'
import Icon from './components/Icon'

export default function App() {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [raised, setRaised] = useState(false)

  useEffect(startSmoothScroll, [])
  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    const on = () => setRaised(scrollY > 10)
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  const show = (f: Filters) => { setFilters(f); requestAnimationFrame(() => goTo('#homes')) }
  const Logo = () => <span className="logo"><span className="mark"><Icon name="home" size={16} /></span>UrbanEase</span>

  return (
    <>
      <nav className={raised ? 'nav raised' : 'nav'}>
        <button onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} aria-label="UrbanEase home"><Logo /></button>
        <div className="links">
          <button onClick={() => goTo('#homes')}>Browse homes</button>
          <button onClick={() => goTo('#how')}>How it works</button>
          <button onClick={() => goTo('#owners')}>For owners</button>
          <button onClick={() => goTo('#faq')}>FAQ</button>
        </div>
        <div className="nav-actions">
          <button className="ghost">Log in</button>
          <button className="btn small">List a property</button>
        </div>
      </nav>
      <main>
        <Hero onSearch={show} />
        <Why />
        <Homes filters={filters} setFilters={setFilters} />
        <Steps />
        <Owners />
        <Faq />
        <section className="section cta-wrap">
          <div className="cta">
            <div>
              <h2>Begin your search today.</h2>
              <p>Explore verified properties, or list your own in a few minutes.</p>
              <div className="cta-actions">
                <button className="btn light" onClick={() => goTo('#homes')}>Browse properties <Icon name="arrow" /></button>
                <button className="btn outline">List a property</button>
              </div>
            </div>
            <img src="/photos/cta.jpg" alt="Clean, modern kitchen" loading="lazy" />
          </div>
        </section>
      </main>
      <footer>
        <div className="foot-top">
          <div><Logo /><p>Verified rental properties, listed directly by owners.</p></div>
          <div><h4>Tenants</h4><button onClick={() => goTo('#homes')}>Browse homes</button><button onClick={() => goTo('#how')}>How it works</button><button onClick={() => goTo('#faq')}>FAQ</button></div>
          <div><h4>Owners</h4><button onClick={() => goTo('#owners')}>List a property</button><button onClick={() => goTo('#faq')}>Verification</button></div>
          <div><h4>About</h4><a href="https://github.com/Devidutta-mishra/UrbanEase/blob/developer/web/public/photos/CREDITS.md">Photo credits</a></div>
        </div>
        <p className="copy">© {new Date().getFullYear()} UrbanEase. All rights reserved.</p>
      </footer>
    </>
  )
}

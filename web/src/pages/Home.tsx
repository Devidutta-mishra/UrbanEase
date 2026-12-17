import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { goTo } from '../lib/motion'
import Hero from '../components/Hero'
import Why from '../components/Why'
import Homes from '../components/Homes'
import Steps from '../components/Steps'
import Owners from '../components/Owners'
import Faq from '../components/Faq'
import Icon from '../components/Icon'
import { Link } from 'react-router'
import { useListProperty } from '../components/Chrome'

export default function Home() {
  const { hash } = useLocation()
  const listProperty = useListProperty()
  useEffect(() => { if (hash) setTimeout(() => goTo(hash), 120) }, [hash])

  return (
    <>
      <Hero />
      <Why />
      <Homes />
      <Steps />
      <Owners />
      <Faq />
      <section className="section cta-wrap">
        <div className="cta">
          <div>
            <h2>Begin your search today.</h2>
            <p>Explore verified properties, or list your own in a few minutes.</p>
            <div className="cta-actions">
              <Link className="btn light" to="/homes">Browse properties <Icon name="arrow" /></Link>
              <button className="btn outline" onClick={listProperty}>List a property</button>
            </div>
          </div>
          <img src="/photos/cta.jpg" srcSet="/photos/cta-sm.jpg 900w, /photos/cta.jpg 2000w" sizes="(max-width: 860px) 100vw, 45vw" alt="Clean, modern kitchen" loading="lazy" />
        </div>
      </section>
    </>
  )
}

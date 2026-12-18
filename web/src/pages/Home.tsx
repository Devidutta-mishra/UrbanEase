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
      <section className="section everyday" id="services">
        <div className="section-head"><div><p className="kicker">Beyond the home</p><h2>Everyday services near you</h2></div></div>
        <div className="service-links">
          {([['/tiffin', '/photos/tiffin-1.jpg', 'Tiffin services', 'Monthly meal plans from home kitchens and messes.'], ['/laundry', '/photos/laundry-1.jpg', 'Laundry services', 'Pickup and delivery, by the kilo or by the month.']] as const).map(([to, img, title, text]) => (
            <Link key={to} to={to} className="service-link">
              <img src={img} alt="" loading="lazy" />
              <div><h3>{title}</h3><p>{text}</p><span>Explore <Icon name="arrow" size={16} /></span></div>
            </Link>
          ))}
        </div>
      </section>
      <section className="section ub-promo-wrap">
        <Link to="/connect" className="ub-promo">
          <div>
            <p className="kicker">New · UBConnect</p>
            <h2>Find a roommate who actually fits.</h2>
            <p>Match with students and working bachelors by age, budget, habits and how close they live to you.</p>
            <span className="btn light">Try UBConnect <Icon name="arrow" /></span>
          </div>
          <div className="ub-promo-radar" aria-hidden>
            <span /><span /><span /><i className="sw" />
            {[[28, 30], [64, 22], [72, 62], [36, 70], [52, 46]].map(([x, y], n) => <b key={n} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${n * 0.4}s` }} />)}
          </div>
        </Link>
      </section>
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

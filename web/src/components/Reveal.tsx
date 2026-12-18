import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { still } from '../lib/motion'

const SELECTOR = '.page-head, .stat, .panel, .row, .card, .block, .empty-box, .success, .keyfacts li, .skel, .service-link'

/** Fades page content in as it scrolls into view. Elements clean up after themselves. */
export default function Reveal() {
  const { pathname } = useLocation()
  useEffect(() => {
    // The home page runs its own animations.
    if (still || pathname === '/') return
    const main = document.querySelector('main')
    if (!main) return
    let n = 0
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const el = e.target as HTMLElement
        seen.unobserve(el)
        el.classList.add('in')
        setTimeout(() => el.classList.remove('rv', 'in'), 1000)
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' })
    const tag = () => {
      main.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (el.dataset.rv || el.closest('.mod, .review-form, .checks')) return
        el.dataset.rv = '1'
        el.style.setProperty('--d', `${(n++ % 6) * 70}ms`)
        el.classList.add('rv')
        seen.observe(el)
      })
    }
    tag()
    let raf = 0
    const watch = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tag) })
    watch.observe(main, { childList: true, subtree: true })
    return () => { seen.disconnect(); watch.disconnect(); cancelAnimationFrame(raf) }
  }, [pathname])
  return null
}

import { gsap, still } from './motion'

/** Photo revealed by an expanding frame while the image inside drifts (parallax). */
export function photoReveal(scope: Element | null) {
  if (!scope || still) return
  gsap.utils.toArray<HTMLElement>('[data-reveal]', scope).forEach((frame) => {
    const img = frame.querySelector('img')
    gsap.fromTo(frame, { clipPath: 'inset(18% 12% 18% 12% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'power2.out',
      scrollTrigger: { trigger: frame, start: 'top 90%', end: 'top 35%', scrub: 0.6 },
    })
    if (img) gsap.fromTo(img, { yPercent: -10, scale: 1.2 }, {
      yPercent: 10, scale: 1.2, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  })
}

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Native scrolling: extra smoothing added latency on trackpads and made the page feel laggy.
export function startSmoothScroll() { return () => {} }

export function toTop() {
  window.scrollTo(0, 0)
}

export function goTo(selector: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) return
  el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
}

export { gsap, ScrollTrigger, useGSAP }

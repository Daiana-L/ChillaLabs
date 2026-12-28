'use client'
import { Children, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

// Carrusel horizontal (scroll-snap) que avanza solo en mobile, únicamente mientras está a la vista:
// al entrar en pantalla arranca desde la primera tarjeta. Se pausa al tocarlo y respeta "reducir movimiento".
export default function AutoScroll({ className, style, children, interval = 3000, ...rest }:
  { className?: string; style?: CSSProperties; children: ReactNode; interval?: number; [k: string]: unknown }) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const n = Children.count(children)

  useEffect(() => {
    const el = ref.current
    if (!el || n < 2) return
    const mobile = window.matchMedia('(max-width: 760px)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let paused = false
    let visible = false
    let resume: ReturnType<typeof setTimeout> | undefined
    const step = () => {
      const k = el.children
      return k.length > 1 ? (k[1] as HTMLElement).offsetLeft - (k[0] as HTMLElement).offsetLeft : el.clientWidth
    }
    const onScroll = () => setActive(Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / (step() || 1)))))
    const pause = () => { cancelAnimationFrame(raf); el.style.scrollSnapType = ''; paused = true; clearTimeout(resume); resume = setTimeout(() => { paused = false }, 7000) }
    // Animación propia (ease-in-out suave); se apaga el snap mientras dura para que no pelee con el scroll
    let raf = 0
    const glide = (to: number, ms = 650) => {
      cancelAnimationFrame(raf)
      const from = el.scrollLeft, dist = to - from, t0 = performance.now()
      el.style.scrollSnapType = 'none'
      const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
      const frame = (now: number) => {
        const t = Math.min(1, (now - t0) / ms)
        el.scrollLeft = from + dist * ease(t)
        if (t < 1) raf = requestAnimationFrame(frame)
        else el.style.scrollSnapType = ''
      }
      raf = requestAnimationFrame(frame)
    }
    const tick = setInterval(() => {
      if (!visible || paused || !mobile.matches || reduce.matches || document.hidden) return
      const max = el.scrollWidth - el.clientWidth
      if (max <= 4) return
      if (el.scrollLeft >= max - 4) {
        // al final: se desvanece, vuelve al inicio y reaparece (sin rebobinar todas las tarjetas)
        el.style.transition = 'opacity .25s ease'; el.style.opacity = '0'
        setTimeout(() => { el.scrollLeft = 0; el.style.opacity = '1'; setTimeout(() => { el.style.transition = '' }, 300) }, 260)
        return
      }
      glide(Math.min(max, (Math.round(el.scrollLeft / step()) + 1) * step()))
    }, interval)
    const io = new IntersectionObserver(([e]) => {
      const was = visible
      visible = e.isIntersecting && e.intersectionRatio >= 0.25
      if (visible && !was) { clearTimeout(resume); paused = false; el.scrollTo({ left: 0, behavior: 'auto' }) }
    }, { threshold: [0, 0.25, 0.5] })
    io.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('touchstart', pause, { passive: true })
    el.addEventListener('pointerdown', pause)
    el.addEventListener('wheel', pause, { passive: true })
    return () => {
      clearInterval(tick); clearTimeout(resume); io.disconnect(); cancelAnimationFrame(raf)
      el.removeEventListener('scroll', onScroll); el.removeEventListener('touchstart', pause)
      el.removeEventListener('pointerdown', pause); el.removeEventListener('wheel', pause)
    }
  }, [n, interval])

  return (
    <div className="s-snap-wrap">
      <div ref={ref} className={className} style={style} {...rest}>{children}</div>
      {n > 1 && (
        <div className="s-dots" aria-hidden>
          {Array.from({ length: n }, (_, i) => <i key={i} className={i === active ? 'on' : ''} />)}
        </div>
      )}
    </div>
  )
}

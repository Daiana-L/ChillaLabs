'use client'
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactElement, ReactNode } from 'react'

// Carrusel horizontal (scroll-snap) que avanza solo en mobile, únicamente mientras está a la vista:
// al entrar en pantalla arranca desde la primera tarjeta. Se pausa al tocarlo y respeta "reducir movimiento".
// Es continuo: después de la última tarjeta siguen copias de las primeras y, cuando ya se ven, se vuelve al
// inicio sin que se note (las dos posiciones son idénticas). Las copias solo existen en mobile (ver .s-clone).
const CLONES = 4
export default function AutoScroll({ className, style, children, interval = 3000, ...rest }:
  { className?: string; style?: CSSProperties; children: ReactNode; interval?: number; [k: string]: unknown }) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const items = Children.toArray(children)
  const n = items.length

  useEffect(() => {
    const el = ref.current
    if (!el || n < 2) return
    const mobile = window.matchMedia('(max-width: 760px)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Las copias solo se muestran si la lista realmente desliza (si entra toda en pantalla no hacen falta)
    const sync = () => {
      delete el.dataset.loop
      if (mobile.matches && el.scrollWidth > el.clientWidth + 4) el.dataset.loop = '1'
    }
    sync()
    const ro = new ResizeObserver(sync); ro.observe(el)
    let paused = false
    let visible = false
    let resume: ReturnType<typeof setTimeout> | undefined
    const step = () => {
      const k = el.children
      return k.length > 1 ? (k[1] as HTMLElement).offsetLeft - (k[0] as HTMLElement).offsetLeft : el.clientWidth
    }
    // distancia desde la 1ª tarjeta hasta su copia: al llegar ahí se vuelve a 0 y se ve exactamente igual
    const loopW = () => {
      const c = el.children[n] as HTMLElement | undefined
      return c ? c.offsetLeft - (el.children[0] as HTMLElement).offsetLeft : 0
    }
    const wrap = () => {
      const w = loopW()
      if (w > 0 && el.scrollLeft >= w - 1) {
        el.style.scrollSnapType = 'none'; el.scrollLeft -= w; el.style.scrollSnapType = ''
      }
    }
    let settle: ReturnType<typeof setTimeout> | undefined
    const onScroll = () => {
      setActive(Math.max(0, Math.round(el.scrollLeft / (step() || 1))) % n)
      clearTimeout(settle); settle = setTimeout(() => { if (!touching) wrap() }, 160) // también si lo arrastra el usuario
    }
    let touching = false
    const down = () => { touching = true }
    const up = () => { touching = false; clearTimeout(settle); settle = setTimeout(wrap, 400) }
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
        else { el.style.scrollSnapType = ''; wrap() }
      }
      raf = requestAnimationFrame(frame)
    }
    const tick = setInterval(() => {
      if (!visible || paused || !mobile.matches || reduce.matches || document.hidden) return
      const max = el.scrollWidth - el.clientWidth
      if (max <= 4) return
      glide(Math.min(max, (Math.round(el.scrollLeft / step()) + 1) * step()))
    }, interval)
    const io = new IntersectionObserver(([e]) => {
      const was = visible
      visible = e.isIntersecting && e.intersectionRatio >= 0.25
      if (visible && !was) { clearTimeout(resume); paused = false; el.scrollTo({ left: 0, behavior: 'auto' }) }
    }, { threshold: [0, 0.25, 0.5] })
    io.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('touchend', up, { passive: true }); el.addEventListener('touchcancel', up, { passive: true })
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchstart', pause, { passive: true })
    el.addEventListener('pointerdown', pause)
    el.addEventListener('wheel', pause, { passive: true })
    return () => {
      clearInterval(tick); clearTimeout(resume); clearTimeout(settle); io.disconnect(); ro.disconnect(); delete el.dataset.loop; cancelAnimationFrame(raf)
      el.removeEventListener('scroll', onScroll); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', up); el.removeEventListener('touchstart', down); el.removeEventListener('touchstart', pause)
      el.removeEventListener('pointerdown', pause); el.removeEventListener('wheel', pause)
    }
  }, [n, interval])

  return (
    <div className="s-snap-wrap">
      <div ref={ref} className={className} style={style} {...rest}>{items}
        {n > 1 && items.slice(0, Math.min(CLONES, n)).map((c, i) => isValidElement(c)
          // la copia es hija directa (con las mismas clases) para que le apliquen las mismas reglas de ancho
          ? cloneElement(c as ReactElement<{ className?: string }>, {
              key: `clone-${i}`, className: `${(c.props as { className?: string }).className ?? ''} s-clone`.trim(),
              'aria-hidden': true, inert: true, tabIndex: -1,
            } as Record<string, unknown>)
          : null)}
      </div>
      {n > 1 && (
        <div className="s-dots" aria-hidden>
          {Array.from({ length: n }, (_, i) => <i key={i} className={i === active ? 'on' : ''} />)}
        </div>
      )}
    </div>
  )
}

'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Animaciones al hacer scroll: aparición escalonada de secciones y tarjetas, barra de progreso,
// sombra del menú y un leve movimiento del hero. Si la persona pidió menos movimiento, no hace nada.
// Los elementos se marcan con data-fx / data-in (no con clases) para que React no los pise al re-renderizar.

type Rule = { sel: string; fx: 'up' | 'left' | 'right' | 'zoom'; stagger?: boolean }

const RULES: Rule[] = [
  { sel: '.s-section-head', fx: 'up' },
  { sel: '.s-grid:not(.s-snap) > .s-card', fx: 'up', stagger: true },
  { sel: '.p-grid > *', fx: 'up', stagger: true },
  { sel: '.s-shelf:not(.s-shelf-right)', fx: 'left' },
  { sel: '.s-shelf-right', fx: 'right' },
  { sel: '.s-cc', fx: 'up' },
  { sel: '.s-collage', fx: 'zoom' },
  { sel: '.s-ig-sec .s-wrap > *', fx: 'up' },
  { sel: '.s-steps > *', fx: 'up', stagger: true },
  { sel: '.s-cta, .i-cta', fx: 'zoom' },
  { sel: '.i-row', fx: 'up', stagger: true },
  { sel: '.i-love', fx: 'up' },
  { sel: '.i-card', fx: 'up', stagger: true },
  { sel: '.s-footer-grid > *', fx: 'up', stagger: true },
]

export default function ScrollFx() {
  const pathname = usePathname()
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = document.documentElement
    const small = () => window.innerWidth <= 760

    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const el = e.target as HTMLElement
        el.setAttribute('data-in', '')
        io.unobserve(el)
        // terminada la animación se suelta el control: el hover y demás vuelven a su CSS normal
        window.setTimeout(() => el.removeAttribute('data-fx'), 1600)
      }
    }, { threshold: 0.05 })

    const scan = () => {
      const fold = window.innerHeight * 0.94
      for (const r of RULES) {
        const list = Array.from(document.querySelectorAll<HTMLElement>(r.sel))
        const seen = new Map<Element, number>()
        for (const el of list) {
          if (el.hasAttribute('data-fx') || el.hasAttribute('data-in')) continue
          if (el.closest('.s-shelf') && el !== el.closest('.s-shelf')) continue
          if (small() && el.closest('.s-snap')) continue
          const parent = el.parentElement as Element
          const n = seen.get(parent) ?? 0
          seen.set(parent, n + 1)
          if (r.stagger) el.style.setProperty('--i', String(Math.min(n, 5)))
          if (el.getBoundingClientRect().top < fold) { el.setAttribute('data-in', ''); continue }
          el.setAttribute('data-fx', r.fx)
          io.observe(el)
        }
      }
    }

    scan()
    root.classList.add('fx')

    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = window.scrollY
        const max = document.documentElement.scrollHeight - window.innerHeight
        bar.current?.style.setProperty('--p', String(max > 0 ? Math.min(1, y / max) : 0))
        if (y > 8) root.setAttribute('data-scrolled', ''); else root.removeAttribute('data-scrolled')
        // Red de seguridad: lo que ya está a la vista no puede quedar oculto aunque el IntersectionObserver no avise
        // (pasa en algunos navegadores internos, como el de Instagram, o si el layout se movió al cargar los productos).
        const vh = Math.min(window.innerHeight, document.documentElement.clientHeight || window.innerHeight)
        const atEnd = max > 0 && y >= max - 160       // al llegar al final no puede quedar nada oculto (el footer queda siempre en el último tramo)
        document.querySelectorAll<HTMLElement>('[data-fx]:not([data-in])').forEach(el => {
          const r = el.getBoundingClientRect()
          if (r.top < vh * 0.98 || (atEnd && r.top < window.innerHeight)) { el.setAttribute('data-in', ''); io.unobserve(el) }
        })
        const hero = document.querySelector<HTMLElement>('.s-hero')
        if (hero && y < 1100) hero.style.setProperty('--sy', String(y))
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    const safety = window.setInterval(onScroll, 1500)   // por si el contenido se mueve sin que haya scroll

    // el contenido que llega después (productos que cargan, filtros) también se anima
    let t = 0
    const mo = new MutationObserver(() => { window.clearTimeout(t); t = window.setTimeout(scan, 120) })
    const main = document.querySelector('main')
    if (main) mo.observe(main, { childList: true, subtree: true })

    return () => {
      io.disconnect(); mo.disconnect(); window.clearTimeout(t)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll); window.clearInterval(safety)
      if (raf) cancelAnimationFrame(raf)
      root.classList.remove('fx'); root.removeAttribute('data-scrolled')
    }
  }, [pathname])

  return <div ref={bar} className="fx-progress" aria-hidden />
}

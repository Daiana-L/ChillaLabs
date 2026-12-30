'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Al ir a otra página, empieza siempre arriba (con `scroll-behavior: smooth` en el html, Next a veces
// dejaba la pantalla nueva con el scroll de la anterior). El botón "atrás/adelante" del navegador conserva su posición.
export default function ScrollTop() {
  const pathname = usePathname()
  const popped = useRef(false)
  const first = useRef(true)

  useEffect(() => {
    const onPop = () => { popped.current = true }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (popped.current) { popped.current = false; return }
    if (window.location.hash) return
    const html = document.documentElement
    const prev = html.style.scrollBehavior
    html.style.scrollBehavior = 'auto'        // sin animación: la pantalla nueva ya aparece arriba
    window.scrollTo(0, 0)
    // el contenido que llega después (skeleton → tarjetas) puede haber cambiado la altura: se reafirma una vez
    const t = window.setTimeout(() => { if (window.scrollY > 0 && !popped.current) window.scrollTo(0, 0); html.style.scrollBehavior = prev }, 120)
    return () => { window.clearTimeout(t); html.style.scrollBehavior = prev }
  }, [pathname])

  return null
}

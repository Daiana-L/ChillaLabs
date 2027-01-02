'use client'
import { useEffect, useRef, useState } from 'react'

type Props = {
  frameUrl: (row: number, col: number) => string
  hiFrameUrl?: (row: number, col: number) => string     // foto grande del mismo ángulo, solo al acercar
  rows: number; cols: number; w: number; h: number; bg: string
  className?: string
  feather?: boolean                                       // bordes difuminados (deja ver el fondo con patrones de la página)
}

/** Visor 360° hecho con imágenes: se gira arrastrando, se acerca con rueda / pellizco / doble toque. Nunca gira solo. */
export default function VisorViewer({ frameUrl, hiFrameUrl, rows, cols, w: W, h: H, bg, className, feather }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loading, setLoading] = useState(true)
  const ringRef = useRef<SVGGElement>(null), degRef = useRef<HTMLSpanElement>(null), hintRef = useRef<HTMLDivElement>(null)
  const zbRef = useRef<HTMLDivElement>(null), zlRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const stage = stageRef.current, cv = canvasRef.current
    if (!stage || !cv) return
    const ctx = cv.getContext('2d'); if (!ctx) return
    const ZMAX = 3, ROWS = rows, COLS = cols
    const imgs = new Map<number, HTMLImageElement>()
    const getImg = (r: number, c: number) => {
      const k = r * COLS + c; let i = imgs.get(k)
      if (!i) { i = new Image(); i.decoding = 'async'; i.src = frameUrl(r, c); imgs.set(k, i) }
      return i
    }
    const ok = (i?: HTMLImageElement) => !!i && i.complete && i.naturalWidth > 0
    // foto grande solo del ángulo que se mira de cerca (si el visor es viejo y no la tiene, se queda con la liviana)
    const hiImgs = new Map<number, HTMLImageElement>(); let hiFail = !hiFrameUrl
    const getHi = (r: number, c: number) => {
      const k = r * COLS + c; let i = hiImgs.get(k)
      if (!i) {
        i = new Image(); i.decoding = 'async'; i.onerror = () => { hiFail = true }; i.src = hiFrameUrl!(r, c); hiImgs.set(k, i)
        if (hiImgs.size > 6) hiImgs.delete(hiImgs.keys().next().value as number)
      }
      return i
    }

    // carga: primero la fila del medio (ya se puede girar), después el resto
    const mid = Math.min(1, ROWS - 1)
    const order: [number, number][] = []
    ;[mid, ...Array.from({ length: ROWS }, (_, r) => r).filter(r => r !== mid)].forEach(r => { for (let c = 0; c < COLS; c++) order.push([r, c]) })
    let n = 0, ready = false, dead = false, loadTimer = 0
    const next = () => {
      if (dead) return
      for (let b = 0; b < 8 && n < order.length; b++) {
        const [r, c] = order[n++], im = getImg(r, c), isMid = r === mid
        const f = () => { if (!isMid) return; if (!ready && ok(im)) { ready = true; setLoading(false) } }   // se muestra con la primera imagen; el resto sigue cargando atrás
        if (im.complete) f(); else { im.onload = f; im.onerror = f }
      }
      if (n < order.length) loadTimer = window.setTimeout(next, 40)
    }
    next()

    let az = 0, el = mid, tAz = 0, tEl = mid, vel = 0, dpr = 1, last = performance.now()
    let zoom = 1, tZoom = 1, px = 0, py = 0, tpx = 0, tpy = 0, drag = false
    const size = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(stage.clientWidth * dpr); cv.height = Math.round(stage.clientHeight * dpr) }
    const ro = new ResizeObserver(size); ro.observe(stage); size()

    const clampPan = (z: number) => {
      const cw = stage.clientWidth, ch = stage.clientHeight, sc = Math.min(cw / W, ch / H)
      const mx = Math.max(0, (W * sc * z - cw) / 2), my = Math.max(0, (H * sc * z - ch) / 2)
      tpx = Math.max(-mx, Math.min(mx, tpx)); tpy = Math.max(-my, Math.min(my, tpy))
    }
    const draw = () => {
      const c = ((Math.round(az) % COLS) + COLS) % COLS, r = Math.max(0, Math.min(ROWS - 1, Math.round(el)))
      let im: HTMLImageElement | undefined
      if (tZoom > 1.05 && !hiFail) { const hi = getHi(r, c); if (ok(hi)) im = hi }   // de cerca: la foto grande; mientras llega se ve la liviana
      if (!im) { im = getImg(r, c); if (!ok(im)) im = getImg(mid, c); if (!ok(im)) return }   // si esa vista todavía no llegó, queda la anterior
      const cw = cv.width, ch = cv.height, sc = Math.min(cw / W, ch / H) * zoom, dw = W * sc, dh = H * sc
      ctx.clearRect(0, 0, cw, ch)
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(im, (cw - dw) / 2 + px * dpr, (ch - dh) / 2 + py * dpr, dw, dh)   // un solo cuadro: siempre nítido
    }
    let lastDeg = -1, zbOn = false
    const ui = () => {
      const d = Math.round((((az % COLS) + COLS) % COLS) / COLS * 360) % 360
      if (d !== lastDeg) { lastDeg = d; ringRef.current?.setAttribute('transform', `rotate(${d} 35 35)`); if (degRef.current) degRef.current.textContent = `${d}°` }
      const on = zoom > 1.08
      if (on !== zbOn) { zbOn = on; if (zbRef.current) zbRef.current.style.display = on ? 'flex' : 'none'; if (feather) cv.classList.toggle('vz-feather', !on) }
      if (on && zlRef.current) zlRef.current.textContent = `Zoom ${zoom.toFixed(1)}×`
    }
    const hideHint = () => hintRef.current?.classList.add('off')
    let raf = 0
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.1); last = t
      if (ready) {
        if (!drag && zoom < 1.05 && Math.abs(vel) > 0.02) { tAz += vel * dt; vel *= Math.pow(0.04, dt) }   // inercia al soltar
        az += (tAz - az) * Math.min(1, dt * 14); el += (tEl - el) * Math.min(1, dt * 12)
        zoom += (tZoom - zoom) * Math.min(1, dt * 14); px += (tpx - px) * Math.min(1, dt * 14); py += (tpy - py) * Math.min(1, dt * 14)
        draw(); ui()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const pts = new Map<number, { x: number; y: number }>()
    let lx = 0, ly = 0, lt = 0, pd = 1, pz = 1
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
    const setZoom = (z: number, cx: number, cy: number) => {
      z = Math.max(1, Math.min(ZMAX, z)); const rc = stage.getBoundingClientRect()
      const ox = cx - rc.left - rc.width / 2, oy = cy - rc.top - rc.height / 2, k = z / tZoom
      tpx = ox - (ox - tpx) * k; tpy = oy - (oy - tpy) * k; tZoom = z
      if (z <= 1.001) { tpx = 0; tpy = 0 }
      clampPan(z)
    }
    const onDown = (e: PointerEvent) => {
      stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      hideHint(); vel = 0; lx = e.clientX; ly = e.clientY; lt = performance.now()
      if (pts.size === 2) { pd = dist() || 1; pz = tZoom; drag = false } else drag = true
    }
    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size >= 2) { const [a, b] = [...pts.values()]; setZoom(pz * dist() / pd, (a.x + b.x) / 2, (a.y + b.y) / 2); return }
      if (!drag) return
      const sw = stage.clientWidth || 600, sh = stage.clientHeight || 600, now = performance.now(), dt = Math.max(1, now - lt) / 1000
      const dx = e.clientX - lx, dy = e.clientY - ly
      if (tZoom > 1.05) { tpx += dx; tpy += dy; clampPan(tZoom) }
      else {
        const d = -dx / sw * COLS * 1.1; tAz += d; vel = d / dt * 0.6 + vel * 0.4
        tEl = Math.max(0, Math.min(ROWS - 1, tEl + dy / sh * (ROWS - 1) * 1.6))
      }
      lx = e.clientX; ly = e.clientY; lt = now
    }
    const onUp = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      if (pts.size === 1) { const p = [...pts.values()][0]; lx = p.x; ly = p.y; drag = true } else drag = false
      if (performance.now() - lt > 80) vel = 0
    }
    const onWheel = (e: WheelEvent) => { e.preventDefault(); hideHint(); setZoom(tZoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY) }
    const onDbl = (e: MouseEvent) => setZoom(tZoom > 1.2 ? 1 : 2.4, e.clientX, e.clientY)
    const noMenu = (e: Event) => e.preventDefault()
    const zr = zbRef.current?.querySelector('button'), zrDown = (e: Event) => e.stopPropagation(), zrClick = (e: Event) => { e.stopPropagation(); setZoom(1, stage.getBoundingClientRect().left + stage.clientWidth / 2, stage.getBoundingClientRect().top + stage.clientHeight / 2) }
    zr?.addEventListener('pointerdown', zrDown); zr?.addEventListener('click', zrClick)
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp); stage.addEventListener('pointercancel', onUp)
    stage.addEventListener('wheel', onWheel, { passive: false }); stage.addEventListener('dblclick', onDbl)
    stage.addEventListener('contextmenu', noMenu)
    return () => {
      dead = true; cancelAnimationFrame(raf); clearTimeout(loadTimer); ro.disconnect()
      stage.removeEventListener('pointerdown', onDown); stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp); stage.removeEventListener('pointercancel', onUp)
      stage.removeEventListener('wheel', onWheel); stage.removeEventListener('dblclick', onDbl)
      stage.removeEventListener('contextmenu', noMenu)
      zr?.removeEventListener('pointerdown', zrDown); zr?.removeEventListener('click', zrClick)
    }
  }, [frameUrl, hiFrameUrl, rows, cols, W, H, bg, feather])

  return (
    <div ref={stageRef} className={`vz-stage ${className ?? ''}`} style={{ background: feather ? 'transparent' : bg }}>
      <canvas ref={canvasRef} className={`vz-canvas${feather ? ' vz-feather' : ''}`} />
      {loading && <div className="vz-msg">Cargando…</div>}
      <div className="vz-dial" aria-hidden="true">
        <svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="29" fill="rgba(255,255,255,.82)" stroke="rgba(152,128,187,.35)" strokeWidth="2" /><g stroke="rgba(152,128,187,.55)" strokeWidth="2" strokeLinecap="round"><path d="M35 9v4M35 57v4M9 35h4M57 35h4" /></g><g ref={ringRef}><circle cx="35" cy="8.5" r="4.6" fill="#635081" /></g></svg>
        <div className="vz-deg"><span ref={degRef}>0°</span><small>GIRO</small></div>
      </div>
      <div ref={hintRef} className="vz-hint">
        <span className="vz-sw"><svg viewBox="0 0 24 24" fill="#fff" stroke="#635081" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.6 6-5.8 6-2.4 0-3.7-1-5-2.7L4.4 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15z" /></svg></span>Arrastrá para girarla
      </div>
      <div ref={zbRef} className="vz-zoomb"><span ref={zlRef}>Zoom 2×</span><button type="button">Volver</button></div>
    </div>
  )
}

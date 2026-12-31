'use client'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Camera, Heart, Loader2, Star, X } from 'lucide-react'
import { REVIEW_LIMITS as L } from '@/lib/reviews'

interface Photo { id: string; file: File; url: string }

/** Achica la foto en el navegador antes de subirla: las del celular pesan varios MB y el servidor no las aceptaría. */
async function shrink(file: File): Promise<File> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { bmp = await createImageBitmap(file) }
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close?.()
  for (const q of [0.82, 0.7, 0.55]) {
    const blob: Blob | null = await new Promise(r => c.toBlob(r, 'image/jpeg', q))
    if (blob && blob.size <= L.maxPhotoBytes) return new File([blob], 'foto.jpg', { type: 'image/jpeg' })
  }
  throw new Error('pesada')
}

const LABELS = ['Mala', 'Regular', 'Buena', 'Muy buena', '¡Excelente!']

export default function OpinarView() {
  const params = useSearchParams()
  const [name, setName] = useState(params.get('nombre') || '')
  const [city, setCity] = useState('')
  const [figure, setFigure] = useState(params.get('figura') || '')
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [consent, setConsent] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [hover, setHover] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const urls = useRef<string[]>([])
  useEffect(() => () => { urls.current.forEach(u => URL.revokeObjectURL(u)) }, [])

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    setError(''); setReading(true)
    const room = L.maxPhotos - photos.length
    const next: Photo[] = []
    let skipped = 0
    for (const f of Array.from(list).slice(0, Math.max(0, room))) {
      try {
        const small = await shrink(f)
        const url = URL.createObjectURL(small); urls.current.push(url)
        next.push({ id: `${Date.now()}${next.length}`, file: small, url })
      } catch { skipped++ }
    }
    if (list.length > room) skipped += list.length - Math.max(0, room)
    setPhotos(p => [...p, ...next]); setReading(false)
    if (skipped) setError(room <= 0 ? `Podés subir hasta ${L.maxPhotos} fotos.` : 'Alguna foto no se pudo usar. Probá con JPG, PNG o WEBP.')
    if (fileRef.current) fileRef.current.value = ''
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy || reading) return
    setError('')
    if (name.trim().length < L.nameMin) return setError('Escribí tu nombre.')
    if (!rating) return setError('Elegí cuántas estrellas le das.')
    if (text.trim().length < L.textMin) return setError(`Contanos un poquito más (mínimo ${L.textMin} letras).`)
    if (!consent) return setError('Tildá la casilla para que podamos publicar tu opinión.')
    const fd = new FormData(e.currentTarget)
    fd.set('name', name); fd.set('city', city); fd.set('figure', figure); fd.set('rating', String(rating)); fd.set('text', text)
    fd.set('consent', 'on'); fd.delete('photos')
    photos.forEach((p, i) => fd.append('photos', p.file, `foto-${i + 1}.jpg`))
    setBusy(true)
    try {
      const r = await fetch('/api/reviews', { method: 'POST', body: fd })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'No se pudo enviar. Probá de nuevo.')
      setDone(true); window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar. Probá de nuevo.')
    } finally { setBusy(false) }
  }

  if (done) {
    return (
      <section className="rv-stage">
        <div className="rv-modal rv-thanks">
          <span className="rv-thanks-ic"><Heart size={30} fill="currentColor" /></span>
          <h1>¡Gracias{name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}!</h1>
          <p>Recibí tu opinión. La reviso y en poco tiempo aparece en la web. Me ayuda muchísimo a que más gente se anime a pedir su figura.</p>
          <div className="rv-thanks-btns">
            <Link href="/catalogo" className="s-btn s-btn-primary">Ver más figuras</Link>
            <a href="https://www.instagram.com/chilla_labs/" target="_blank" rel="noopener noreferrer" className="s-btn s-btn-outline">Seguinos en Instagram</a>
          </div>
        </div>
      </section>
    )
  }

  const shown = hover || rating
  return (
    <section className="rv-stage">
      <div className="rv-modal" role="dialog" aria-labelledby="rv-title">
        <header className="rv-head">
          <img className="rv-mascot" src="/brand/mascota-mark.png" alt="" width={56} height={56} />
          <h1 id="rv-title">Dejá tu opinión</h1>
          <p>Contanos cómo te fue con tu figura. Si querés, sumá una foto de cómo quedó en tu casa.</p>
        </header>
        <form className="rv-form" onSubmit={submit} noValidate>
          <div className="rv-field rv-field-rate">
            <label id="rv-rate-l">¿Cuántas estrellas le das?</label>
            <div className="rv-stars" role="radiogroup" aria-labelledby="rv-rate-l" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map(n => (
                <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                  className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
                  <Star size={34} fill={n <= shown ? 'currentColor' : 'none'} />
                </button>
              ))}
              <span className="rv-stars-l" aria-live="polite">{shown ? LABELS[shown - 1] : ''}</span>
            </div>
          </div>

          <div className="rv-row">
            <div className="rv-field">
              <label htmlFor="rv-name">Tu nombre <i>(se muestra tal cual)</i></label>
              <input id="rv-name" className="form-input" value={name} maxLength={L.nameMax} autoComplete="given-name" placeholder="Ej: Sofi" onChange={e => setName(e.target.value)} />
            </div>
            <div className="rv-field">
              <label htmlFor="rv-city">Ciudad <i>(opcional)</i></label>
              <input id="rv-city" className="form-input" value={city} maxLength={L.cityMax} placeholder="Ej: Rosario" onChange={e => setCity(e.target.value)} />
            </div>
          </div>

          <div className="rv-field">
            <label htmlFor="rv-fig">¿Qué figura pediste? <i>(opcional)</i></label>
            <input id="rv-fig" className="form-input" value={figure} maxLength={L.figureMax} placeholder="Ej: Frieren" onChange={e => setFigure(e.target.value)} />
          </div>

          <div className="rv-field">
            <label htmlFor="rv-text">Tu opinión</label>
            <textarea id="rv-text" className="form-input form-textarea" rows={5} value={text} maxLength={L.textMax}
              placeholder="¿Cómo llegó? ¿Cómo es en persona? ¿Qué te pareció la atención?" onChange={e => setText(e.target.value)} />
            <small className="rv-count">{text.length}/{L.textMax}</small>
          </div>

          <div className="rv-field">
            <label>Fotos <i>(opcional, hasta {L.maxPhotos})</i></label>
            <div className="rv-photos">
              {photos.map(p => (
                <div className="rv-photo" key={p.id}>
                  <img src={p.url} alt="" />
                  <button type="button" aria-label="Quitar foto" onClick={() => setPhotos(ps => ps.filter(x => x.id !== p.id))}><X size={14} /></button>
                </div>
              ))}
              {photos.length < L.maxPhotos && (
                <button type="button" className="rv-add" onClick={() => fileRef.current?.click()} disabled={reading}>
                  {reading ? <Loader2 size={22} className="rv-spin" /> : <Camera size={22} />}
                  <span>{reading ? 'Preparando…' : 'Sumar foto'}</span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e => addFiles(e.target.files)} />
          </div>

          {/* Campo trampa para robots: las personas no lo ven. */}
          <div className="rv-hp" aria-hidden="true"><label>Sitio web<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

          <label className="rv-consent">
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
            <span>Acepto que ChillaLabs publique mi nombre, mi opinión y mis fotos en su web y en sus redes. Puedo pedir que las saquen cuando quiera.</span>
          </label>

          {error && <p className="rv-error" role="alert">{error}</p>}
          <button type="submit" className="s-btn s-btn-primary rv-submit" disabled={busy || reading}>
            {busy ? <><Loader2 size={18} className="rv-spin" /> Enviando…</> : 'Enviar mi opinión'}
          </button>
        </form>
      </div>
    </section>
  )
}

import { Instagram, Sparkles } from 'lucide-react'

export interface InstagramBlockProps {
  eyebrow?: string; title: string; text?: string; image?: string
  handle: string; url: string; buttonLabel?: string; points?: string[]
}

// Tarjeta "Apoyanos en Instagram": se usa en la home (sección editable) y en Sobre mí.
export default function InstagramBlock({ eyebrow, title, text, image, handle, url, buttonLabel, points = [] }: InstagramBlockProps) {
  const chips = (hidden?: boolean) => (
    <ul className="s-ig-points" aria-hidden={hidden || undefined}>
      {points.map((t, i) => <li key={i}><Sparkles size={15} /> {t}</li>)}
    </ul>
  )
  return (
    <div className="s-ig">
      <div className={`s-ig-photo${image?.includes('instagram') ? ' shot' : ''}`}>
        {image ? <img src={image} alt="Proceso de una figura en el taller de ChillaLabs" /> : <span className="s-ig-empty" />}
        <a className="s-ig-handle" href={url} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> {handle}</a>
      </div>
      <div className="s-ig-body">
        {eyebrow && <span className="s-eyebrow">{eyebrow}</span>}
        <h2 className="s-h2">{title}</h2>
        {text && <p>{text}</p>}
        {points.length > 0 && <div className="s-ig-chips">{chips()}{chips(true)}</div>}
        <a className="s-btn s-btn-ig" href={url} target="_blank" rel="noopener noreferrer"><Instagram size={18} /> {buttonLabel || 'Seguinos en Instagram'}</a>
      </div>
    </div>
  )
}

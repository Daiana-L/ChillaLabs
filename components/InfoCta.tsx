import WhatsAppIcon from './WhatsAppIcon'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'

/** Banda morada "¿Tenés una figura en mente?" (páginas de información). */
export default function InfoCta({
  title = '¿Tenés una figura en mente?',
  text = 'Te respondemos por WhatsApp, normalmente el mismo día.',
  label = 'Pedir por WhatsApp',
  href,
  whatsapp = true,
}: { title?: string; text?: string; label?: string; href?: string; whatsapp?: boolean }) {
  const external = whatsapp
  return (
    <section className="i-cta">
      <div className="i-cta-in">
        <div className="i-cta-t">
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <a
          className="s-btn s-btn-wa i-cta-btn"
          href={href ?? waLink(WA_GENERAL_MESSAGE)}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {whatsapp && <WhatsAppIcon size={18} />} {label}
        </a>
      </div>
    </section>
  )
}

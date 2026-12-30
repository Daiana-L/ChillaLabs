'use client'
import Link from 'next/link'
import { useSite } from '@/lib/SiteContext'

export default function Footer() {
  const { settings } = useSite()
  return (
    <footer className="s-footer">
      <div className="s-wrap">
        <div className="s-footer-grid">
          <div>
            <div className="s-footer-brand"><img src="/brand/mascota-mark.png" alt="" /> {settings.siteName}</div>
            <p>{settings.footerText}</p>
          </div>
          <div>
            <h4>Explorar</h4>
            <Link href="/catalogo">Catálogo</Link>
            <Link href="/como-pedir">Cómo pedir</Link>
            <Link href="/sobre-mi">Sobre mí</Link>
          </div>
          <div>
            <h4>Contacto</h4>
            <a href="https://wa.me/5491126394330" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a href="https://www.instagram.com/chilla_labs/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <Link href="/personalizada">Pedir figura personalizada</Link>
          </div>
        </div>
        <div className="s-footer-bottom">© {new Date().getFullYear()} {settings.siteName}</div>
      </div>
    </footer>
  )
}

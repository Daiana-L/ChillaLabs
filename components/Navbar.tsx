'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, Home, LayoutGrid, HelpCircle, User, Mail, ChevronRight, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import WhatsAppIcon from './WhatsAppIcon'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'
import { useSite } from '@/lib/SiteContext'

const MENU: { href: string; label: string; sub: string; Icon: LucideIcon }[] = [
  { href: '/', label: 'Inicio', sub: 'Volver a la portada', Icon: Home },
  { href: '/catalogo', label: 'Catálogo', sub: 'Todas las figuras', Icon: LayoutGrid },
  { href: '/personalizada', label: 'Figura personalizada', sub: 'Contanos tu idea', Icon: Sparkles },
  { href: '/como-pedir', label: 'Cómo pedir', sub: 'Pasos, seña y plazos', Icon: HelpCircle },
  { href: '/sobre-mi', label: 'Sobre mí', sub: 'Quién hace las figuras', Icon: User },
  { href: '/contacto', label: 'Contacto', sub: 'WhatsApp e Instagram', Icon: Mail },
]

const LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/como-pedir', label: 'Cómo pedir' },
  { href: '/sobre-mi', label: 'Sobre mí' },
  { href: '/contacto', label: 'Contacto' },
]

export default function Navbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const { settings } = useSite()
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  return (
    <>
    {settings.announcement.enabled && settings.announcement.text && (
      settings.announcement.href
        ? <a className="s-announce" href={settings.announcement.href}>{settings.announcement.text}</a>
        : <div className="s-announce">{settings.announcement.text}</div>
    )}
    <nav className="s-nav">
      <div className="s-nav-inner">
        <Link href="/" className="s-logo" onClick={() => setOpen(false)}>
          <img className="s-logo-mark" src="/brand/mascota-mark.png" alt="" />
          <span className="s-logo-wm">
            <span className="s-logo-text"><b>Chilla</b><i>Labs</i></span>
            <span className="s-logo-tag">FIGURAS EN RESINA</span>
          </span>
        </Link>
        <ul className="s-links">
          {LINKS.map(l => (
            <li key={l.href}><Link href={l.href} className={isActive(l.href) ? 'active' : ''}>{l.label}</Link></li>
          ))}
        </ul>
        <a className="s-btn s-btn-wa" href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon size={16} /> WhatsApp
        </a>
        <button className="s-burger" aria-label="Menú" onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="i-menu">
          {MENU.map(m => (
            <Link key={m.href} href={m.href} className={`i-menu-row${isActive(m.href) ? ' active' : ''}`} onClick={() => setOpen(false)}>
              <span className="i-menu-ic"><m.Icon size={19} /></span>
              <span className="i-menu-t"><b>{m.label}</b><small>{m.sub}</small></span>
              <ChevronRight size={16} className="i-menu-chev" />
            </Link>
          ))}
          <a className="s-btn s-btn-wa i-menu-wa" href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} /> Pedir por WhatsApp
          </a>
        </div>
      )}
    </nav>
    </>
  )
}

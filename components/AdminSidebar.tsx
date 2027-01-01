'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { LayoutDashboard, Box, Ticket, Calculator, LogOut, ClipboardList, PanelsTopLeft, Megaphone, ExternalLink, Menu, X, MessageSquareHeart, Orbit } from 'lucide-react'

type Item = { href: string; label: string; icon: typeof Box; match: (path: string, tab: string | null) => boolean }

const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Ventas', items: [
    { href: '/admin', label: 'Resumen', icon: LayoutDashboard, match: p => p === '/admin' },
    { href: '/admin/orders', label: 'Pedidos', icon: ClipboardList, match: p => p.startsWith('/admin/orders') },
  ] },
  { title: 'Catálogo', items: [
    { href: '/admin/products', label: 'Figuras', icon: Box, match: p => p.startsWith('/admin/products') },
    { href: '/admin/descuentos', label: 'Descuentos', icon: Ticket, match: p => p.startsWith('/admin/descuentos') },
    { href: '/admin/presupuesto', label: 'Presupuesto', icon: Calculator, match: p => p.startsWith('/admin/presupuesto') },
  ] },
  { title: 'Sitio web', items: [
    { href: '/admin/web', label: 'Banner y secciones', icon: PanelsTopLeft, match: (p, t) => p.startsWith('/admin/web') && t !== 'logo' },
    { href: '/admin/visores', label: 'Visores 360°', icon: Orbit, match: p => p.startsWith('/admin/visores') },
    { href: '/admin/resenas', label: 'Reseñas', icon: MessageSquareHeart, match: p => p.startsWith('/admin/resenas') },
    { href: '/admin/web?tab=logo', label: 'Logo, anuncio y pie', icon: Megaphone, match: (p, t) => p.startsWith('/admin/web') && t === 'logo' },
  ] },
]

function SidebarInner() {
  const pathname = usePathname()
  const tab = useSearchParams().get('tab')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  // opiniones esperando revisión (se muestra un numerito en el menú)
  const [pendingReviews, setPendingReviews] = useState(0)
  useEffect(() => {
    let off = false
    fetch('/api/admin/reviews?count=1', { credentials: 'include' }).then(r => (r.ok ? r.json() : null))
      .then(d => { if (!off && d && typeof d.pending === 'number') setPendingReviews(d.pending) }).catch(() => {})
    return () => { off = true }
  }, [pathname])

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.push('/admin/login')
  }

  return (
    <aside className={`a-side${open ? ' open' : ''}`}>
      <div className="a-side-top">
        <Link href="/admin" className="a-side-logo" aria-label="ChillaLabs – Resumen">
          <span className="a-side-mark"><img src="/brand/mascota-mark.png" alt="" /></span>
          <span><b>Chilla<i>Labs</i></b><small>Panel de administración</small></span>
        </Link>
        <button type="button" className="a-side-toggle" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={open ? 'Cerrar menú' : 'Abrir menú'}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="a-side-body" role="navigation" aria-label="Panel">
        {GROUPS.map(g => (
          <div className="a-nav-group" key={g.title}>
            <div className="a-nav-title">{g.title}</div>
            {g.items.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname, tab)
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} className={`a-nav-item${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                  <Icon /> <span>{label}</span>
                  {href === '/admin/resenas' && pendingReviews > 0 && <b className="a-nav-badge" aria-label={`${pendingReviews} para revisar`}>{pendingReviews}</b>}
                </Link>
              )
            })}
          </div>
        ))}
        <div className="a-nav-flex" />
        <a href="/" target="_blank" rel="noreferrer" className="a-nav-item a-nav-ext"><ExternalLink /> <span>Ver la tienda</span></a>
        <button type="button" className="a-nav-item a-nav-out" onClick={handleLogout}><LogOut /> <span>Salir</span></button>
      </div>
    </aside>
  )
}

export default function AdminSidebar() {
  return <Suspense fallback={<aside className="a-side" />}><SidebarInner /></Suspense>
}

'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Box, Globe, Percent, LogOut, ShoppingBag, Clock } from 'lucide-react'

const LINKS = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Figuras', icon: Box },
  { href: '/admin/web', label: 'Editar la web', icon: Globe },
  { href: '/admin/descuentos', label: 'Descuentos', icon: Percent },
  { href: '/admin/orders', label: 'Pedidos', icon: ShoppingBag },
  { href: '/admin/preorders', label: 'Preventas', icon: Clock },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.push('/admin/login')
  }

  return (
    <aside className="a-side">
      <Link href="/admin" className="a-side-logo" aria-label="ChillaLabs – Resumen">
        <img src="/brand/mascota-mark.png" alt="" />
        <b>Chilla<span>Labs</span></b>
      </Link>
      <div className="a-side-gap" />
      <nav className="a-nav">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
          return (
            <Link key={href} href={href} className={`a-nav-item${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
              <Icon /> {label}
            </Link>
          )
        })}
      </nav>
      <div className="a-nav-flex" />
      <button type="button" className="a-nav-item a-nav-out" onClick={handleLogout}>
        <LogOut /> Salir
      </button>
    </aside>
  )
}

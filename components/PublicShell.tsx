'use client'
import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'
import WhatsAppIcon from './WhatsAppIcon'
import ScrollFx from './ScrollFx'
import ScrollTop from './ScrollTop'
import { waLink, WA_GENERAL_MESSAGE } from '@/lib/whatsapp'

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname.startsWith('/admin')) return <>{children}</>

  return (
    <div className="s-site">
      <ScrollFx />
      <ScrollTop />
      <Navbar />
      <main>{children}</main>
      <Footer />
      <a className="s-fab" href={waLink(WA_GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
        <WhatsAppIcon size={28} />
        <span className="s-fab-t">Escribinos</span>
      </a>
    </div>
  )
}

'use client'
import { useEffect } from 'react'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { track } from '@/lib/track'

const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID

/** Microsoft Clarity: grabaciones y mapas de calor de la tienda pública (nunca en /admin). */
export default function Analytics() {
  const pathname = usePathname()
  const off = !CLARITY_ID || pathname.startsWith('/admin')

  // Clics en WhatsApp e Instagram de toda la web, sin tocar cada botón.
  useEffect(() => {
    if (off) return
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href') || ''
      const where = a.classList.contains('s-fab') ? 'boton_flotante' : a.closest('footer') ? 'footer' : a.closest('nav, header') ? 'navbar' : 'pagina'
      if (href.includes('wa.me')) track('click_whatsapp', { whatsapp_desde: where })
      else if (href.includes('instagram.com')) track('click_instagram', { instagram_desde: where })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [off])

  if (off) return null
  return (
    <Script id="clarity-init" strategy="afterInteractive">{`
      (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");
    `}</Script>
  )
}

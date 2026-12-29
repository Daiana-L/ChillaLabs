'use client'
import { Suspense, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import AdminSidebar from '@/components/AdminSidebar'
import SessionExpired from '@/components/admin/SessionExpired'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const isLogin = pathname === '/admin/login'
  const [expired, setExpired] = useState(false)

  // Si cualquier API del panel devuelve 401 (cookie vencida), mostramos "Tu sesión venció".
  useEffect(() => {
    if (isLogin) return
    const orig = window.fetch
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const res = await orig(...args)
      if (res.status === 401) {
        const a = args[0]
        const url = typeof a === 'string' ? a : a instanceof URL ? a.href : a.url
        if (url.includes('/api/admin/') && !url.includes('/api/admin/login')) setExpired(true)
      }
      return res
    }
    return () => { window.fetch = orig }
  }, [isLogin])

  if (isLogin) return <>{children}</>

  if (expired) {
    return <SessionExpired onLogin={() => { setExpired(false); router.push('/admin/login') }} />
  }

  return (
    <div className="a-shell">
      <AdminSidebar />
      <main className="a-main"><Suspense fallback={null}>{children}</Suspense></main>
    </div>
  )
}

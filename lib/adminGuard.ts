import { NextRequest } from 'next/server'
import { verifyAdminCookie } from '@/lib/adminAuth'

export async function isAdminRequest(req: NextRequest): Promise<boolean> {
  const session = req.cookies.get('chilla_admin_session')
  if (!session?.value) return false
  return verifyAdminCookie(session.value, process.env.ADMIN_PASSWORD || 'chilla2025')
}

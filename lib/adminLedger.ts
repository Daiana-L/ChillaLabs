import { LedgerOrder } from '@/lib/ledger'

async function call(init?: RequestInit): Promise<LedgerOrder[]> {
  const res = await fetch('/api/admin/ledger', { cache: 'no-store', credentials: 'include', ...init })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error((data && data.error) || 'No se pudo conectar con el servidor')
  return data as LedgerOrder[]
}
const post = (body: unknown) => call({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const loadLedger = () => call()
export const saveOrder = (order: LedgerOrder) => post({ op: 'upsert', order })
export const removeOrder = (id: string) => post({ op: 'delete', id })

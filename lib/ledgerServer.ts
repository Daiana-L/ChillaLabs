import { readJson, writeJson } from '@/lib/siteServer'
import { LedgerOrder, sanitizeOrder } from '@/lib/ledger'

// El libro de pedidos vive en Supabase Storage (bucket site-config, carpeta "ledger"), igual que la home y los descuentos.
// Cada guardado crea una versión nueva y se conservan las últimas 60 como respaldo.
const KEEP = 60

export async function getLedger(): Promise<LedgerOrder[]> {
  const list = (await readJson<unknown[]>('ledger')) ?? []
  return list.flatMap(o => { const s = sanitizeOrder(o); return s ? [s] : [] })
}

export async function upsertOrder(order: LedgerOrder): Promise<LedgerOrder[]> {
  const list = await getLedger()
  const i = list.findIndex(o => o.id === order.id)
  if (i >= 0) list[i] = order; else list.unshift(order)
  await writeJson('ledger', list, KEEP)
  return list
}

export async function deleteOrder(id: string): Promise<LedgerOrder[]> {
  const list = (await getLedger()).filter(o => o.id !== id)
  await writeJson('ledger', list, KEEP)
  return list
}

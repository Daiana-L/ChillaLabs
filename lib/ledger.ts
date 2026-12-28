// Libro de pedidos y ventas (se anotan a mano desde el panel). Todo en pesos (ARS).
export type OrderStatus = 'pendiente' | 'produccion' | 'listo' | 'entregado' | 'cancelado'

export const STATUSES: OrderStatus[] = ['pendiente', 'produccion', 'listo', 'entregado', 'cancelado']
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: 'Esperando seña', produccion: 'En producción', listo: 'Listo para entregar', entregado: 'Entregado', cancelado: 'Cancelado',
}

export interface Payment { id: string; date: string; amount: number; note?: string }

export interface LedgerOrder {
  id: string
  createdAt: string // YYYY-MM-DD
  customer: string
  contact?: string // WhatsApp / Instagram
  productId?: number
  productName: string
  category?: string
  qty: number
  total: number // precio acordado en ARS
  payments: Payment[]
  status: OrderStatus
  dueDate?: string // entrega estimada YYYY-MM-DD
  notes?: string
}

const pad = (n: number) => String(n).padStart(2, '0')
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const paidOf = (o: LedgerOrder) => o.payments.reduce((a, p) => a + p.amount, 0)
export const balanceOf = (o: LedgerOrder) => (o.status === 'cancelado' ? 0 : Math.max(0, o.total - paidOf(o)))
export const isOpen = (o: LedgerOrder) => o.status !== 'entregado' && o.status !== 'cancelado'

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0 }
const iso = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')

// Valida lo que llega del navegador; devuelve null si el pedido no sirve.
export function sanitizeOrder(raw: unknown): LedgerOrder | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const customer = str(r.customer, 80), productName = str(r.productName, 120)
  if (!customer || !productName) return null
  const status = STATUSES.includes(r.status as OrderStatus) ? (r.status as OrderStatus) : 'pendiente'
  const payments: Payment[] = (Array.isArray(r.payments) ? r.payments : []).slice(0, 50).flatMap(p => {
    const q = p as Record<string, unknown>; const amount = num(q.amount)
    return amount > 0 ? [{ id: str(q.id, 24) || newId(), date: iso(q.date) || todayISO(), amount, note: str(q.note, 80) || undefined }] : []
  })
  return {
    id: str(r.id, 24) || newId(), createdAt: iso(r.createdAt) || todayISO(), customer,
    contact: str(r.contact, 80) || undefined,
    productId: typeof r.productId === 'number' ? r.productId : undefined,
    productName, category: str(r.category, 40) || undefined,
    qty: Math.min(99, Math.max(1, Math.round(num(r.qty)) || 1)),
    total: num(r.total), payments, status,
    dueDate: iso(r.dueDate) || undefined, notes: str(r.notes, 500) || undefined,
  }
}

// ── Estadísticas ──
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const monthKey = (d: string) => d.slice(0, 7)
const shiftMonth = (key: string, delta: number) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + delta, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }

export function buildStats(orders: LedgerOrder[], today = todayISO()) {
  const cur = monthKey(today), prev = shiftMonth(cur, -1)
  const valid = orders.filter(o => o.status !== 'cancelado')
  const sumSales = (k: string) => valid.filter(o => monthKey(o.createdAt) === k).reduce((a, o) => a + o.total, 0)
  const cntSales = (k: string) => valid.filter(o => monthKey(o.createdAt) === k).length
  const collected = (k: string) => orders.reduce((a, o) => a + o.payments.filter(p => monthKey(p.date) === k).reduce((x, p) => x + p.amount, 0), 0)

  const series = Array.from({ length: 6 }, (_, i) => {
    const k = shiftMonth(cur, i - 5)
    return { key: k, label: MONTHS[Number(k.slice(5)) - 1], sales: sumSales(k), collected: collected(k) }
  })

  const byProduct = new Map<string, { name: string; qty: number; total: number }>()
  const byCat = new Map<string, number>()
  for (const o of valid) {
    const e = byProduct.get(o.productName) ?? { name: o.productName, qty: 0, total: 0 }
    e.qty += o.qty; e.total += o.total; byProduct.set(o.productName, e)
    const c = o.category || 'Sin categoría'; byCat.set(c, (byCat.get(c) ?? 0) + o.total)
  }
  const open = orders.filter(isOpen)
  return {
    openCount: open.length,
    receivable: valid.reduce((a, o) => a + balanceOf(o), 0),
    monthSales: sumSales(cur), prevSales: sumSales(prev), monthCount: cntSales(cur),
    monthCollected: collected(cur), prevCollected: collected(prev),
    deliveredMonth: orders.filter(o => o.status === 'entregado' && monthKey(o.createdAt) === cur).length,
    avgTicket: valid.length ? valid.reduce((a, o) => a + o.total, 0) / valid.length : 0,
    series,
    top: [...byProduct.values()].sort((a, b) => b.qty - a.qty || b.total - a.total).slice(0, 5),
    categories: [...byCat.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
    attention: open.filter(o => balanceOf(o) > 0 || (o.dueDate && o.dueDate <= shiftDays(today, 7)))
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).slice(0, 6),
  }
}
function shiftDays(d: string, n: number) { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}` }

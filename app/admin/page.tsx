'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ClipboardList, Wallet, TrendingUp, Receipt, Plus } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import { loadLedger } from '@/lib/adminLedger'
import { getAllProducts } from '@/lib/adminProducts'
import { formatARS } from '@/lib/format'
import { Discount, isDiscountUsable } from '@/lib/site'
import { LedgerOrder, STATUS_LABEL, balanceOf, buildStats, todayISO } from '@/lib/ledger'
import { Product } from '@/types'

const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '').replace('.', ',')} M` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(Math.round(n)))
const delta = (cur: number, prev: number) => (prev <= 0 ? (cur > 0 ? 'Primer mes con datos' : 'Sin datos del mes anterior') : `${cur >= prev ? '▲' : '▼'} ${Math.abs(Math.round(((cur - prev) / prev) * 100))}% vs. mes anterior`)
const fmtDate = (d?: string) => (d ? d.split('-').reverse().slice(0, 2).join('/') : 'sin fecha')
const CAT_COLORS = ['#635081', '#9880BB', '#6DCBA0', '#E8B86D', '#CCB6EA']

export default function AdminDashboard() {
  const [orders, setOrders] = useState<LedgerOrder[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [products, setProducts] = useState<Product[] | null>(null)
  const [discounts, setDiscounts] = useState<Discount[] | null>(null)
  const [dolar, setDolar] = useState<number | null>(null)

  useEffect(() => {
    loadLedger().then(setOrders).catch(e => { setOrders([]); setLoadError(e instanceof Error ? e.message : 'Error') })
    getAllProducts().then(setProducts)
    fetch('/api/admin/discounts', { credentials: 'include' }).then(r => (r.ok ? r.json() : [])).then(setDiscounts).catch(() => setDiscounts([]))
    fetch('/api/admin/dolar', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(d => setDolar(d?.rate ?? null)).catch(() => {})
  }, [])

  const st = useMemo(() => buildStats(orders ?? []), [orders])
  const empty = !!orders && orders.length === 0
  const max = Math.max(1, ...st.series.flatMap(s => [s.sales, s.collected]))
  const catTotal = st.categories.reduce((a, c) => a + c.total, 0)
  const topMax = Math.max(1, ...st.top.map(t => t.qty))
  const pending = (orders ?? []).filter(o => o.status === 'pendiente').length
  const monthName = new Date().toLocaleDateString('es-AR', { month: 'long' })

  const kpis = [
    { icon: ClipboardList, label: 'Pedidos en curso', value: orders ? String(st.openCount) : '…', note: orders ? (pending ? `${pending} esperando seña` : 'Todos con seña') : ' ' },
    { icon: Wallet, label: 'Por cobrar', value: orders ? formatARS(st.receivable) : '…', note: orders ? `en ${(orders ?? []).filter(o => balanceOf(o) > 0).length} pedidos` : ' ', warn: st.receivable > 0 },
    { icon: TrendingUp, label: `Cobrado en ${monthName}`, value: orders ? formatARS(st.monthCollected) : '…', note: orders ? delta(st.monthCollected, st.prevCollected) : ' ' },
    { icon: Receipt, label: `Ventas de ${monthName}`, value: orders ? formatARS(st.monthSales) : '…', note: orders ? `${st.monthCount} pedidos${st.avgTicket ? ` · ticket promedio ${formatARS(st.avgTicket)}` : ''}` : ' ' },
  ]

  return (
    <>
      <AdminHeader title="Resumen" subtitle={`Así va tu taller${dolar ? ` · dólar oficial $${Math.round(dolar).toLocaleString('es-AR')}` : ''}`}>
        <Link href="/admin/products?nuevo=1" className="a-btn-outline">Subir figura</Link>
        <Link href="/admin/orders?nuevo=1" className="a-btn"><Plus size={16} /> Nuevo pedido</Link>
      </AdminHeader>

      {loadError && <ErrorAlert title="No se pudieron cargar los pedidos" message={loadError} />}

      <div className="a-stats four">
        {kpis.map(({ icon: Icon, label, value, note, warn }) => (
          <div className="a-stat" key={label}>
            <div className="a-stat-i"><Icon /></div>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
              <em className={warn ? 'warn' : ''}>{note}</em>
            </div>
          </div>
        ))}
      </div>

      {empty ? (
        <div className="a-card a-onboard">
          <h2>Todavía no anotaste pedidos</h2>
          <p>Cada vez que alguien te pida una figura por WhatsApp, anotala en <b>Pedidos</b> con el precio, la seña y la fecha de entrega. Con eso acá vas a ver cuánto vendiste, cuánto te falta cobrar y qué figuras se piden más.</p>
          <div><Link href="/admin/orders?nuevo=1" className="a-btn"><Plus size={16} /> Anotar el primer pedido</Link></div>
        </div>
      ) : (
        <>
          <div className="a-two">
            <div className="a-card">
              <div className="a-card-head"><h2>Ventas por mes</h2>
                <div className="a-legend"><span><i style={{ background: '#635081' }} /> Vendido</span><span><i style={{ background: '#6DCBA0' }} /> Cobrado</span></div>
              </div>
              <div className="a-chart" role="img" aria-label={`Ventas de los últimos 6 meses: ${st.series.map(s => `${s.label} ${formatARS(s.sales)}`).join(', ')}`}>
                {st.series.map(s => (
                  <div className="a-chart-col" key={s.key}>
                    <div className="a-chart-bars">
                      <div className="a-bar-v" title={`Vendido: ${formatARS(s.sales)}`} style={{ height: Math.max(s.sales ? 3 : 0, (s.sales / max) * 100) + '%', background: '#635081' }}>{s.sales > 0 && <em>{compact(s.sales)}</em>}</div>
                      <div className="a-bar-v" title={`Cobrado: ${formatARS(s.collected)}`} style={{ height: Math.max(s.collected ? 3 : 0, (s.collected / max) * 100) + '%', background: '#6DCBA0' }} />
                    </div>
                    <span className={s.key === todayISO().slice(0, 7) ? 'now' : ''}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="a-card">
              <div className="a-card-head"><h2>Para atender</h2><Link href="/admin/orders" className="a-link">Ver todos</Link></div>
              {st.attention.length === 0 && <p className="a-muted">No hay nada pendiente. ¡Todo al día!</p>}
              <div className="a-todo">
                {st.attention.map(o => {
                  const late = o.dueDate && o.dueDate < todayISO()
                  return (
                    <Link href="/admin/orders" className="a-todo-row" key={o.id}>
                      <div><b>{o.customer}</b><span>{o.productName}{o.qty > 1 ? ` ×${o.qty}` : ''} · {STATUS_LABEL[o.status]}</span></div>
                      <div className="r">{balanceOf(o) > 0 && <em className="owe">Falta {formatARS(balanceOf(o))}</em>}
                        {o.dueDate && <em className={late ? 'late' : ''}>{late ? 'Atrasado · ' : 'Entrega '}{fmtDate(o.dueDate)}</em>}</div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="a-two even">
            <div className="a-card">
              <h2>Figuras más pedidas</h2>
              {st.top.length === 0 && <p className="a-muted">Todavía no hay datos.</p>}
              <div className="a-rank">
                {st.top.map((t, i) => (
                  <div className="a-rank-row" key={t.name}>
                    <span className="n">{i + 1}</span>
                    <div><b>{t.name}</b><span className="a-bar"><i style={{ width: (t.qty / topMax) * 100 + '%' }} /></span></div>
                    <em>{t.qty} {t.qty === 1 ? 'pedido' : 'pedidos'}<small>{formatARS(t.total)}</small></em>
                  </div>
                ))}
              </div>
            </div>
            <div className="a-card">
              <h2>Ventas por categoría</h2>
              {catTotal === 0 && <p className="a-muted">Todavía no hay datos.</p>}
              {catTotal > 0 && (<>
                <div className="a-stack" role="img" aria-label={st.categories.map(c => `${c.name} ${Math.round((c.total / catTotal) * 100)}%`).join(', ')}>
                  {st.categories.map((c, i) => <i key={c.name} style={{ width: (c.total / catTotal) * 100 + '%', background: CAT_COLORS[i % CAT_COLORS.length] }} />)}
                </div>
                <div className="a-cats">
                  {st.categories.map((c, i) => (
                    <div key={c.name}><span><i style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />{c.name}</span><b>{Math.round((c.total / catTotal) * 100)}%</b><em>{formatARS(c.total)}</em></div>
                  ))}
                </div>
              </>)}
            </div>
          </div>
        </>
      )}

      <div className="a-mini">
        <Link href="/admin/products"><b>{products ? products.filter(p => p.active !== false).length : '…'}</b><span>figuras publicadas{products && products.some(p => p.active === false) ? ` · ${products.filter(p => p.active === false).length} ocultas` : ''}</span></Link>
        <Link href="/admin/descuentos"><b>{discounts ? discounts.filter(d => isDiscountUsable(d)).length : '…'}</b><span>descuentos activos</span></Link>
        <Link href="/admin/orders"><b>{orders ? orders.filter(o => o.status === 'entregado').length : '…'}</b><span>pedidos entregados en total</span></Link>
      </div>
    </>
  )
}

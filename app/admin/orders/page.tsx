'use client'
import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, X, Check, Search, Wallet } from 'lucide-react'
import AdminHeader from '@/components/admin/AdminHeader'
import ErrorAlert from '@/components/admin/ErrorAlert'
import { loadLedger, saveOrder, removeOrder } from '@/lib/adminLedger'
import { getAllProducts } from '@/lib/adminProducts'
import { formatARS } from '@/lib/format'
import { LedgerOrder, OrderStatus, STATUSES, STATUS_LABEL, balanceOf, paidOf, isOpen, newId, todayISO } from '@/lib/ledger'
import { Product } from '@/types'

type Filter = 'all' | 'open' | 'owed' | 'done' | 'cancel'
const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0
const fmtDate = (d?: string) => (d ? d.split('-').reverse().slice(0, 2).join('/') : '—')

interface OrderForm {
  customer: string; contact: string; productKey: string; productName: string; qty: string; total: string
  deposit: string; status: OrderStatus; dueDate: string; createdAt: string; notes: string
}
const OTHER = 'other'
const emptyForm = (): OrderForm => ({ customer: '', contact: '', productKey: '', productName: '', qty: '1', total: '', deposit: '', status: 'pendiente', dueDate: '', createdAt: todayISO(), notes: '' })

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<LedgerOrder[] | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [rate, setRate] = useState<number | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('open')
  const [q, setQ] = useState('')

  const [modal, setModal] = useState<'new' | 'edit' | null>(null)
  const [editing, setEditing] = useState<LedgerOrder | null>(null)
  const [form, setForm] = useState<OrderForm>(emptyForm())
  const [totalTouched, setTotalTouched] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [payFor, setPayFor] = useState<string | null>(null) // id del pedido
  const [payAmount, setPayAmount] = useState('')
  const [payDate, setPayDate] = useState(todayISO())
  const [payNote, setPayNote] = useState('')
  const [toDelete, setToDelete] = useState<LedgerOrder | null>(null)

  const reload = () => loadLedger().then(l => { setOrders(l); setLoadError(null) }).catch(e => setLoadError(e instanceof Error ? e.message : 'Error'))
  useEffect(() => {
    reload()
    if (new URLSearchParams(window.location.search).get('nuevo') === '1') openNew()
    getAllProducts().then(setProducts)
    fetch('/api/admin/dolar', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(d => setRate(d?.rate ?? null)).catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t) }, [msg])

  const persist = async (o: LedgerOrder, okMsg?: string): Promise<boolean> => {
    setError(null)
    try { setOrders(await saveOrder(o)); if (okMsg) setMsg(okMsg); return true }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar'); return false }
  }

  // ── Alta / edición ──
  const catalogPrice = (key: string, qty: number) => {
    const p = products.find(x => String(x.id) === key)
    return p && rate ? Math.round(p.price * rate * qty) : 0
  }
  const openNew = () => { setForm(emptyForm()); setEditing(null); setTotalTouched(false); setFormError(''); setModal('new') }
  const openEdit = (o: LedgerOrder) => {
    setEditing(o); setTotalTouched(true); setFormError('')
    setForm({
      customer: o.customer, contact: o.contact || '', productKey: o.productId ? String(o.productId) : OTHER, productName: o.productName,
      qty: String(o.qty), total: String(o.total || ''), deposit: '', status: o.status, dueDate: o.dueDate || '', createdAt: o.createdAt, notes: o.notes || '',
    })
    setModal('edit')
  }
  const closeModal = () => { setModal(null); setEditing(null); setFormError('') }
  const pickProduct = (key: string) => {
    const p = products.find(x => String(x.id) === key)
    setForm(f => {
      const n = { ...f, productKey: key, productName: p ? p.name : key === OTHER ? f.productName : '' }
      if (p && !totalTouched) { const t = catalogPrice(key, digits(f.qty) || 1); n.total = t ? String(t) : f.total }
      return n
    })
  }
  const setQty = (v: string) => {
    const qty = v.replace(/\D/g, '').slice(0, 2)
    setForm(f => ({ ...f, qty, total: !totalTouched && f.productKey && f.productKey !== OTHER ? (catalogPrice(f.productKey, digits(qty) || 1) ? String(catalogPrice(f.productKey, digits(qty) || 1)) : f.total) : f.total }))
  }

  const submit = async () => {
    const productName = form.productName.trim()
    if (!form.customer.trim()) return setFormError('Poné el nombre del cliente.')
    if (!productName) return setFormError('Elegí la figura o escribí cuál es.')
    if (!digits(form.total)) return setFormError('Poné el precio total acordado en pesos.')
    const p = products.find(x => String(x.id) === form.productKey)
    const total = digits(form.total), deposit = digits(form.deposit)
    const base: LedgerOrder = {
      id: editing?.id ?? newId(), createdAt: form.createdAt || todayISO(), customer: form.customer.trim(), contact: form.contact.trim() || undefined,
      productId: p?.id, productName, category: p?.category ?? editing?.category, qty: digits(form.qty) || 1, total,
      payments: editing?.payments ?? [], status: form.status, dueDate: form.dueDate || undefined, notes: form.notes.trim() || undefined,
    }
    if (!editing && deposit > 0) {
      base.payments = [{ id: newId(), date: base.createdAt, amount: deposit, note: 'Seña' }]
      if (base.status === 'pendiente') base.status = 'produccion'
    }
    setSaving(true)
    const ok = await persist(base, editing ? 'Pedido actualizado.' : 'Pedido anotado.')
    setSaving(false)
    if (ok) closeModal()
  }

  // ── Cobros ──
  const payOrder = orders?.find(o => o.id === payFor) ?? null
  const openPay = (o: LedgerOrder) => { setPayFor(o.id); setPayAmount(String(balanceOf(o) || '')); setPayDate(todayISO()); setPayNote(''); setError(null) }
  const addPayment = async (amount: number, note?: string) => {
    if (!payOrder || amount <= 0) return
    const next: LedgerOrder = { ...payOrder, payments: [...payOrder.payments, { id: newId(), date: payDate || todayISO(), amount, note: note || payNote.trim() || undefined }] }
    if (next.status === 'pendiente') next.status = 'produccion'
    if (await persist(next, `Cobro de ${formatARS(amount)} registrado.`)) { setPayAmount(String(balanceOf(next) || '')); setPayNote('') }
  }
  const removePayment = (pid: string) => payOrder && persist({ ...payOrder, payments: payOrder.payments.filter(p => p.id !== pid) })

  const changeStatus = (o: LedgerOrder, status: OrderStatus) => persist({ ...o, status }, `«${o.productName}» → ${STATUS_LABEL[status]}.`)
  const doDelete = async () => {
    if (!toDelete) return
    try { setOrders(await removeOrder(toDelete.id)); setMsg('Pedido eliminado.'); setToDelete(null) }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar'); setToDelete(null) }
  }

  // ── Listado ──
  const counts = useMemo(() => {
    const l = orders ?? []
    return { all: l.length, open: l.filter(isOpen).length, owed: l.filter(o => balanceOf(o) > 0).length, done: l.filter(o => o.status === 'entregado').length, cancel: l.filter(o => o.status === 'cancelado').length }
  }, [orders])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    const f: Record<Filter, (o: LedgerOrder) => boolean> = {
      all: () => true, open: isOpen, owed: o => balanceOf(o) > 0, done: o => o.status === 'entregado', cancel: o => o.status === 'cancelado',
    }
    return (orders ?? []).filter(o => f[filter](o) && (!t || o.customer.toLowerCase().includes(t) || o.productName.toLowerCase().includes(t) || (o.contact || '').toLowerCase().includes(t)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [orders, filter, q])
  const owedTotal = (orders ?? []).reduce((a, o) => a + balanceOf(o), 0)

  const tabs: [Filter, string][] = [['open', 'En curso'], ['owed', 'Por cobrar'], ['done', 'Entregados'], ['cancel', 'Cancelados'], ['all', 'Todos']]

  return (
    <>
      <AdminHeader title="Pedidos" subtitle={orders ? `${counts.open} en curso · ${formatARS(owedTotal)} por cobrar` : 'Cargando…'}>
        <button className="a-btn" onClick={openNew}><Plus size={16} /> Nuevo pedido</button>
      </AdminHeader>

      {msg && <div className="a-alert ok" role="status"><Check size={18} /><div><b>{msg}</b></div></div>}
      {error && <ErrorAlert title="No se pudo guardar" message={error} />}
      {loadError && <ErrorAlert title="No se pudieron cargar los pedidos" message={loadError}><button className="a-btn-outline a-btn-sm" onClick={reload}>Reintentar</button></ErrorAlert>}

      <div className="a-toolbar one">
        <label className="a-search"><Search size={17} />
          <input className="a-input" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por cliente, figura o contacto…" aria-label="Buscar pedido" />
        </label>
      </div>
      <div className="a-seg" role="tablist" aria-label="Filtrar pedidos">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{label} <span>{counts[k]}</span></button>
        ))}
      </div>

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table stack">
            <thead><tr>{['Cliente', 'Figura', 'Cobrado', 'Estado', 'Acciones'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {list.map(o => {
                const paid = paidOf(o), bal = balanceOf(o), pct = o.total ? Math.min(100, Math.round((paid / o.total) * 100)) : 0
                const late = isOpen(o) && o.dueDate && o.dueDate < todayISO()
                return (
                  <tr key={o.id} className={o.status === 'cancelado' ? 'dim' : ''}>
                    <td data-label="Cliente"><strong className="a-name">{o.customer}</strong><span className="sub">Pedido del {fmtDate(o.createdAt)}</span>{o.contact && <span className="sub">{o.contact}</span>}</td>
                    <td data-label="Figura"><strong className="a-name">{o.productName}{o.qty > 1 ? ` × ${o.qty}` : ''}</strong>
                      <span className={`sub${late ? ' a-late' : ''}`}>{o.dueDate ? `${late ? 'Atrasado · ' : ''}Entrega ${fmtDate(o.dueDate)}` : 'Sin fecha de entrega'}</span></td>
                    <td data-label="Cobrado">
                      <div className="a-paid"><b>{formatARS(paid)} <span className="of">de {formatARS(o.total)}</span></b><span className="a-bar"><i style={{ width: pct + '%' }} /></span>
                        <small className={bal > 0 ? 'owe' : 'ok'}>{o.status === 'cancelado' ? 'Cancelado' : bal > 0 ? `Falta ${formatARS(bal)}` : 'Pagado completo'}</small></div>
                    </td>
                    <td data-label="Estado">
                      <select className={`a-status-sel s-${o.status}`} value={o.status} onChange={e => changeStatus(o, e.target.value as OrderStatus)} aria-label={`Estado del pedido de ${o.customer}`}>
                        {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td data-label="Acciones">
                      <div className="a-acts">
                        <button type="button" className="a-act primary" onClick={() => openPay(o)}><Wallet size={15} /> Cobro</button>
                        <button type="button" className="a-act" onClick={() => openEdit(o)}><Pencil size={15} /> Editar</button>
                        <button type="button" className="a-act danger icon" onClick={() => setToDelete(o)} title="Eliminar" aria-label={`Eliminar pedido de ${o.customer}`}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {orders && list.length === 0 && (
                <tr><td colSpan={5} className="a-empty">
                  {orders.length === 0 ? <>Todavía no anotaste pedidos. <button type="button" className="a-link" onClick={openNew}>Anotá el primero</button></> : 'No hay pedidos en esta vista.'}
                </td></tr>
              )}
              {!orders && !loadError && <tr><td colSpan={5} className="a-empty">Cargando…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="a-modal-back">
          <div className="a-modal" role="dialog" aria-modal="true" aria-labelledby="ord-t">
            <div className="a-modal-head">
              <h2 id="ord-t">{modal === 'new' ? 'Nuevo pedido' : 'Editar pedido'}</h2>
              <button className="a-modal-x" onClick={closeModal} aria-label="Cerrar"><X size={22} /></button>
            </div>
            {formError && <ErrorAlert title="Falta un dato" message={formError} />}
            <div className="a-form-grid">
              <div className="a-field"><label>Cliente</label><input className="a-input" value={form.customer} onChange={e => setForm(f => ({ ...f, customer: e.target.value }))} placeholder="Nombre" autoFocus /></div>
              <div className="a-field"><label>Contacto (opcional)</label><input className="a-input" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} placeholder="WhatsApp o Instagram" /></div>
              <div className="a-field full"><label>Figura</label>
                <select className="a-input" value={form.productKey} onChange={e => pickProduct(e.target.value)}>
                  <option value="">Elegí una figura del catálogo…</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} · {p.series}</option>)}
                  <option value={OTHER}>Otra / a medida (la escribo)</option>
                </select>
              </div>
              {form.productKey === OTHER && <div className="a-field full"><label>¿Cuál es?</label><input className="a-input" value={form.productName} onChange={e => setForm(f => ({ ...f, productName: e.target.value }))} placeholder="Ej: Gojo 25 cm personalizado" /></div>}
              <div className="a-field"><label>Cantidad</label><input className="a-input" inputMode="numeric" value={form.qty} onChange={e => setQty(e.target.value)} /></div>
              <div className="a-field"><label>Precio total (en pesos)</label>
                <input className="a-input" inputMode="numeric" value={form.total} placeholder="Ej: 331000" onChange={e => { setTotalTouched(true); setForm(f => ({ ...f, total: e.target.value.replace(/\D/g, '') })) }} />
                <span className="a-help">{digits(form.total) ? formatARS(digits(form.total)) : 'Con la figura elegida se completa solo con el dólar de hoy.'}</span>
              </div>
              {modal === 'new' && (
                <div className="a-field full"><label>Seña que ya pagó (opcional)</label>
                  <div className="a-inline">
                    <input className="a-input" inputMode="numeric" value={form.deposit} placeholder="0" onChange={e => setForm(f => ({ ...f, deposit: e.target.value.replace(/\D/g, '') }))} />
                    <button type="button" className="a-btn-outline a-btn-sm" disabled={!digits(form.total)} onClick={() => setForm(f => ({ ...f, deposit: String(Math.round(digits(f.total) / 2)) }))}>Seña 50%</button>
                  </div>
                  {digits(form.deposit) > 0 && <span className="a-help">{formatARS(digits(form.deposit))} cobrados · falta {formatARS(Math.max(0, digits(form.total) - digits(form.deposit)))}</span>}
                </div>
              )}
              <div className="a-field"><label>Estado</label>
                <select className="a-input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as OrderStatus }))}>{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
              </div>
              <div className="a-field"><label>Entrega estimada</label><input type="date" className="a-input" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
              <div className="a-field"><label>Fecha del pedido</label><input type="date" className="a-input" value={form.createdAt} onChange={e => setForm(f => ({ ...f, createdAt: e.target.value }))} /></div>
              <div className="a-field full"><label>Notas (opcional)</label><textarea className="a-input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Colores, detalles, dirección de envío…" /></div>
            </div>
            <div className="a-modal-actions">
              <button onClick={closeModal} className="a-btn-outline">Cancelar</button>
              <button onClick={submit} disabled={saving} className="a-btn"><Check size={16} /> {saving ? 'Guardando…' : 'Guardar pedido'}</button>
            </div>
          </div>
        </div>
      )}

      {payOrder && (
        <div className="a-modal-back" onClick={() => setPayFor(null)}>
          <div className="a-modal" role="dialog" aria-modal="true" aria-labelledby="pay-t" onClick={e => e.stopPropagation()}>
            <div className="a-modal-head">
              <h2 id="pay-t">Cobros · {payOrder.customer}</h2>
              <button className="a-modal-x" onClick={() => setPayFor(null)} aria-label="Cerrar"><X size={22} /></button>
            </div>
            {error && <ErrorAlert title="No se pudo guardar" message={error} />}
            <div className="a-pay-sum">
              <div><small>Total</small><b>{formatARS(payOrder.total)}</b></div>
              <div><small>Cobrado</small><b>{formatARS(paidOf(payOrder))}</b></div>
              <div className={balanceOf(payOrder) > 0 ? 'owe' : 'ok'}><small>Falta cobrar</small><b>{formatARS(balanceOf(payOrder))}</b></div>
            </div>
            {balanceOf(payOrder) > 0 ? (
              <>
                <div className="a-quick">
                  {paidOf(payOrder) === 0 && <button type="button" className="a-btn-outline a-btn-sm" onClick={() => addPayment(Math.round(payOrder.total / 2), 'Seña 50%')}>Registrar seña 50% · {formatARS(payOrder.total / 2)}</button>}
                  <button type="button" className="a-btn-outline a-btn-sm" onClick={() => addPayment(balanceOf(payOrder), 'Saldo')}>Cobrar todo lo que falta · {formatARS(balanceOf(payOrder))}</button>
                </div>
                <div className="a-form-grid" style={{ marginTop: 14 }}>
                  <div className="a-field"><label>Otro monto (en pesos)</label><input className="a-input" inputMode="numeric" value={payAmount} onChange={e => setPayAmount(e.target.value.replace(/\D/g, ''))} /></div>
                  <div className="a-field"><label>Fecha</label><input type="date" className="a-input" value={payDate} onChange={e => setPayDate(e.target.value)} /></div>
                  <div className="a-field full"><label>Nota (opcional)</label><input className="a-input" value={payNote} onChange={e => setPayNote(e.target.value)} placeholder="Ej: transferencia, efectivo…" /></div>
                </div>
                <div className="a-modal-actions"><button className="a-btn" disabled={!digits(payAmount)} onClick={() => addPayment(digits(payAmount))}><Check size={16} /> Registrar cobro</button></div>
              </>
            ) : <div className="a-alert ok" role="status"><Check size={18} /><div><b>Este pedido está pagado completo.</b></div></div>}
            {payOrder.payments.length > 0 && (
              <div className="a-pay-list">
                <h3 className="a-subtitle">Cobros registrados</h3>
                {payOrder.payments.map(p => (
                  <div className="a-pay-row" key={p.id}>
                    <span>{fmtDate(p.date)} · {p.note || 'Cobro'}</span><b>{formatARS(p.amount)}</b>
                    <button type="button" className="a-icon-btn danger" onClick={() => removePayment(p.id)} aria-label="Quitar este cobro" title="Quitar"><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {toDelete && (
        <div className="a-modal-back" onClick={() => setToDelete(null)}>
          <div className="a-modal small" role="dialog" aria-modal="true" aria-labelledby="odel-t" onClick={e => e.stopPropagation()}>
            <h2 id="odel-t" className="a-confirm-t">¿Eliminar el pedido de {toDelete.customer}?</h2>
            <p className="a-confirm-p">Se borra del registro y deja de contar en las estadísticas. Si fue una venta cancelada, mejor cambiá el estado a <b>Cancelado</b>.</p>
            <div className="a-modal-actions">
              <button className="a-btn-outline" onClick={() => setToDelete(null)}>Cancelar</button>
              <button className="a-btn a-btn-danger" onClick={doDelete}><Trash2 size={16} /> Sí, eliminar</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

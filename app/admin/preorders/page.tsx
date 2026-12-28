'use client'
import { formatARS } from '@/lib/format'
import { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { getAllOrders, updateOrderStatus, AdminOrder } from '@/lib/adminOrders'
import { getAllProducts } from '@/lib/adminProducts'
import AdminStatusSelector from '@/components/AdminStatusSelector'
import AdminOrderModal from '@/components/AdminOrderModal'
import AdminHeader from '@/components/admin/AdminHeader'

export default function AdminPreordersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [selected, setSelected] = useState<AdminOrder | null>(null)

  const load = async () => {
    const [allOrders, products] = await Promise.all([getAllOrders(), getAllProducts()])
    const preventaNames = new Set(products.filter(p => p.type === 'preventa').map(p => p.name))
    setOrders(allOrders.filter(o => o.items.some(i => preventaNames.has(i.name))))
  }
  useEffect(() => { load() }, [])

  const handleStatus = async (orderNum: string, status: string) => {
    await updateOrderStatus(orderNum, status)
    load()
    if (selected?.orderNum === orderNum) setSelected(o => o ? { ...o, status } : o)
  }

  return (
    <>
      <AdminHeader title="Preventas" subtitle={`${orders.length} pedidos con figuras a pedido`} />

      {orders.length === 0 ? (
        <div className="a-table-wrap"><div className="a-empty">No hay preventas todavía.</div></div>
      ) : (
        <div className="a-table-wrap">
          <div className="a-table-scroll">
            <table className="a-table">
              <thead>
                <tr>
                  {['Pedido', 'Cliente', 'Figuras', 'Total', 'Pago', 'Estado', ''].map(h => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.orderNum}>
                    <td className="strong">{order.orderNum}<span className="sub">{order.date}</span></td>
                    <td><strong style={{ color: 'var(--text)' }}>{order.userName}</strong><span className="sub">{order.userEmail}</span></td>
                    <td style={{ maxWidth: 240 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {order.items.map((item, j) => <span key={j} className="a-chip warn">{item.name} ×{item.qty}</span>)}
                      </div>
                    </td>
                    <td className="strong">{formatARS(order.total)}</td>
                    <td>{order.payment === 'mp' ? 'Mercado Pago' : 'Transferencia'}</td>
                    <td><AdminStatusSelector status={order.status || 'pending'} onChange={s => handleStatus(order.orderNum, s)} /></td>
                    <td>
                      <button type="button" className="a-btn-outline a-btn-sm" onClick={() => setSelected(order)}><Eye size={14} /> Ver</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <AdminOrderModal
          order={selected}
          onClose={() => setSelected(null)}
          onStatusChange={(num, status) => { handleStatus(num, status); setSelected(o => o ? { ...o, status } : o) }}
        />
      )}
    </>
  )
}

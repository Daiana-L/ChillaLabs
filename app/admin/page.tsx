'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Box, Percent, Globe } from 'lucide-react'
import { getAllProducts } from '@/lib/adminProducts'
import { Discount, isDiscountUsable } from '@/lib/site'
import { Product } from '@/types'
import AdminHeader from '@/components/admin/AdminHeader'

function ago(iso?: string): string {
  if (!iso) return 'Cotización de dolarapi.com'
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (isNaN(min)) return 'Cotización de dolarapi.com'
  if (min < 1) return 'Actualizado recién'
  if (min < 60) return `Actualizado hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 48) return `Actualizado hace ${h} h`
  return `Actualizado hace ${Math.round(h / 24)} días`
}

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [discounts, setDiscounts] = useState<Discount[] | null>(null)
  const [dolar, setDolar] = useState<{ rate: number; updatedAt?: string } | null | undefined>(undefined)

  useEffect(() => {
    getAllProducts().then(setProducts)
    fetch('/api/admin/discounts', { credentials: 'include' }).then(r => (r.ok ? r.json() : [])).then(setDiscounts).catch(() => setDiscounts([]))
    fetch('/api/admin/dolar', { credentials: 'include' }).then(r => (r.ok ? r.json() : null)).then(setDolar).catch(() => setDolar(null))
  }, [])

  const stockCount = products?.filter(p => p.type === 'stock').length ?? 0
  const preCount = products?.filter(p => p.type === 'preventa').length ?? 0
  const active = discounts?.filter(d => isDiscountUsable(d)) ?? []
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const soon = active.filter(d => d.expiresAt && d.expiresAt <= in7).length
  const rows = (products ?? []).slice(-6).reverse()

  const stats = [
    { label: 'Figuras publicadas', value: products ? String(products.length) : '…', note: products ? `${stockCount} en stock · ${preCount} a pedido` : ' ', icon: Box },
    { label: 'Descuentos activos', value: discounts ? String(active.length) : '…', note: discounts ? (soon ? `${soon} vence${soon > 1 ? 'n' : ''} pronto` : 'Ninguno vence pronto') : ' ', icon: Percent },
    { label: 'Dólar oficial', value: dolar === undefined ? '…' : dolar ? `$ ${Math.round(dolar.rate).toLocaleString('es-AR')}` : 'Sin dato', note: dolar === undefined ? ' ' : dolar ? ago(dolar.updatedAt) : 'No se pudo consultar', icon: Globe },
  ]

  return (
    <>
      <AdminHeader title="Resumen" subtitle="Así está tu tienda hoy">
        <Link href="/admin/products?nuevo=1" className="a-btn">Subir figura</Link>
      </AdminHeader>

      <div className="a-stats">
        {stats.map(({ label, value, note, icon: Icon }) => (
          <div className="a-stat" key={label}>
            <div className="a-stat-i"><Icon /></div>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
              <em>{note}</em>
            </div>
          </div>
        ))}
      </div>

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr><th>Figura</th><th>Serie</th><th>Precio</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {rows.map(p => {
                const out = p.type === 'stock' && !p.stock
                return (
                  <tr key={p.id}>
                    <td className="strong">{p.name}</td>
                    <td>{p.series}</td>
                    <td>USD {Number(p.price).toLocaleString('es-AR', { maximumFractionDigits: 2 })}</td>
                    <td><span className={`a-badge${out ? ' warn' : ''}`}>{out ? 'Sin stock' : 'Publicada'}</span></td>
                  </tr>
                )
              })}
              {products && rows.length === 0 && <tr><td colSpan={4} className="a-empty">Todavía no hay figuras. Subí la primera.</td></tr>}
              {!products && <tr><td colSpan={4} className="a-empty">Cargando...</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

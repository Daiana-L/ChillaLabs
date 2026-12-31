import { Product } from '@/types'
import { decodeImages } from '@/lib/productImages'

function dbToProduct(row: Record<string, unknown>): Product {
  return {
    id: row.id as number,
    name: row.name as string,
    price: row.price as number,
    originalPrice: (row.original_price as number) ?? undefined,
    category: row.category as string,
    type: row.type as 'stock' | 'preventa',
    series: row.series as string,
    size: row.size as string,
    bg: (row.bg as string) || '',
    cuotas: Array.isArray(row.tags) && (row.tags as string[]).includes('cuotas'),
    noSplit: Array.isArray(row.tags) && (row.tags as string[]).includes('sin-seña'),
    image: decodeImages(row.image as string)[0],
    images: decodeImages(row.image as string),
    description: (row.description as string) || undefined,
    desc: (row.description as string) || undefined,
    wait: (row.wait as string) || undefined,
    stock: (row.stock as number) || 0,
    active: row.active !== false,
    createdAt: (row.created_at as string) || undefined,
  }
}

export async function getAllProducts(): Promise<Product[]> {
  const res = await fetch('/api/admin/products', { cache: 'no-store', credentials: 'include' })
  if (!res.ok) {
    console.error('getAllProducts error:', res.status, await res.text())
    return []
  }
  const data = await res.json()
  return data.map(dbToProduct)
}

export async function addProduct(data: Omit<Product, 'id'>): Promise<Product> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  })
  const row = await res.json().catch(() => null)
  if (!res.ok) throw new Error((row && row.error) || 'No se pudo guardar la figura')
  return dbToProduct(row)
}

export async function updateProduct(product: Product): Promise<void> {
  const res = await fetch('/api/admin/products', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
    credentials: 'include',
  })
  if (!res.ok) { const d = await res.json().catch(() => null); throw new Error((d && d.error) || 'No se pudo guardar la figura') }
}

export async function setProductActive(id: number, active: boolean): Promise<boolean> {
  const res = await fetch('/api/admin/products', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, active }), credentials: 'include',
  })
  return res.ok
}

export async function deleteProduct(id: number): Promise<boolean> {
  const res = await fetch('/api/admin/products', {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }), credentials: 'include',
  })
  return res.ok
}

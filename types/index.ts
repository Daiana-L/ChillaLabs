export interface Product {
  id: number
  name: string
  price: number // ARS en la tienda pública; USD en el panel admin
  priceUsd?: number
  originalPrice?: number
  badge?: string
  badgeType?: string
  category: string
  type: 'stock' | 'preventa'
  series: string
  size: string
  bg: string
  description?: string
  tags?: string[]
  stock?: number
  eta?: string
  wait?: string
  desc?: string
  image?: string
  images?: string[]          // galería opcional (si falta se usa image)
  cover?: { x: number; y: number; z: number } // encuadre de la portada en las tarjetas (ver lib/coverFrame)
  active?: boolean           // solo panel admin: false = oculta en la tienda
  createdAt?: string         // solo panel admin
  cuotas?: boolean           // se ofrece pago completo en 3 cuotas con tarjeta (se guarda como tag 'cuotas')
  noSplit?: boolean          // NO se ofrece pagar en 2 pagos (seña 50 %): solo pago único o cuotas (se guarda como tag 'sin-seña')
  priceUnavailable?: boolean // sin cotización USD→ARS: price = 0, se muestra priceUsd
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface UserData {
  name: string
  email: string
  phone?: string
  pass: string
  address?: string
  city?: string
  province?: string
  orders: OrderRecord[]
}

export interface OrderRecord {
  orderNum: string
  date: string
  items: { name: string; qty: number; price: number }[]
  total: number
  subtotal?: number
  shippingCost?: number
  shippingLabel?: string
  discountAmount?: number
  discountCode?: string
  status?: string
  payment: string
  buyerName?: string
  phone?: string
  address?: string
  city?: string
  province?: string
  cp?: string
}

export interface ShippingOption {
  id: string
  name: string
  price: number
  days: string
}

export interface CheckoutShipping {
  method: string
  cost: number
  label: string
  time: string
}

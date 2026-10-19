export type OrderStatus = 'pending_payment' | 'paid' | 'canceled'

export type OrderItem = {
  id: string
  digitalModelId: string
  sellerId: string
  priceCents: number
  digitalModel: { id: string; title: string; thumbnailUrl: string | null }
  seller: { id: string; name: string }
  createdAt: string
}

export type Order = {
  id: string
  buyerId: string
  // subtotal = soma dos itens; total = valor cobrado (subtotal - desconto).
  subtotalCents: number
  discountCents: number
  coupon: { code: string } | null
  totalPriceCents: number
  status: OrderStatus
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}

export type CheckoutSession = {
  paid: boolean
  url: string | null
  expiresAt: string | null
}

export type DownloadAuthorization = {
  digitalModelId: string
  title: string
  authorizedAt: string
  accessType: 'buyer' | 'seller'
  downloadUrl: string
}

export type CouponPreview = {
  code: string
  type: 'percent' | 'fixed'
  subtotalCents: number
  discountCents: number
  totalCents: number
}

export type PaymentOptions = {
  installmentsEnabled: boolean
}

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
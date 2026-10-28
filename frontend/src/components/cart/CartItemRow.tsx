import { Box } from 'lucide-react'
import { Link } from 'react-router'
import { formatPrice } from '../../lib/format'
import type { CartItem } from '../../types/cart'

type CartItemRowProps = {
  item: CartItem
  removing: boolean
  onRemove: (itemId: string) => void
}

const CartItemRow = ({ item, removing, onRemove }: CartItemRowProps) => {
  const { digitalModel } = item

  return (
    <div className="flex items-start gap-4 sm:items-center sm:gap-4.5">
      <Link
        to={`/produto/${digitalModel.id}`}
        aria-label={digitalModel.title}
        className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-soft sm:size-25"
      >
        {digitalModel.thumbnailUrl ? (
          <img src={digitalModel.thumbnailUrl} alt="" className="size-full object-cover" />
        ) : (
          <Box size={36} className="text-action/40" aria-hidden />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.25">
        <p className="text-[15px] leading-[1.45] font-semibold text-ink">
          <Link to={`/produto/${digitalModel.id}`} className="hover:text-action">
            {digitalModel.title}
          </Link>
        </p>
        <p className="text-xs text-ink-muted">Modelo digital 3D</p>
        <p className="text-xs text-ink-muted">Arquivo digital • {digitalModel.seller.name}</p>
        {/* No celular o preço fica sob o nome; a coluna da direita some. */}
        <p className="text-base font-semibold text-ink sm:hidden">
          {formatPrice(digitalModel.priceCents)}
        </p>

        <div className="flex items-center gap-3">
          <span className="inline-flex h-9.5 items-center rounded-lg border border-line bg-card px-3.5 text-[13px] font-semibold text-navy">
            Arquivo digital
          </span>
          <button
            type="button"
            disabled={removing}
            onClick={() => onRemove(item.id)}
            className="text-xs text-ink-muted hover:text-action disabled:cursor-not-allowed disabled:opacity-60"
          >
            {removing ? 'Removendo...' : 'Remover'}
          </button>
        </div>
      </div>

      <p className="hidden shrink-0 text-lg leading-[1.45] font-semibold text-ink sm:block">
        {formatPrice(digitalModel.priceCents)}
      </p>
    </div>
  )
}

export default CartItemRow
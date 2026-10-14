import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { addCartItem, getCart } from '../services/cartService'
import type { Cart } from '../types/cart'
import { useAuth } from './AuthContext'
import { CartContext } from './CartContext'

// Guardamos de QUEM é o carrinho para nunca exibir o de outro usuário.
type Stored = { userId: string; cart: Cart }

const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user, status } = useAuth()
  const [stored, setStored] = useState<Stored | null>(null)

  useEffect(() => {
    if (status !== 'authenticated' || !user) return

    let active = true
    const userId = user.id

    getCart()
      .then((cart) => {
        if (active) setStored({ userId, cart })
      })
      .catch(() => {
        // sem carrinho carregado: o contador simplesmente fica em zero
      })

    return () => {
      active = false
    }
  }, [status, user])

  const addItem = useCallback(
    async (digitalModelId: string) => {
      if (!user) return
      const cart = await addCartItem(digitalModelId)
      setStored({ userId: user.id, cart })
    },
    [user],
  )

  const cart = stored && stored.userId === user?.id ? stored.cart : null

  const value = useMemo(
    () => ({ cart, itemCount: cart?.itemCount ?? 0, addItem }),
    [cart, addItem],
  )

  return <CartContext value={value}>{children}</CartContext>
}

export default CartProvider
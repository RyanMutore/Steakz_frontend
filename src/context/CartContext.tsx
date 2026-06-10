import React, { createContext, useContext, useEffect, useState } from 'react'

type CartItem = {
  id: number
  name: string
  price: number
  qty: number
}

type CartContextType = {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (id: number) => void
  clear: () => void
  total: () => number
}

const CartContext = createContext<CartContextType>({} as CartContextType)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('cart') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items))
  }, [items])

  const addItem = (item: CartItem) => {
    setItems((s) => {
      const found = s.find((it) => it.id === item.id)
      if (found) return s.map((it) => (it.id === item.id ? { ...it, qty: it.qty + item.qty } : it))
      return [...s, item]
    })
  }

  const removeItem = (id: number) => setItems((s) => s.filter((it) => it.id !== id))

  const clear = () => setItems([])

  const total = () => items.reduce((sum, it) => sum + it.price * it.qty, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clear, total }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)

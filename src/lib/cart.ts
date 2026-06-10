import type { MenuItem } from '../types'

const KEY = 'cart'

export interface CartLine {
  id: number
  name: string
  price: number
  qty: number
}

export function readCart(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

function writeCart(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines))
  window.dispatchEvent(new CustomEvent('cart:change'))
}

export function addToCart(item: MenuItem, qty = 1) {
  const lines = readCart()
  const existing = lines.find((l) => l.id === item.id)
  if (existing) {
    existing.qty += qty
  } else {
    lines.push({ id: item.id, name: item.name, price: Number(item.price), qty })
  }
  writeCart(lines)
}

export function setQty(id: number, qty: number) {
  const lines = readCart()
    .map((l) => (l.id === id ? { ...l, qty } : l))
    .filter((l) => l.qty > 0)
  writeCart(lines)
}

export function removeFromCart(id: number) {
  writeCart(readCart().filter((l) => l.id !== id))
}

export function clearCart() {
  localStorage.removeItem(KEY)
  window.dispatchEvent(new CustomEvent('cart:change'))
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.qty, 0)
}

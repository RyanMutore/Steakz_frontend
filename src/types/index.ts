export interface Branch {
  id: number
  name: string
  address: string
}

export interface MenuItem {
  id: number
  name: string
  description: string
  price: number
  branchId: number
}

export interface OrderItem {
  id: number
  qty: number
  menuItem?: MenuItem
}

export interface Order {
  id: number
  customerName: string
  customerEmail: string
  branchId: number
  items: OrderItem[]
  total: number
  type: 'TAKEAWAY' | 'RESERVATION'
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'PAID' | 'DELIVERED' | 'CANCELLED'
  reservationId?: number
  createdAt: string
}

export interface Reservation {
  id: number
  branchId: number
  guests: number
  reservedAt: string
  userId: number
  status: string
}

export interface User {
  id: number
  name: string
  email: string
  role: 'CUSTOMER' | 'CHEF' | 'WAITER' | 'BRANCH_MANAGER' | 'HQ_MANAGER' | 'ADMIN'
  branchId?: number
}

export interface InventoryItem {
  id: number
  item: string
  quantity: number
  unit: string
  branchId: number
}

import api from './client'

export interface CreateOrderPayload {
  customerName: string
  customerEmail: string
  branchId: number
  items: { id: number; qty: number }[]
  total: number
  type: 'TAKEAWAY' | 'RESERVATION'
  reservationId?: number
}

export const createOrder = (data: CreateOrderPayload) => api.post('/api/orders', data)
export const getOrders = () => api.get('/api/orders')
export const updateOrderStatus = (id: number, status: string) =>
  api.patch(`/api/orders/${id}/status`, { status })

import api from './client'
import type { InventoryItem } from '../types'

export const getInventory = () => api.get('/api/inventory')

export const createInventoryItem = (data: {
  item: string
  quantity: number
  unit: string
  branchId: number
}) => api.post('/api/inventory', data)

export const updateInventoryItem = (id: number, data: Partial<InventoryItem>) =>
  api.patch(`/api/inventory/${id}`, data)

export const deleteInventoryItem = (id: number) =>
  api.delete(`/api/inventory/${id}`)

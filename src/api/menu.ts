import api from './client'
import type { MenuItem } from '../types'

export const getMenu = (branchId: number) =>
  api.get(`/api/menu?branchId=${branchId}`)

export const createMenuItem = (data: {
  name: string; description: string; price: number; branchId: number
}) => api.post('/api/menu', data)

export const updateMenuItem = (id: number, data: Partial<MenuItem>) =>
  api.patch(`/api/menu/${id}`, data)

export const deleteMenuItem = (id: number) =>
  api.delete(`/api/menu/${id}`)

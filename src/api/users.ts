import api from './client'

export const getUsers = () => api.get('/api/users')
export const createUser = (data: any) => api.post('/api/users', data)

export const updateUser = (
  id: number,
  data: { name?: string; email?: string; branchId?: number }
) => api.patch(`/api/users/${id}`, data)

export const deleteUser = (id: number) => api.delete(`/api/users/${id}`)

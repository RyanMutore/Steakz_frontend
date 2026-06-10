import api from './client'

export const getBranches = () => api.get('/api/branches')
export const getBranch = (id: number) => api.get(`/api/branches/${id}`)
export const createBranch = (data: { name: string; address: string }) =>
  api.post('/api/branches', data)
export const deleteBranch = (id: number) => api.delete(`/api/branches/${id}`)

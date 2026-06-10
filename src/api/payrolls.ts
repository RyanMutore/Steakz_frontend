import api from './client'

export const createPayroll = (data: any) => api.post('/api/payrolls', data)

export const getPayrolls = () => api.get('/api/payrolls')

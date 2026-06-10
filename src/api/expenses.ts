import api from './client'

export const createExpense = (data: any) => api.post('/api/expenses', data)

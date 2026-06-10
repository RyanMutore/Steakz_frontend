import api from './client'

export const register = (data: { email: string; password: string; name: string }) =>
  api.post('/api/auth/register', data)

export const login = (data: { email: string; password: string }) =>
  api.post('/api/auth/login', data)

export const getMe = () => api.get('/api/auth/me')

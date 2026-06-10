import api from './client'

export const createReservation = (data: {
  branchId: number
  guests: number
  reservedAt: string
}) => api.post('/api/reservations', data)

export const getReservations = () => api.get('/api/reservations')

export const updateReservation = (
  id: number,
  data: { guests?: number; reservedAt?: string }
) => api.patch(`/api/reservations/${id}`, data)

export const cancelReservation = (id: number) =>
  api.delete(`/api/reservations/${id}`)

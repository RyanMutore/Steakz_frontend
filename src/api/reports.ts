import api from './client'

export const getBranchReport = (branchId: number) =>
  api.get(`/api/reports/branch/${branchId}`)

export const getCompanyReport = () => api.get('/api/reports/company')

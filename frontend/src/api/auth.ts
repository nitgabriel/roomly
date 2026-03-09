import client from './client'

export const register = (data: { name: string; email: string; password: string; monthlyIncome?: number }) =>
  client.post('/auth/register', data)

export const login = (data: { email: string; password: string }) =>
  client.post<{ token: string }>('/auth/login', data).then(r => r.data)

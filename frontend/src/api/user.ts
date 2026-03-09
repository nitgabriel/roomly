import client from './client'

export interface UserProfile {
  id: string
  name: string
  email: string
  monthlyIncome: number | null
}

export const getMe = () =>
  client.get<UserProfile>('/users/me').then(r => r.data)

export const updateMe = (data: { name?: string; monthlyIncome?: number | null }) =>
  client.patch<UserProfile>('/users/me', data).then(r => r.data)

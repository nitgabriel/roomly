import client from './client'

export interface HouseholdResponse {
  id: string
  name: string
  inviteCode: string
}

export interface MemberResponse {
  id: string
  name: string
  role: string
}

export const createHousehold = (name: string) =>
  client.post<HouseholdResponse>('/households', { name }).then(r => r.data)

export const joinHousehold = (inviteCode: string) =>
  client.post<HouseholdResponse>(`/households/join/${inviteCode}`).then(r => r.data)

export const getMyHousehold = () =>
  client.get<HouseholdResponse>('/households/mine').then(r => r.data)

export const getHousehold = (householdId: string) =>
  client.get<HouseholdResponse>(`/households/${householdId}`).then(r => r.data)

export const regenerateInviteCode = (householdId: string) =>
  client.post<HouseholdResponse>(`/households/${householdId}/regenerate-code`).then(r => r.data)

export const getMembers = (householdId: string) =>
  client.get<MemberResponse[]>(`/households/${householdId}/members`).then(r => r.data)

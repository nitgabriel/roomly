import client from './client'

export interface BillSplit {
  id: string
  userId: string
  amountOwed: number
  paidAt: string | null
  paidBy: string | null
}

export interface Bill {
  id: string
  title: string
  description?: string
  dueDate: string
  recurrence: string
  totalAmount: number
  splitMode: string
  splits?: BillSplit[]
}

export interface BillNote {
  id: string
  userId: string
  content: string
  createdAt: string
}

export const getBills = (householdId: string) =>
  client.get<Bill[]>(`/households/${householdId}/bills`).then(r => r.data)

export const createBill = (householdId: string, data: unknown) =>
  client.post<Bill>(`/households/${householdId}/bills`, data).then(r => r.data)

export const getBillSplits = (householdId: string, billId: string) =>
  client.get<BillSplit[]>(`/households/${householdId}/bills/${billId}/splits`).then(r => r.data)

export const markSplitPaid = (householdId: string, billId: string, splitId: string) =>
  client.patch<BillSplit>(`/households/${householdId}/bills/${billId}/splits/${splitId}/pay`).then(r => r.data)

export const markAllPaid = (householdId: string, billId: string) =>
  client.patch(`/households/${householdId}/bills/${billId}/splits/pay-all`).then(r => r.data)

export const getBillNotes = (householdId: string, billId: string) =>
  client.get<BillNote[]>(`/households/${householdId}/bills/${billId}/notes`).then(r => r.data)

export const addNote = (householdId: string, billId: string, content: string) =>
  client.post<BillNote>(`/households/${householdId}/bills/${billId}/notes`, { content }).then(r => r.data)

export const updateBill = (householdId: string, billId: string, data: {
  title?: string
  description?: string
  dueDate?: string
  totalAmount?: number
}) =>
  client.patch<Bill>(`/households/${householdId}/bills/${billId}`, data).then(r => r.data)

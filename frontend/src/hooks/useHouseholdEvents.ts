import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

export function useHouseholdEvents(householdId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!householdId) return
    const token = localStorage.getItem('token')
    const es = new EventSource(`/api/households/${householdId}/events?token=${token}`)

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
    }

    es.addEventListener('SPLIT_PAID', invalidate)
    es.addEventListener('SPLIT_MARKED_ALL_PAID', invalidate)
    es.addEventListener('BILL_CREATED', invalidate)
    es.addEventListener('BILL_UPDATED', invalidate)

    return () => es.close()
  }, [householdId, queryClient])
}

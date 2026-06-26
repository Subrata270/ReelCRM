import { useEffect, useState } from 'react'
import { getClients } from '../services/clientService'
import { useRealtimeClients } from './useRealtimeClients'

export function useClientList({ search, filters, page, pageSize, sortBy = 'event_date', sortOrder = 'desc' }) {
  const refreshKey = useRealtimeClients()
  const [clients, setClients] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadClients() {
      setLoading(true)
      const { data, error: requestError, count: total } = await getClients({
        search,
        filters,
        page,
        pageSize,
        sortBy,
        sortOrder,
      })

      if (!controller.signal.aborted) {
        setClients(data ?? [])
        setCount(total ?? 0)
        setLoading(false)
      }

      if (requestError) {
        setError(requestError)
      }
    }

    loadClients()
    return () => controller.abort()
  }, [refreshKey, search, page, pageSize, sortBy, sortOrder, JSON.stringify(filters)])

  return { clients, count, loading, error }
}

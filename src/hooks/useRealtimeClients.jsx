import { useEffect, useState } from 'react'
import { supabase } from '../services/supabaseClient'

export function useRealtimeClients() {
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const channel = supabase
      .channel('public:clients')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clients' },
        () => setRefreshKey((previous) => previous + 1)
      )
      .subscribe()

    return () => {
      void channel.unsubscribe()
    }
  }, [])

  return refreshKey
}

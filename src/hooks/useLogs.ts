import { useState, useEffect, useCallback } from 'react'
import { logService } from '@/services/logService'
import type { OperationLog, LogActionType } from '@/types'

interface UseLogsFilters {
  raffle_id?:   string
  action_type?: LogActionType
  limit?:       number
}

export function useLogs(filters?: UseLogsFilters) {
  const [logs,    setLogs]    = useState<OperationLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await logService.getAll(filters)
      setLogs(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters?.raffle_id, filters?.action_type, filters?.limit])

  useEffect(() => { fetch() }, [fetch])

  return { logs, loading, error, refresh: fetch }
}

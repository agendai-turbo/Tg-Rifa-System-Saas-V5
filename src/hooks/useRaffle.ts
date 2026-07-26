import { useState, useEffect, useCallback } from 'react'
import { raffleService } from '@/services/raffleService'
import { useTenantContext } from '@/context/TenantContext'
import type { Raffle } from '@/types'

export function useRaffles() {
  const { tenantId } = useTenantContext()
  const [raffles, setRaffles] = useState<Raffle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async (forceRefresh = false) => {
    setLoading(true)
    setError(null)
    try {
      const data = await raffleService.getAll(tenantId, forceRefresh)
      setRaffles(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar rifas')
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetch()
  }, [fetch])

  return { raffles, loading, error, refresh: fetch }
}

/**
 * Hook para buscar rifas na LIXEIRA (deleted_at not null, últimos 30 dias).
 * Carregamento lazy — só busca quando `enabled` for true.
 */
export function useTrashRaffles(enabled: boolean) {
  const { tenantId } = useTenantContext()
  const [raffles, setRaffles] = useState<Raffle[]>([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await raffleService.getTrash(tenantId)
      setRaffles(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    if (enabled) fetch()
  }, [enabled, fetch])

  return { raffles, loading, error, refresh: fetch }
}

/**
 * Hook para buscar rifas encerradas (status = 'closed').
 * Carregamento lazy — só busca quando `enabled` for true.
 * `refresh()` força nova busca mesmo que já tenha buscado antes.
 */
export function useFinishedRaffles(enabled: boolean) {
  const { tenantId } = useTenantContext()
  const [raffles, setRaffles] = useState<Raffle[]>([])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await raffleService.getFinished(tenantId)
      setRaffles(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    if (enabled) fetch()
  }, [enabled, fetch])

  return { raffles, loading, error, refresh: fetch }
}

export function useRaffle(slugOrId: string) {
  const { tenantId } = useTenantContext()
  const [raffle, setRaffle] = useState<Raffle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slugOrId) return
    setLoading(true)
    raffleService
      .getBySlugOrId(slugOrId, tenantId)
      .then(setRaffle)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false))
  }, [slugOrId, tenantId])

  return { raffle, loading, error }
}

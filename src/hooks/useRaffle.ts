import { useState, useEffect, useCallback } from 'react'
import { raffleService } from '@/services/raffleService'
import type { Raffle } from '@/types'

export function useRaffles() {
  const [raffles, setRaffles] = useState<Raffle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await raffleService.getAll()
      setRaffles(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
  }, [fetch])

  return { raffles, loading, error, refresh: fetch }
}

export function useRaffle(id: string) {
  const [raffle, setRaffle] = useState<Raffle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    raffleService
      .getById(id)
      .then(setRaffle)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false))
  }, [id])

  return { raffle, loading, error }
}

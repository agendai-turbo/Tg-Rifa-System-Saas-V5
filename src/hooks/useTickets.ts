import { useState, useEffect, useCallback } from 'react'
import { ticketService } from '@/services/ticketService'
import type { Ticket } from '@/types'

export function useTickets(raffleId: string) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([])

  const fetchTickets = useCallback(async () => {
    if (!raffleId) return
    setLoading(true)
    setError(null)
    try {
      const data = await ticketService.getByRaffle(raffleId)
      setTickets(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [raffleId])

  useEffect(() => {
    fetchTickets()

    // Realtime subscription
    const channel = ticketService.subscribeToRaffle(raffleId, (updated) => {
      setTickets(updated)
      // Remove any selected numbers that were taken
      setSelectedNumbers((prev) =>
        prev.filter((n) => {
          const t = updated.find((tk) => tk.number === n)
          return t?.status === 'available'
        })
      )
    })

    return () => {
      channel.unsubscribe()
    }
  }, [raffleId, fetchTickets])

  const toggleNumber = (number: number) => {
    const ticket = tickets.find((t) => t.number === number)
    if (!ticket || ticket.status !== 'available') return

    setSelectedNumbers((prev) =>
      prev.includes(number) ? prev.filter((n) => n !== number) : [...prev, number]
    )
  }

  const clearSelection = () => setSelectedNumbers([])

  return {
    tickets,
    loading,
    error,
    selectedNumbers,
    toggleNumber,
    clearSelection,
    refresh: fetchTickets,
  }
}

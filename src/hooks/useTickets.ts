import { useState, useEffect, useCallback } from 'react'
import { ticketService } from '@/services/ticketService'
import type { Ticket, TicketQuota } from '@/types'

export function useTickets(raffleId: string) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([])
  /** Mapa número → cota escolhida pelo cliente (50 ou 100) */
  const [quotaMap, setQuotaMap] = useState<Record<number, TicketQuota>>({})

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

  /**
   * Verifica se um número ainda tem cota disponível considerando o quotaMap atual.
   * Um número está disponível se:
   * - Ainda não foi selecionado, OU
   * - Já foi selecionado mas com quota=50 e a quantidade de cotas 50% selecionadas < 2
   */
  const isNumberAvailableForSelection = useCallback(
    (number: number, quota: TicketQuota) => {
      // Todos os tickets desse número
      const numberTickets = tickets.filter((t) => t.number === number)

      if (quota === 100) {
        // Pode selecionar 100% apenas se existe um slot quota=100 & available
        // e o número não está na seleção atual
        const slot100 = numberTickets.find(
          (t) => t.quota === 100 && t.status === 'available'
        )
        return !!slot100 && !selectedNumbers.includes(number)
      }

      // Para 50%: verifica se há slot quota=50 & available OU slot quota=100 & available
      // (caso quota=100, será convertido na hora da reserva)
      if (selectedNumbers.includes(number) && (quotaMap[number] ?? 100) === 50) {
        // Já está selecionado como 50% — não pode selecionar de novo
        return false
      }

      const hasAvailable50 = numberTickets.some(
        (t) => t.quota === 50 && t.status === 'available'
      )
      const hasAvailable100 = numberTickets.some(
        (t) => t.quota === 100 && t.status === 'available'
      )

      return hasAvailable50 || hasAvailable100
    },
    [tickets, selectedNumbers, quotaMap]
  )


  /**
   * Define (ou redefine) a cota de um número já selecionado.
   * Se o número não estava selecionado, seleciona-o com a cota fornecida.
   */
  const setNumberQuota = useCallback((number: number, quota: TicketQuota | 'custom', _customAmount?: number) => {
    const ticket = tickets.find((t) => t.number === number)
    if (!ticket || ticket.status !== 'available') return

    setSelectedNumbers((prev) =>
      prev.includes(number) ? prev : [...prev, number]
    )
    if (quota === 'custom') {
      setQuotaMap((prev) => ({ ...prev, [number]: 100 })) // fallback for regular users
    } else {
      setQuotaMap((prev) => ({ ...prev, [number]: quota }))
    }
  }, [tickets])

  /**
   * Remove um número da seleção e limpa seu mapa de cota.
   */
  const deselectNumber = useCallback((number: number) => {
    setSelectedNumbers((prev) => prev.filter((n) => n !== number))
    setQuotaMap((prev) => {
      const next = { ...prev }
      delete next[number]
      return next
    })
  }, [])

  /**
   * Toggle simples (para manter compatibilidade com o TicketGrid existente).
   * Se o número já está selecionado, remove. Se não está, não faz nada
   * (a seleção com cota é feita via setNumberQuota).
   */
  const toggleNumber = useCallback((number: number) => {
    if (selectedNumbers.includes(number)) {
      deselectNumber(number)
    }
    // A seleção de um novo número agora é feita pelo popup de cota no TicketGrid
  }, [selectedNumbers, deselectNumber])

  const clearSelection = useCallback(() => {
    setSelectedNumbers([])
    setQuotaMap({})
  }, [])

  return {
    tickets,
    loading,
    error,
    selectedNumbers,
    quotaMap,
    toggleNumber,
    setNumberQuota,
    deselectNumber,
    clearSelection,
    isNumberAvailableForSelection,
    refresh: fetchTickets,
  }
}

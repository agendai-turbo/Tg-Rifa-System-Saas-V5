import { supabase } from '@/lib/supabase'
import type { Ticket, TicketQuota } from '@/types'

export const ticketService = {
  async getByRaffle(raffleId: string): Promise<Ticket[]> {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .eq('raffle_id', raffleId)
      .order('number', { ascending: true })
    if (error) throw error
    return data ?? []
  },

  async generateTickets(raffleId: string, total: number): Promise<void> {
    const tickets = Array.from({ length: total }, (_, i) => ({
      raffle_id: raffleId,
      number: i,
      status: 'available' as const,
      order_id: null,
    }))

    // Insert in batches of 500 to avoid request size limits
    const batchSize = 500
    for (let i = 0; i < tickets.length; i += batchSize) {
      const batch = tickets.slice(i, i + batchSize)
      const { error } = await supabase.from('tickets').insert(batch)
      if (error) throw error
    }
  },

  async reserveTickets(
    ticketNumbers: number[],
    raffleId: string,
    orderId: string,
    quotaMap?: Record<number, TicketQuota>,
    customAmountMap?: Record<number, number>,
    customPercentageMap?: Record<number, number>
  ): Promise<void> {
    if (!quotaMap) {
      // Compatibilidade: todos 100% — atualiza os tickets já existentes
      const { error } = await supabase
        .from('tickets')
        .update({ status: 'pending', order_id: orderId })
        .eq('raffle_id', raffleId)
        .in('number', ticketNumbers)
        .eq('status', 'available')
        .eq('quota', 100)
      if (error) throw error
      return
    }

    // Para cada número, lida de acordo com a cota escolhida
    for (const number of ticketNumbers) {
      const quota = quotaMap[number] ?? 100
      const customAmount = customAmountMap?.[number]
      const customPercentage = customPercentageMap?.[number]

      if (customAmount && customPercentage) {
        // Cota customizada: cria um novo registro com valores customizados
        const { error } = await supabase
          .from('tickets')
          .insert({
            raffle_id: raffleId,
            number,
            quota: 100, // Armazena como 100 internamente
            status: 'pending',
            order_id: orderId,
            custom_amount: customAmount,
            custom_percentage: customPercentage,
          })
        if (error) throw error
      } else if (quota === 100) {
        // Reserva o único registro quota=100 desse número
        const { error } = await supabase
          .from('tickets')
          .update({ status: 'pending', order_id: orderId })
          .eq('raffle_id', raffleId)
          .eq('number', number)
          .eq('quota', 100)
          .eq('status', 'available')
        if (error) throw error
      } else {
        // Cota de 50%: precisa de uma vaga disponível (status=available) entre
        // os registros quota=50 do mesmo número
        const { data: existing, error: selectErr } = await supabase
          .from('tickets')
          .select('id')
          .eq('raffle_id', raffleId)
          .eq('number', number)
          .eq('quota', 50)
          .eq('status', 'available')
          .limit(1)
        if (selectErr) throw selectErr

        if (existing && existing.length > 0) {
          const { error } = await supabase
            .from('tickets')
            .update({ status: 'pending', order_id: orderId })
            .eq('id', existing[0].id)
          if (error) throw error
        } else {
          // Cria um novo registro quota=50 para esse número
          const { error } = await supabase
            .from('tickets')
            .insert({
              raffle_id: raffleId,
              number,
              quota: 50,
              status: 'pending',
              order_id: orderId,
            })
          if (error) throw error
        }
      }
    }
  },

  async confirmTickets(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('tickets')
      .update({ status: 'confirmed' })
      .eq('order_id', orderId)
    if (error) throw error
  },

  async releaseTickets(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('tickets')
      .update({ status: 'available', order_id: null })
      .eq('order_id', orderId)
    if (error) throw error
  },

  subscribeToRaffle(raffleId: string, callback: (tickets: Ticket[]) => void) {
    return supabase
      .channel(`tickets-${raffleId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets', filter: `raffle_id=eq.${raffleId}` },
        async () => {
          const tickets = await ticketService.getByRaffle(raffleId)
          callback(tickets)
        }
      )
      .subscribe()
  },
}

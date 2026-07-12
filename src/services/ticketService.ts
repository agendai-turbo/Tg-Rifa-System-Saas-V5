import { supabase } from '@/lib/supabase'
import type { Ticket } from '@/types'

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

  async reserveTickets(ticketNumbers: number[], raffleId: string, orderId: string): Promise<void> {
    const { error } = await supabase
      .from('tickets')
      .update({ status: 'pending', order_id: orderId })
      .eq('raffle_id', raffleId)
      .in('number', ticketNumbers)
      .eq('status', 'available')
    if (error) throw error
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

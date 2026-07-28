import { supabase } from '@/lib/supabase'
import type { DrawNumber, DrawResult } from '@/types'

export const drawService = {
  async getByRaffle(raffleId: string): Promise<DrawNumber[]> {
    const { data, error } = await supabase
      .from('raffle_draw_numbers')
      .select('*')
      .eq('raffle_id', raffleId)
      .order('drawn_at', { ascending: false })

    if (error) throw error
    return data ?? []
  },

  /**
   * Registra um número sorteado e busca o ganhador imediatamente.
   */
  async registerAndFind(raffleId: string, number: number): Promise<DrawResult> {
    // 1. Verifica se já foi sorteado este número para esta rifa
    const { data: existing } = await supabase
      .from('raffle_draw_numbers')
      .select('*')
      .eq('raffle_id', raffleId)
      .eq('number', number)
      .maybeSingle()

    let draw: DrawNumber | null = existing

    if (!draw) {
      // Tenta inserir o número sorteado
      const { data: created, error: insertError } = await supabase
        .from('raffle_draw_numbers')
        .insert({ raffle_id: raffleId, number })
        .select()
        .single()

      if (!insertError && created) {
        draw = created
      } else {
        // Fallback em caso de condição de corrida (já inserido por outra sessão)
        const { data: retry } = await supabase
          .from('raffle_draw_numbers')
          .select('*')
          .eq('raffle_id', raffleId)
          .eq('number', number)
          .maybeSingle()

        if (retry) {
          draw = retry
        } else {
          console.warn('Não foi possível salvar o número sorteado na tabela raffle_draw_numbers (RLS/permissão):', insertError)
          draw = {
            id: `temp-${Date.now()}`,
            raffle_id: raffleId,
            number,
            drawn_at: new Date().toISOString(),
          }
        }
      }
    }

    if (!draw) {
      throw new Error('Falha ao obter número sorteado.')
    }

    // 2. Busca o ticket com esse número nessa rifa (confirmed ou pending)
    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('*, orders(customer_name, customer_whatsapp, id)')
      .eq('raffle_id', raffleId)
      .eq('number', number)
      .in('status', ['confirmed', 'pending'])
      .maybeSingle()

    if (ticketError) throw ticketError

    if (!ticket || !ticket.orders) {
      return { draw, winner: null }
    }

    // 3. Busca todos os tickets desse pedido
    const { data: orderTickets } = await supabase
      .from('tickets')
      .select('number')
      .eq('order_id', ticket.order_id)

    const order = ticket.orders as { customer_name: string; customer_whatsapp: string; id: string }

    return {
      draw,
      winner: {
        customer_name: order.customer_name,
        customer_whatsapp: order.customer_whatsapp,
        order_id: order.id,
        ticket_numbers: (orderTickets ?? []).map((t) => t.number).sort((a, b) => a - b),
      },
    }
  },

  async remove(drawId: string): Promise<void> {
    const { error } = await supabase
      .from('raffle_draw_numbers')
      .delete()
      .eq('id', drawId)

    if (error) throw error
  },
}

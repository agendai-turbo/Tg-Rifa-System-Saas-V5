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

  async generateTickets(raffleId: string, total: number, tenantId?: string | null): Promise<void> {
    try {
      const tickets = Array.from({ length: total }, (_, i) => ({
        raffle_id: raffleId,
        number: i,
        status: 'available' as const,
        order_id: null,
        quota: 100 as const, // Valor padrão explícito
        tenant_id: tenantId || null,
      }))

      // CORREÇÃO MOBILE: Insere em batches menores para evitar timeouts
      const batchSize = 200 // Reduzido de 500 para 200
      for (let i = 0; i < tickets.length; i += batchSize) {
        const batch = tickets.slice(i, i + batchSize)
        const { error } = await supabase.from('tickets').insert(batch)
        if (error) throw error
        
        // Pequena pausa entre batches para evitar sobrecarga em mobile
        if (i + batchSize < tickets.length) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }
    } catch (error) {
      console.error('Erro ao gerar tickets:', error)
      throw new Error(`Falha ao gerar tickets: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
    }
  },

  async reserveTickets(
    ticketNumbers: number[],
    raffleId: string,
    orderId: string,
    quotaMap?: Record<number, TicketQuota>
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

      if (quota === 100) {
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
        // ── Cota de 50% ──────────────────────────────────────────────────────
        //
        // Cenário A: Já existe pelo menos um registro quota=50 & available
        //   → Reserva esse slot diretamente.
        //
        // Cenário B: Não existe nenhum registro quota=50 (número tem apenas o
        //   slot original quota=100 & available).
        //   → Converte o slot quota=100 para quota=50 & pending (primeira metade)
        //   → Cria um segundo registro quota=50 & available (segunda metade disponível)
        //
        // Cenário C: Existe registro quota=50 mas nenhum está available
        //   (ambas as metades já foram vendidas) → lança erro.

        // Busca slot quota=50 & available
        const { data: available50, error: avail50Err } = await supabase
          .from('tickets')
          .select('id')
          .eq('raffle_id', raffleId)
          .eq('number', number)
          .eq('quota', 50)
          .eq('status', 'available')
          .limit(1)
        if (avail50Err) throw avail50Err

        if (available50 && available50.length > 0) {
          // Cenário A: reserva o slot já existente
          const { error } = await supabase
            .from('tickets')
            .update({ status: 'pending', order_id: orderId })
            .eq('id', available50[0].id)
          if (error) throw error
        } else {
          // Verifica se já existem registros quota=50 (independente do status)
          const { data: any50, error: any50Err } = await supabase
            .from('tickets')
            .select('id')
            .eq('raffle_id', raffleId)
            .eq('number', number)
            .eq('quota', 50)
            .limit(1)
          if (any50Err) throw any50Err

          if (any50 && any50.length > 0) {
            // Cenário C: ambas as metades já foram vendidas
            throw new Error(
              `Número ${number} já possui cota de 100%. Nenhuma meia cota disponível.`
            )
          }

          // Cenário B: número ainda tem apenas o slot quota=100
          // Busca o ticket quota=100 & available para converter
          const { data: slot100, error: slot100Err } = await supabase
            .from('tickets')
            .select('id')
            .eq('raffle_id', raffleId)
            .eq('number', number)
            .eq('quota', 100)
            .eq('status', 'available')
            .limit(1)
          if (slot100Err) throw slot100Err

          if (!slot100 || slot100.length === 0) {
            throw new Error(
              `Número ${number} não possui cota disponível para compra.`
            )
          }

          // Converte o slot quota=100 → quota=50 & pending (primeira metade)
          const { error: updateErr } = await supabase
            .from('tickets')
            .update({ quota: 50, status: 'pending', order_id: orderId })
            .eq('id', slot100[0].id)
          if (updateErr) throw updateErr

          // Cria o segundo slot quota=50 & available (metade restante)
          const { error: insertErr } = await supabase
            .from('tickets')
            .insert({
              raffle_id: raffleId,
              number,
              quota: 50,
              status: 'available',
              order_id: null,
            })
          if (insertErr) throw insertErr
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
    // Busca todos os tickets do pedido para verificar se há cotas de 50%
    const { data: orderTickets, error: fetchErr } = await supabase
      .from('tickets')
      .select('id, raffle_id, number, quota')
      .eq('order_id', orderId)
    if (fetchErr) throw fetchErr

    if (!orderTickets || orderTickets.length === 0) return

    for (const ticket of orderTickets) {
      if (ticket.quota === 50) {
        // Para tickets de meia cota, verificar se existe o slot par (available)
        const { data: pairSlot } = await supabase
          .from('tickets')
          .select('id')
          .eq('raffle_id', ticket.raffle_id)
          .eq('number', ticket.number)
          .eq('quota', 50)
          .eq('status', 'available')
          .neq('id', ticket.id)
          .limit(1)

        if (pairSlot && pairSlot.length > 0) {
          // Existe o slot par disponível: deleta o par e restaura o ticket principal
          // para quota=100 & available (número volta ao estado original)
          await supabase
            .from('tickets')
            .delete()
            .eq('id', pairSlot[0].id)

          await supabase
            .from('tickets')
            .update({ quota: 100, status: 'available', order_id: null })
            .eq('id', ticket.id)
        } else {
          // O par já foi vendido: simplesmente libera este slot de volta para available
          await supabase
            .from('tickets')
            .update({ status: 'available', order_id: null })
            .eq('id', ticket.id)
        }
      } else {
        // Ticket de 100%: liberação simples
        const { error } = await supabase
          .from('tickets')
          .update({ status: 'available', order_id: null })
          .eq('id', ticket.id)
        if (error) throw error
      }
    }
  },

  /**
   * Saneia e destrava tickets órfãos (status 'pending' ou sem order válido).
   * Restaura os tickets para 'available' e remove pendências fantasma.
   */
  async sanitizeOrphanTickets(raffleId: string): Promise<number> {
    // 1. Busca todos os tickets com status 'pending' para esta rifa
    const { data: pendingTickets, error: fetchErr } = await supabase
      .from('tickets')
      .select('id, order_id, number')
      .eq('raffle_id', raffleId)
      .eq('status', 'pending')

    if (fetchErr) throw fetchErr
    if (!pendingTickets || pendingTickets.length === 0) return 0

    // 2. Coleta IDs de pedidos associados
    const orderIds = [...new Set(pendingTickets.map((t) => t.order_id).filter(Boolean))]

    let invalidOrderIds = new Set<string>()
    if (orderIds.length > 0) {
      const { data: validOrders } = await supabase
        .from('orders')
        .select('id, status')
        .in('id', orderIds)

      const activeOrderIds = new Set(
        (validOrders ?? [])
          .filter((o) => o.status !== 'canceled')
          .map((o) => o.id)
      )

      invalidOrderIds = new Set(orderIds.filter((id) => !activeOrderIds.has(id!)))
    }

    // 3. Filtra tickets que possuem order_id nulo ou order desativado/cancelado
    const orphanTicketIds = pendingTickets
      .filter((t) => !t.order_id || invalidOrderIds.has(t.order_id))
      .map((t) => t.id)

    if (orphanTicketIds.length === 0) return 0

    // 4. Restaura os tickets órfãos para 'available'
    // Se for 50%, remove o slot duplicado se já houver um disponível ou converte de volta para 100%
    for (const ticket of pendingTickets.filter((t) => orphanTicketIds.includes(t.id))) {
      await supabase
        .from('tickets')
        .update({ status: 'available', order_id: null })
        .eq('id', ticket.id)
    }

    return orphanTicketIds.length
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

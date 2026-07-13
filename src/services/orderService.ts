import { supabase } from '@/lib/supabase'
import { ticketService } from './ticketService'
import { customerService } from './customerService'
import type { Order, CreateOrderPayload } from '@/types'

export const orderService = {
  async getAll(raffleId?: string): Promise<Order[]> {
    let query = supabase
      .from('orders')
      .select('*, tickets(*)')
      .order('created_at', { ascending: false })

    if (raffleId) {
      query = query.eq('raffle_id', raffleId)
    }

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },

  async getById(id: string): Promise<Order> {
    const { data, error } = await supabase
      .from('orders')
      .select('*, tickets(*)')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  },

  async create(payload: CreateOrderPayload): Promise<Order> {
    // 1. Upsert customer no CRM (cria ou atualiza nome pelo WhatsApp).
    //    Isolado em try/catch: uma falha no CRM nunca deve bloquear o pedido.
    try {
      await customerService.upsert(payload.customer_name, payload.customer_whatsapp)
    } catch (crmError) {
      // Loga para diagnóstico mas não interrompe o fluxo de compra
      console.warn('[CRM] Falha ao registrar cliente automaticamente:', crmError)
    }

    // 2. Cria o pedido
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_name: payload.customer_name,
        customer_whatsapp: payload.customer_whatsapp,
        raffle_id: payload.raffle_id,
        total_amount: payload.total_amount,
        status: 'pending',
      })
      .select()
      .single()

    if (orderError) throw orderError

    // 3. Reserva os tickets (com mapa de cotas se fornecido)
    await ticketService.reserveTickets(payload.ticket_numbers, payload.raffle_id, order.id, payload.quota_map)

    return order
  },

  async confirm(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'confirmed' })
      .eq('id', orderId)
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  async cancel(orderId: string): Promise<void> {
    await ticketService.releaseTickets(orderId)
    const { error } = await supabase
      .from('orders')
      .update({ status: 'canceled' })
      .eq('id', orderId)
    if (error) throw error
  },
}

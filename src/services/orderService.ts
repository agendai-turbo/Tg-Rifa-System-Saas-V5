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
    // 1. Upsert customer no CRM (cria ou atualiza nome pelo WhatsApp)
    await customerService.upsert(payload.customer_name, payload.customer_whatsapp)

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

    // 3. Reserva os tickets
    await ticketService.reserveTickets(payload.ticket_numbers, payload.raffle_id, order.id)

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

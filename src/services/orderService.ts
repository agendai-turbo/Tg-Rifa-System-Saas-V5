import { supabase } from '@/lib/supabase'
import { ticketService } from './ticketService'
import { customerService } from './customerService'
import type { Order, CreateOrderPayload, PaymentMethod } from '@/types'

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
    try {
      await ticketService.reserveTickets(
        payload.ticket_numbers,
        payload.raffle_id,
        order.id,
        payload.quota_map,
        payload.custom_amount_map,
        payload.custom_percentage_map
      )
    } catch (reservationError) {
      // Se falhar (ex: trigger bloqueou, número já vendido simultaneamente),
      // apagamos o pedido para não deixar lixo ("sem tickets")
      await supabase.from('orders').delete().eq('id', order.id)
      throw reservationError
    }

    return order
  },

  async confirm(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'confirmed', payment_pending: false })
      .eq('id', orderId)
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Confirma um pedido com tipo de pagamento explícito.
   * - 'pix' / 'dinheiro' → payment_pending = false (entra no financeiro imediatamente)
   * - 'a_prazo'           → payment_pending = true  (fica fora do financeiro até ser pago)
   */
  async confirmWithPayment(orderId: string, method: PaymentMethod): Promise<void> {
    const isPending = method === 'a_prazo'
    const { error } = await supabase
      .from('orders')
      .update({
        status:         'confirmed',
        payment_pending: isPending,
        payment_method:  method,
      })
      .eq('id', orderId)
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Confirma a venda como "fiada":
   * - Número fica confirmado (reservado)
   * - payment_pending = true (cliente ainda não pagou)
   */
  async confirmCredit(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'confirmed', payment_pending: true })
      .eq('id', orderId)
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Marca um pedido fiado como pago (limpa payment_pending).
   */
  async markAsPaid(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('orders')
      .update({ payment_pending: false })
      .eq('id', orderId)
    if (error) throw error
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

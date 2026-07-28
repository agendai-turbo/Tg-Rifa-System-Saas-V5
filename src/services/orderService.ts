import { supabase } from '@/lib/supabase'
import { ticketService } from './ticketService'
import { customerService } from './customerService'
import type { Order, CreateOrderPayload, PaymentMethod } from '@/types'

export const orderService = {
  async getAll(raffleId?: string, tenantId?: string | null): Promise<Order[]> {
    let query = supabase
      .from('orders')
      .select('*, tickets(*), raffles(slug, name)')
      .order('created_at', { ascending: false })

    if (raffleId) {
      query = query.eq('raffle_id', raffleId)
    }
    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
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
    // Resolve o tenant_id: do payload ou buscando da rifa correspondente
    let tenantId = payload.tenant_id ?? null
    if (!tenantId && payload.raffle_id) {
      try {
        const { data: raffle } = await supabase
          .from('raffles')
          .select('tenant_id')
          .eq('id', payload.raffle_id)
          .maybeSingle()
        if (raffle?.tenant_id) {
          tenantId = raffle.tenant_id
        }
      } catch (err) {
        console.warn('[OrderService] Não foi possível buscar tenant_id da rifa:', err)
      }
    }

    // 1. Upsert customer no CRM (cria ou atualiza nome pelo WhatsApp).
    //    Isolado em try/catch: uma falha no CRM nunca deve bloquear o pedido.
    try {
      await customerService.upsert(payload.customer_name, payload.customer_whatsapp, tenantId)
    } catch (crmError) {
      // Loga para diagnóstico mas não interrompe o fluxo de compra
      console.warn('[CRM] Falha ao registrar cliente automaticamente:', crmError)
    }

    // 2. Cria o pedido
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        tenant_id: tenantId,
        customer_name: payload.customer_name,
        customer_whatsapp: payload.customer_whatsapp,
        raffle_id: payload.raffle_id,
        total_amount: payload.total_amount,
        status: 'pending',
        affiliate_id: payload.affiliate_id || null,
        affiliate_slug: payload.affiliate_slug || null,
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
        payload.quota_map
      )
    } catch (reservationError) {
      // Se falhar (ex: trigger bloqueou, número já vendido simultaneamente),
      // apagamos o pedido para não deixar lixo ("sem tickets")
      await supabase.from('orders').delete().eq('id', order.id)
      throw reservationError
    }

    return order
  },

  async confirm(orderId: string, tenantId?: string | null): Promise<void> {
    let query = supabase
      .from('orders')
      .update({ status: 'confirmed', payment_pending: false })
      .eq('id', orderId)

    if (tenantId) query = query.eq('tenant_id', tenantId)

    const { error } = await query
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Confirma um pedido com tipo de pagamento explícito.
   * - 'pix' / 'dinheiro' → payment_pending = false (entra no financeiro imediatamente)
   * - 'a_prazo'           → payment_pending = true  (fica fora do financeiro até ser pago)
   */
  async confirmWithPayment(orderId: string, method: PaymentMethod, tenantId?: string | null): Promise<void> {
    const isPending = method === 'a_prazo'
    let query = supabase
      .from('orders')
      .update({
        status:         'confirmed',
        payment_pending: isPending,
        payment_method:  method,
      })
      .eq('id', orderId)

    if (tenantId) query = query.eq('tenant_id', tenantId)

    const { error } = await query
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Confirma a venda como "fiada":
   * - Número fica confirmado (reservado)
   * - payment_pending = true (cliente ainda não pagou)
   */
  async confirmCredit(orderId: string, tenantId?: string | null): Promise<void> {
    let query = supabase
      .from('orders')
      .update({ status: 'confirmed', payment_pending: true })
      .eq('id', orderId)

    if (tenantId) query = query.eq('tenant_id', tenantId)

    const { error } = await query
    if (error) throw error
    await ticketService.confirmTickets(orderId)
  },

  /**
   * Marca um pedido fiado como pago (limpa payment_pending).
   */
  async markAsPaid(orderId: string, tenantId?: string | null): Promise<void> {
    let query = supabase
      .from('orders')
      .update({ payment_pending: false })
      .eq('id', orderId)

    if (tenantId) query = query.eq('tenant_id', tenantId)

    const { error } = await query
    if (error) throw error
  },

  async cancel(orderId: string, tenantId?: string | null): Promise<void> {
    await ticketService.releaseTickets(orderId)
    let query = supabase
      .from('orders')
      .update({ status: 'canceled' })
      .eq('id', orderId)

    if (tenantId) query = query.eq('tenant_id', tenantId)

    const { error } = await query
    if (error) throw error
  },
}

/**
 * financialService
 * Centraliza todos os cálculos financeiros do sistema:
 *  - Resumo financeiro por ação (rifa)
 *  - Resumo por período (dia, semana, mês ou customizado)
 */
import { supabase } from '@/lib/supabase'
import type { RaffleFinancialSummary, PeriodFinancialSummary } from '@/types'

// ─── helpers ──────────────────────────────────────────────────────────────────

function startOfDay(date: Date): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function endOfDay(date: Date): string {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

// ─── service ──────────────────────────────────────────────────────────────────

export const financialService = {
  /**
   * Retorna o resumo financeiro de uma única rifa.
   * Considera apenas pedidos com status 'confirmed'.
   */
  async getRaffleFinancial(raffleId: string): Promise<RaffleFinancialSummary> {
    // Busca a rifa
    const { data: raffle, error: raffleErr } = await supabase
      .from('raffles')
      .select('id, name, draw_date, total_numbers, ticket_price, prize_value, status')
      .eq('id', raffleId)
      .single()

    if (raffleErr) throw raffleErr

    // Busca pedidos confirmados dessa rifa (incluindo fiados)
    const { data: orders, error: ordersErr } = await supabase
      .from('orders')
      .select('*, tickets(*)')
      .eq('raffle_id', raffleId)
      .eq('status', 'confirmed')

    if (ordersErr) throw ordersErr

    // Calcula gross_revenue considerando custom_amount dos tickets
    let grossRevenue = 0
    let soldCount = 0
    const orders_arr = orders ?? []
    
    for (const order of orders_arr) {
      const tickets_arr = (order.tickets as any[]) ?? []
      for (const ticket of tickets_arr) {
        if (ticket.status === 'confirmed') {
          // Usa custom_amount se definido, senão calcula com quota
          if (ticket.custom_amount) {
            grossRevenue += Number(ticket.custom_amount)
          } else {
            const quota = ticket.quota ?? 100
            grossRevenue += raffle.ticket_price * (quota / 100)
          }
          soldCount++
        }
      }
    }
    const fullPrizeValue = raffle.prize_value ? Number(raffle.prize_value) : null
    const isClosed = raffle.status === 'closed'
    // Prêmio só é deduzido se a ação estiver encerrada
    const prizeDeduction = isClosed ? Number(raffle.prize_value ?? 0) : 0
    const netProfit = isClosed ? (grossRevenue - Number(raffle.prize_value ?? 0)) : grossRevenue

    return {
      raffle_id:       raffle.id,
      raffle_name:     raffle.name,
      draw_date:       raffle.draw_date,
      total_numbers:   raffle.total_numbers,
      ticket_price:    Number(raffle.ticket_price),
      prize_value:     fullPrizeValue,
      status:          raffle.status ?? 'active',
      sold_count:      soldCount,
      gross_revenue:   grossRevenue,
      prize_deduction: prizeDeduction,
      net_profit:      netProfit,
      is_profit:       netProfit >= 0,
    }
  },

  /**
   * Retorna o resumo financeiro de um período arbitrário.
   * startDate e endDate são strings ISO ou Date.
   */
  async getPeriodFinancial(
    startDate: Date,
    endDate: Date,
    tenantId?: string | null
  ): Promise<PeriodFinancialSummary> {
    const from = startOfDay(startDate)
    const to   = endOfDay(endDate)

    // Pedidos confirmados no período (incluindo fiados) filtrados por tenant
    let ordersQuery = supabase
      .from('orders')
      .select('id, raffle_id, total_amount, created_at')
      .eq('status', 'confirmed')
      .gte('created_at', from)
      .lte('created_at', to)

    if (tenantId) {
      ordersQuery = ordersQuery.eq('tenant_id', tenantId)
    }

    const { data: orders, error: ordersErr } = await ordersQuery

    if (ordersErr) throw ordersErr

    if (!orders || orders.length === 0) {
      return {
        gross_revenue:    0,
        prize_deduction:  0,
        net_profit:       0,
        confirmed_orders: 0,
        sold_tickets:     0,
        by_raffle:        [],
      }
    }

    // IDs únicos de rifas presentes nos pedidos
    const raffleIds = [...new Set(orders.map((o) => o.raffle_id))]

    // Busca detalhes das rifas
    const { data: raffles, error: rafflesErr } = await supabase
      .from('raffles')
      .select('id, name, draw_date, total_numbers, ticket_price, prize_value, status')
      .in('id', raffleIds)

    if (rafflesErr) throw rafflesErr

    const raffleMap = new Map(
      (raffles ?? []).map((r) => [r.id, r])
    )

    // Busca todos os tickets confirmados para calcular customamount
    const { data: allTickets, error: ticketsErr } = await supabase
      .from('tickets')
      .select('*')
      .eq('status', 'confirmed')
      .in('raffle_id', raffleIds)

    if (ticketsErr) throw ticketsErr

    // Cria mapa de tickets por order_id
    const ticketsByOrderId = new Map<string, any[]>()
    for (const ticket of (allTickets ?? [])) {
      if (!ticket.order_id) continue
      if (!ticketsByOrderId.has(ticket.order_id)) {
        ticketsByOrderId.set(ticket.order_id, [])
      }
      ticketsByOrderId.get(ticket.order_id)!.push(ticket)
    }

    // Agrega por rifa considerando custom_amount
    const byRaffleMap = new Map<string, { revenue: number; count: number; ticketCount: number }>()
    for (const order of orders) {
      const cur = byRaffleMap.get(order.raffle_id) ?? { revenue: 0, count: 0, ticketCount: 0 }
      
      // Calcula revenue considerando custom_amount
      let orderRevenue = 0
      const orderTickets = ticketsByOrderId.get(order.id) ?? []
      for (const ticket of orderTickets) {
        if (ticket.custom_amount) {
          orderRevenue += Number(ticket.custom_amount)
        } else {
          const quota = ticket.quota ?? 100
          const raffle = raffleMap.get(order.raffle_id)
          if (raffle) {
            orderRevenue += raffle.ticket_price * (quota / 100)
          }
        }
      }

      byRaffleMap.set(order.raffle_id, {
        revenue: cur.revenue + orderRevenue,
        count:   cur.count + 1,
        ticketCount: cur.ticketCount + orderTickets.length,
      })
    }

    const byRaffle: RaffleFinancialSummary[] = raffleIds.map((raffleId) => {
      const raffle  = raffleMap.get(raffleId)!
      const agg     = byRaffleMap.get(raffleId) ?? { revenue: 0, count: 0, ticketCount: 0 }
      const grossRevenue    = agg.revenue
      const isClosed        = raffle?.status === 'closed'
      const prizeDeduction  = isClosed ? Number(raffle?.prize_value ?? 0) : 0
      const netProfit       = isClosed ? (grossRevenue - Number(raffle?.prize_value ?? 0)) : grossRevenue
      const soldCount       = agg.ticketCount

      return {
        raffle_id:       raffleId,
        raffle_name:     raffle?.name ?? 'Rifa',
        draw_date:       raffle?.draw_date ?? '',
        total_numbers:   raffle?.total_numbers ?? 0,
        ticket_price:    Number(raffle?.ticket_price ?? 0),
        prize_value:     raffle?.prize_value ? Number(raffle.prize_value) : null,
        status:          raffle?.status ?? 'active',
        sold_count:      soldCount,
        gross_revenue:   grossRevenue,
        prize_deduction: prizeDeduction,
        net_profit:      netProfit,
        is_profit:       netProfit >= 0,
      }
    })

    const grossRevenue   = byRaffle.reduce((s, r) => s + r.gross_revenue, 0)
    const prizeDeduction = byRaffle.reduce((s, r) => s + r.prize_deduction, 0)
    const soldTickets    = byRaffle.reduce((s, r) => s + r.sold_count, 0)

    return {
      gross_revenue:    grossRevenue,
      prize_deduction:  prizeDeduction,
      net_profit:       grossRevenue - prizeDeduction,
      confirmed_orders: orders.length,
      sold_tickets:     soldTickets,
      by_raffle:        byRaffle,
    }
  },

  // ── Atalhos de período ──────────────────────────────────────

  async getToday(tenantId?: string | null): Promise<PeriodFinancialSummary> {
    const now = new Date()
    return this.getPeriodFinancial(now, now, tenantId)
  },

  async getThisWeek(tenantId?: string | null): Promise<PeriodFinancialSummary> {
    const now   = new Date()
    const start = new Date(now)
    // domingo = 0, segunda = 1 … sábado = 6  → começa na segunda-feira
    const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1
    start.setDate(now.getDate() - dayOfWeek)
    return this.getPeriodFinancial(start, now, tenantId)
  },

  async getThisMonth(tenantId?: string | null): Promise<PeriodFinancialSummary> {
    const now   = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return this.getPeriodFinancial(start, now, tenantId)
  },
}

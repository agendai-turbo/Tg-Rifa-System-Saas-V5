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
      .select('id, name, draw_date, total_numbers, ticket_price, prize_value')
      .eq('id', raffleId)
      .single()

    if (raffleErr) throw raffleErr

    // Busca pedidos confirmados dessa rifa
    const { data: orders, error: ordersErr } = await supabase
      .from('orders')
      .select('id, total_amount')
      .eq('raffle_id', raffleId)
      .eq('status', 'confirmed')

    if (ordersErr) throw ordersErr

    // Conta tickets confirmados (números vendidos)
    const { count: soldCount, error: ticketsErr } = await supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('raffle_id', raffleId)
      .eq('status', 'confirmed')

    if (ticketsErr) throw ticketsErr

    const grossRevenue = (orders ?? []).reduce((sum, o) => sum + Number(o.total_amount), 0)
    const prizeDeduction = Number(raffle.prize_value ?? 0)
    const netProfit = grossRevenue - prizeDeduction

    return {
      raffle_id:       raffle.id,
      raffle_name:     raffle.name,
      draw_date:       raffle.draw_date,
      total_numbers:   raffle.total_numbers,
      ticket_price:    Number(raffle.ticket_price),
      prize_value:     raffle.prize_value ? Number(raffle.prize_value) : null,
      sold_count:      soldCount ?? 0,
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
    endDate: Date
  ): Promise<PeriodFinancialSummary> {
    const from = startOfDay(startDate)
    const to   = endOfDay(endDate)

    // Pedidos confirmados no período
    const { data: orders, error: ordersErr } = await supabase
      .from('orders')
      .select('id, raffle_id, total_amount, created_at')
      .eq('status', 'confirmed')
      .gte('created_at', from)
      .lte('created_at', to)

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
      .select('id, name, draw_date, total_numbers, ticket_price, prize_value')
      .in('id', raffleIds)

    if (rafflesErr) throw rafflesErr

    const raffleMap = new Map(
      (raffles ?? []).map((r) => [r.id, r])
    )

    // Conta tickets confirmados no período por rifa
    // Fazemos uma query por raffle_id para garantir precisão
    const ticketCounts = new Map<string, number>()
    for (const raffleId of raffleIds) {
      const { count, error: tcErr } = await supabase
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('raffle_id', raffleId)
        .eq('status', 'confirmed')

      if (tcErr) throw tcErr
      ticketCounts.set(raffleId, count ?? 0)
    }

    // Agrega por rifa
    const byRaffleMap = new Map<string, { revenue: number; count: number }>()
    for (const order of orders) {
      const cur = byRaffleMap.get(order.raffle_id) ?? { revenue: 0, count: 0 }
      byRaffleMap.set(order.raffle_id, {
        revenue: cur.revenue + Number(order.total_amount),
        count:   cur.count + 1,
      })
    }

    const byRaffle: RaffleFinancialSummary[] = raffleIds.map((raffleId) => {
      const raffle  = raffleMap.get(raffleId)!
      const agg     = byRaffleMap.get(raffleId) ?? { revenue: 0, count: 0 }
      const grossRevenue    = agg.revenue
      const prizeDeduction  = Number(raffle.prize_value ?? 0)
      const netProfit       = grossRevenue - prizeDeduction
      const soldCount       = ticketCounts.get(raffleId) ?? 0

      return {
        raffle_id:       raffleId,
        raffle_name:     raffle.name,
        draw_date:       raffle.draw_date,
        total_numbers:   raffle.total_numbers,
        ticket_price:    Number(raffle.ticket_price),
        prize_value:     raffle.prize_value ? Number(raffle.prize_value) : null,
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

  async getToday(): Promise<PeriodFinancialSummary> {
    const now = new Date()
    return this.getPeriodFinancial(now, now)
  },

  async getThisWeek(): Promise<PeriodFinancialSummary> {
    const now   = new Date()
    const start = new Date(now)
    // domingo = 0, segunda = 1 … sábado = 6  → começa na segunda-feira
    const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1
    start.setDate(now.getDate() - dayOfWeek)
    return this.getPeriodFinancial(start, now)
  },

  async getThisMonth(): Promise<PeriodFinancialSummary> {
    const now   = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return this.getPeriodFinancial(start, now)
  },
}

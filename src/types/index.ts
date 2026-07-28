export type TicketStatus   = 'available' | 'pending' | 'confirmed'
export type OrderStatus    = 'pending' | 'confirmed' | 'canceled'
export type RaffleStatus   = 'active' | 'closed'
export type PaymentMethod  = 'pix' | 'dinheiro' | 'a_prazo'
/** Fração da cota comprada: 50 = meia cota, 100 = cota inteira */
export type TicketQuota   = 50 | 100
/**
 * Tipo de sorteio:
 *   'fixed_date' → operador define uma data manualmente
 *   'sold_out'   → sorteio ocorre quando 100% dos bilhetes forem vendidos
 */
export type DrawType = 'fixed_date' | 'sold_out'

/**
 * Tipo de ação registrada no log de operações
 */
export type LogActionType =
  | 'created'
  | 'updated'
  | 'closed'
  | 'reopened'
  | 'deleted'
  | 'restored'
  | 'purged'
  | 'ticket_canceled'

export interface Raffle {
  id: string
  slug: string | null        // ← URL amigável: DD-MM-AAAA-nome-da-acao
  name: string
  prize: string
  prize_value: number | null // ← valor monetário do prêmio (custo) para cálculo financeiro
  ticket_price: number
  total_numbers: number
  draw_date: string
  /** Tipo de sorteio: data fixa ou automático ao vender tudo */
  draw_type: DrawType
  image_url: string | null   // ← foto opcional da rifa
  status: RaffleStatus       // ← 'active' | 'closed'
  closed_at: string | null   // ← data/hora do encerramento manual
  /** Soft-delete: data/hora que a rifa foi movida para a lixeira */
  deleted_at: string | null
  created_at: string
  /** ID do tenant dono desta rifa — isolamento multi-tenant */
  tenant_id: string | null
}

// ── Financeiro ────────────────────────────────────────────────

export interface RaffleFinancialSummary {
  raffle_id: string
  raffle_name: string
  draw_date: string
  total_numbers: number
  ticket_price: number
  prize_value: number | null
  /** Status da ação: 'active' | 'closed' */
  status: RaffleStatus
  /** Números vendidos (tickets confirmados) */
  sold_count: number
  /** Total arrecadado (apenas pedidos confirmados) */
  gross_revenue: number
  /** Valor do prêmio deduzido (0 se não informado ou se a ação estiver ativa) */
  prize_deduction: number
  /** Lucro líquido = gross_revenue - prize_deduction (nas ações ativas, equivale a gross_revenue) */
  net_profit: number
  /** true = lucro ou entradas em andamento, false = prejuízo */
  is_profit: boolean
}

export interface PeriodFinancialSummary {
  /** Total arrecadado no período (apenas pedidos confirmados) */
  gross_revenue: number
  /** Custo total dos prêmios no período */
  prize_deduction: number
  /** Lucro líquido do período */
  net_profit: number
  /** Quantidade de pedidos confirmados */
  confirmed_orders: number
  /** Quantidade de números vendidos confirmados */
  sold_tickets: number
  /** Detalhamento por rifa */
  by_raffle: RaffleFinancialSummary[]
}

export interface Ticket {
  id: string
  raffle_id: string
  number: number
  status: TicketStatus
  order_id: string | null
  /** Cota comprada: 50 = meia cota | 100 = cota inteira (default: 100) */
  quota: TicketQuota
  /** Valor customizado pago pelo cliente (em reais) — se definido, ignora quota */
  custom_amount?: number | null
  /** Porcentagem do prêmio que o cliente concorre (calculado automaticamente) */
  custom_percentage?: number | null
}

// ── Afiliados & Links de Indicação ────────────────────────────
export type CommissionType = 'per_ticket' | 'percentage'

export interface Affiliate {
  id: string
  tenant_id: string
  name: string
  whatsapp: string
  slug: string
  commission_type: CommissionType
  commission_value: number
  created_at: string
  updated_at: string
  // Portal de acesso do afiliado
  portal_enabled?: boolean
  portal_email?: string | null
  portal_password_hash?: string | null
  // Métricas calculadas para exibição no painel
  sales_count?: number             // total de bilhetes vendidos em pedidos confirmados
  total_commission?: number        // total de comissão acumulada a pagar
  confirmed_orders_count?: number // quantidade de pedidos confirmados
}

export interface CreateAffiliatePayload {
  tenant_id?: string | null
  name: string
  whatsapp: string
  slug: string
  commission_type?: CommissionType
  commission_value?: number
  portal_enabled?: boolean
  portal_email?: string | null
  portal_password_hash?: string | null
}

export interface UpdateAffiliatePayload {
  name?: string
  whatsapp?: string
  slug?: string
  commission_type?: CommissionType
  commission_value?: number
  portal_enabled?: boolean
  portal_email?: string | null
  portal_password_hash?: string | null
}

export interface Order {
  id: string
  tenant_id?: string | null
  customer_name: string
  customer_whatsapp: string
  raffle_id: string
  total_amount: number
  status: OrderStatus
  /** true = venda fiada — número confirmado mas pagamento pendente */
  payment_pending: boolean
  /** Método de pagamento selecionado ao confirmar o pedido */
  payment_method: PaymentMethod | null
  affiliate_id?: string | null
  affiliate_slug?: string | null
  created_at: string
  tickets?: Ticket[]
}

export interface CreateOrderPayload {
  tenant_id?: string | null
  customer_name: string
  customer_whatsapp: string
  raffle_id: string
  ticket_numbers: number[]
  total_amount: number
  affiliate_id?: string | null
  affiliate_slug?: string | null
  /** Mapa de número → cota escolhida. Se ausente, assume 100 para todos. */
  quota_map?: Record<number, TicketQuota>
  /** Mapa de número → valor customizado (em reais) */
  custom_amount_map?: Record<number, number>
  /** Mapa de número → porcentagem do prêmio */
  custom_percentage_map?: Record<number, number>
}

// ── CRM ──────────────────────────────────────────────────────
export interface Customer {
  id: string
  name: string
  whatsapp: string
  notes: string | null       // ← observações do operador
  created_at: string
  updated_at: string
  tenant_id?: string | null
  // joined fields
  orders?: CustomerOrder[]
  origin_affiliate_name?: string | null // Nome do afiliado que indicou este cliente
}

export interface CustomerOrder {
  id: string
  raffle_id: string
  raffle_name?: string
  total_amount: number
  status: OrderStatus
  /** true = venda fiada com pagamento ainda em aberto */
  payment_pending?: boolean
  /** Método de pagamento registrado na confirmação */
  payment_method?: PaymentMethod | null
  affiliate_slug?: string | null
  affiliate_name?: string | null
  created_at: string
  ticket_numbers: number[]
}

export interface CreateCustomerPayload {
  name: string
  whatsapp: string
  notes?: string
  tenant_id?: string | null
}

export interface UpdateCustomerPayload {
  name?: string
  whatsapp?: string
  notes?: string
}

// ── Sorteio ───────────────────────────────────────────────────
export interface DrawNumber {
  id: string
  raffle_id: string
  number: number
  drawn_at: string
}

export interface DrawResult {
  draw: DrawNumber
  winner: {
    customer_name: string
    customer_whatsapp: string
    order_id: string
    ticket_numbers: number[]
  } | null
}

// ── Logs de Operação ──────────────────────────────────────────
export interface OperationLog {
  id: string
  raffle_id: string | null
  raffle_name: string
  action_type: LogActionType
  description: string
  old_value: string | null
  new_value: string | null
  created_at: string
}

// ── SuperAdmin SaaS & Planos ──────────────────────────────────
export type SaaSPlanStatus = 'active' | 'inactive'
export type SaaSTenantStatus = 'active' | 'suspended' | 'deleted'
export type SaaSFinancialPeriod = 'day' | 'week' | 'month' | 'custom'

export interface SaaSPlan {
  id: string
  name: string
  price: number
  duration_days: number
  description: string | null
  status: SaaSPlanStatus
  created_at: string
  updated_at?: string
}

export interface CreateSaaSPlanPayload {
  name: string
  price: number
  duration_days: number
  description?: string
  status?: SaaSPlanStatus
}

export interface SaaSTenant {
  id: string
  user_id: string
  slug: string
  company_name: string
  owner_email: string
  owner_phone: string | null
  plan_id: string | null
  plan?: SaaSPlan | null
  plan_started_at: string | null
  plan_expires_at: string | null
  status: SaaSTenantStatus
  created_at: string
}

export interface CreateSaaSTenantPayload {
  company_name: string
  slug: string
  owner_email: string
  owner_phone?: string
  password?: string
  plan_id?: string
}

export interface SaaSFinancialEntry {
  id: string
  tenant_id: string | null
  tenant_name: string
  plan_id: string | null
  plan_name: string
  amount: number
  activated_at: string
  period_start: string
  period_end: string | null
  status: 'confirmed' | 'pending' | 'canceled'
  notes: string | null
  created_at: string
}

export interface SaaSFinancialMetrics {
  totalRevenue: number
  monthRevenue: number
  weekRevenue: number
  todayRevenue: number
  activeCount: number
  averageTicket: number
}


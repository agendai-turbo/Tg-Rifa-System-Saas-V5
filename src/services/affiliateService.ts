import { supabase } from '@/lib/supabase'
import type { Affiliate, CreateAffiliatePayload, UpdateAffiliatePayload } from '@/types'

export interface AffiliateLead {
  customer_name: string
  customer_whatsapp: string
  total_tickets: number
  total_spent: number
  confirmed_orders_count: number
  first_order_at: string
  last_order_at: string
}

/** Venda individual para exibição no dashboard do portal do afiliado */
export interface AffiliateSaleRow {
  id: string
  customer_name: string
  raffle_title: string
  total_amount: number
  tickets_count: number
  status: string
  created_at: string
}

/** Estatísticas de vendas agrupadas por período */
export interface AffiliateSalesStats {
  today:       { orders: number; tickets: number; revenue: number }
  this_week:   { orders: number; tickets: number; revenue: number }
  this_month:  { orders: number; tickets: number; revenue: number }
  all_time:    { orders: number; tickets: number; revenue: number }
}

/** Utilitário: hashing SHA-256 via WebCrypto API (disponível em todos os navegadores modernos) */
export async function sha256Hex(text: string): Promise<string> {
  const encoder  = new TextEncoder()
  const data     = encoder.encode(text)
  const hashBuf  = await crypto.subtle.digest('SHA-256', data)
  const hashArr  = Array.from(new Uint8Array(hashBuf))
  return hashArr.map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const affiliateService = {
  /**
   * Lista todos os afiliados do tenant com métricas calculadas em tempo real
   * (Apenas pedidos confirmados contam para vendas e comissão).
   */
  async getAll(tenantId?: string | null): Promise<Affiliate[]> {
    let affQuery = supabase
      .from('affiliates')
      .select('*')
      .order('created_at', { ascending: false })

    if (tenantId) {
      affQuery = affQuery.eq('tenant_id', tenantId)
    }

    const { data: affiliates, error: affErr } = await affQuery
    if (affErr) throw affErr
    if (!affiliates || affiliates.length === 0) return []

    // Busca pedidos confirmados para calcular métricas dos afiliados
    let ordQuery = supabase
      .from('orders')
      .select(`
        id,
        affiliate_id,
        affiliate_slug,
        total_amount,
        status,
        tickets(id)
      `)
      .eq('status', 'confirmed')

    if (tenantId) {
      ordQuery = ordQuery.eq('tenant_id', tenantId)
    }

    const { data: confirmedOrders, error: ordErr } = await ordQuery
    if (ordErr) {
      console.warn('[affiliateService] Não foi possível carregar métricas dos pedidos:', ordErr)
    }

    const ordersList = confirmedOrders ?? []

    // Mapeia estatísticas por affiliate_id e affiliate_slug
    const statsByAffiliate = new Map<string, { tickets: number; ordersCount: number; grossRevenue: number }>()

    for (const ord of ordersList) {
      const key = ord.affiliate_id || ord.affiliate_slug
      if (!key) continue

      const ticketsCount = (ord.tickets ?? []).length
      const current = statsByAffiliate.get(key) ?? { tickets: 0, ordersCount: 0, grossRevenue: 0 }
      
      statsByAffiliate.set(key, {
        tickets: current.tickets + ticketsCount,
        ordersCount: current.ordersCount + 1,
        grossRevenue: current.grossRevenue + Number(ord.total_amount || 0),
      })
    }

    return affiliates.map((aff) => {
      const stat = statsByAffiliate.get(aff.id) || statsByAffiliate.get(aff.slug) || { tickets: 0, ordersCount: 0, grossRevenue: 0 }
      const commVal = Number(aff.commission_value || 0)
      
      let totalComm = 0
      if (aff.commission_type === 'percentage') {
        totalComm = (stat.grossRevenue * commVal) / 100
      } else {
        totalComm = stat.tickets * commVal
      }

      return {
        ...aff,
        commission_value: commVal,
        sales_count: stat.tickets,
        confirmed_orders_count: stat.ordersCount,
        total_commission: totalComm,
      }
    })
  },

  /**
   * Busca um afiliado específico pelo seu slug (público ou admin)
   */
  async getBySlug(slug: string, tenantId?: string | null): Promise<Affiliate | null> {
    const cleanSlug = slug.trim().toLowerCase()
    let query = supabase
      .from('affiliates')
      .select('*')
      .eq('slug', cleanSlug)

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data, error } = await query.maybeSingle()
    if (error) {
      console.error('[affiliateService] Erro ao buscar afiliado por slug:', error)
      return null
    }
    return data
  },

  /**
   * Cadastra um novo afiliado no banco de dados
   */
  async create(payload: CreateAffiliatePayload): Promise<Affiliate> {
    const cleanSlug = payload.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
    
    // Verifica se já existe o slug para o mesmo tenant
    let checkQuery = supabase
      .from('affiliates')
      .select('id')
      .eq('slug', cleanSlug)

    if (payload.tenant_id) {
      checkQuery = checkQuery.eq('tenant_id', payload.tenant_id)
    }

    const { data: existing } = await checkQuery.maybeSingle()
    if (existing) {
      throw new Error(`Já existe um afiliado cadastrado com o slug "${cleanSlug}". Escolha outro slug.`)
    }

    const insertData: Record<string, unknown> = {
      name: payload.name.trim(),
      whatsapp: payload.whatsapp.replace(/\D/g, ''),
      slug: cleanSlug,
      commission_type: payload.commission_type || 'per_ticket',
      commission_value: payload.commission_value || 0,
      portal_enabled: payload.portal_enabled ?? false,
      portal_email: payload.portal_email ? payload.portal_email.trim().toLowerCase() : null,
      portal_password_hash: payload.portal_password_hash || null,
    }

    if (payload.tenant_id) {
      insertData.tenant_id = payload.tenant_id
    }

    const { data, error } = await supabase
      .from('affiliates')
      .insert(insertData)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Atualiza dados do afiliado
   */
  async update(id: string, payload: UpdateAffiliatePayload): Promise<Affiliate> {
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    }

    if (payload.name !== undefined) updates.name = payload.name.trim()
    if (payload.whatsapp !== undefined) updates.whatsapp = payload.whatsapp.replace(/\D/g, '')
    if (payload.commission_type !== undefined) updates.commission_type = payload.commission_type
    if (payload.commission_value !== undefined) updates.commission_value = payload.commission_value
    if (payload.slug !== undefined) {
      updates.slug = payload.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
    }

    if (payload.portal_enabled !== undefined) updates.portal_enabled = payload.portal_enabled
    if (payload.portal_email !== undefined) {
      updates.portal_email = payload.portal_email ? payload.portal_email.trim().toLowerCase() : null
    }
    if (payload.portal_password_hash !== undefined) {
      updates.portal_password_hash = payload.portal_password_hash || null
    }

    const { data, error } = await supabase
      .from('affiliates')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Remove um afiliado (os pedidos permanecem intactos)
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('affiliates')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  /**
   * Retorna os Leads/Clientes trazidos por um afiliado específico
   */
  async getAffiliateLeads(affiliateId: string, affiliateSlug?: string, tenantId?: string | null): Promise<AffiliateLead[]> {
    let query = supabase
      .from('orders')
      .select(`
        customer_name,
        customer_whatsapp,
        total_amount,
        status,
        created_at,
        tickets(id)
      `)
      .eq('status', 'confirmed')

    if (affiliateId) {
      query = query.or(`affiliate_id.eq.${affiliateId},affiliate_slug.eq.${affiliateSlug || '___none___'}`)
    } else if (affiliateSlug) {
      query = query.eq('affiliate_slug', affiliateSlug)
    }

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data: orders, error } = await query
    if (error) throw error
    if (!orders || orders.length === 0) return []

    const leadsMap = new Map<string, AffiliateLead>()

    for (const ord of orders) {
      const wpp = (ord.customer_whatsapp || '').replace(/\D/g, '')
      if (!wpp) continue

      const ticketsCount = (ord.tickets ?? []).length
      const amount = Number(ord.total_amount || 0)

      if (!leadsMap.has(wpp)) {
        leadsMap.set(wpp, {
          customer_name: ord.customer_name || 'Cliente',
          customer_whatsapp: wpp,
          total_tickets: ticketsCount,
          total_spent: amount,
          confirmed_orders_count: 1,
          first_order_at: ord.created_at,
          last_order_at: ord.created_at,
        })
      } else {
        const lead = leadsMap.get(wpp)!
        lead.total_tickets += ticketsCount
        lead.total_spent += amount
        lead.confirmed_orders_count += 1
        if (new Date(ord.created_at) < new Date(lead.first_order_at)) {
          lead.first_order_at = ord.created_at
        }
        if (new Date(ord.created_at) > new Date(lead.last_order_at)) {
          lead.last_order_at = ord.created_at
        }
      }
    }

    return Array.from(leadsMap.values()).sort((a, b) => b.total_spent - a.total_spent)
  },

  // ─────────────────────────────────────────────────────────────
  // PORTAL DO AFILIADO
  // ─────────────────────────────────────────────────────────────

  /**
   * Autentica o afiliado pelo email + hash da senha (SHA-256).
   * Retorna o Affiliate com todos os campos, incluindo tenant_id.
   */
  async loginPortal(email: string, passwordHash: string): Promise<Affiliate | null> {
    const { data, error } = await supabase
      .from('affiliates')
      .select('*')
      .eq('portal_email', email.trim().toLowerCase())
      .eq('portal_password_hash', passwordHash)
      .eq('portal_enabled', true)
      .maybeSingle()

    if (error) {
      console.error('[affiliateService] loginPortal error:', error)
      return null
    }
    return data
  },

  /**
   * Retorna a lista de vendas (pedidos) do afiliado para o dashboard.
   * Inclui nome da rifa, status e quantidade de bilhetes.
   */
  async getSalesByAffiliate(
    affiliateId: string,
    affiliateSlug: string,
    tenantId: string,
  ): Promise<AffiliateSaleRow[]> {
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        id,
        customer_name,
        total_amount,
        status,
        created_at,
        tickets(id),
        raffles(title)
      `)
      .eq('tenant_id', tenantId)
      .or(`affiliate_id.eq.${affiliateId},affiliate_slug.eq.${affiliateSlug}`)
      .order('created_at', { ascending: false })
      .limit(200)

    if (error) throw error
    if (!orders) return []

    return orders.map((ord) => ({
      id:            ord.id,
      customer_name: ord.customer_name || 'Cliente',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raffle_title:  (ord.raffles as any)?.title || '—',
      total_amount:  Number(ord.total_amount || 0),
      tickets_count: (ord.tickets ?? []).length,
      status:        ord.status,
      created_at:    ord.created_at,
    }))
  },

  /**
   * Calcula as estatísticas de vendas do afiliado agrupadas por período.
   * Considera apenas pedidos confirmados.
   */
  async getSalesStats(
    affiliateId: string,
    affiliateSlug: string,
    tenantId: string,
  ): Promise<AffiliateSalesStats> {
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        total_amount,
        status,
        created_at,
        tickets(id)
      `)
      .eq('tenant_id', tenantId)
      .eq('status', 'confirmed')
      .or(`affiliate_id.eq.${affiliateId},affiliate_slug.eq.${affiliateSlug}`)

    if (error) throw error

    const now      = new Date()
    const todayStr = now.toISOString().split('T')[0]

    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const empty = () => ({ orders: 0, tickets: 0, revenue: 0 })
    const stats: AffiliateSalesStats = {
      today:      empty(),
      this_week:  empty(),
      this_month: empty(),
      all_time:   empty(),
    }

    for (const ord of orders ?? []) {
      const ordDate   = new Date(ord.created_at)
      const ordAmount = Number(ord.total_amount || 0)
      const ordTix    = (ord.tickets ?? []).length

      const acc = (bucket: { orders: number; tickets: number; revenue: number }) => {
        bucket.orders  += 1
        bucket.tickets += ordTix
        bucket.revenue += ordAmount
      }

      acc(stats.all_time)

      if (ord.created_at.startsWith(todayStr)) {
        acc(stats.today)
      }
      if (ordDate >= startOfWeek) {
        acc(stats.this_week)
      }
      if (ordDate >= startOfMonth) {
        acc(stats.this_month)
      }
    }

    return stats
  },

  /**
   * Atualiza as credenciais de acesso ao portal do afiliado.
   * Chamado pelo admin ao cadastrar/editar um afiliado com portal habilitado.
   */
  async updatePortalAccess(
    id: string,
    payload: {
      portal_enabled: boolean
      portal_email: string | null
      portal_password_hash: string | null
    },
  ): Promise<void> {
    const updates: Record<string, unknown> = {
      portal_enabled:       payload.portal_enabled,
      portal_email:         payload.portal_enabled ? (payload.portal_email?.trim().toLowerCase() || null) : null,
      portal_password_hash: payload.portal_enabled ? (payload.portal_password_hash || null) : null,
      updated_at:           new Date().toISOString(),
    }

    const { error } = await supabase
      .from('affiliates')
      .update(updates)
      .eq('id', id)

    if (error) throw error
  },
}

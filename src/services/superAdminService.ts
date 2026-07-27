import { supabase } from '@/lib/supabase'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import {
  SaaSPlan,
  CreateSaaSPlanPayload,
  SaaSTenant,
  CreateSaaSTenantPayload,
  SaaSFinancialEntry,
  SaaSFinancialMetrics,
  SaaSFinancialPeriod
} from '@/types'
import { analyticsService, PageViewMetrics } from '@/services/analyticsService'

// Mock de fallback local caso a tabela esteja inicializando ou em ambiente local sem tabela criada
const LOCAL_STORAGE_PLANS_KEY = 'saas_superadmin_plans_v1'
const LOCAL_STORAGE_FINANCIAL_KEY = 'saas_superadmin_financial_v1'
const LOCAL_STORAGE_TENANTS_KEY = 'saas_superadmin_tenants_v1'

const INITIAL_DEFAULT_PLANS: SaaSPlan[] = [
  {
    id: 'plan-freetest',
    name: 'FreeTest - 15 Dias Free',
    price: 0,
    duration_days: 15,
    description: '15 dias de teste grátis sem compromisso',
    status: 'active',
    created_at: new Date().toISOString()
  },
  {
    id: 'plan-starter',
    name: 'Starter Mensal',
    price: 97.00,
    duration_days: 30,
    description: 'Ideal para quem está começando até 5 rifas ativas',
    status: 'active',
    created_at: new Date().toISOString()
  },
  {
    id: 'plan-pro',
    name: 'Pro Mensal',
    price: 197.00,
    duration_days: 30,
    description: 'Acesso completo com rifas ilimitadas e suporte VIP',
    status: 'active',
    created_at: new Date().toISOString()
  },
  {
    id: 'plan-anual',
    name: 'Anual VIP',
    price: 1490.00,
    duration_days: 365,
    description: 'Plano anual com 35% de desconto acumulado',
    status: 'active',
    created_at: new Date().toISOString()
  }
]

const INITIAL_DEFAULT_TENANTS: SaaSTenant[] = [
  {
    id: 'da18ba2a-0ef4-4efa-bb0c-168f8beda28c',
    user_id: 'da18ba2a-0ef4-4efa-bb0c-168f8beda28c',
    slug: 'tg-rifa',
    company_name: 'TG Rifa Sistem',
    owner_email: 'mcellobr.adm@gmail.com',
    owner_phone: '11988887777',
    plan_id: 'plan-pro',
    plan: INITIAL_DEFAULT_PLANS[2],
    plan_started_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    plan_expires_at: new Date(Date.now() + 20 * 86400000).toISOString(),
    status: 'active',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString()
  },
  {
    id: '2aac0967-6181-45b9-acdd-9bbce9053150',
    user_id: '2aac0967-6181-45b9-acdd-9bbce9053150',
    slug: 'tg-rifa-sistem',
    company_name: 'TG Rifa Sistem',
    owner_email: 'mcellobr.ia@gmail.com',
    owner_phone: '11988887777',
    plan_id: 'plan-pro',
    plan: INITIAL_DEFAULT_PLANS[2],
    plan_started_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    plan_expires_at: new Date(Date.now() + 20 * 86400000).toISOString(),
    status: 'active',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString()
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    user_id: '22222222-2222-4222-8222-222222222222',
    slug: 'rifa-premiada-sp',
    company_name: 'Rifa Premiada SP',
    owner_email: 'contato@rifapremiadasp.com',
    owner_phone: '11988887777',
    plan_id: 'plan-pro',
    plan: INITIAL_DEFAULT_PLANS[2],
    plan_started_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    plan_expires_at: new Date(Date.now() + 20 * 86400000).toISOString(),
    status: 'active',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString()
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    user_id: '33333333-3333-4333-8333-333333333333',
    slug: 'sorte-top',
    company_name: 'Sorte Top Brasil',
    owner_email: 'admin@sortetop.com',
    owner_phone: '21977776666',
    plan_id: 'plan-freetest',
    plan: INITIAL_DEFAULT_PLANS[0],
    plan_started_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    plan_expires_at: new Date(Date.now() + 10 * 86400000).toISOString(),
    status: 'active',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  }
]

const INITIAL_DEFAULT_FINANCIAL: SaaSFinancialEntry[] = [
  {
    id: 'fin-1',
    tenant_id: 'tenant-1',
    tenant_name: 'Rifa Premiada SP',
    plan_id: 'plan-pro',
    plan_name: 'Pro Mensal',
    amount: 197.00,
    activated_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    period_start: new Date(Date.now() - 10 * 86400000).toISOString(),
    period_end: new Date(Date.now() + 20 * 86400000).toISOString(),
    status: 'confirmed',
    notes: 'Ativação do Plano Pro Mensal',
    created_at: new Date(Date.now() - 10 * 86400000).toISOString()
  },
  {
    id: 'fin-2',
    tenant_id: 'tenant-2',
    tenant_name: 'Sorte Top Brasil',
    plan_id: 'plan-freetest',
    plan_name: 'FreeTest - 15 Dias Free',
    amount: 0.00,
    activated_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    period_start: new Date(Date.now() - 5 * 86400000).toISOString(),
    period_end: new Date(Date.now() + 10 * 86400000).toISOString(),
    status: 'confirmed',
    notes: 'Ativação do Plano Teste Grátis 15 Dias',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  }
]

function getStored<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultVal))
      return defaultVal
    }
    return JSON.parse(raw)
  } catch {
    return defaultVal
  }
}

function setStored<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch (e) {
    console.error('Erro ao salvar no localStorage:', e)
  }
}

export const superAdminService = {
  // ── 1. GESTÃO DE PLANOS ─────────────────────────────────────────

  async getPlans(): Promise<SaaSPlan[]> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .order('price', { ascending: true })

      if (!error && data && data.length > 0) {
        return data as SaaSPlan[]
      }
    } catch (e) {
      console.warn('Tabela plans não encontrada ou erro no Supabase, usando dados locais:', e)
    }

    return getStored<SaaSPlan[]>(LOCAL_STORAGE_PLANS_KEY, INITIAL_DEFAULT_PLANS)
  },

  async createPlan(payload: CreateSaaSPlanPayload): Promise<SaaSPlan> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .insert({
          name: payload.name,
          price: payload.price,
          duration_days: payload.duration_days,
          description: payload.description || null,
          status: payload.status || 'active'
        })
        .select('*')
        .single()

      if (!error && data) {
        return data as SaaSPlan
      }
    } catch (e) {
      console.warn('Erro ao inserir no Supabase, salvando localmente:', e)
    }

    const currentPlans = getStored<SaaSPlan[]>(LOCAL_STORAGE_PLANS_KEY, INITIAL_DEFAULT_PLANS)
    const newPlan: SaaSPlan = {
      id: 'plan-' + Date.now(),
      name: payload.name,
      price: payload.price,
      duration_days: payload.duration_days,
      description: payload.description || null,
      status: payload.status || 'active',
      created_at: new Date().toISOString()
    }
    const updated = [newPlan, ...currentPlans]
    setStored(LOCAL_STORAGE_PLANS_KEY, updated)
    return newPlan
  },

  async updatePlan(id: string, payload: Partial<CreateSaaSPlanPayload>): Promise<SaaSPlan> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .update({
          ...payload,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select('*')
        .single()

      if (!error && data) {
        return data as SaaSPlan
      }
    } catch (e) {
      console.warn('Erro ao atualizar no Supabase, atualizando localmente:', e)
    }

    const currentPlans = getStored<SaaSPlan[]>(LOCAL_STORAGE_PLANS_KEY, INITIAL_DEFAULT_PLANS)
    let updatedPlan: SaaSPlan | null = null
    const updated = currentPlans.map(p => {
      if (p.id === id) {
        updatedPlan = { ...p, ...payload, updated_at: new Date().toISOString() }
        return updatedPlan
      }
      return p
    })
    setStored(LOCAL_STORAGE_PLANS_KEY, updated)
    return updatedPlan || (currentPlans[0] as SaaSPlan)
  },

  async deletePlan(id: string): Promise<void> {
    try {
      await supabase.from('plans').delete().eq('id', id)
    } catch (e) {
      console.warn('Erro ao excluir no Supabase:', e)
    }

    const currentPlans = getStored<SaaSPlan[]>(LOCAL_STORAGE_PLANS_KEY, INITIAL_DEFAULT_PLANS)
    const updated = currentPlans.filter(p => p.id !== id)
    setStored(LOCAL_STORAGE_PLANS_KEY, updated)
  },

  // ── 2. GESTÃO DE TENANTS / CLIENTES E ATRIBUIÇÃO DE PLANO ────────

  async getTenants(): Promise<SaaSTenant[]> {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data && data.length > 0) {
        return data as SaaSTenant[]
      }
    } catch (e) {
      console.warn('Tabela tenants não encontrada ou sem conexão Supabase, usando dados locais:', e)
    }

    const plans = await this.getPlans()
    const storedTenants = getStored<SaaSTenant[]>(LOCAL_STORAGE_TENANTS_KEY, INITIAL_DEFAULT_TENANTS)
    // Sincronizar com os planos mais recentes
    return storedTenants.map(t => {
      const p = plans.find(plan => plan.id === t.plan_id) || t.plan
      return { ...t, plan: p }
    })
  },

  async createTenant(payload: CreateSaaSTenantPayload): Promise<SaaSTenant> {
    const now = new Date().toISOString()
    let userId = `user-${Date.now()}`

    // 1. Criar usuário no Supabase Auth usando a Service Role Key (admin)
    try {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: payload.owner_email,
        password: payload.password || 'senha123',
        email_confirm: true,
        user_metadata: { role: 'admin', company_name: payload.company_name, slug: payload.slug }
      })

      if (!authError && authData.user) {
        userId = authData.user.id
      } else {
        console.warn('Criando tenant no banco diretamente/fallback local:', authError?.message)
      }
    } catch (e) {
      console.warn('Erro ao invocar supabaseAdmin.auth.admin.createUser:', e)
    }

    const cleanSlug = payload.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-')

    const newTenantRecord: Partial<SaaSTenant> = {
      id: userId,
      user_id: userId,
      slug: cleanSlug,
      company_name: payload.company_name,
      owner_email: payload.owner_email,
      owner_phone: payload.owner_phone || null,
      status: 'active',
      plan_id: payload.plan_id || null
    }

    let createdTenant: SaaSTenant | null = null

    // 2. Inserir na tabela tenants do Supabase
    try {
      const { data, error } = await supabase
        .from('tenants')
        .insert([newTenantRecord])
        .select('*')
        .single()

      if (!error && data) {
        createdTenant = data as SaaSTenant
      }
    } catch (e) {
      console.warn('Erro ao inserir tenant no Supabase:', e)
    }

    // Fallback se não retornou do Supabase: DEVE SER UM UUID VÁLIDO
    if (!createdTenant) {
      createdTenant = {
        id: crypto.randomUUID ? crypto.randomUUID() : '00000000-0000-4000-8000-' + String(Date.now()).padStart(12, '0').slice(-12),
        user_id: userId,
        slug: cleanSlug,
        company_name: payload.company_name,
        owner_email: payload.owner_email,
        owner_phone: payload.owner_phone || null,
        plan_id: payload.plan_id || null,
        plan_started_at: null,
        plan_expires_at: null,
        status: 'active',
        created_at: now
      }
    }

    // 3. Atualizar local storage
    const currentTenants = getStored<SaaSTenant[]>(LOCAL_STORAGE_TENANTS_KEY, INITIAL_DEFAULT_TENANTS)
    const updatedTenants = [createdTenant, ...currentTenants]
    setStored(LOCAL_STORAGE_TENANTS_KEY, updatedTenants)

    // 4. Se houver plano selecionado, faz a atribuição de plano e lança entrada financeira
    if (payload.plan_id) {
      try {
        await this.assignPlanToTenant(createdTenant.id, payload.plan_id)
      } catch (e) {
        console.warn('Erro ao vincular plano inicial ao criar tenant:', e)
      }
    }

    return createdTenant
  },

  /**
   * Exclui permanentemente um tenant (cliente) do sistema e apaga seus dados vinculados.
   */
  async deleteTenant(tenantId: string): Promise<void> {
    try {
      // 1. Deletar dados associados nas tabelas filhas
      await supabase.from('tickets').delete().eq('tenant_id', tenantId)
      await supabase.from('orders').delete().eq('tenant_id', tenantId)
      await supabase.from('raffles').delete().eq('tenant_id', tenantId)
      await supabase.from('settings').delete().eq('tenant_id', tenantId)

      // 2. Deletar da tabela tenants
      const { error } = await supabase.from('tenants').delete().eq('id', tenantId)
      if (error) console.warn('Erro ao deletar tenant no Supabase:', error.message)
    } catch (e) {
      console.warn('Exceção ao deletar tenant no Supabase:', e)
    }

    // 3. Atualizar local storage
    const currentTenants = getStored<SaaSTenant[]>(LOCAL_STORAGE_TENANTS_KEY, INITIAL_DEFAULT_TENANTS)
    const updatedTenants = currentTenants.filter(t => t.id !== tenantId)
    setStored(LOCAL_STORAGE_TENANTS_KEY, updatedTenants)
  },

  async assignPlanToTenant(tenantId: string, planId: string): Promise<{ tenant: SaaSTenant; entry: SaaSFinancialEntry }> {
    const plans = await this.getPlans()
    const targetPlan = plans.find(p => p.id === planId)
    if (!targetPlan) {
      throw new Error('Plano não encontrado.')
    }

    const now = new Date()
    const expiresAt = new Date(now.getTime() + targetPlan.duration_days * 86400000)

    let tenantName = 'Cliente SaaS'

    // Tentar atualizar no Supabase
    try {
      const { data: tenantData } = await supabase
        .from('tenants')
        .select('company_name')
        .eq('id', tenantId)
        .single()

      if (tenantData) {
        tenantName = tenantData.company_name
      }

      await supabase.from('tenants').update({
        plan_id: targetPlan.id,
        plan_started_at: now.toISOString(),
        plan_expires_at: expiresAt.toISOString(),
        status: 'active'
      }).eq('id', tenantId)
    } catch (e) {
      console.warn('Atualizando tenant via fallback local:', e)
    }

    // Atualizar no storage local
    const tenants = getStored<SaaSTenant[]>(LOCAL_STORAGE_TENANTS_KEY, INITIAL_DEFAULT_TENANTS)
    let updatedTenant: SaaSTenant | null = null

    const updatedTenants = tenants.map(t => {
      if (t.id === tenantId || t.user_id === tenantId) {
        tenantName = t.company_name
        updatedTenant = {
          ...t,
          plan_id: targetPlan.id,
          plan: targetPlan,
          plan_started_at: now.toISOString(),
          plan_expires_at: expiresAt.toISOString(),
          status: 'active'
        }
        return updatedTenant
      }
      return t
    })

    if (!updatedTenant && tenants.length > 0) {
      updatedTenant = {
        ...tenants[0],
        plan_id: targetPlan.id,
        plan: targetPlan,
        plan_started_at: now.toISOString(),
        plan_expires_at: expiresAt.toISOString()
      }
    }

    setStored(LOCAL_STORAGE_TENANTS_KEY, updatedTenants)

    // CRIAR REGISTRO FINANCEIRO DO SAAS
    const newEntry: SaaSFinancialEntry = {
      id: 'fin-' + Date.now(),
      tenant_id: tenantId,
      tenant_name: tenantName,
      plan_id: targetPlan.id,
      plan_name: targetPlan.name,
      amount: targetPlan.price,
      activated_at: now.toISOString(),
      period_start: now.toISOString(),
      period_end: expiresAt.toISOString(),
      status: 'confirmed',
      notes: `Atribuição manual do plano ${targetPlan.name} (${targetPlan.duration_days} dias)`,
      created_at: now.toISOString()
    }

    // Tentar persistir no DB
    try {
      await supabase.from('saas_financial_entries').insert({
        tenant_id: tenantId,
        tenant_name: tenantName,
        plan_id: targetPlan.id,
        plan_name: targetPlan.name,
        amount: targetPlan.price,
        activated_at: newEntry.activated_at,
        period_start: newEntry.period_start,
        period_end: newEntry.period_end,
        status: 'confirmed',
        notes: newEntry.notes
      })
    } catch (e) {
      console.warn('Persistindo lançamento financeiro localmente:', e)
    }

    const currentFinancial = getStored<SaaSFinancialEntry[]>(LOCAL_STORAGE_FINANCIAL_KEY, INITIAL_DEFAULT_FINANCIAL)
    setStored(LOCAL_STORAGE_FINANCIAL_KEY, [newEntry, ...currentFinancial])

    return {
      tenant: updatedTenant || (updatedTenants[0] as SaaSTenant),
      entry: newEntry
    }
  },

  // ── 3. FINANCEIRO DO SAAS E GRÁFICOS ────────────────────────────

  async getFinancialEntries(): Promise<SaaSFinancialEntry[]> {
    try {
      const { data, error } = await supabase
        .from('saas_financial_entries')
        .select('*')
        .order('activated_at', { ascending: false })

      if (!error && data && data.length > 0) {
        return data as SaaSFinancialEntry[]
      }
    } catch (e) {
      console.warn('Tabela saas_financial_entries não encontrada, usando local:', e)
    }

    return getStored<SaaSFinancialEntry[]>(LOCAL_STORAGE_FINANCIAL_KEY, INITIAL_DEFAULT_FINANCIAL)
  },

  async getFilteredFinancial(
    period: SaaSFinancialPeriod,
    customStartDate?: string,
    customEndDate?: string
  ): Promise<{ entries: SaaSFinancialEntry[]; chartData: { label: string; amount: number; count: number }[] }> {
    const allEntries = await this.getFinancialEntries()
    const now = new Date()

    let startDate: Date
    let endDate: Date = new Date()

    if (period === 'day') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0)
    } else if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 86400000)
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    } else if (period === 'custom' && customStartDate && customEndDate) {
      startDate = new Date(customStartDate)
      endDate = new Date(customEndDate + 'T23:59:59')
    } else {
      startDate = new Date(now.getTime() - 30 * 86400000)
    }

    const filtered = allEntries.filter(entry => {
      const entryDate = new Date(entry.activated_at)
      return entryDate >= startDate && entryDate <= endDate
    })

    // Agrupamento para gráfico dinâmico
    const groupedMap: Record<string, { amount: number; count: number }> = {}

    filtered.forEach(entry => {
      const d = new Date(entry.activated_at)
      let key: string

      if (period === 'day') {
        key = `${String(d.getHours()).padStart(2, '0')}:00`
      } else if (period === 'week' || period === 'month' || period === 'custom') {
        key = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
      } else {
        key = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
      }

      if (!groupedMap[key]) {
        groupedMap[key] = { amount: 0, count: 0 }
      }
      groupedMap[key].amount += Number(entry.amount || 0)
      groupedMap[key].count += 1
    })

    const chartData = Object.entries(groupedMap).map(([label, val]) => ({
      label,
      amount: val.amount,
      count: val.count
    }))

    return { entries: filtered, chartData }
  },

  async getFinancialMetrics(): Promise<SaaSFinancialMetrics> {
    const entries = await this.getFinancialEntries()
    const now = new Date()

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const weekStart = now.getTime() - 7 * 86400000
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()

    let totalRevenue = 0
    let todayRevenue = 0
    let weekRevenue = 0
    let monthRevenue = 0

    entries.forEach(e => {
      const amt = Number(e.amount || 0)
      const time = new Date(e.activated_at).getTime()

      totalRevenue += amt
      if (time >= todayStart) todayRevenue += amt
      if (time >= weekStart) weekRevenue += amt
      if (time >= monthStart) monthRevenue += amt
    })

    const tenants = await this.getTenants()
    const activeCount = tenants.filter(t => t.status === 'active').length
    const averageTicket = entries.length > 0 ? totalRevenue / entries.length : 0

    return {
      totalRevenue,
      todayRevenue,
      weekRevenue,
      monthRevenue,
      activeCount,
      averageTicket
    }
  },

  async getViewsMetrics(): Promise<PageViewMetrics> {
    return analyticsService.getViewsMetrics()
  },

  async getTenantByUserId(userId: string, email?: string): Promise<SaaSTenant | null> {
    try {
      if (userId) {
        const { data, error } = await supabase
          .from('tenants')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle()
        if (!error && data) return data as SaaSTenant
      }

      if (email) {
        const { data, error } = await supabase
          .from('tenants')
          .select('*')
          .eq('owner_email', email)
          .maybeSingle()
        if (!error && data) return data as SaaSTenant
      }
    } catch (e) {
      console.warn('Erro ao buscar tenant por user_id no Supabase:', e)
    }

    try {
      const allTenants = await this.getTenants()
      return allTenants.find(t => t.user_id === userId || (email && t.owner_email === email)) || null
    } catch {
      return null
    }
  },

  async getTenantBySlug(slug: string): Promise<SaaSTenant | null> {
    if (!slug) return null
    const cleanSlug = slug.toLowerCase().trim()
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('slug', cleanSlug)
        .maybeSingle()
      if (!error && data) return data as SaaSTenant
    } catch (e) {
      console.warn('Erro ao buscar tenant por slug no Supabase:', e)
    }

    const allTenants = await this.getTenants()
    return (
      allTenants.find(
        t =>
          t.slug.toLowerCase() === cleanSlug ||
          t.slug.toLowerCase().replace(/[^a-z0-9]/g, '-') === cleanSlug ||
          t.company_name.toLowerCase().replace(/[^a-z0-9]/g, '-') === cleanSlug
      ) || null
    )
  }
}


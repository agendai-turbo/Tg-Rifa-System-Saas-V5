import { supabase } from '@/lib/supabase'

export type PageViewType = 'home' | 'tenant_store' | 'raffle'

export interface TenantViewCount {
  tenant_id: string
  company_name?: string
  slug?: string
  count: number
}

export interface RaffleViewCount {
  raffle_id: string
  raffle_name?: string
  count: number
}

export interface PageViewMetrics {
  totalViews: number
  todayViews: number
  homeViews: number
  tenantViews: number
  raffleViews: number
  tenantBreakdown: TenantViewCount[]
  raffleBreakdown: RaffleViewCount[]
}

const LOCAL_STORAGE_VIEWS_KEY = 'saas_analytics_views_v1'

interface StoredView {
  id: string
  page_type: PageViewType
  tenant_id?: string | null
  raffle_id?: string | null
  slug?: string | null
  created_at: string
}

function getStoredViews(): StoredView[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_VIEWS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveStoredViews(views: StoredView[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_VIEWS_KEY, JSON.stringify(views))
  } catch {
    // ignora erros de quota
  }
}

export const analyticsService = {
  /**
   * Rastreia uma visualização de página.
   * Não lança erro nem bloqueia a UI (execução em background silencioso).
   */
  async trackView(
    pageType: PageViewType,
    tenantId?: string | null,
    raffleId?: string | null,
    slug?: string | null
  ): Promise<void> {
    const now = new Date().toISOString()
    const viewRecord: StoredView = {
      id: crypto.randomUUID ? crypto.randomUUID() : 'view-' + Date.now(),
      page_type: pageType,
      tenant_id: tenantId || null,
      raffle_id: raffleId || null,
      slug: slug || null,
      created_at: now
    }

    // 1. Persistir no Supabase de forma assíncrona sem travar
    try {
      await supabase.from('page_views').insert({
        page_type: pageType,
        tenant_id: tenantId || null,
        raffle_id: raffleId || null,
        slug: slug || null,
        referrer: typeof document !== 'undefined' ? document.referrer || null : null
      })
    } catch (e) {
      console.warn('[analyticsService] Erro ao gravar view no Supabase, mantendo cópia local:', e)
    }

    // 2. Sempre manter cópia em localStorage para garantia de leitura instantânea
    const current = getStoredViews()
    // Mantém máximo de 1000 views no storage local para evitar estouro
    const updated = [viewRecord, ...current].slice(0, 1000)
    saveStoredViews(updated)
  },

  /**
   * Busca e compila todas as métricas de visualização para o SuperAdmin.
   */
  async getViewsMetrics(): Promise<PageViewMetrics> {
    let views: StoredView[] = []

    // Tentar ler do Supabase real
    try {
      const { data, error } = await supabase
        .from('page_views')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data && data.length > 0) {
        views = data as StoredView[]
      }
    } catch (e) {
      console.warn('[analyticsService] Tabela page_views ausente ou offline, usando fallback local:', e)
    }

    // Se o banco retornou vazio, mescla com as views gravadas no localStorage
    if (views.length === 0) {
      views = getStoredViews()
    }

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

    let totalViews = views.length
    let todayViews = 0
    let homeViews = 0
    let tenantViews = 0
    let raffleViews = 0

    const tenantMap: Record<string, { slug: string; count: number }> = {}
    const raffleMap: Record<string, number> = {}

    views.forEach(v => {
      const createdAt = new Date(v.created_at).getTime()
      if (createdAt >= todayStart) {
        todayViews += 1
      }

      if (v.page_type === 'home') {
        homeViews += 1
      } else if (v.page_type === 'tenant_store') {
        tenantViews += 1
        if (v.tenant_id) {
          if (!tenantMap[v.tenant_id]) {
            tenantMap[v.tenant_id] = { slug: v.slug || 'store', count: 0 }
          }
          tenantMap[v.tenant_id].count += 1
        }
      } else if (v.page_type === 'raffle') {
        raffleViews += 1
        if (v.raffle_id) {
          raffleMap[v.raffle_id] = (raffleMap[v.raffle_id] || 0) + 1
        }
        if (v.tenant_id) {
          if (!tenantMap[v.tenant_id]) {
            tenantMap[v.tenant_id] = { slug: v.slug || 'store', count: 0 }
          }
          tenantMap[v.tenant_id].count += 1
        }
      }
    })

    const tenantBreakdown: TenantViewCount[] = Object.entries(tenantMap).map(([tenant_id, item]) => ({
      tenant_id,
      slug: item.slug,
      count: item.count
    })).sort((a, b) => b.count - a.count)

    const raffleBreakdown: RaffleViewCount[] = Object.entries(raffleMap).map(([raffle_id, count]) => ({
      raffle_id,
      count
    })).sort((a, b) => b.count - a.count)

    return {
      totalViews,
      todayViews,
      homeViews,
      tenantViews,
      raffleViews,
      tenantBreakdown,
      raffleBreakdown
    }
  }
}

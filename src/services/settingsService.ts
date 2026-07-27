import { supabase } from '@/lib/supabase'

export interface AppSettings {
  pix_key:         string
  whatsapp_number: string
  winner_message:  string
  company_name:    string   // nome da empresa exibido em toda a UI
  logo_url:        string   // URL pública da logo (PNG) no Storage
  allow_50_quota:  boolean  // permite a venda de cotas de 50%
  theme_color:     string   // ID do tema de cores ativo (ex: 'orange', 'violet', 'blue'...)
}

const DEFAULTS: AppSettings = {
  pix_key:         'chavepix@email.com',
  whatsapp_number: '5511999999999',
  winner_message:
    'Parabéns! 🎉 Você foi o vencedor da ação {raffle_name}! Entre em contato para retirar seu prêmio.',
  company_name:    'Rifa Online',
  logo_url:        '',
  allow_50_quota:  true,
  theme_color:     'orange',
}

// Bucket exclusivo para logo e ativos de marca
const BRAND_BUCKET = 'brand-assets'

// Nome do arquivo no bucket é prefixado pelo tenant_id para isolar logos
const LOGO_FILENAME = 'logo.png'

function getLocalTenantSettings(tenantId: string): AppSettings | null {
  try {
    const raw = localStorage.getItem(`saas_settings_${tenantId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveLocalTenantSettings(tenantId: string, settings: AppSettings): void {
  try {
    localStorage.setItem(`saas_settings_${tenantId}`, JSON.stringify(settings))
  } catch {
    // ignora erro de storage
  }
}

/** Retorna o tenant_id do usuário logado ou null */
async function getTenantId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data?.session?.user?.id ?? null
}

export const settingsService = {
  /**
   * Lê as settings do tenant autenticado ou especificado.
   * Retorna DEFAULTS se o usuário não estiver logado ou não houver dados.
   */
  async getAll(explicitTenantId?: string | null): Promise<AppSettings> {
    const authUserId = await getTenantId()
    const tenantId = explicitTenantId || authUserId
    if (!tenantId) return DEFAULTS

    // 1. Tentar buscar no Supabase pelo tenantId informado
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('key, value')
        .eq('tenant_id', tenantId)

      if (!error && data && data.length > 0) {
        const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
        const loadedSettings: AppSettings = {
          pix_key:         map['pix_key']         ?? DEFAULTS.pix_key,
          whatsapp_number: map['whatsapp_number'] ?? DEFAULTS.whatsapp_number,
          winner_message:  map['winner_message']  ?? DEFAULTS.winner_message,
          company_name:    map['company_name']    ?? DEFAULTS.company_name,
          logo_url:        map['logo_url']        ?? DEFAULTS.logo_url,
          allow_50_quota:  map['allow_50_quota']  !== undefined ? map['allow_50_quota'] === 'true' : DEFAULTS.allow_50_quota,
          theme_color:     map['theme_color']     ?? DEFAULTS.theme_color,
        }
        saveLocalTenantSettings(tenantId, loadedSettings)
        return loadedSettings
      }
    } catch (e) {
      console.warn('Erro ao ler settings no Supabase por tenantId:', e)
    }

    // 2. Fallback: Se explicitTenantId foi diferente de authUserId, tenta buscar pelo authUserId
    if (authUserId && authUserId !== tenantId) {
      try {
        const { data, error } = await supabase
          .from('settings')
          .select('key, value')
          .eq('tenant_id', authUserId)

        if (!error && data && data.length > 0) {
          const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
          const loadedSettings: AppSettings = {
            pix_key:         map['pix_key']         ?? DEFAULTS.pix_key,
            whatsapp_number: map['whatsapp_number'] ?? DEFAULTS.whatsapp_number,
            winner_message:  map['winner_message']  ?? DEFAULTS.winner_message,
            company_name:    map['company_name']    ?? DEFAULTS.company_name,
            logo_url:        map['logo_url']        ?? DEFAULTS.logo_url,
            allow_50_quota:  map['allow_50_quota']  !== undefined ? map['allow_50_quota'] === 'true' : DEFAULTS.allow_50_quota,
            theme_color:     map['theme_color']     ?? DEFAULTS.theme_color,
          }
          saveLocalTenantSettings(tenantId, loadedSettings)
          return loadedSettings
        }
      } catch (e) {
        console.warn('Erro no fallback authUserId:', e)
      }
    }

    // 3. Fallback no localStorage
    const stored = getLocalTenantSettings(tenantId)
    if (stored) return stored

    return DEFAULTS
  },

  /**
   * Salva (upsert) as settings do tenant informado ou autenticado.
   * Salva em ambos os identificadores (tenant_id e authUserId) para imunidade a buscas cruzadas.
   */
  async updateAll(settings: Partial<AppSettings>, explicitTenantId?: string | null): Promise<void> {
    const authUserId = await getTenantId()
    const tenantId = explicitTenantId || authUserId
    if (!tenantId) throw new Error('Usuário não autenticado')

    const targetTenantIds = Array.from(new Set([tenantId, authUserId].filter(Boolean))) as string[]

    for (const id of targetTenantIds) {
      const rows = Object.entries(settings).map(([key, value]) => ({
        key,
        tenant_id:  id,
        value:      typeof value === 'boolean' ? String(value) : (value ?? ''),
        updated_at: new Date().toISOString(),
      }))

      try {
        const { error } = await supabase
          .from('settings')
          .upsert(rows, { onConflict: 'key,tenant_id' })

        if (error) console.warn(`Erro no upsert de settings para ${id}:`, error.message)
      } catch (e) {
        console.warn(`Exceção no upsert de settings para ${id}:`, e)
      }
    }

    // Salvar localmente por tenantId
    const current = await this.getAll(tenantId)
    const updatedAll = { ...current, ...settings }
    saveLocalTenantSettings(tenantId, updatedAll)
    if (authUserId) saveLocalTenantSettings(authUserId, updatedAll)
  },

  /**
   * Faz upload da logo para o bucket brand-assets.
   *
   * Regras:
   *   • Apenas PNG (validado no front e no bucket policy)
   *   • Arquivo nomeado {tenantId}/logo.png → isola logos por tenant
   *   • Retorna a URL pública com cache-buster para forçar refresh imediato.
   */
  async uploadLogo(file: File): Promise<string> {
    const tenantId = await getTenantId()
    if (!tenantId) throw new Error('Usuário não autenticado')

    const path = `${tenantId}/${LOGO_FILENAME}`

    // Remove versão antiga antes de fazer upload (garante limpeza)
    await supabase.storage.from(BRAND_BUCKET).remove([path]).catch(() => {})

    const { error: uploadError } = await supabase.storage
      .from(BRAND_BUCKET)
      .upload(path, file, {
        contentType:  'image/png',
        cacheControl: '3600',
        upsert:       true,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(BRAND_BUCKET).getPublicUrl(path)

    // Adiciona cache-buster para que o browser não sirva versão antiga
    return `${data.publicUrl}?v=${Date.now()}`
  },

  /**
   * Remove a logo do bucket e limpa a setting logo_url.
   */
  async removeLogo(): Promise<void> {
    const tenantId = await getTenantId()
    if (!tenantId) return

    const path = `${tenantId}/${LOGO_FILENAME}`
    await supabase.storage.from(BRAND_BUCKET).remove([path]).catch(() => {})
    await settingsService.updateAll({ logo_url: '' })
  },
}

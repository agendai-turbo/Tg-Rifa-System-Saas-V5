import { supabase } from '@/lib/supabase'

/**
 * GlobalSettings — configurações públicas do SaaS (sem tenant_id).
 * Tabela: public.global_settings (key PK simples)
 * Leitura: pública (anon)
 * Escrita: apenas SuperAdmin autenticado
 */
export interface GlobalSettings {
  whatsapp_number:  string
  saas_company_name: string
  saas_logo_url:    string   // URL pública da logo do SaaS (Favicon global)
}

const DEFAULTS: GlobalSettings = {
  whatsapp_number:   '5511999999999',
  saas_company_name: 'TG Rifas System',
  saas_logo_url:     '',
}

const BRAND_BUCKET = 'brand-assets'
const SAAS_LOGO_PATH = 'saas-logo.png'

export const globalSettingsService = {
  async getAll(): Promise<GlobalSettings> {
    try {
      const { data, error } = await supabase
        .from('global_settings')
        .select('key, value')

      if (error) return DEFAULTS

      const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]))
      return {
        whatsapp_number:   map['whatsapp_number']   ?? DEFAULTS.whatsapp_number,
        saas_company_name: map['saas_company_name'] ?? DEFAULTS.saas_company_name,
        saas_logo_url:     map['saas_logo_url']     ?? DEFAULTS.saas_logo_url,
      }
    } catch {
      return DEFAULTS
    }
  },

  async updateAll(settings: Partial<GlobalSettings>): Promise<void> {
    const rows = Object.entries(settings)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => ({
        key,
        value: value ?? '',
        updated_at: new Date().toISOString(),
      }))

    if (rows.length === 0) return

    const { error } = await supabase
      .from('global_settings')
      .upsert(rows, { onConflict: 'key' })

    if (error) throw error
  },

  /**
   * Faz upload da logo do SaaS para brand-assets/saas-logo.png
   * e salva a URL pública em global_settings.saas_logo_url.
   * Retorna a URL pública com cache-buster.
   */
  async uploadLogo(file: File): Promise<string> {
    // Remove versão antiga
    await supabase.storage.from(BRAND_BUCKET).remove([SAAS_LOGO_PATH]).catch(() => {})

    const { error: uploadError } = await supabase.storage
      .from(BRAND_BUCKET)
      .upload(SAAS_LOGO_PATH, file, {
        contentType:  'image/png',
        cacheControl: '3600',
        upsert:       true,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(BRAND_BUCKET).getPublicUrl(SAAS_LOGO_PATH)
    const url = `${data.publicUrl}?v=${Date.now()}`

    // Persiste URL na tabela global_settings
    await globalSettingsService.updateAll({ saas_logo_url: url })

    return url
  },

  /** Remove a logo do SaaS do bucket e limpa o setting. */
  async removeLogo(): Promise<void> {
    await supabase.storage.from(BRAND_BUCKET).remove([SAAS_LOGO_PATH]).catch(() => {})
    await globalSettingsService.updateAll({ saas_logo_url: '' })
  },
}

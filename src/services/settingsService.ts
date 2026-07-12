import { supabase } from '@/lib/supabase'

export interface AppSettings {
  pix_key:         string
  whatsapp_number: string
  winner_message:  string
  company_name:    string   // ← nome da empresa exibido em toda a UI
  logo_url:        string   // ← URL pública da logo (PNG) no Storage
}

const DEFAULTS: AppSettings = {
  pix_key:         'chavepix@email.com',
  whatsapp_number: '5511999999999',
  winner_message:
    'Parabéns! 🎉 Você foi o vencedor da ação {raffle_name}! Entre em contato para retirar seu prêmio.',
  company_name: 'Rifa Online',
  logo_url:     '',
}

// Bucket exclusivo para logo e ativos de marca
const BRAND_BUCKET = 'brand-assets'

// Nome fixo do arquivo no bucket — garante sobrescrita automática ao trocar
const LOGO_FILENAME = 'logo.png'

export const settingsService = {
  async getAll(): Promise<AppSettings> {
    const { data, error } = await supabase.from('settings').select('key, value')
    if (error) throw error

    const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]))
    return {
      pix_key:         map['pix_key']         ?? DEFAULTS.pix_key,
      whatsapp_number: map['whatsapp_number'] ?? DEFAULTS.whatsapp_number,
      winner_message:  map['winner_message']  ?? DEFAULTS.winner_message,
      company_name:    map['company_name']    ?? DEFAULTS.company_name,
      logo_url:        map['logo_url']        ?? DEFAULTS.logo_url,
    }
  },

  async updateAll(settings: Partial<AppSettings>): Promise<void> {
    const rows = Object.entries(settings).map(([key, value]) => ({
      key,
      value: value ?? '',
      updated_at: new Date().toISOString(),
    }))
    const { error } = await supabase
      .from('settings')
      .upsert(rows, { onConflict: 'key' })
    if (error) throw error
  },

  /**
   * Faz upload da logo para o bucket brand-assets.
   *
   * Regras:
   *   • Apenas PNG (validado no front e no bucket policy)
   *   • Nome fixo "logo.png" → sobrescreve automaticamente ao trocar
   *   • Qualquer dimensão de entrada é aceita; o front exibe com object-contain
   *     para preservar proporções sem distorção
   *   • Tamanho máximo: 2 MB (limitado pelo bucket)
   *
   * Retorna a URL pública com cache-buster para forçar refresh imediato.
   */
  async uploadLogo(file: File): Promise<string> {
    // Remove versão antiga antes de fazer upload (garante limpeza)
    await supabase.storage.from(BRAND_BUCKET).remove([LOGO_FILENAME]).catch(() => {})

    const { error: uploadError } = await supabase.storage
      .from(BRAND_BUCKET)
      .upload(LOGO_FILENAME, file, {
        contentType:  'image/png',
        cacheControl: '3600',
        upsert:       true,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(BRAND_BUCKET).getPublicUrl(LOGO_FILENAME)

    // Adiciona cache-buster para que o browser não sirva versão antiga
    const url = `${data.publicUrl}?v=${Date.now()}`
    return url
  },

  /**
   * Remove a logo do bucket e limpa a setting logo_url.
   */
  async removeLogo(): Promise<void> {
    await supabase.storage.from(BRAND_BUCKET).remove([LOGO_FILENAME]).catch(() => {})
    await settingsService.updateAll({ logo_url: '' })
  },
}

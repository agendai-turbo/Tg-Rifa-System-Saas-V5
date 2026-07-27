import { useState, useEffect, useCallback } from 'react'
import { settingsService, type AppSettings } from '@/services/settingsService'
import { useTenantContext } from '@/context/TenantContext'

const EMPTY: AppSettings = {
  pix_key:         '',
  whatsapp_number: '',
  winner_message:  '',
  company_name:    '',
  logo_url:        '',
  allow_50_quota:  true,
  theme_color:     'orange',
}

export function useSettings() {
  const { tenantId } = useTenantContext()
  const [settings, setSettings] = useState<AppSettings>(EMPTY)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await settingsService.getAll(tenantId)
      setSettings(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const saveSettings = async (updated: Partial<AppSettings>): Promise<void> => {
    await settingsService.updateAll(updated, tenantId)
    setSettings((prev) => ({ ...prev, ...updated }))
  }

  return { settings, loading, error, saveSettings, refresh: fetchSettings }
}

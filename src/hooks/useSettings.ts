import { useState, useEffect, useCallback } from 'react'
import { settingsService, type AppSettings } from '@/services/settingsService'

const EMPTY: AppSettings = {
  pix_key:         '',
  whatsapp_number: '',
  winner_message:  '',
  company_name:    '',
  logo_url:        '',
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(EMPTY)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await settingsService.getAll()
      setSettings(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const saveSettings = async (updated: Partial<AppSettings>): Promise<void> => {
    await settingsService.updateAll(updated)
    setSettings((prev) => ({ ...prev, ...updated }))
  }

  return { settings, loading, error, saveSettings, refresh: fetchSettings }
}

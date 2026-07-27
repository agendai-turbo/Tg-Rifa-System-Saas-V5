import {
  createContext, useContext, useEffect,
  useState, useCallback, type ReactNode,
} from 'react'
import { settingsService, type AppSettings } from '@/services/settingsService'
import { useTenantContext } from '@/context/TenantContext'

interface SettingsContextValue {
  settings:      AppSettings
  loading:       boolean
  /** Atualiza as settings no contexto global sem precisar de reload */
  refreshSettings: () => Promise<void>
}

const DEFAULT_SETTINGS: AppSettings = {
  pix_key:         '',
  whatsapp_number: '',
  winner_message:  '',
  company_name:    'Rifa Online',
  logo_url:        '',
  allow_50_quota:  true,
  theme_color:     'orange',
}

const SettingsContext = createContext<SettingsContextValue>({
  settings:        DEFAULT_SETTINGS,
  loading:         true,
  refreshSettings: async () => {},
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { tenantId } = useTenantContext()
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading]   = useState(true)

  const refreshSettings = useCallback(async () => {
    try {
      const data = await settingsService.getAll(tenantId)
      setSettings(data)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    refreshSettings()
  }, [refreshSettings])

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettingsContext() {
  return useContext(SettingsContext)
}

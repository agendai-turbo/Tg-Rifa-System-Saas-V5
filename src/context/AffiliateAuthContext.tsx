/**
 * AffiliateAuthContext
 * Gerencia a sessão do Afiliado no Portal Exclusivo.
 * Completamente isolado do AuthContext do Admin.
 * A sessão é armazenada em localStorage sob a chave "affiliate_session".
 */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import { affiliateService, sha256Hex } from '@/services/affiliateService'
import type { Affiliate } from '@/types'

const SESSION_KEY = 'affiliate_session'

export interface AffiliateSession {
  affiliate: Affiliate
  tenantId:  string
}

interface AffiliateAuthContextValue {
  session:  AffiliateSession | null
  loading:  boolean
  login:    (email: string, password: string) => Promise<void>
  logout:   () => void
}

const AffiliateAuthContext = createContext<AffiliateAuthContextValue>({
  session: null,
  loading: true,
  login:   async () => {},
  logout:  () => {},
})

export function AffiliateAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AffiliateSession | null>(null)
  const [loading, setLoading] = useState(true)

  // Carrega sessão salva ao montar
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as AffiliateSession
        if (parsed?.affiliate?.id) {
          setSession(parsed)
        }
      }
    } catch {
      localStorage.removeItem(SESSION_KEY)
    } finally {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const hash      = await sha256Hex(password)
    const affiliate = await affiliateService.loginPortal(email, hash)

    if (!affiliate) {
      throw new Error('Email ou senha incorretos, ou portal não habilitado para este afiliado.')
    }

    const newSession: AffiliateSession = {
      affiliate,
      tenantId: affiliate.tenant_id,
    }

    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession))
    setSession(newSession)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }, [])

  return (
    <AffiliateAuthContext.Provider value={{ session, loading, login, logout }}>
      {children}
    </AffiliateAuthContext.Provider>
  )
}

export function useAffiliateAuthContext() {
  return useContext(AffiliateAuthContext)
}

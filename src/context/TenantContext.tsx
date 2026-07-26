import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { superAdminService } from '@/services/superAdminService'
import { getSlugFromPathname } from '@/lib/utils'
import type { SaaSTenant } from '@/types'

interface TenantContextValue {
  tenant: SaaSTenant | null
  tenantId: string | null
  tenantSlug: string | null
  loading: boolean
  isSuperAdminAccess: boolean
  refreshTenant: () => Promise<void>
}

const TenantContext = createContext<TenantContextValue>({
  tenant: null,
  tenantId: null,
  tenantSlug: null,
  loading: true,
  isSuperAdminAccess: false,
  refreshTenant: async () => {},
})

export function TenantProvider({ children }: { children: ReactNode }) {
  const { slug } = useParams<{ slug?: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  const [tenant, setTenant] = useState<SaaSTenant | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSuperAdminAccess, setIsSuperAdminAccess] = useState(false)

  // Extrai o slug do caminho da URL (síncrono e infalível)
  const urlSlug = slug || getSlugFromPathname(location.pathname)

  const refreshTenant = useCallback(async () => {
    setLoading(true)
    try {
      // 1. Checa a sessão do usuário autenticado atual
      const { data: sessionData } = await supabase.auth.getSession()
      const currentUser = sessionData?.session?.user ?? null

      // 2. Se temos um slug válido na URL (ex: /slug-do-cliente/admin/*)
      if (urlSlug && urlSlug !== 'superadmin' && urlSlug !== 'admin') {
        const foundTenant = await superAdminService.getTenantBySlug(urlSlug)
        if (foundTenant) {
          setTenant(foundTenant)
          setIsSuperAdminAccess(currentUser ? currentUser.id !== foundTenant.user_id : false)
          return
        }
      }

      // Auxiliar para ignorar reescrita de URL em telas de login e área master
      const isExemptRoute = 
        location.pathname.startsWith('/admin/login') ||
        location.pathname.startsWith('/superadmin')

      // 3. Se NÃO temos slug na URL ou slug não bateu:
      // Tenta achar o tenant vinculado ao usuário logado
      if (currentUser) {
        const userTenant = await superAdminService.getTenantByUserId(currentUser.id, currentUser.email)
        if (userTenant) {
          setTenant(userTenant)
          setIsSuperAdminAccess(false)
          // Redireciona a URL sem slug (/admin/raffles) para com slug (/:slug/admin/raffles)
          if (location.pathname.startsWith('/admin') && !isExemptRoute) {
            const newPath = location.pathname.replace('/admin', `/${userTenant.slug}/admin`)
            navigate(newPath, { replace: true })
          }
          return
        }
      }

      // 4. Fallback final (SuperAdmin ou Slug inexistente):
      // Pega a primeira tenance cadastrada no sistema para usar como escopo ativo
      const allTenants = await superAdminService.getTenants()
      if (allTenants && allTenants.length > 0) {
        const defaultTenant = allTenants[0]
        setTenant(defaultTenant)
        setIsSuperAdminAccess(true)
        if (location.pathname.startsWith('/admin') && !isExemptRoute) {
          const newPath = location.pathname.replace('/admin', `/${defaultTenant.slug}/admin`)
          navigate(newPath, { replace: true })
        }
        return
      }

      setTenant(null)
      setIsSuperAdminAccess(false)
    } catch (e) {
      console.error('Erro ao resolver TenantContext:', e)
      setTenant(null)
    } finally {
      setLoading(false)
    }
  }, [urlSlug, location.pathname, navigate])

  useEffect(() => {
    refreshTenant()
  }, [refreshTenant])

  // ⚠️ CRÍTICO: tenantId deve ser SEMPRE tenant.id (PK da tabela tenants)
  const tenantId = tenant?.id ?? null
  const tenantSlug = tenant?.slug ?? urlSlug ?? null

  return (
    <TenantContext.Provider
      value={{
        tenant,
        tenantId,
        tenantSlug,
        loading,
        isSuperAdminAccess,
        refreshTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  )
}

export function useTenantContext() {
  return useContext(TenantContext)
}

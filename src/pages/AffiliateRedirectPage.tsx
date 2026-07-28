import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { superAdminService } from '@/services/superAdminService'
import { raffleService } from '@/services/raffleService'
import { useTenantContext } from '@/context/TenantContext'

export function AffiliateRedirectPage() {
  const { slug, affiliateSlug } = useParams<{ slug?: string; affiliateSlug?: string }>()
  const navigate = useNavigate()
  const { tenant } = useTenantContext()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function resolveAndRedirect() {
      const targetAffiliateSlug = affiliateSlug?.trim().toLowerCase()
      if (targetAffiliateSlug) {
        sessionStorage.setItem('raffle_affiliate_slug', targetAffiliateSlug)
      }

      let activeTenantId = tenant?.id ?? null
      let tenantSlugPrefix = slug ?? tenant?.slug ?? null

      // Se temos um slug na URL (ex: /slug-do-admin/a/joao)
      if (slug && slug !== 'admin' && slug !== 'superadmin') {
        const foundTenant = await superAdminService.getTenantBySlug(slug)
        if (foundTenant) {
          activeTenantId = foundTenant.id
          tenantSlugPrefix = foundTenant.slug
        }
      }

      // Busca a rifa ativa mais recente do tenant
      const activeRaffle = await raffleService.getLatestActive(activeTenantId)

      if (activeRaffle) {
        const raffleTarget = activeRaffle.slug || activeRaffle.id
        const dest = tenantSlugPrefix
          ? `/${tenantSlugPrefix}/rifa/${raffleTarget}?ref=${targetAffiliateSlug}`
          : `/rifa/${raffleTarget}?ref=${targetAffiliateSlug}`
        navigate(dest, { replace: true })
      } else {
        // Se não houver rifa ativa no momento, redireciona para a home
        const dest = tenantSlugPrefix
          ? `/${tenantSlugPrefix}?ref=${targetAffiliateSlug}`
          : `/?ref=${targetAffiliateSlug}`
        navigate(dest, { replace: true })
      }
    }

    resolveAndRedirect().catch((err) => {
      console.error('Erro ao redirecionar link de indicação:', err)
      setError('Não foi possível carregar a ação recomendada.')
    })
  }, [slug, affiliateSlug, tenant, navigate])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <p className="text-destructive text-sm">{error}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-muted-foreground">Redirecionando para a ação...</p>
      </div>
    </div>
  )
}

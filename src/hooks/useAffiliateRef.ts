import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { affiliateService } from '@/services/affiliateService'
import type { Affiliate } from '@/types'

const STORAGE_KEY_SLUG = 'raffle_affiliate_slug'
const STORAGE_KEY_ID = 'raffle_affiliate_id'

export function useAffiliateRef(tenantId?: string | null) {
  const location = useLocation()
  const params = useParams<{ affiliateSlug?: string }>()
  
  const [affiliateSlug, setAffiliateSlug] = useState<string | null>(() => {
    return sessionStorage.getItem(STORAGE_KEY_SLUG)
  })
  const [affiliateId, setAffiliateId] = useState<string | null>(() => {
    return sessionStorage.getItem(STORAGE_KEY_ID)
  })
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null)

  useEffect(() => {
    // 1. Extrai slug da URL (query param ?ref= ou ?aff= ou param de rota :affiliateSlug)
    const searchParams = new URLSearchParams(location.search)
    const queryRef = searchParams.get('ref') || searchParams.get('aff')
    const routeRef = params.affiliateSlug

    const detectedSlug = (queryRef || routeRef)?.trim().toLowerCase()

    if (detectedSlug) {
      sessionStorage.setItem(STORAGE_KEY_SLUG, detectedSlug)
      setAffiliateSlug(detectedSlug)
    }
  }, [location.search, params.affiliateSlug])

  useEffect(() => {
    // 2. Busca informações do afiliado no banco se tivermos o slug e o tenantId
    if (affiliateSlug && tenantId) {
      affiliateService.getBySlug(affiliateSlug, tenantId).then((found) => {
        if (found) {
          setAffiliate(found)
          setAffiliateId(found.id)
          sessionStorage.setItem(STORAGE_KEY_ID, found.id)
        }
      })
    }
  }, [affiliateSlug, tenantId])

  const clearAffiliateRef = () => {
    sessionStorage.removeItem(STORAGE_KEY_SLUG)
    sessionStorage.removeItem(STORAGE_KEY_ID)
    setAffiliateSlug(null)
    setAffiliateId(null)
    setAffiliate(null)
  }

  return {
    affiliateSlug,
    affiliateId,
    affiliate,
    clearAffiliateRef,
  }
}

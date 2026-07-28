import { useState, useEffect, useCallback } from 'react'
import { affiliateService } from '@/services/affiliateService'
import { useTenantContext } from '@/context/TenantContext'
import type { Affiliate, CreateAffiliatePayload, UpdateAffiliatePayload } from '@/types'

export function useAffiliates() {
  const { tenantId } = useTenantContext()
  const [affiliates, setAffiliates] = useState<Affiliate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAffiliates = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await affiliateService.getAll(tenantId)
      setAffiliates(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetchAffiliates()
  }, [fetchAffiliates])

  const createAffiliate = async (payload: CreateAffiliatePayload): Promise<Affiliate> => {
    const newAff = await affiliateService.create({
      ...payload,
      tenant_id: tenantId,
    })
    await fetchAffiliates()
    return newAff
  }

  const updateAffiliate = async (id: string, payload: UpdateAffiliatePayload): Promise<Affiliate> => {
    const updated = await affiliateService.update(id, payload)
    await fetchAffiliates()
    return updated
  }

  const deleteAffiliate = async (id: string): Promise<void> => {
    await affiliateService.delete(id)
    await fetchAffiliates()
  }

  return {
    affiliates,
    loading,
    error,
    refresh: fetchAffiliates,
    createAffiliate,
    updateAffiliate,
    deleteAffiliate,
  }
}

/**
 * useFinancial — hooks de controle financeiro
 *
 * useRaffleFinancial(raffleId)  → resumo por ação
 * usePeriodFinancial(start, end) → resumo por período arbitrário
 * useDashboardFinancial()       → hoje + semana + mês (para o dashboard)
 */
import { useState, useEffect, useCallback } from 'react'
import { financialService } from '@/services/financialService'
import { useTenantContext } from '@/context/TenantContext'
import type { RaffleFinancialSummary, PeriodFinancialSummary } from '@/types'

// ─── por ação ─────────────────────────────────────────────────────────────────

export function useRaffleFinancial(raffleId: string | null) {
  const [data,    setData]    = useState<RaffleFinancialSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!raffleId) return
    setLoading(true)
    setError(null)
    try {
      const result = await financialService.getRaffleFinancial(raffleId)
      setData(result)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [raffleId])

  useEffect(() => {
    fetch()
  }, [fetch])

  return { data, loading, error, refresh: fetch }
}

// ─── por período customizado ───────────────────────────────────────────────────

export function usePeriodFinancial(startDate: Date | null, endDate: Date | null) {
  const { tenantId } = useTenantContext()
  const [data,    setData]    = useState<PeriodFinancialSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!startDate || !endDate) return
    setLoading(true)
    setError(null)
    try {
      const result = await financialService.getPeriodFinancial(startDate, endDate, tenantId)
      setData(result)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, tenantId])

  useEffect(() => {
    fetch()
  }, [fetch])

  return { data, loading, error, refresh: fetch }
}

// ─── dashboard (hoje + semana + mês) ──────────────────────────────────────────

export interface DashboardFinancial {
  today:     PeriodFinancialSummary | null
  thisWeek:  PeriodFinancialSummary | null
  thisMonth: PeriodFinancialSummary | null
}

export function useDashboardFinancial() {
  const { tenantId } = useTenantContext()
  const [data,    setData]    = useState<DashboardFinancial>({ today: null, thisWeek: null, thisMonth: null })
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [today, thisWeek, thisMonth] = await Promise.all([
        financialService.getToday(tenantId),
        financialService.getThisWeek(tenantId),
        financialService.getThisMonth(tenantId),
      ])
      setData({ today, thisWeek, thisMonth })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetch()
  }, [fetch])

  return { data, loading, error, refresh: fetch }
}

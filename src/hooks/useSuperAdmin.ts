import { useState, useEffect, useCallback } from 'react'
import {
  SaaSPlan,
  CreateSaaSPlanPayload,
  SaaSTenant,
  SaaSFinancialEntry,
  SaaSFinancialMetrics,
  SaaSFinancialPeriod
} from '@/types'
import { superAdminService } from '@/services/superAdminService'

export function useSuperAdmin() {
  const [plans, setPlans] = useState<SaaSPlan[]>([])
  const [tenants, setTenants] = useState<SaaSTenant[]>([])
  const [financialEntries, setFinancialEntries] = useState<SaaSFinancialEntry[]>([])
  const [metrics, setMetrics] = useState<SaaSFinancialMetrics>({
    totalRevenue: 0,
    monthRevenue: 0,
    weekRevenue: 0,
    todayRevenue: 0,
    activeCount: 0,
    averageTicket: 0
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filtro financeiro
  const [period, setPeriod] = useState<SaaSFinancialPeriod>('month')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [chartData, setChartData] = useState<{ label: string; amount: number; count: number }[]>([])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [fetchedPlans, fetchedTenants, fetchedMetrics] = await Promise.all([
        superAdminService.getPlans(),
        superAdminService.getTenants(),
        superAdminService.getFinancialMetrics()
      ])

      setPlans(fetchedPlans)
      setTenants(fetchedTenants)
      setMetrics(fetchedMetrics)

      // Carregar financeiro filtrado
      const { entries, chartData: chart } = await superAdminService.getFilteredFinancial(
        period,
        customStartDate,
        customEndDate
      )
      setFinancialEntries(entries)
      setChartData(chart)
    } catch (e) {
      console.error('Erro ao carregar dados do SuperAdmin:', e)
      setError('Ocorreu um erro ao carregar os dados do SuperAdmin.')
    } finally {
      setLoading(false)
    }
  }, [period, customStartDate, customEndDate])

  useEffect(() => {
    loadData()
  }, [loadData])

  const createPlan = async (payload: CreateSaaSPlanPayload) => {
    try {
      const newPlan = await superAdminService.createPlan(payload)
      setPlans(prev => [newPlan, ...prev])
      await loadData()
      return newPlan
    } catch (e) {
      console.error('Erro ao criar plano:', e)
      throw e
    }
  }

  const updatePlan = async (id: string, payload: Partial<CreateSaaSPlanPayload>) => {
    try {
      const updated = await superAdminService.updatePlan(id, payload)
      setPlans(prev => prev.map(p => (p.id === id ? updated : p)))
      await loadData()
      return updated
    } catch (e) {
      console.error('Erro ao atualizar plano:', e)
      throw e
    }
  }

  const deletePlan = async (id: string) => {
    try {
      await superAdminService.deletePlan(id)
      setPlans(prev => prev.filter(p => p.id !== id))
      await loadData()
    } catch (e) {
      console.error('Erro ao excluir plano:', e)
      throw e
    }
  }

  const assignPlanToTenant = async (tenantId: string, planId: string) => {
    try {
      const { tenant, entry } = await superAdminService.assignPlanToTenant(tenantId, planId)
      setTenants(prev => prev.map(t => (t.id === tenant.id ? tenant : t)))
      setFinancialEntries(prev => [entry, ...prev])
      await loadData()
      return { tenant, entry }
    } catch (e) {
      console.error('Erro ao atribuir plano ao cliente:', e)
      throw e
    }
  }

  return {
    plans,
    tenants,
    financialEntries,
    metrics,
    chartData,
    loading,
    error,
    period,
    setPeriod,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    refresh: loadData,
    createPlan,
    updatePlan,
    deletePlan,
    assignPlanToTenant
  }
}

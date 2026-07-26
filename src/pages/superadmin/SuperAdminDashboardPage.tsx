import { useState } from 'react'
import { SuperAdminLayout, SuperAdminTab } from '@/components/superadmin/SuperAdminLayout'
import { SuperAdminOverviewTab } from '@/components/superadmin/SuperAdminOverviewTab'
import { SuperAdminPlansTab } from '@/components/superadmin/SuperAdminPlansTab'
import { SuperAdminFinancialTab } from '@/components/superadmin/SuperAdminFinancialTab'
import { SuperAdminTenantsTab } from '@/components/superadmin/SuperAdminTenantsTab'
import { useSuperAdmin } from '@/hooks/useSuperAdmin'

export function SuperAdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<SuperAdminTab>('dashboard')

  const {
    plans,
    tenants,
    financialEntries,
    metrics,
    viewsMetrics,
    chartData,
    loading,
    error,
    period,
    setPeriod,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    createPlan,
    updatePlan,
    deletePlan,
    createTenant,
    deleteTenant,
    assignPlanToTenant
  } = useSuperAdmin()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0D14] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground font-medium">Carregando SuperAdmin SaaS Dashboard...</p>
      </div>
    )
  }

  return (
    <SuperAdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <SuperAdminOverviewTab
          tenants={tenants}
          plans={plans}
          financialEntries={financialEntries}
          metrics={metrics}
          viewsMetrics={viewsMetrics}
          chartData={chartData}
        />
      )}

      {activeTab === 'plans' && (
        <SuperAdminPlansTab
          plans={plans}
          tenants={tenants}
          onCreatePlan={createPlan}
          onUpdatePlan={updatePlan}
          onDeletePlan={deletePlan}
          onAssignPlan={assignPlanToTenant}
        />
      )}

      {activeTab === 'financial' && (
        <SuperAdminFinancialTab
          entries={financialEntries}
          metrics={metrics}
          chartData={chartData}
          period={period}
          setPeriod={setPeriod}
          customStartDate={customStartDate}
          setCustomStartDate={setCustomStartDate}
          customEndDate={customEndDate}
          setCustomEndDate={setCustomEndDate}
        />
      )}

      {activeTab === 'tenants' && (
        <SuperAdminTenantsTab
          tenants={tenants}
          plans={plans}
          onAssignPlan={assignPlanToTenant}
          onCreateTenant={createTenant}
          onDeleteTenant={deleteTenant}
        />
      )}
    </SuperAdminLayout>
  )
}

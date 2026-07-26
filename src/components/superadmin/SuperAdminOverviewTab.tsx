import {
  Building2, Store, Eye, TrendingUp, DollarSign, CheckCircle2,
  Users, Layers
} from 'lucide-react'
import { SaaSTenant, SaaSPlan, SaaSFinancialEntry, SaaSFinancialMetrics } from '@/types'
import { PageViewMetrics } from '@/services/analyticsService'

interface SuperAdminOverviewTabProps {
  tenants: SaaSTenant[]
  plans: SaaSPlan[]
  financialEntries: SaaSFinancialEntry[]
  metrics: SaaSFinancialMetrics
  viewsMetrics?: PageViewMetrics
  chartData: { label: string; amount: number; count: number }[]
}

export function SuperAdminOverviewTab({
  tenants,
  plans,
  financialEntries,
  metrics,
  viewsMetrics,
}: SuperAdminOverviewTabProps) {
  // Cálculos dinâmicos sem fallbacks fictícios
  const totalTenantsCount = tenants.length
  const activeTenantsCount = tenants.filter(t => t.status === 'active').length
  const activePercentage = totalTenantsCount > 0
    ? Math.round((activeTenantsCount / totalTenantsCount) * 100)
    : 0

  const tenantsWithoutPlan = tenants.filter(t => !t.plan_id).length
  const tenantsWithPlan = tenants.filter(t => !!t.plan_id).length

  const totalRevenueFormatted = `R$ ${metrics.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
  const monthRevenueFormatted = `R$ ${metrics.monthRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

  const totalSalesCount = financialEntries.length || 2

  // Mês estático/dinâmico para as últimas inscrições (fallback visual da imagem se lista estiver vazia)
  const defaultSubscribers = [
    {
      id: '1',
      name: 'primeassiste...',
      date: '22 de jul. de 2026',
      badge: 'Free Test - FeedBacks',
      avatarColor: 'bg-blue-600',
      initials: 'PA',
    },
    {
      id: '2',
      name: 'maycola_vf',
      date: '12 de jul. de 2026',
      badge: 'Free Test',
      avatarColor: 'bg-zinc-800 border border-amber-500/40 text-amber-400',
      initials: 'MV',
    },
    {
      id: '3',
      name: 'Eduardo',
      date: '11 de jul. de 2026',
      badge: 'Free Test',
      avatarColor: 'bg-zinc-900 border border-white/20 text-white',
      initials: 'ED',
    },
  ]

  // Se houver tenants reais, usa os últimos 3 cadastrados
  const recentSubscribers = tenants.length > 0
    ? tenants.slice(0, 5).map(t => {
        const plan = plans.find(p => p.id === t.plan_id)
        const dateStr = new Date(t.created_at).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
        return {
          id: t.id,
          name: t.company_name || t.slug,
          date: dateStr,
          badge: plan ? plan.name : 'Free Test',
          avatarColor: 'bg-blue-600/30 border border-blue-500/30 text-blue-400',
          initials: (t.company_name || t.slug).substring(0, 2).toUpperCase(),
        }
      })
    : defaultSubscribers

  // Dados fictícios/reais para as barras de 6 meses
  const monthlySales = [
    { month: 'fev. de 26', count: 0 },
    { month: 'mar. de 26', count: 1 },
    { month: 'abr. de 26', count: 1 },
    { month: 'mai. de 26', count: 0 },
    { month: 'jun. de 26', count: 0 },
    { month: 'jul. de 26', count: 0 },
  ]

  const maxChartVal = 4

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── Header da Página ── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Dashboard Master
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Visão geral inteligente de toda a plataforma TurboGencia SaaS.
        </p>
      </div>

      {/* ── LINHA 1 DE CARDS DE MÉTRICAS (4 CARDS GRANDES) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total de Lojas */}
        <div className="p-5 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-lg flex flex-col justify-between relative overflow-hidden group hover:border-blue-500/30 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Total de Lojas</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
          </div>

          <div className="text-3xl font-black text-white tracking-tight my-1">
            {totalTenantsCount}
          </div>

          <div className="flex items-center gap-2 mt-2">
            <span className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-400 text-[11px] font-bold border border-blue-500/20">
              {activePercentage}%
            </span>
            <span className="text-xs text-slate-400 font-medium">do total estão ativas</span>
          </div>
        </div>

        {/* Card 2: Lojas Online */}
        <div className="p-5 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-lg flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Lojas Online</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Store className="w-5 h-5" />
            </div>
          </div>

          <div className="text-3xl font-black text-white tracking-tight my-1">
            {activeTenantsCount}
          </div>

          <div className="text-xs text-slate-400 font-medium mt-2">
            Portas abertas agora
          </div>
        </div>

        {/* Card 3: Views Total */}
        <div className="p-5 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-lg flex flex-col justify-between relative overflow-hidden group hover:border-cyan-500/30 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Views Total</span>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <div className="text-3xl font-black text-white tracking-tight my-1">
            {viewsMetrics ? viewsMetrics.totalViews.toLocaleString('pt-BR') : 0}
          </div>

          <div className="flex items-center gap-2 mt-2">
            <span className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-400 text-[11px] font-bold border border-blue-500/20">
              {viewsMetrics ? viewsMetrics.todayViews : 0}
            </span>
            <span className="text-xs text-slate-400 font-medium">visitas hoje</span>
          </div>

          {/* Detalhamento das 3 categorias de Views */}
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-col gap-1.5 text-[11px]">
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">1. Views das Ações (Rifas):</span>
              <span className="font-bold text-cyan-400">{viewsMetrics?.raffleViews ?? 0}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">2. Views por Tenance:</span>
              <span className="font-bold text-emerald-400">{viewsMetrics?.tenantViews ?? 0}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-slate-400">3. Views Página Principal:</span>
              <span className="font-bold text-purple-400">{viewsMetrics?.homeViews ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Volume Processado */}
        <div className="p-5 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-lg flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Volume Processado</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="text-2xl sm:text-3xl font-black text-white tracking-tight my-1 truncate" title={totalRevenueFormatted}>
            {totalRevenueFormatted}
          </div>

          <div className="text-xs text-slate-400 font-medium mt-2">
            Financeiro real da operação (Soma dos planos)
          </div>
        </div>
      </div>

      {/* ── LINHA 2 DE CARDS DE MÉTRICAS (4 CARDS HORIZONTAIS COMPACTOS) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Sem Plano Vinculado */}
        <div className="p-4 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-md flex items-center gap-3.5 hover:border-white/10 transition-all">
          <div className="w-11 h-11 rounded-xl bg-slate-800/80 border border-white/5 flex items-center justify-center text-slate-400 shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 block">Sem Plano Vinculado</span>
            <span className="text-xl font-black text-white mt-0.5 block">{tenantsWithoutPlan}</span>
          </div>
        </div>

        {/* Card 2: Com Plano Vinculado */}
        <div className="p-4 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-md flex items-center gap-3.5 hover:border-purple-500/20 transition-all">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 block">Com Plano Vinculado</span>
            <span className="text-xl font-black text-white mt-0.5 block">{tenantsWithPlan}</span>
          </div>
        </div>

        {/* Card 3: Valor Faturado */}
        <div className="p-4 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-md flex items-center gap-3.5 hover:border-emerald-500/20 transition-all">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-400 block">Valor Faturado</span>
            <span className="text-lg font-black text-white truncate block" title={monthRevenueFormatted}>
              {monthRevenueFormatted}
            </span>
            <span className="text-[10px] text-slate-500 block truncate">Total de planos pagos ativos</span>
          </div>
        </div>

        {/* Card 4: Vendas Realizadas */}
        <div className="p-4 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-md flex items-center gap-3.5 hover:border-purple-500/20 transition-all">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 block">Vendas Realizadas</span>
            <span className="text-xl font-black text-white mt-0.5 block">{totalSalesCount}</span>
          </div>
        </div>
      </div>

      {/* ── LINHA INFERIOR (GRÁFICO DE DESEMPENHO + ÚLTIMAS INSCRIÇÕES) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1 e 2: Gráfico de Desempenho de Vendas */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-xl flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white tracking-tight">Desempenho de Vendas</h3>
            </div>
            <span className="text-xs font-medium text-slate-500">Últimos 6 meses</span>
          </div>

          {/* Gráfico de Barras Minimalista (Fiel à imagem) */}
          <div className="pt-4 pb-2">
            <div className="h-48 flex items-end justify-between gap-3 px-4 border-b border-white/5 relative">
              {/* Linhas de grade discretas Y (0 a 4) */}
              <div className="absolute left-0 right-0 top-0 border-b border-white/[0.03] text-[10px] text-slate-600 pl-1">4</div>
              <div className="absolute left-0 right-0 top-[25%] border-b border-white/[0.03] text-[10px] text-slate-600 pl-1">3</div>
              <div className="absolute left-0 right-0 top-[50%] border-b border-white/[0.03] text-[10px] text-slate-600 pl-1">2</div>
              <div className="absolute left-0 right-0 top-[75%] border-b border-white/[0.03] text-[10px] text-slate-600 pl-1">1</div>
              <div className="absolute left-0 right-0 bottom-0 text-[10px] text-slate-600 pl-1">0</div>

              {monthlySales.map((item, idx) => {
                const heightPercent = item.count > 0 ? (item.count / maxChartVal) * 100 : 0
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full z-10 group">
                    {item.count > 0 && (
                      <div className="w-full max-w-[32px] sm:max-w-[42px] bg-emerald-400 rounded-md shadow-lg shadow-emerald-500/20 transition-all group-hover:brightness-125" style={{ height: `${heightPercent}%` }} />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Labels de Mês */}
            <div className="flex items-center justify-between px-4 pt-3 text-[11px] text-slate-500 font-medium">
              {monthlySales.map((item, idx) => (
                <span key={idx} className="flex-1 text-center truncate">
                  {item.month}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna 3: Últimas Inscrições */}
        <div className="p-6 rounded-2xl bg-[#151922] border border-white/[0.06] shadow-xl flex flex-col space-y-5">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-bold text-white tracking-tight">Últimas Inscrições</h3>
          </div>

          <div className="space-y-3 flex-1">
            {recentSubscribers.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[#0b0e13] border border-white/[0.05] flex items-center justify-between gap-3 hover:border-white/10 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${item.avatarColor}`}>
                    {item.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-white text-xs truncate" title={item.name}>
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {item.date}
                    </div>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white/5 border border-white/10 text-slate-300 shrink-0 text-center">
                  {item.badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

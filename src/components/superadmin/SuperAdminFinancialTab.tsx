import { DollarSign, TrendingUp, Calendar, Users, BarChart3, ArrowUpRight, CheckCircle } from 'lucide-react'
import { SaaSFinancialEntry, SaaSFinancialMetrics, SaaSFinancialPeriod } from '@/types'

interface SuperAdminFinancialTabProps {
  entries: SaaSFinancialEntry[]
  metrics: SaaSFinancialMetrics
  chartData: { label: string; amount: number; count: number }[]
  period: SaaSFinancialPeriod
  setPeriod: (period: SaaSFinancialPeriod) => void
  customStartDate: string
  setCustomStartDate: (date: string) => void
  customEndDate: string
  setCustomEndDate: (date: string) => void
}

export function SuperAdminFinancialTab({
  entries,
  metrics,
  chartData,
  period,
  setPeriod,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate
}: SuperAdminFinancialTabProps) {
  const maxAmount = Math.max(...chartData.map(d => d.amount), 1)

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#131926] via-[#182133] to-[#131926] border border-white/10 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Controle Financeiro Master do SaaS</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Cada cliente ativado gera uma receita correspondente ao valor do plano contratado. Acompanhe o gráfico e filtros por período.
          </p>
        </div>

        {/* Seletores de Período */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#0B0F17] border border-white/10 shrink-0">
          <button
            onClick={() => setPeriod('day')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === 'day'
                ? 'bg-primary text-white shadow'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Dia
          </button>
          <button
            onClick={() => setPeriod('week')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === 'week'
                ? 'bg-primary text-white shadow'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Semana
          </button>
          <button
            onClick={() => setPeriod('month')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === 'month'
                ? 'bg-primary text-white shadow'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Mês
          </button>
          <button
            onClick={() => setPeriod('custom')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === 'custom'
                ? 'bg-primary text-white shadow'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Personalizado
          </button>
        </div>
      </div>

      {/* Datas do Período Personalizado */}
      {period === 'custom' && (
        <div className="p-4 rounded-xl bg-[#131926] border border-white/10 flex flex-wrap items-center gap-4 animate-in fade-in">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-white">Filtrar por Intervalo:</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">De:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Até:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      )}

      {/* Cards de Métricas SaaS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Receita Total */}
        <div className="p-5 rounded-2xl bg-[#131926] border border-white/10 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Receita Acumulada</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            R$ {metrics.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-2">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Total bruto das assinaturas
          </div>
        </div>

        {/* Receita do Mês */}
        <div className="p-5 rounded-2xl bg-[#131926] border border-white/10 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Receita do Mês</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            R$ {metrics.monthRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-primary flex items-center gap-1 mt-2">
            Entradas neste mês
          </div>
        </div>

        {/* Receita da Semana */}
        <div className="p-5 rounded-2xl bg-[#131926] border border-white/10 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Receita da Semana</span>
            <Calendar className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            R$ {metrics.weekRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-sky-400 flex items-center gap-1 mt-2">
            Últimos 7 dias
          </div>
        </div>

        {/* Clientes Ativos */}
        <div className="p-5 rounded-2xl bg-[#131926] border border-white/10 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Clientes SaaS Ativos</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            {metrics.activeCount}
          </div>
          <div className="text-[11px] text-purple-400 flex items-center gap-1 mt-2">
            Tenants em operação
          </div>
        </div>
      </div>

      {/* Gráfico Interativo de Faturamento */}
      <div className="p-6 rounded-2xl bg-[#131926] border border-white/10 space-y-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              Gráfico de Entradas Financeiras ({period === 'day' ? 'Dia' : period === 'week' ? 'Semana' : period === 'month' ? 'Mês' : 'Personalizado'})
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            Valores expressos em Reais (R$)
          </span>
        </div>

        {chartData.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-white/10 rounded-xl">
            Nenhuma entrada registrada para o período selecionado.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Visual em Barras Dinâmicas Neon com Animações */}
            <div className="h-64 flex items-end gap-2 md:gap-4 pt-8 pb-2 px-2 border-b border-white/10 overflow-x-auto">
              {chartData.map((d, i) => {
                const heightPercent = Math.max((d.amount / maxAmount) * 100, 8)
                return (
                  <div key={i} className="flex-1 min-w-[36px] flex flex-col items-center gap-2 group h-full justify-end">
                    {/* Tooltip com o valor */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 text-emerald-400 font-bold text-[10px] py-1 px-2 rounded-md whitespace-nowrap shadow border border-emerald-500/30">
                      R$ {d.amount.toFixed(2)} ({d.count}x)
                    </div>

                    {/* Barra */}
                    <div className="w-full max-w-[48px] bg-white/5 rounded-t-xl overflow-hidden flex items-end">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full bg-gradient-to-t from-primary via-emerald-500 to-emerald-400 rounded-t-xl group-hover:brightness-125 transition-all duration-300 shadow-lg shadow-emerald-500/20"
                      />
                    </div>

                    {/* Rótulo / Data */}
                    <span className="text-[11px] font-medium text-muted-foreground group-hover:text-white truncate">
                      {d.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tabela de Entradas dos Clientes Ativados */}
      <div className="p-6 rounded-2xl bg-[#131926] border border-white/10 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            Histórico de Entradas das Ativações de Clientes
          </h3>
          <span className="text-xs text-muted-foreground">{entries.length} registro(s)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-muted-foreground">
            <thead className="bg-[#0B0F17] text-white uppercase tracking-wider text-[10px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Data Ativação</th>
                <th className="py-3 px-4">Cliente / Tenant</th>
                <th className="py-3 px-4">Plano Contratado</th>
                <th className="py-3 px-4">Valor da Entrada</th>
                <th className="py-3 px-4">Validade do Acesso</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Nenhuma entrada financeira encontrada.
                  </td>
                </tr>
              ) : (
                entries.map(entry => (
                  <tr key={entry.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 text-white font-medium">
                      {new Date(entry.activated_at).toLocaleDateString('pt-BR')} às {new Date(entry.activated_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      {entry.tenant_name}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-400 font-semibold">
                      {entry.plan_name}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-white text-sm">
                      R$ {entry.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {entry.period_end ? new Date(entry.period_end).toLocaleDateString('pt-BR') : 'Sem data'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

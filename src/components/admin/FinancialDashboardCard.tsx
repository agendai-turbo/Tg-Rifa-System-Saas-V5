/**
 * FinancialDashboardCard — Resumo Financeiro no Dashboard Admin
 *
 * Exibe abas: Hoje | Semana | Mês | Período customizado
 * Cada aba mostra: arrecadado, tickets vendidos, prêmios, lucro/prejuízo
 */
import { useState, useCallback } from 'react'
import { useDashboardFinancial, usePeriodFinancial } from '@/hooks/useFinancial'
import { formatCurrency } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Hash,
  Trophy,
  Calendar,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input  } from '@/components/ui/input'
import { Label  } from '@/components/ui/label'
import type { PeriodFinancialSummary } from '@/types'

// ─── tipos ────────────────────────────────────────────────────────────────────

type Tab = 'today' | 'week' | 'month' | 'custom'

const TABS: { value: Tab; label: string }[] = [
  { value: 'today', label: 'Hoje'    },
  { value: 'week',  label: 'Semana'  },
  { value: 'month', label: 'Mês'     },
  { value: 'custom',label: 'Período' },
]

// ─── mini-card de métrica ─────────────────────────────────────────────────────

function MetricRow({
  icon: Icon,
  label,
  value,
  color = 'text-foreground',
}: {
  icon: React.ElementType
  label: string
  value: string
  color?: string
}) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
        <span className="text-[12px]">{label}</span>
      </div>
      <span className={`text-[13px] font-semibold ${color}`}>{value}</span>
    </div>
  )
}

// ─── painel de um período ─────────────────────────────────────────────────────

function PeriodPanel({
  summary,
  loading,
  error,
}: {
  summary: PeriodFinancialSummary | null
  loading: boolean
  error:   string | null
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5 mt-2">
        <p className="text-[12px] text-destructive">{error}</p>
      </div>
    )
  }

  if (!summary) return null

  const hasClosedDeduction = summary.prize_deduction > 0
  const isProfit    = summary.net_profit >= 0
  const profitColor = isProfit ? 'text-emerald-400' : 'text-red-400'
  const ProfitIcon  = isProfit ? TrendingUp : TrendingDown

  return (
    <div className="space-y-3 pt-1">
      {/* Resultado destaque */}
      <div
        className={`rounded-xl border px-4 py-3 flex items-center justify-between
          ${isProfit
            ? 'bg-emerald-500/8 border-emerald-500/20'
            : 'bg-red-500/8 border-red-500/20'
          }`}
      >
        <div className={`flex items-center gap-2 ${profitColor}`}>
          <ProfitIcon className="w-4 h-4" strokeWidth={1.75} />
          <span className="text-[12px] font-medium">
            {hasClosedDeduction
              ? (isProfit ? 'Lucro Líquido' : 'Prejuízo Líquido')
              : 'Total Apurado (Entradas em Andamento)'}
          </span>
        </div>
        <span className={`text-[18px] font-bold ${profitColor}`}>
          {isProfit ? '' : '- '}{formatCurrency(Math.abs(summary.net_profit))}
        </span>
      </div>

      {/* Detalhes */}
      <div className="rounded-xl border border-white/6 bg-white/2 px-4 divide-y divide-white/5">
        <MetricRow
          icon={DollarSign}
          label="Total Apurado"
          value={formatCurrency(summary.gross_revenue)}
        />
        <MetricRow
          icon={Hash}
          label="Números Vendidos"
          value={String(summary.sold_tickets)}
        />
        {summary.prize_deduction > 0 && (
          <MetricRow
            icon={Trophy}
            label="Prêmios (Ações Encerradas)"
            value={`- ${formatCurrency(summary.prize_deduction)}`}
            color="text-[#F5B92F]"
          />
        )}
      </div>

      {/* Rifas no período */}
      {summary.by_raffle.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-muted-foreground">
            Por Ação
          </p>
          <div className="space-y-1">
            {summary.by_raffle.map((r) => {
              const isClosed = r.status === 'closed'
              return (
                <div
                  key={r.raffle_id}
                  className="rounded-lg border border-white/6 bg-white/2 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-[12px] text-foreground truncate flex-1">
                    {r.raffle_name}
                  </span>
                  <span
                    className={`text-[12px] font-semibold shrink-0 ${
                      r.is_profit ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {isClosed ? (r.is_profit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(r.net_profit))}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {summary.by_raffle.length === 0 && summary.gross_revenue === 0 && (
        <p className="text-center text-[12px] text-muted-foreground py-2">
          Nenhuma receita confirmada neste período.
        </p>
      )}
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function FinancialDashboardCard() {
  const [activeTab,  setActiveTab]  = useState<Tab>('today')
  const [collapsed,  setCollapsed]  = useState(false)

  // Período customizado
  const [customStart, setCustomStart] = useState('')
  const [customEnd,   setCustomEnd]   = useState('')
  const [customDates, setCustomDates] = useState<[Date, Date] | null>(null)

  const { data: dashData, loading: dashLoading, error: dashError, refresh } = useDashboardFinancial()

  // Hook para período customizado
  const {
    data:    customData,
    loading: customLoading,
    error:   customError,
  } = usePeriodFinancial(
    customDates ? customDates[0] : null,
    customDates ? customDates[1] : null
  )

  const handleCustomSearch = useCallback(() => {
    if (!customStart || !customEnd) return
    const start = new Date(customStart + 'T00:00:00')
    const end   = new Date(customEnd   + 'T23:59:59')
    if (start > end) return
    setCustomDates([start, end])
  }, [customStart, customEnd])

  // Seleciona os dados conforme aba ativa
  const currentSummary =
    activeTab === 'today'  ? dashData.today     :
    activeTab === 'week'   ? dashData.thisWeek  :
    activeTab === 'month'  ? dashData.thisMonth :
    customData

  const currentLoading =
    activeTab === 'custom' ? customLoading : dashLoading

  const currentError =
    activeTab === 'custom' ? customError : dashError

  return (
    <div className="rounded-2xl border border-white/8 bg-card shadow-card overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-primary" strokeWidth={1.75} />
          <h2 className="text-[15px] font-semibold text-foreground">Resumo Financeiro</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground"
            title="Atualizar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dashLoading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground"
            title={collapsed ? 'Expandir' : 'Recolher'}
          >
            {collapsed
              ? <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
              : <ChevronUp   className="w-3.5 h-3.5" strokeWidth={1.75} />
            }
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="px-5 pb-5 space-y-4">
          {/* ── Abas ── */}
          <div className="flex gap-1 bg-white/3 rounded-xl p-1">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={[
                  'flex-1 text-[12px] font-medium py-1.5 rounded-lg transition-all duration-150',
                  activeTab === tab.value
                    ? 'gradient-accent text-white shadow-button'
                    : 'text-muted-foreground hover:text-foreground',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Seletor de datas para período customizado ── */}
          {activeTab === 'custom' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Data início</Label>
                  <Input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="text-[12px] h-8"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Data fim</Label>
                  <Input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="text-[12px] h-8"
                  />
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleCustomSearch}
                disabled={!customStart || !customEnd || customLoading}
                className="w-full gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                {customLoading ? 'Buscando…' : 'Buscar período'}
              </Button>
            </div>
          )}

          {/* ── Conteúdo da aba ── */}
          <PeriodPanel
            summary={currentSummary}
            loading={currentLoading}
            error={currentError}
          />
        </div>
      )}
    </div>
  )
}

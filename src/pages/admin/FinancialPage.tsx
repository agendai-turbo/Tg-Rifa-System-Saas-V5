/**
 * FinancialPage — Controle Financeiro completo
 *
 * Seção 1: Resumo Geral por período (Hoje / Semana / Mês / Período customizado)
 * Seção 2: Financeiro por Ação — lista todas as rifas (ativas + encerradas)
 *          com os mesmos cálculos do RaffleFinancialModal
 */
import { useState, useCallback, useEffect } from 'react'
import { AdminLayout }          from '@/components/admin/AdminLayout'
import { useRaffles, useFinishedRaffles } from '@/hooks/useRaffle'
import { useRaffleFinancial, useDashboardFinancial, usePeriodFinancial } from '@/hooks/useFinancial'
import { customerService }      from '@/services/customerService'
import { Button } from '@/components/ui/button'
import { Input  } from '@/components/ui/input'
import { Label  } from '@/components/ui/label'
import { Badge  } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  DollarSign, TrendingUp, TrendingDown,
  Hash, Trophy, Calendar, RefreshCw,
  BarChart2, ChevronDown, ChevronUp,
  Lock, MessageCircle, Clock,
} from 'lucide-react'
import type { PeriodFinancialSummary, Raffle, RaffleFinancialSummary, Customer } from '@/types'

// ─────────────────────────────────────────────────────────────────────────────
// Sub-componentes reutilizáveis
// ─────────────────────────────────────────────────────────────────────────────

function MetricRow({
  icon: Icon, label, value, color = 'text-foreground',
}: { icon: React.ElementType; label: string; value: string; color?: string }) {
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

function PeriodPanel({ summary, loading, error }: {
  summary: PeriodFinancialSummary | null
  loading: boolean
  error:   string | null
}) {
  if (loading) return (
    <div className="flex justify-center py-8">
      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )
  if (error) return (
    <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
      <p className="text-[12px] text-destructive">{error}</p>
    </div>
  )
  if (!summary) return null

  const hasClosedDeduction = summary.prize_deduction > 0
  const isProfit    = summary.net_profit >= 0
  const profitColor = isProfit ? 'text-emerald-400' : 'text-red-400'
  const ProfitIcon  = isProfit ? TrendingUp : TrendingDown

  return (
    <div className="space-y-4">
      {/* Resultado destaque */}
      <div className={`rounded-2xl border px-5 py-4 flex items-center justify-between
        ${isProfit ? 'bg-emerald-500/8 border-emerald-500/20' : 'bg-red-500/8 border-red-500/20'}`}>
        <div className={`flex items-center gap-2 ${profitColor}`}>
          <ProfitIcon className="w-5 h-5" strokeWidth={1.75} />
          <span className="text-[14px] font-semibold">
            {hasClosedDeduction
              ? (isProfit ? 'Resultado (Lucro Líquido)' : 'Resultado (Prejuízo Líquido)')
              : 'Total Apurado (Entradas em Andamento)'}
          </span>
        </div>
        <span className={`text-[24px] font-bold ${profitColor}`}>
          {isProfit ? '' : '- '}{formatCurrency(Math.abs(summary.net_profit))}
        </span>
      </div>

      {/* Métricas */}
      <div className="rounded-xl border border-white/6 bg-white/2 px-4 divide-y divide-white/5">
        <MetricRow icon={DollarSign} label="Total Apurado"     value={formatCurrency(summary.gross_revenue)} />
        <MetricRow icon={Hash}       label="Números Vendidos"  value={String(summary.sold_tickets)} />
        {summary.prize_deduction > 0 && (
          <MetricRow icon={Trophy}     label="Prêmios (Ações Encerradas)" value={`- ${formatCurrency(summary.prize_deduction)}`} color="text-[#F5B92F]" />
        )}
      </div>

      {/* Por ação no período */}
      {summary.by_raffle.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
            Por Ação no Período
          </p>
          <div className="space-y-1.5">
            {summary.by_raffle.map((r) => {
              const isClosed = r.status === 'closed'
              return (
                <div key={r.raffle_id}
                  className="rounded-xl border border-white/6 bg-white/2 px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 truncate flex-1">
                    <span className="text-[13px] text-foreground truncate">{r.raffle_name}</span>
                    <Badge variant={isClosed ? "secondary" : "success"} className="text-[9px] shrink-0 py-0 px-1.5">
                      {isClosed ? 'Encerrada' : 'Ativa'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-muted-foreground">{r.sold_count} nº</span>
                    <span className={`text-[13px] font-semibold ${r.is_profit ? 'text-emerald-400' : 'text-red-400'}`}>
                      {isClosed ? (r.is_profit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(r.net_profit))}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {summary.by_raffle.length === 0 && summary.gross_revenue === 0 && (
        <p className="text-center text-[13px] text-muted-foreground py-4">
          Nenhuma receita confirmada neste período.
        </p>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// RaffleFinancialRow — linha expansível com resumo de uma rifa
// ─────────────────────────────────────────────────────────────────────────────

function RaffleFinancialRow({ raffle, closed = false }: { raffle: Raffle; closed?: boolean }) {
  const [open, setOpen] = useState(false)
  const { data, loading, error, refresh } = useRaffleFinancial(open ? raffle.id : null)

  return (
    <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
      {/* Header clicável */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-colors text-left gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          {closed && <Lock className="w-3.5 h-3.5 text-orange-400 shrink-0" strokeWidth={1.75} />}
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-foreground truncate">{raffle.name}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {raffle.total_numbers} números · {formatCurrency(raffle.ticket_price)}/nº · Sorteio {formatDate(raffle.draw_date)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {closed
            ? <Badge variant="secondary" className="text-[10px]">Encerrada</Badge>
            : <Badge variant="success"   className="text-[10px]">Ativa</Badge>
          }
          {open
            ? <ChevronUp   className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
            : <ChevronDown className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
          }
        </div>
      </button>

      {/* Conteúdo expandido */}
      {open && (
        <div className="border-t border-white/6 px-5 pb-5 pt-4 space-y-4">
          {loading && (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
              <p className="text-[12px] text-destructive">{error}</p>
            </div>
          )}
          {!loading && data && <RaffleFinancialDetail data={data} onRefresh={refresh} />}
        </div>
      )}
    </div>
  )
}

// Detalhe financeiro inline (mesma lógica do RaffleFinancialModal)
function RaffleFinancialDetail({ data, onRefresh }: {
  data: RaffleFinancialSummary
  onRefresh: () => void
}) {
  const isClosed    = data.status === 'closed'
  const isProfit    = data.is_profit
  const profitColor = isClosed ? (isProfit ? 'text-emerald-400' : 'text-red-400') : 'text-emerald-400'

  return (
    <div className="space-y-4">
      {/* Métricas em grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/8 bg-white/3 p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} />
            <p className="text-[10px] font-medium uppercase tracking-[0.05em]">Total Apurado</p>
          </div>
          <p className="text-[20px] font-bold text-emerald-400 leading-none">{formatCurrency(data.gross_revenue)}</p>
          <p className="text-[10px] text-muted-foreground">pedidos confirmados</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/3 p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Hash className="w-3.5 h-3.5" strokeWidth={1.75} />
            <p className="text-[10px] font-medium uppercase tracking-[0.05em]">Números Vendidos</p>
          </div>
          <p className="text-[20px] font-bold text-foreground leading-none">{data.sold_count}</p>
          <p className="text-[10px] text-muted-foreground">de {data.total_numbers} disponíveis</p>
        </div>
      </div>

      {/* Prêmio */}
      {data.prize_value !== null && data.prize_value > 0 && (
        <div className="rounded-xl border border-[#F5B92F]/20 bg-[#F5B92F]/5 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#F5B92F]">
            <Trophy className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span className="text-[12px] font-medium">
              Valor do Prêmio {isClosed ? '(deduzido)' : '(deduz no encerramento)'}
            </span>
          </div>
          <span className="text-[14px] font-bold text-[#F5B92F]">{formatCurrency(data.prize_value)}</span>
        </div>
      )}
      {data.prize_value === null && (
        <div className="rounded-xl border border-white/6 bg-white/2 px-4 py-2.5 flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
          <span className="text-[12px] text-muted-foreground">Valor do prêmio não informado — edite a ação para incluir.</span>
        </div>
      )}

      {/* Resultado */}
      <div className={`rounded-xl border px-4 py-3 flex items-center justify-between
        ${isClosed
          ? (isProfit ? 'bg-emerald-500/8 border-emerald-500/20' : 'bg-red-500/8 border-red-500/20')
          : 'bg-emerald-500/8 border-emerald-500/20'}`}>
        <div className={`flex items-center gap-2 ${profitColor}`}>
          <TrendingUp className="w-4 h-4" strokeWidth={1.75} />
          <span className="text-[13px] font-semibold">
            {isClosed ? (isProfit ? 'Lucro Líquido da Ação' : 'Prejuízo Líquido da Ação') : 'Entradas (Ação em Andamento)'}
          </span>
        </div>
        <span className={`text-[20px] font-bold ${profitColor}`}>
          {isClosed ? (isProfit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(data.net_profit))}
        </span>
      </div>

      {/* Detalhamento */}
      <div className="rounded-xl border border-white/6 bg-white/2 divide-y divide-white/6 text-[13px]">
        <div className="flex justify-between px-4 py-2.5">
          <span className="text-muted-foreground">Total Apurado</span>
          <span className="font-semibold text-emerald-400">{formatCurrency(data.gross_revenue)}</span>
        </div>
        {data.prize_value !== null && (
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-muted-foreground">{isClosed ? '(-) Prêmio Deduzido' : 'Prêmio da Ação'}</span>
            <span className="font-semibold text-[#F5B92F]">
              {isClosed ? '- ' : ''}{formatCurrency(data.prize_value)}
            </span>
          </div>
        )}
        <div className="flex justify-between px-4 py-2.5">
          <span className={`font-semibold ${profitColor}`}>
            {isClosed ? (isProfit ? 'Lucro Líquido' : 'Prejuízo Líquido') : 'Saldo de Entradas'}
          </span>
          <span className={`font-bold ${profitColor}`}>
            {isClosed ? (isProfit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(data.net_profit))}
          </span>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={onRefresh} className="gap-1.5 text-[12px]">
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          Atualizar
        </Button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Página principal
// ─────────────────────────────────────────────────────────────────────────────

type Tab = 'today' | 'week' | 'month' | 'custom'

const TABS: { value: Tab; label: string }[] = [
  { value: 'today',  label: 'Hoje'    },
  { value: 'week',   label: 'Semana'  },
  { value: 'month',  label: 'Mês'     },
  { value: 'custom', label: 'Período' },
]

export function FinancialPage() {
  // ── Abas do resumo geral ──────────────────────────────────
  const [activeTab,   setActiveTab]   = useState<Tab>('today')
  const [customStart, setCustomStart] = useState('')
  const [customEnd,   setCustomEnd]   = useState('')
  const [customDates, setCustomDates] = useState<[Date, Date] | null>(null)

  const { data: dashData, loading: dashLoading, error: dashError, refresh } = useDashboardFinancial()
  const { data: customData, loading: customLoading, error: customError } =
    usePeriodFinancial(customDates?.[0] ?? null, customDates?.[1] ?? null)

  const handleCustomSearch = useCallback(() => {
    if (!customStart || !customEnd) return
    const start = new Date(customStart + 'T00:00:00')
    const end   = new Date(customEnd   + 'T23:59:59')
    if (start > end) return
    setCustomDates([start, end])
  }, [customStart, customEnd])

  const currentSummary =
    activeTab === 'today'  ? dashData.today     :
    activeTab === 'week'   ? dashData.thisWeek  :
    activeTab === 'month'  ? dashData.thisMonth :
    customData

  const currentLoading = activeTab === 'custom' ? customLoading : dashLoading
  const currentError   = activeTab === 'custom' ? customError   : dashError

  // ── Rifas ativas e encerradas ─────────────────────────────
  const { raffles: activeRaffles,   loading: activeLoading }   = useRaffles()
  const { raffles: closedRaffles,   loading: closedLoading }   = useFinishedRaffles(true)
  const [showClosed, setShowClosed] = useState(false)

  // ── Pagamentos Pendentes (Fiados) ──────────────────────────
  const [defaulters, setDefaulters] = useState<Customer[]>([])
  const [defaultersLoading, setDefaultersLoading] = useState(false)

  const loadDefaulters = useCallback(async () => {
    setDefaultersLoading(true)
    try {
      const data = await customerService.getDefaulters()
      setDefaulters(data)
    } catch (err) {
      console.error('Erro ao carregar pagamentos pendentes:', err)
    } finally {
      setDefaultersLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDefaulters()
  }, [loadDefaulters])

  const handleRefreshAll = () => {
    refresh()
    loadDefaulters()
  }

  // Totalizador geral de pendências
  const totalPendingAmount = defaulters.reduce((acc, c) => {
    const customerOrders = c.orders ?? []
    return acc + customerOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)
  }, 0)

  return (
    <AdminLayout>
      <div className="space-y-8 max-w-3xl">

        {/* ── Cabeçalho ── */}
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
            <DollarSign className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
            Financeiro
          </h1>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="p-2 rounded-xl hover:bg-white/5 transition-colors text-muted-foreground"
            title="Atualizar"
          >
            <RefreshCw className={`w-4 h-4 ${dashLoading || defaultersLoading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
        </div>

        {/* ════════════════════════════════════════
            SEÇÃO 1 — Resumo Geral por Período
        ════════════════════════════════════════ */}
        <section className="space-y-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
            Resumo Geral
          </h2>

          {/* Abas */}
          <div className="flex gap-1 bg-white/3 rounded-xl p-1">
            {TABS.map((tab) => (
              <button key={tab.value} type="button" onClick={() => setActiveTab(tab.value)}
                className={[
                  'flex-1 text-[12px] font-medium py-2 rounded-lg transition-all duration-150',
                  activeTab === tab.value
                    ? 'gradient-accent text-white shadow-button'
                    : 'text-muted-foreground hover:text-foreground',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Seletor de período customizado */}
          {activeTab === 'custom' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Data início</Label>
                  <Input type="date" value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)} className="text-[12px] h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Data fim</Label>
                  <Input type="date" value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)} className="text-[12px] h-9" />
                </div>
              </div>
              <Button type="button" size="sm" onClick={handleCustomSearch}
                disabled={!customStart || !customEnd || customLoading} className="w-full gap-1.5">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                {customLoading ? 'Buscando…' : 'Buscar período'}
              </Button>
            </div>
          )}

          <PeriodPanel summary={currentSummary} loading={currentLoading} error={currentError} />
        </section>

        <div className="h-px bg-white/6" />

        {/* ════════════════════════════════════════
            SEÇÃO NOVA — CARD PAGAMENTOS PENDENTES
        ════════════════════════════════════════ */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-red-400 flex items-center gap-2">
              <Clock className="w-4 h-4" strokeWidth={1.75} />
              Pagamentos Pendentes (Fiados em Aberto)
            </h2>
            <Badge variant="outline" className="border-red-500/30 text-red-400 text-[11px]">
              A Receber: {formatCurrency(totalPendingAmount)}
            </Badge>
          </div>

          {defaultersLoading && (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {!defaultersLoading && defaulters.length === 0 && (
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center">
              <p className="text-[13px] text-emerald-400 font-medium">Nenhum pagamento pendente! Todas as contas estão em dia.</p>
            </div>
          )}

          {!defaultersLoading && defaulters.length > 0 && (
            <div className="space-y-3">
              {defaulters.flatMap((customer) => {
                const orders = customer.orders ?? []
                return orders.map((order) => {
                  const numbers = (order.ticket_numbers ?? [])
                    .map((n) => String(n).padStart(2, '0'))
                    .join(', ')

                  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  }).format(new Date(order.created_at))

                  const raffleName = order.raffle_name || 'Rifa Online'
                  const ticketStr = numbers ? `bilhete #${numbers}` : 'seu bilhete'
                  
                  // Mensagem personalizada solicitada pelo usuário
                  const msgText = `Olá, estou passando para acertar o ${ticketStr} da ${raffleName} comprado em ${formattedDate}. Valor total: ${formatCurrency(order.total_amount)}`
                  const whatsappLink = `https://wa.me/55${customer.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msgText)}`

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-red-500/35"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[14px] font-bold text-foreground truncate">{customer.name}</p>
                          <Badge variant="secondary" className="text-[10px] bg-red-500/15 border-red-500/30 text-red-400">
                            {raffleName}
                          </Badge>
                        </div>
                        <p className="text-[12px] text-muted-foreground">
                          Bilhetes: <strong className="text-blue-400 font-mono">#{numbers || '—'}</strong> · Compra: {formattedDate}
                        </p>
                        <p className="text-[13px] font-extrabold text-red-400">
                          Pendente: {formatCurrency(order.total_amount)}
                        </p>
                      </div>

                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto shrink-0"
                      >
                        <Button
                          type="button"
                          size="sm"
                          className="w-full sm:w-auto gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[12px] h-9 px-4 shadow-button"
                        >
                          <MessageCircle className="w-4 h-4" strokeWidth={2} />
                          Cobrar no WhatsApp
                        </Button>
                      </a>
                    </div>
                  )
                })
              })}
            </div>
          )}
        </section>

        <div className="h-px bg-white/6" />

        {/* ════════════════════════════════════════
            SEÇÃO 2 — Financeiro por Ação
        ════════════════════════════════════════ */}
        <section className="space-y-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-muted-foreground flex items-center gap-2">
            <BarChart2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            Financeiro por Ação
          </h2>

          {/* Rifas ativas */}
          {activeLoading && (
            <div className="flex justify-center py-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!activeLoading && activeRaffles.length === 0 && (
            <div className="rounded-2xl border border-white/6 bg-card p-8 text-center">
              <p className="text-[13px] text-muted-foreground">Nenhuma rifa ativa no momento.</p>
            </div>
          )}
          <div className="space-y-3">
            {activeRaffles.map((raffle) => (
              <RaffleFinancialRow key={raffle.id} raffle={raffle} />
            ))}
          </div>

          {/* Rifas encerradas (expansível) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                Ações Encerradas
              </p>
              <Button type="button" variant="outline" size="sm"
                className="gap-1.5 text-[12px]" onClick={() => setShowClosed((v) => !v)}>
                {showClosed
                  ? <><ChevronUp   className="w-3.5 h-3.5" strokeWidth={1.75} />Ocultar</>
                  : <><ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />Ver encerradas</>
                }
              </Button>
            </div>

            {showClosed && (
              <>
                {closedLoading && (
                  <div className="flex justify-center py-6">
                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {!closedLoading && closedRaffles.length === 0 && (
                  <div className="rounded-2xl border border-white/6 bg-card p-6 text-center">
                    <p className="text-[13px] text-muted-foreground">Nenhuma ação encerrada.</p>
                  </div>
                )}
                <div className="space-y-3">
                  {closedRaffles.map((raffle) => (
                    <RaffleFinancialRow key={raffle.id} raffle={raffle} closed />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

      </div>
    </AdminLayout>
  )
}

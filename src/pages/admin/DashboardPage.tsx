import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { OrderCard } from '@/components/admin/OrderCard'
import { DrawPanel } from '@/components/admin/DrawPanel'
import { PaymentMethodModal } from '@/components/admin/PaymentMethodModal'
import { useOrders } from '@/hooks/useOrders'
import { useRaffles } from '@/hooks/useRaffle'
import { useDashboardFinancial, usePeriodFinancial } from '@/hooks/useFinancial'
import { useTenantContext } from '@/context/TenantContext'
import { useAuth } from '@/hooks/useAuth'
import { analyticsService } from '@/services/analyticsService'
import { Button } from '@/components/ui/button'
import { Input }  from '@/components/ui/input'
import { Label }  from '@/components/ui/label'
import { Badge }  from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import {
  RefreshCw, ClipboardList, Trophy, ChevronDown, ChevronUp, Zap,
  BarChart2, Calendar, ShieldCheck, ArrowRight
} from 'lucide-react'
import type { OrderStatus, PaymentMethod } from '@/types'

const filters: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'confirmed', label: 'Confirmados' },
  { value: 'canceled', label: 'Cancelados' },
]

export function DashboardPage() {
  const { user } = useAuth()
  const { tenantId, tenant, isSuperAdminAccess } = useTenantContext()
  const isSuperAdmin = (user as any)?.app_metadata?.role === 'super_admin' || isSuperAdminAccess

  const { raffles } = useRaffles()
  const navigate = useNavigate()
  const [selectedRaffleId, setSelectedRaffleId] = useState<string>('')

  // Rastreia acesso ao painel do tenant
  useEffect(() => {
    if (tenantId) {
      analyticsService.trackView('tenant_store', tenantId, null, tenant?.slug)
    }
  }, [tenantId, tenant?.slug])

  // Passa o id da rifa selecionada para buscar apenas os pedidos daquela ação
  const activeRaffleId = selectedRaffleId || raffles[0]?.id

  const {
    orders, allOrders, loading, error,
    filterStatus, setFilterStatus,
    confirmOrderWithPayment, cancelOrder, refresh,
  } = useOrders(activeRaffleId)

  // Modal de confirmação de pagamento
  const [paymentModalOrderId,   setPaymentModalOrderId]   = useState<string | null>(null)
  const [paymentModalLoading,   setPaymentModalLoading]   = useState(false)

  const pendingOrder = paymentModalOrderId
    ? (orders.find((o) => o.id === paymentModalOrderId) ??
       allOrders.find((o) => o.id === paymentModalOrderId) ??
       null)
    : null

  const handleConfirmClick = (orderId: string) => {
    setPaymentModalOrderId(orderId)
  }

  const handlePaymentConfirm = async (method: PaymentMethod) => {
    if (!paymentModalOrderId) return
    setPaymentModalLoading(true)
    try {
      await confirmOrderWithPayment(paymentModalOrderId, method)
    } finally {
      setPaymentModalLoading(false)
      setPaymentModalOrderId(null)
    }
  }

  const countByStatus = (status: OrderStatus | 'all') =>
    status === 'all' ? allOrders.length : allOrders.filter((o) => o.status === status).length

  const activeRaffle = raffles.find((r) => r.id === activeRaffleId) ?? raffles[0] ?? null

  return (
    <>
    <AdminLayout>
      <div className="space-y-6">

        {/* ── Banner SuperAdmin SaaS ── */}
        {isSuperAdmin && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#131926] via-[#1A2338] to-[#131926] border border-emerald-500/30 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-white text-sm">Painel Master SuperAdmin SaaS</span>
                  <span className="px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Planos & Financeiro
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Gerencie Planos (ex: FreeTest 15 dias), Controle Financeiro SaaS com Gráficos e Clientes Ativos.
                </p>
              </div>
            </div>

            <Button
              onClick={() => navigate('/superadmin/dashboard')}
              className="bg-gradient-to-r from-primary to-emerald-500 hover:from-primary/90 hover:to-emerald-600 text-white font-bold text-xs px-4 h-9 rounded-xl shadow-md flex items-center gap-1.5 shrink-0"
            >
              Acessar SuperAdmin
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        {/* ── Seção de Sorteio ── */}
        {raffles.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-[15px] font-semibold flex items-center gap-2 text-foreground">
                <Trophy className="w-4 h-4 text-primary" strokeWidth={1.75} />
                Sorteio
              </h2>
              {raffles.length > 1 && (
                <div className="relative">
                  <select
                    value={activeRaffleId ?? ''}
                    onChange={(e) => setSelectedRaffleId(e.target.value)}
                    className="appearance-none text-[13px] border border-white/8 rounded-xl px-3 py-1.5 pr-8 bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    {raffles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                </div>
              )}
            </div>
            {activeRaffle && <DrawPanel raffle={activeRaffle} />}
          </div>
        )}

        {/* ── Card Expansível: Resumo Geral de Todas as Ações ── */}
        <GlobalSummaryAccordion />

        {/* ── Seção de Pedidos ── */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
              <ClipboardList className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
              Pedidos
            </h1>
            {raffles.length > 0 && (
              <div className="relative">
                <select
                  value={activeRaffleId ?? ''}
                  onChange={(e) => setSelectedRaffleId(e.target.value)}
                  className="appearance-none text-[12px] border border-white/8 rounded-xl px-3 py-1.5 pr-8 bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {raffles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => navigate('/admin/operator')}
              className="gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />
              Criar Novo Bilhete
            </Button>
            <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            label="Total"
            value={allOrders.length}
            color="text-foreground"
            bg="bg-white/5 border border-white/8"
          />
          <StatCard
            label="Pendentes"
            value={countByStatus('pending')}
            color="text-warning"
            bg="bg-warning/8 border border-warning/15"
          />
          <StatCard
            label="Confirmados"
            value={countByStatus('confirmed')}
            color="text-[#3DD16A]"
            bg="bg-[#3DD16A]/8 border border-[#3DD16A]/15"
          />
          <StatCard
            label="Cancelados"
            value={countByStatus('canceled')}
            color="text-destructive"
            bg="bg-destructive/8 border border-destructive/15"
          />
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilterStatus(f.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-all duration-150 ${
                filterStatus === f.value
                  ? 'gradient-accent text-white shadow-button'
                  : 'bg-white/5 border border-white/8 text-muted-foreground hover:bg-white/10 hover:text-foreground'
              }`}
            >
              {f.label}
              <Badge
                variant={filterStatus === f.value ? 'secondary' : 'secondary'}
                className={`text-[11px] py-0 px-1.5 ${
                  filterStatus === f.value ? 'bg-white/20 text-white border-white/20' : ''
                }`}
              >
                {countByStatus(f.value)}
              </Badge>
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && orders.length === 0 && (
          <div className="text-center py-14 text-muted-foreground">
            <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-20" strokeWidth={1.5} />
            <p className="text-[13px]">Nenhum pedido encontrado.</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onConfirmClick={handleConfirmClick}
              onCancel={cancelOrder}
            />
          ))}
        </div>
      </div>
    </AdminLayout>

    {/* Modal de seleção de tipo de pagamento */}
    {pendingOrder && (
      <PaymentMethodModal
        open={!!paymentModalOrderId}
        onClose={() => { if (!paymentModalLoading) setPaymentModalOrderId(null) }}
        onConfirm={handlePaymentConfirm}
        customerName={pendingOrder.customer_name}
        totalAmount={pendingOrder.total_amount}
      />
    )}
    </>
  )
}

// ─── Componente de Card Expansível de Resumo Geral ───────────────────────────
type PeriodTab = 'today' | 'week' | 'month' | 'custom'

function GlobalSummaryAccordion() {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<PeriodTab>('today')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [customDates, setCustomDates] = useState<[Date, Date] | null>(null)

  const { data: dashData, loading: dashLoading } = useDashboardFinancial()
  const { data: customData, loading: customLoading } = usePeriodFinancial(customDates?.[0] ?? null, customDates?.[1] ?? null)

  const handleCustomSearch = useCallback(() => {
    if (!customStart || !customEnd) return
    const start = new Date(customStart + 'T00:00:00')
    const end = new Date(customEnd + 'T23:59:59')
    if (start > end) return
    setCustomDates([start, end])
  }, [customStart, customEnd])

  const currentSummary =
    activeTab === 'today' ? dashData.today :
    activeTab === 'week' ? dashData.thisWeek :
    activeTab === 'month' ? dashData.thisMonth :
    customData

  const currentLoading = activeTab === 'custom' ? customLoading : dashLoading

  return (
    <div className="rounded-2xl border border-white/8 bg-card shadow-card overflow-hidden">
      {/* Botão Header Clicável */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-colors text-left gap-3 select-none"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <BarChart2 className="w-4 h-4" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[14px] font-bold text-foreground">Resumo Geral de Todas as Ações</p>
            <p className="text-[11px] text-muted-foreground">Classificado por Dia, Semana, Mês ou Período Customizado</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
            Financeiro Geral
          </Badge>
          {open ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" strokeWidth={2} />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" strokeWidth={2} />
          )}
        </div>
      </button>

      {/* Conteúdo Expandido */}
      {open && (
        <div className="border-t border-white/6 p-5 space-y-4 bg-white/2 animate-in fade-in duration-150">
          {/* Abas */}
          <div className="flex gap-1 bg-white/4 rounded-xl p-1">
            {[
              { value: 'today', label: 'Hoje' },
              { value: 'week', label: 'Semana' },
              { value: 'month', label: 'Mês' },
              { value: 'custom', label: 'Customizado' },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value as PeriodTab)}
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

          {/* Busca Customizada */}
          {activeTab === 'custom' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Data início</Label>
                  <Input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="text-[12px] h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Data fim</Label>
                  <Input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="text-[12px] h-9"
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
                {customLoading ? 'Consultando…' : 'Consultar Período'}
              </Button>
            </div>
          )}

          {currentLoading ? (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : currentSummary ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/8 bg-card p-3 space-y-1">
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase">Total Apurado</p>
                  <p className="text-[18px] font-bold text-emerald-400">{formatCurrency(currentSummary.gross_revenue)}</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-card p-3 space-y-1">
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase">Bilhetes Vendidos</p>
                  <p className="text-[18px] font-bold text-foreground">{currentSummary.sold_tickets}</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-card p-3 space-y-1">
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase">
                    {currentSummary.prize_deduction > 0 ? 'Lucro Líquido' : 'Saldo de Entradas'}
                  </p>
                  <p className={`text-[18px] font-bold ${currentSummary.net_profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {currentSummary.net_profit >= 0 ? (currentSummary.prize_deduction > 0 ? '' : '+ ') : '- '}
                    {formatCurrency(Math.abs(currentSummary.net_profit))}
                  </p>
                </div>
              </div>

              {/* Detalhamento por Ação */}
              {currentSummary.by_raffle.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Por Ação no Período</p>
                  <div className="space-y-1">
                    {currentSummary.by_raffle.map((r) => {
                      const isClosed = r.status === 'closed'
                      return (
                        <div key={r.raffle_id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-white/5 bg-card text-[12px]">
                          <div className="flex items-center gap-2 truncate flex-1">
                            <span className="font-medium text-foreground truncate">{r.raffle_name}</span>
                            <Badge variant={isClosed ? "secondary" : "success"} className="text-[9px] shrink-0 py-0 px-1.5">
                              {isClosed ? 'Encerrada' : 'Ativa'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-muted-foreground">{r.sold_count} nºs</span>
                            <span className={`font-bold ${r.is_profit ? 'text-emerald-400' : 'text-red-400'}`}>
                              {isClosed ? (r.is_profit ? '' : '- ') : '+ '}{formatCurrency(Math.abs(r.net_profit))}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-[12px] text-muted-foreground py-4">Nenhum registro para o período.</p>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  color,
  bg,
}: {
  label: string
  value: number
  color: string
  bg: string
}) {
  return (
    <div className={`rounded-2xl p-4 text-center ${bg}`}>
      <p className={`text-[28px] font-bold leading-none ${color}`}>{value}</p>
      <p className="text-[12px] font-medium text-muted-foreground mt-1.5 uppercase tracking-[0.04em]">
        {label}
      </p>
    </div>
  )
}

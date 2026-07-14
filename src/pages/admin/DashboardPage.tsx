import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { OrderCard } from '@/components/admin/OrderCard'
import { DrawPanel } from '@/components/admin/DrawPanel'
import { PaymentMethodModal } from '@/components/admin/PaymentMethodModal'
import { useOrders } from '@/hooks/useOrders'
import { useRaffles } from '@/hooks/useRaffle'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RefreshCw, ClipboardList, Trophy, ChevronDown, Zap } from 'lucide-react'
import type { OrderStatus, PaymentMethod } from '@/types'

const filters: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'confirmed', label: 'Confirmados' },
  { value: 'canceled', label: 'Cancelados' },
]

export function DashboardPage() {
  const {
    orders, allOrders, loading, error,
    filterStatus, setFilterStatus,
    confirmOrderWithPayment, cancelOrder, refresh,
  } = useOrders()

  const { raffles } = useRaffles()
  const navigate = useNavigate()
  const [selectedRaffleId, setSelectedRaffleId] = useState<string>('')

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

  const activeRaffle = raffles.find((r) => r.id === selectedRaffleId) ?? raffles[0] ?? null

  return (
    <>
    <AdminLayout>
      <div className="space-y-6">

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
                    value={selectedRaffleId || raffles[0]?.id}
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

        {/* ── Seção de Pedidos ── */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
            <ClipboardList className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
            Pedidos
          </h1>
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
            color="text-[#F5B92F]"
            bg="bg-[#F5B92F]/8 border border-[#F5B92F]/15"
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

import { useState } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { Trophy, Calendar, Hash, DollarSign } from 'lucide-react'
import { useRaffle } from '@/hooks/useRaffle'
import { useTickets } from '@/hooks/useTickets'
import { useOrders } from '@/hooks/useOrders'
import { useSettingsContext } from '@/context/SettingsContext'
import { TicketGrid } from '@/components/raffle/TicketGrid'
import { TicketLegend } from '@/components/raffle/TicketLegend'
import { CheckoutForm } from '@/components/raffle/CheckoutForm'
import { PixModal } from '@/components/raffle/PixModal'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Order } from '@/types'

export function RafflePage() {
  const { id } = useParams<{ id: string }>()
  const { raffle, loading: raffleLoading, error: raffleError } = useRaffle(id ?? '')
  const { tickets, loading: ticketsLoading, selectedNumbers, toggleNumber, clearSelection, quotaMap, setNumberQuota } =
    useTickets(raffle?.id ?? '')
  const { createOrder } = useOrders(raffle?.id)
  const { settings } = useSettingsContext()

  const [pixModal, setPixModal] = useState<{
    open: boolean
    order: Order | null
    numbers: number[]
  }>({ open: false, order: null, numbers: [] })

  if (!id) return <Navigate to="/" replace />

  if (raffleLoading || ticketsLoading)
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground text-[13px]">Carregando rifa...</p>
        </div>
      </div>
    )

  if (raffleError || !raffle)
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <p className="text-destructive text-[13px]">Rifa não encontrada.</p>
      </div>
    )

  const available = tickets.filter((t) => t.status === 'available').length
  const confirmed = tickets.filter((t) => t.status === 'confirmed').length
  const progress = raffle.total_numbers > 0
    ? (confirmed / raffle.total_numbers) * 100
    : 0

  const handleCheckout = async (name: string, whatsapp: string) => {
    const order = await createOrder({
      customer_name: name,
      customer_whatsapp: whatsapp,
      raffle_id: raffle.id,
      ticket_numbers: selectedNumbers,
      total_amount: selectedNumbers.reduce((sum, n) => {
        const quota = quotaMap[n] ?? 100
        return sum + raffle.ticket_price * (quota / 100)
      }, 0),
      quota_map: quotaMap,
    })
    setPixModal({ open: true, order, numbers: [...selectedNumbers] })
    clearSelection()
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-background pb-[10rem] md:pb-8">
      {/* Background glow */}
      <div className="absolute inset-x-0 top-0 h-64 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-48 rounded-full bg-primary/8 blur-[80px]" />
      </div>

      {/* ── Hero ── */}
      <div className="relative pt-10 pb-8 px-4 text-center">
        {/* Imagem da rifa (acima do título, apenas se existir) */}
        {raffle.image_url && (
          <div className="max-w-2xl mx-auto mb-6 rounded-2xl overflow-hidden border border-white/8 shadow-card">
            <img
              src={raffle.image_url}
              alt={raffle.name}
              className="w-full aspect-video object-cover"
              loading="eager"
            />
          </div>
        )}
        <div className="w-12 h-12 gradient-accent rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-accent">
          <Trophy className="w-6 h-6 text-white" strokeWidth={1.75} />
        </div>
        <h1 className="text-[20px] sm:text-[24px] md:text-[28px] font-bold tracking-tight text-foreground mb-1 break-words">
          {raffle.name}
        </h1>
        <p className="text-muted-foreground text-[13px]">Participe e concorra!</p>
      </div>

      <div className="max-w-2xl mx-auto px-4 space-y-5">
        {/* ── Info cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <InfoCard icon={Trophy} label="Prêmio" value={raffle.prize} accent="#F5B92F" />
          <InfoCard icon={DollarSign} label="Por número" value={formatCurrency(raffle.ticket_price)} accent="#F5581C" />
          <InfoCard icon={Hash} label="Disponíveis" value={String(available)} accent="#3DD16A" />
          <InfoCard icon={Calendar} label="Sorteio" value={formatDate(raffle.draw_date)} accent="#A0A0A5" />
        </div>

        {/* ── Progress ── */}
        <div className="rounded-2xl border border-white/6 bg-card p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground font-medium">
              Progresso
            </span>
            <span className="text-[12px] font-semibold text-foreground">
              {confirmed}/{raffle.total_numbers}
            </span>
          </div>
          <div className="w-full bg-white/6 rounded-full h-2 overflow-hidden">
            <div
              className="gradient-accent h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>{confirmed} vendidos</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>

        {/* ── Legend ── */}
        <TicketLegend />

        {/* ── Grid ── */}
        <TicketGrid
          tickets={tickets}
          selectedNumbers={selectedNumbers}
          quotaMap={quotaMap}
          ticketPrice={raffle.ticket_price}
          onToggle={toggleNumber}
          onSelectQuota={setNumberQuota}
        />

        {/* Desktop checkout */}
        {selectedNumbers.length > 0 && (
          <div className="hidden md:block">
            <CheckoutForm
              selectedNumbers={selectedNumbers}
              ticketPrice={raffle.ticket_price}
              raffleId={raffle.id}
              quotaMap={quotaMap}
              onSubmit={handleCheckout}
              onClear={clearSelection}
            />
          </div>
        )}
      </div>

      {/* Mobile fixed checkout */}
      <div className="md:hidden">
        <CheckoutForm
          selectedNumbers={selectedNumbers}
          ticketPrice={raffle.ticket_price}
          raffleId={raffle.id}
          quotaMap={quotaMap}
          onSubmit={handleCheckout}
          onClear={clearSelection}
        />
      </div>

      {/* PIX Modal */}
      {pixModal.open && pixModal.order && (
        <PixModal
          open={pixModal.open}
          onClose={() => setPixModal({ open: false, order: null, numbers: [] })}
          totalAmount={pixModal.order.total_amount}
          customerName={pixModal.order.customer_name}
          customerWhatsapp={pixModal.order.customer_whatsapp}
          selectedNumbers={pixModal.numbers}
          pixKey={settings.pix_key}
          whatsappNumber={settings.whatsapp_number}
        />
      )}
    </div>
  )
}

function InfoCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType
  label: string
  value: string
  accent: string
}) {
  return (
    <div className="rounded-2xl border border-white/6 bg-card p-3 flex flex-col items-center gap-1.5 text-center shadow-card">
      <Icon className="w-4 h-4 shrink-0" style={{ color: accent }} strokeWidth={1.75} />
      <span className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">{label}</span>
      <span className="text-[12px] font-semibold text-foreground leading-tight">{value}</span>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useParams, Navigate, Link } from 'react-router-dom'
import { ArrowRight, AlertCircle, Share2 } from 'lucide-react'
import { useRaffle } from '@/hooks/useRaffle'
import { useTickets } from '@/hooks/useTickets'
import { useOrders } from '@/hooks/useOrders'
import { useAffiliateRef } from '@/hooks/useAffiliateRef'
import { useSettingsContext } from '@/context/SettingsContext'
import { TicketGrid } from '@/components/raffle/TicketGrid'
import { TicketLegend } from '@/components/raffle/TicketLegend'
import { CheckoutForm } from '@/components/raffle/CheckoutForm'
import { PixModal } from '@/components/raffle/PixModal'
import { raffleService } from '@/services/raffleService'
import { analyticsService } from '@/services/analyticsService'
import { settingsService, type AppSettings } from '@/services/settingsService'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { Order, Raffle } from '@/types'

export function RafflePage() {
  const { id } = useParams<{ id: string }>()
  const { raffle, loading: raffleLoading, error: raffleError } = useRaffle(id ?? '')
  const { tickets, loading: ticketsLoading, selectedNumbers, toggleNumber, clearSelection, quotaMap, setNumberQuota } =
    useTickets(raffle?.id ?? '')
  const { createOrder } = useOrders(raffle?.id)
  const { affiliateSlug, affiliateId, affiliate } = useAffiliateRef(raffle?.tenant_id)
  const { settings: contextSettings } = useSettingsContext()
  const [raffleSettings, setRaffleSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    if (raffle?.tenant_id) {
      settingsService.getAll(raffle.tenant_id).then(setRaffleSettings).catch(() => {})
    }
  }, [raffle?.tenant_id])

  const settings = raffleSettings || contextSettings

  const [pixModal, setPixModal] = useState<{
    open: boolean
    order: Order | null
    numbers: number[]
  }>({ open: false, order: null, numbers: [] })

  // Estado para a rifa ativa mais recente (caso a atual esteja encerrada)
  const [latestActive, setLatestActive] = useState<Raffle | null>(null)
  const [latestLoading, setLatestLoading] = useState(false)

  const isClosed = Boolean(
    raffle && (raffle.status === 'closed' || raffle.deleted_at !== null)
  )

  useEffect(() => {
    if (raffle?.id) {
      analyticsService.trackView('raffle', raffle.tenant_id, raffle.id, raffle.slug)
    }
  }, [raffle?.id])

  useEffect(() => {
    if (isClosed) {
      setLatestLoading(true)
      raffleService
        .getLatestActive()
        .then(setLatestActive)
        .catch((err) => console.error('Erro ao buscar rifa ativa mais recente:', err))
        .finally(() => setLatestLoading(false))
    }
  }, [isClosed])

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

  // ── Se a rifa estiver encerrada/lixeira, exibe a tela de aviso de status ──
  if (isClosed) {
    const latestSlugOrId = latestActive ? (latestActive.slug ?? latestActive.id) : null

    return (
      <div className="min-h-screen min-h-[100dvh] bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-white/8 bg-card shadow-card p-6 text-center space-y-5 animate-in fade-in duration-300">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mx-auto text-orange-400">
            <AlertCircle className="w-7 h-7" strokeWidth={1.75} />
          </div>

          <div className="space-y-2">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-foreground tracking-tight">
              Essa Ação Não Está Mais Disponível
            </h1>
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              Esta ação (<strong className="text-foreground">{raffle.name}</strong>) foi encerrada pelo operador e não aceita mais novos bilhetes.
            </p>
          </div>

          <div className="pt-2">
            {latestLoading ? (
              <div className="flex items-center justify-center py-3">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : latestSlugOrId ? (
              <div className="space-y-3">
                <p className="text-[12px] font-medium text-emerald-400">
                  Há uma nova ação disponível para você participar!
                </p>
                <Button asChild className="w-full h-11 gap-2 font-semibold text-[14px]">
                  <Link to={`/rifa/${latestSlugOrId}`}>
                    <span>Ver Ação Disponível</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </Link>
                </Button>
              </div>
            ) : (
              <Button asChild variant="outline" className="w-full h-11">
                <Link to="/">
                  <span>Ver Página Inicial</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const available = tickets.filter((t) => t.status === 'available').length
  const confirmed = tickets.filter((t) => t.status === 'confirmed').length
  const progress = raffle.total_numbers > 0
    ? (confirmed / raffle.total_numbers) * 100
    : 0

  const handleCheckout = async (name: string, whatsapp: string) => {
    const order = await createOrder({
      tenant_id: raffle.tenant_id,
      customer_name: name,
      customer_whatsapp: whatsapp,
      raffle_id: raffle.id,
      ticket_numbers: selectedNumbers,
      total_amount: selectedNumbers.reduce((sum, n) => {
        const quota = quotaMap[n] ?? 100
        return sum + raffle.ticket_price * (quota / 100)
      }, 0),
      quota_map: quotaMap,
      affiliate_id: affiliateId,
      affiliate_slug: affiliateSlug,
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
        {affiliate && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium animate-in fade-in slide-in-from-top-2 duration-300">
            <Share2 className="w-3.5 h-3.5" />
            <span>Indicado por <strong>{affiliate.name}</strong></span>
          </div>
        )}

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
        <h1 className="text-[20px] sm:text-[24px] md:text-[28px] font-bold tracking-tight text-foreground mb-1 break-words">
          {raffle.name}
        </h1>
        <p className="text-muted-foreground text-[13px]">Participe e concorra!</p>
      </div>

      <div className="max-w-2xl mx-auto px-4 space-y-5">
        {/* ── Info cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/6 bg-card p-3.5 space-y-1">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-[0.04em]">Prêmio</p>
            <p className="text-[14px] font-semibold text-foreground truncate">{raffle.prize}</p>
          </div>
          <div className="rounded-2xl border border-white/6 bg-card p-3.5 space-y-1">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-[0.04em]">Valor por Número</p>
            <p className="text-[14px] font-semibold text-foreground">{formatCurrency(raffle.ticket_price)}</p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/6 bg-card p-3.5 space-y-1">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-[0.04em]">Data do Sorteio</p>
            <p className="text-[14px] font-semibold text-foreground">
              {raffle.draw_type === 'sold_out'
                ? 'Ao vender tudo'
                : formatDate(raffle.draw_date)}
            </p>
          </div>
        </div>

        {/* ── Progress bar ── */}
        <div className="rounded-2xl border border-white/6 bg-card p-4 space-y-2">
          <div className="flex justify-between text-[12px]">
            <span className="text-muted-foreground">Progresso das vendas</span>
            <span className="font-semibold text-foreground">{progress.toFixed(0)}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/6 overflow-hidden">
            <div
              className="h-full gradient-accent rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground pt-0.5">
            <span>{confirmed} confirmados</span>
            <span>{available} disponíveis</span>
          </div>
        </div>

        {/* ── Grid Legend ── */}
        <TicketLegend />

        {/* ── Ticket Grid ── */}
        <TicketGrid
          tickets={tickets}
          selectedNumbers={selectedNumbers}
          ticketPrice={raffle.ticket_price}
          onToggle={toggleNumber}
          quotaMap={quotaMap}
          onSelectQuota={setNumberQuota}
        />
      </div>

      {/* ── Floating checkout / bar ── */}
      {selectedNumbers.length > 0 && (
        <CheckoutForm
          selectedNumbers={selectedNumbers}
          ticketPrice={raffle.ticket_price}
          raffleId={raffle.id}
          onSubmit={handleCheckout}
          onClear={clearSelection}
          quotaMap={quotaMap}
        />
      )}

      {/* ── Pix Modal ── */}
      {pixModal.order && (
        <PixModal
          open={pixModal.open}
          onClose={() => setPixModal({ open: false, order: null, numbers: [] })}
          totalAmount={pixModal.order.total_amount}
          customerName={pixModal.order.customer_name}
          customerWhatsapp={pixModal.order.customer_whatsapp}
          selectedNumbers={pixModal.numbers}
          pixKey={settings.pix_key || ''}
          whatsappNumber={settings.whatsapp_number || ''}
        />
      )}
    </div>
  )
}

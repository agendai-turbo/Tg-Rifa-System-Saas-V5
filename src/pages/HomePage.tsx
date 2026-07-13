import { Link } from 'react-router-dom'
import { Trophy, Calendar, Ticket } from 'lucide-react'
import { useRaffles }          from '@/hooks/useRaffle'
import { useSettingsContext }  from '@/context/SettingsContext'
import { Button }              from '@/components/ui/button'
import { Badge }               from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'

export function HomePage() {
  const { raffles, loading, error } = useRaffles()
  const { settings }                = useSettingsContext()

  const companyName = settings.company_name || 'Rifa Online'
  const logoUrl     = settings.logo_url     || ''

  return (
    <div className="min-h-screen bg-background">
      {/* Background glow */}
      <div className="absolute inset-x-0 top-0 h-64 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-48 rounded-full bg-primary/10 blur-[80px]" />
      </div>

      {/* ── Hero ── */}
      <div className="relative pt-16 pb-12 px-4 text-center">
        {/* Logo da empresa ou ícone padrão */}
        {logoUrl ? (
          <div className="w-14 h-14 rounded-2xl overflow-hidden mx-auto mb-5 shadow-accent bg-white/5 border border-white/8 flex items-center justify-center">
            <img
              src={logoUrl}
              alt={companyName}
              className="w-full h-full object-contain p-1"
            />
          </div>
        ) : (
          <div className="w-14 h-14 gradient-accent rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-accent">
            <Ticket className="w-7 h-7 text-white" strokeWidth={1.75} />
          </div>
        )}
        <h1 className="text-[28px] md:text-[34px] font-extrabold tracking-tight text-foreground mb-2">
          {companyName}
        </h1>
        <p className="text-muted-foreground text-[13px]">
          Escolha sua rifa e concorra a prêmios incríveis
        </p>
      </div>

      {/* ── Content ── */}
      <div className="max-w-2xl mx-auto px-4 pb-12">
        {loading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-center">
            <p className="text-[13px] text-destructive">Erro ao carregar rifas: {error}</p>
          </div>
        )}

        {!loading && raffles.length === 0 && (
          <div className="text-center py-16 text-muted-foreground space-y-3">
            <Ticket className="w-12 h-12 mx-auto opacity-20" strokeWidth={1.5} />
            <p className="text-[13px]">Nenhuma rifa disponível no momento.</p>
          </div>
        )}

        <div className="space-y-4">
          {raffles.map((raffle) => (
            <div
              key={raffle.id}
              className="rounded-2xl border border-white/6 bg-card shadow-card hover:border-white/12 hover:shadow-card-hover transition-all duration-200 overflow-hidden"
            >
              {/* ── Imagem da rifa (acima do título) ── */}
              {raffle.image_url && (
                <div className="w-full aspect-video overflow-hidden">
                  <img
                    src={raffle.image_url}
                    alt={raffle.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}

              <div className="p-5">
                {/* Title row */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <h2 className="text-[15px] font-semibold text-foreground leading-snug">
                    {raffle.name}
                  </h2>
                  <Badge variant="success" className="shrink-0">Ativa</Badge>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-3 gap-3 mb-5">
                  <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/4 border border-white/6 py-3 px-2 text-center">
                    <Trophy className="w-4 h-4 text-[#F5B92F] shrink-0" strokeWidth={1.75} />
                    <span className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                      Prêmio
                    </span>
                    <span className="text-[12px] font-semibold text-foreground leading-tight truncate w-full text-center">
                      {raffle.prize}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/4 border border-white/6 py-3 px-2 text-center">
                    <Ticket className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
                    <span className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                      Por nº
                    </span>
                    <span className="text-[12px] font-semibold text-foreground">
                      {formatCurrency(raffle.ticket_price)}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/4 border border-white/6 py-3 px-2 text-center">
                    <Calendar className="w-4 h-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
                    <span className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                      Sorteio
                    </span>
                    <span className="text-[12px] font-semibold text-foreground">
                      {formatDate(raffle.draw_date)}
                    </span>
                  </div>
                </div>

                <Button asChild className="w-full">
                  <Link to={`/rifa/${raffle.slug ?? raffle.id}`}>Ver números e participar</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

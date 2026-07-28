/**
 * AffiliateDashboardPage
 * Dashboard exclusivo do Afiliado/Influenciador.
 * Rota: /portal/afiliado/dashboard  ou  /:slug/portal/afiliado/dashboard
 *
 * Features:
 *  - Header com logo do admin + nome do afiliado + botão sair
 *  - Link rápido da cartela (com cópia em 1 clique)
 *  - Infográfico gamificado: Hoje / Esta Semana / Este Mês / Total
 *  - Lista de todos os pedidos com status (PAGO / PENDENTE)
 */
import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAffiliateAuth } from '@/hooks/useAffiliateAuth'
import {
  affiliateService,
  type AffiliateSaleRow,
  type AffiliateSalesStats,
} from '@/services/affiliateService'
import { settingsService }    from '@/services/settingsService'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  LogOut, Copy, Check, Ticket, TrendingUp,
  Calendar, CalendarDays, CalendarRange, Infinity as InfinityIcon,
  Users, ExternalLink, RefreshCw, ShoppingBag,
} from 'lucide-react'

/* ─── helpers ─────────────────────────────────────────────── */
const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  confirmed:  { label: 'PAGO',      cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
  pending:    { label: 'PENDENTE',  cls: 'bg-amber-500/15   text-amber-400   border-amber-500/25'   },
  cancelled:  { label: 'CANCELADO', cls: 'bg-red-500/15     text-red-400     border-red-500/25'     },
  payment_pending: { label: 'FIADO', cls: 'bg-sky-500/15    text-sky-400     border-sky-500/25'    },
}

/* ─── stat card ───────────────────────────────────────────── */
interface StatCardProps {
  icon:     React.ReactNode
  label:    string
  sublabel: string
  tickets:  number
  revenue:  number
  orders:   number
  accent:   string  // tailwind color class for icon bg/text
  delay:    number
}

function StatCard({ icon, label, sublabel, tickets, revenue, orders, accent, delay }: StatCardProps) {
  return (
    <div
      className="rounded-2xl border border-white/8 bg-card/70 backdrop-blur-md p-4 space-y-3 relative overflow-hidden
                 hover:border-white/15 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      {/* Glow de fundo */}
      <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-20 ${accent.replace('text-', 'bg-')}`} />

      <div className="flex items-center justify-between relative">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</p>
          <p className="text-[10px] text-muted-foreground/60 mt-0.5">{sublabel}</p>
        </div>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent.replace('text-', 'bg-').replace('400', '500/15')} border ${accent.replace('text-', 'border-').replace('400', '500/25')}`}>
          <span className={accent}>{icon}</span>
        </div>
      </div>

      <div className="relative space-y-1">
        <p className={`text-2xl font-black ${accent} leading-none`}>
          {tickets}
          <span className="text-xs font-normal text-muted-foreground ml-1">bilhetes</span>
        </p>
        <p className="text-sm font-semibold text-foreground">{formatCurrency(revenue)}</p>
        <p className="text-[10px] text-muted-foreground">{orders} {orders === 1 ? 'pedido' : 'pedidos'} confirmados</p>
      </div>
    </div>
  )
}

/* ─── main page ───────────────────────────────────────────── */
export function AffiliateDashboardPage() {
  const { slug }       = useParams<{ slug?: string }>()
  const { session, loading: authLoading, logout } = useAffiliateAuth()
  const navigate       = useNavigate()

  const [sales,        setSales]       = useState<AffiliateSaleRow[]>([])
  const [stats,        setStats]       = useState<AffiliateSalesStats | null>(null)
  const [loadingData,  setLoadingData] = useState(true)
  const [refreshing,   setRefreshing]  = useState(false)
  const [copied,       setCopied]      = useState(false)

  // Branding do admin responsável
  const [companyName, setCompanyName] = useState('')
  const [logoUrl,     setLogoUrl]     = useState('')

  // Redireciona se não autenticado
  useEffect(() => {
    if (!authLoading && !session) {
      const loginPath = slug ? `/${slug}/portal/afiliado` : '/portal/afiliado'
      navigate(loginPath, { replace: true })
    }
  }, [session, authLoading, navigate, slug])

  // Carrega branding
  useEffect(() => {
    if (!session) return
    const loadBrand = async () => {
      try {
        const settings = await settingsService.getAll(session.tenantId)
        setCompanyName(settings.company_name || 'Painel do Afiliado')
        setLogoUrl(settings.logo_url || '')
      } catch { /* silencioso */ }
    }
    loadBrand()
  }, [session])

  // Carrega dados de vendas
  const loadData = useCallback(async () => {
    if (!session) return
    try {
      const [salesData, statsData] = await Promise.all([
        affiliateService.getSalesByAffiliate(
          session.affiliate.id,
          session.affiliate.slug,
          session.tenantId,
        ),
        affiliateService.getSalesStats(
          session.affiliate.id,
          session.affiliate.slug,
          session.tenantId,
        ),
      ])
      setSales(salesData)
      setStats(statsData)
    } catch (err) {
      console.error('[AffiliateDashboard] Erro ao carregar dados:', err)
    } finally {
      setLoadingData(false)
      setRefreshing(false)
    }
  }, [session])

  useEffect(() => { loadData() }, [loadData])

  const handleRefresh = () => {
    setRefreshing(true)
    loadData()
  }

  const handleLogout = () => {
    logout()
    const loginPath = slug ? `/${slug}/portal/afiliado` : '/portal/afiliado'
    navigate(loginPath, { replace: true })
  }

  // Link de indicação do afiliado
  const getAffiliateLink = () => {
    const origin = window.location.origin
    if (slug) return `${origin}/${slug}/a/${session?.affiliate.slug}`
    return `${origin}/a/${session?.affiliate.slug}`
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (authLoading || (!session && authLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!session) return null

  const affiliateLink = getAffiliateLink()

  return (
    <div className="min-h-screen bg-background pb-12 relative overflow-x-hidden">
      {/* ── Background glow ── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-primary/5 blur-[100px]" />
      </div>

      {/* ─────────────────────── HEADER ─────────────────────── */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/6">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* Logo + nome */}
          <div className="flex items-center gap-3 min-w-0">
            {logoUrl ? (
              <div className="w-8 h-8 rounded-xl overflow-hidden bg-white/5 border border-white/10 shrink-0">
                <img src={logoUrl} alt={companyName} className="w-full h-full object-contain p-0.5" />
              </div>
            ) : (
              <div className="w-8 h-8 gradient-accent rounded-xl flex items-center justify-center shrink-0">
                <Ticket className="w-4 h-4 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate leading-none">
                {companyName || 'Portal do Afiliado'}
              </p>
              <p className="text-[10px] text-muted-foreground truncate leading-none mt-0.5">
                {session.affiliate.name}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
              title="Atualizar dados"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="h-8 rounded-lg flex items-center gap-1.5 px-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 text-xs font-medium transition-all"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* ─────────────────────── CONTENT ─────────────────────── */}
      <main className="max-w-2xl mx-auto px-4 pt-6 space-y-6">

        {/* ── Saudação ── */}
        <div
          className="animate-in fade-in slide-in-from-top-4 duration-500"
          style={{ animationFillMode: 'both' }}
        >
          <h1 className="text-xl font-black text-foreground">
            Olá, {session.affiliate.name.split(' ')[0]}! 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Aqui estão suas vendas e indicações.
          </p>
        </div>

        {/* ── Link de indicação ── */}
        <div
          className="rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-3 animate-in fade-in duration-500"
          style={{ animationDelay: '100ms', animationFillMode: 'both' }}
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-primary/15 flex items-center justify-center">
              <ExternalLink className="w-3.5 h-3.5 text-primary" />
            </div>
            <p className="text-xs font-bold text-foreground uppercase tracking-wider">Seu Link de Indicação</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 bg-background rounded-xl border border-white/10 px-3 py-2">
              <p className="text-xs font-mono text-primary truncate select-all">{affiliateLink}</p>
            </div>
            <button
              onClick={() => handleCopy(affiliateLink)}
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-all
                          ${copied
                            ? 'bg-emerald-500/15 border border-emerald-500/25 text-emerald-400'
                            : 'bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20'
                          }`}
              title="Copiar link"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Compartilhe este link. Apenas compras concluídas via ele são contabilizadas para sua comissão.
          </p>
        </div>

        {/* ── Infográfico de Vendas (Stats Cards) ── */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">Suas Vendas Confirmadas</h2>
          </div>

          {loadingData ? (
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-white/8 bg-card/70 h-32 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <StatCard
                icon={<Calendar className="w-4 h-4" />}
                label="Hoje"
                sublabel={new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                tickets={stats?.today.tickets ?? 0}
                revenue={stats?.today.revenue ?? 0}
                orders={stats?.today.orders ?? 0}
                accent="text-sky-400"
                delay={0}
              />
              <StatCard
                icon={<CalendarDays className="w-4 h-4" />}
                label="Esta Semana"
                sublabel="Dom → Sáb"
                tickets={stats?.this_week.tickets ?? 0}
                revenue={stats?.this_week.revenue ?? 0}
                orders={stats?.this_week.orders ?? 0}
                accent="text-violet-400"
                delay={80}
              />
              <StatCard
                icon={<CalendarRange className="w-4 h-4" />}
                label="Este Mês"
                sublabel={new Date().toLocaleDateString('pt-BR', { month: 'long' })}
                tickets={stats?.this_month.tickets ?? 0}
                revenue={stats?.this_month.revenue ?? 0}
                orders={stats?.this_month.orders ?? 0}
                accent="text-amber-400"
                delay={160}
              />
              <StatCard
                icon={<InfinityIcon className="w-4 h-4" />}
                label="Total Geral"
                sublabel="Desde o início"
                tickets={stats?.all_time.tickets ?? 0}
                revenue={stats?.all_time.revenue ?? 0}
                orders={stats?.all_time.orders ?? 0}
                accent="text-emerald-400"
                delay={240}
              />
            </div>
          )}
        </div>

        {/* ── Comissão a Receber ── */}
        {!loadingData && stats && session.affiliate.commission_value > 0 && (
          <div
            className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-center gap-4 animate-in fade-in duration-500"
            style={{ animationDelay: '320ms', animationFillMode: 'both' }}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
              <span className="text-lg">💰</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80">Comissão Total A Receber</p>
              <p className="text-xl font-black text-amber-400 leading-tight">
                {session.affiliate.commission_type === 'percentage'
                  ? formatCurrency((stats.all_time.revenue * session.affiliate.commission_value) / 100)
                  : formatCurrency(stats.all_time.tickets * session.affiliate.commission_value)
                }
              </p>
              <p className="text-[10px] text-muted-foreground">
                {session.affiliate.commission_type === 'percentage'
                  ? `${session.affiliate.commission_value}% sobre as vendas confirmadas`
                  : `${formatCurrency(session.affiliate.commission_value)} por bilhete vendido`
                }
              </p>
            </div>
          </div>
        )}

        {/* ── Lista de Vendas ── */}
        <div
          className="animate-in fade-in duration-500"
          style={{ animationDelay: '360ms', animationFillMode: 'both' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">Histórico de Indicações</h2>
            </div>
            <span className="text-[11px] text-muted-foreground bg-white/4 border border-white/8 rounded-full px-2 py-0.5">
              {sales.length} pedidos
            </span>
          </div>

          {loadingData ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-card/60 border border-white/6 animate-pulse" />
              ))}
            </div>
          ) : sales.length === 0 ? (
            <div className="py-12 rounded-2xl border border-dashed border-white/10 bg-card/40 text-center space-y-2">
              <Users className="w-8 h-8 text-muted-foreground/30 mx-auto" />
              <p className="text-sm font-medium text-muted-foreground">Nenhuma indicação ainda</p>
              <p className="text-xs text-muted-foreground/60">
                Compartilhe seu link para começar a receber comissões!
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/8 bg-card/60 overflow-hidden">
              {/* Header da tabela — só em sm+ */}
              <div className="hidden sm:grid grid-cols-[1fr_1fr_auto_auto] gap-3 px-4 py-2.5 bg-white/3 border-b border-white/6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Comprador</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Ação/Rifa</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Valor</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Status</span>
              </div>

              {/* Rows */}
              <div className="divide-y divide-white/5">
                {sales.map((sale) => {
                  const statusInfo = STATUS_LABELS[sale.status] ?? {
                    label: sale.status.toUpperCase(),
                    cls: 'bg-white/10 text-muted-foreground border-white/20',
                  }

                  return (
                    <div
                      key={sale.id}
                      className="px-4 py-3 hover:bg-white/2 transition-colors"
                    >
                      {/* Mobile layout */}
                      <div className="sm:hidden space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground truncate">
                            {sale.customer_name}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="truncate">{sale.raffle_title}</span>
                          <span className="font-semibold text-foreground shrink-0 ml-2">
                            {formatCurrency(sale.total_amount)}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground/60">
                          {formatDate(sale.created_at)} · {sale.tickets_count} {sale.tickets_count === 1 ? 'bilhete' : 'bilhetes'}
                        </p>
                      </div>

                      {/* Desktop layout */}
                      <div className="hidden sm:grid grid-cols-[1fr_1fr_auto_auto] gap-3 items-center">
                        <div>
                          <p className="text-sm font-semibold text-foreground truncate">{sale.customer_name}</p>
                          <p className="text-[11px] text-muted-foreground">{formatDate(sale.created_at)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-foreground truncate">{sale.raffle_title}</p>
                          <p className="text-[11px] text-muted-foreground">{sale.tickets_count} {sale.tickets_count === 1 ? 'bilhete' : 'bilhetes'}</p>
                        </div>
                        <p className="text-sm font-semibold text-foreground text-right">
                          {formatCurrency(sale.total_amount)}
                        </p>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${statusInfo.cls}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="text-center space-y-1 pt-4">
          <p className="text-[11px] text-muted-foreground/50">
            {companyName} · Portal do Afiliado
          </p>
          <p className="text-[10px] text-muted-foreground/30">
            Apenas pedidos com status <strong>PAGO</strong> contabilizam comissão
          </p>
        </div>
      </main>
    </div>
  )
}

/**
 * AffiliateLoginPage
 * Página de login exclusiva para Afiliados/Influenciadores.
 * Rota: /portal/afiliado  ou  /:slug/portal/afiliado
 *
 * - Busca a logo e nome do admin pelo slug do tenant (quando disponível)
 * - Autentica via email + SHA-256(senha) contra public.affiliates
 * - Armazena sessão em localStorage e redireciona para o dashboard
 */
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAffiliateAuth } from '@/hooks/useAffiliateAuth'
import { settingsService } from '@/services/settingsService'
import { supabase } from '@/lib/supabase'
import { Lock, Ticket, Eye, EyeOff, Users } from 'lucide-react'

export function AffiliateLoginPage() {
  const { slug }          = useParams<{ slug?: string }>()
  const { session, loading: authLoading, login } = useAffiliateAuth()
  const navigate          = useNavigate()

  const [email,      setEmail]      = useState('')
  const [password,   setPassword]   = useState('')
  const [showPass,   setShowPass]   = useState(false)
  const [error,      setError]      = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Branding do admin responsável
  const [companyName, setCompanyName] = useState('Portal do Afiliado')
  const [logoUrl,     setLogoUrl]     = useState('')
  const [brandLoading, setBrandLoading] = useState(true)

  const dashboardPath = slug
    ? `/${slug}/portal/afiliado/dashboard`
    : '/portal/afiliado/dashboard'

  // Redireciona se já autenticado
  useEffect(() => {
    if (!authLoading && session) {
      navigate(dashboardPath, { replace: true })
    }
  }, [session, authLoading, navigate, dashboardPath])

  // Busca branding do tenant pelo slug
  useEffect(() => {
    const loadBrand = async () => {
      try {
        if (slug) {
          // Busca tenant_id pelo slug
          const { data: tenant } = await supabase
            .from('tenants')
            .select('id')
            .eq('slug', slug)
            .maybeSingle()

          if (tenant?.id) {
            const settings = await settingsService.getAll(tenant.id)
            setCompanyName(settings.company_name || 'Portal do Afiliado')
            setLogoUrl(settings.logo_url || '')
          }
        } else {
          // Sem slug — mantém o padrão
        }
      } catch {
        // branding padrão
      } finally {
        setBrandLoading(false)
      }
    }
    loadBrand()
  }, [slug])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(dashboardPath, { replace: true })
    } catch (err) {
      setError((err as Error).message || 'Email ou senha incorretos.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* ── Background glows ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/6 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full bg-emerald-500/5 blur-[80px]" />
      </div>

      {/* ── Floating badge ── */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[11px] text-muted-foreground bg-white/4 border border-white/8 rounded-full px-3 py-1">
        <Users className="w-3 h-3 text-primary" />
        <span>Portal Exclusivo do Afiliado</span>
      </div>

      <div className="relative w-full max-w-sm">
        {/* ── Brand mark ── */}
        <div className="text-center mb-8">
          {brandLoading ? (
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/8 mx-auto mb-4 animate-pulse" />
          ) : logoUrl ? (
            <div className="w-16 h-16 rounded-2xl overflow-hidden mx-auto mb-4 shadow-lg bg-white/5 flex items-center justify-center border border-white/10">
              <img src={logoUrl} alt={companyName} className="w-full h-full object-contain p-1" />
            </div>
          ) : (
            <div className="w-16 h-16 gradient-accent rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
              <Ticket className="w-8 h-8 text-white" />
            </div>
          )}

          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {brandLoading ? <span className="block w-40 h-6 bg-white/5 rounded animate-pulse mx-auto" /> : companyName}
          </h1>
          <p className="text-muted-foreground text-[13px] mt-1.5">
            Acesse o seu painel de indicações
          </p>
        </div>

        {/* ── Card ── */}
        <div className="rounded-2xl border border-white/8 bg-card/90 backdrop-blur-md shadow-2xl p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="aff-email" className="text-xs font-semibold text-foreground block">
                Email
              </label>
              <input
                id="aff-email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                className="w-full h-11 px-3.5 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-all"
              />
            </div>

            {/* Senha */}
            <div className="space-y-1.5">
              <label htmlFor="aff-password" className="text-xs font-semibold text-foreground block">
                Senha
              </label>
              <div className="relative">
                <input
                  id="aff-password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full h-11 px-3.5 pr-11 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3.5 py-2.5 flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
                <p className="text-[12px] text-destructive leading-relaxed">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm
                         hover:bg-primary/90 active:scale-[0.98] transition-all shadow-md shadow-primary/25
                         disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Entrando…</span>
                </>
              ) : (
                'Entrar no Portal'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-muted-foreground/60 mt-6">
          Acesso restrito aos afiliados cadastrados pelo administrador
        </p>
      </div>
    </div>
  )
}

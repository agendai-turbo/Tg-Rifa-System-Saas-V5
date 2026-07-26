import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { globalSettingsService } from '@/services/globalSettingsService'
import { superAdminService } from '@/services/superAdminService'
import { authService } from '@/services/authService'
import { analyticsService } from '@/services/analyticsService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ShieldCheck,
  Zap,
  DollarSign,
  Smartphone,
  Lock,
  MessageCircle,
  Award,
  ArrowRight,
  Sparkles,
  UserCheck,
  Building2
} from 'lucide-react'

export function HomePage() {
  const { signIn, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [whatsappPhone, setWhatsappPhone] = useState('5511999999999')

  // Carrega número de contato da tabela global_settings (leitura pública, sem auth)
  useEffect(() => {
    analyticsService.trackView('home')
    globalSettingsService.getAll().then((gs) => {
      if (gs.whatsapp_number) setWhatsappPhone(gs.whatsapp_number.replace(/\D/g, ''))
    }).catch(() => {})
  }, [])

  // Redirecionamento automático caso o usuário já esteja logado
  useEffect(() => {
    if (!authLoading && user) {
      handleRedirectForUser(user.id, user.email || '')
    }
  }, [user, authLoading])

  const handleRedirectForUser = async (userId: string, userEmail: string) => {
    // Busca app_metadata para checar role de superadmin
    try {
      const { data: { user: freshUser } } = await supabase.auth.getUser()
      const role = (freshUser as any)?.app_metadata?.role
      if (role === 'super_admin') {
        navigate('/superadmin/dashboard', { replace: true })
        return
      }
    } catch { /* ignora e tenta por tenant */ }

    try {
      const tenant = await superAdminService.getTenantByUserId(userId, userEmail)
      if (tenant && tenant.slug) {
        navigate(`/${tenant.slug}/admin/dashboard`, { replace: true })
      } else {
        navigate('/admin/dashboard', { replace: true })
      }
    } catch {
      navigate('/admin/dashboard', { replace: true })
    }
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setIsSubmitting(true)
    try {
      await signIn(email, password)
      const session = await authService.getSession()
      const userId = session?.user?.id || ''
      await handleRedirectForUser(userId, email)
    } catch (err: any) {
      setLoginError('Credenciais inválidas. Verifique seu e-mail e senha.')
    } finally {
      setIsSubmitting(false)
    }
  }


  // URL do WhatsApp montada a partir do número carregado do global_settings
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
    'Olá! Gostaria de saber mais sobre o TG Rifas System e criar minha plataforma de rifas.'
  )}`

  return (
    <div className="min-h-screen bg-[#070A0F] text-foreground font-sans selection:bg-emerald-500 selection:text-white relative overflow-hidden">
      {/* ── GLOWS DE FUNDO DE ALTO NIVEL UI/UX ── */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-b from-emerald-500/15 via-primary/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-[40%] right-[-10%] w-[500px] h-[500px] bg-teal-500/10 blur-[160px] pointer-events-none rounded-full" />

      {/* ── HEADER DA HOME PAGE ── */}
      <header className="relative z-20 border-b border-white/10 bg-[#0A0D14]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo-rifa-system.png"
              alt="Rifa System Logo"
              className="h-12 w-auto object-contain"
            />
            <div>
              <span className="text-lg font-black tracking-tight text-white flex items-center gap-1.5">
                Rifa <span className="text-emerald-400">System</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                Plataforma SaaS Profissional
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#login-section"
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-white/5 border border-white/10 transition-all"
            >
              Já é Cliente?
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-slate-950 transition-all shadow-md shadow-emerald-500/25"
            >
              <MessageCircle className="w-4 h-4" />
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* ── HERO SECTION ── */}
      <section className="relative z-10 pt-16 md:pt-24 pb-16 px-4 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-6 animate-pulse">
          <Sparkles className="w-4 h-4" />
          Tecnologia Completa para Rifas Online & Físicas
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white tracking-tight leading-[1.1] mb-6">
          TG Rifas <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">System.</span>
        </h1>

        <p className="text-lg md:text-2xl text-slate-300 font-medium max-w-3xl mx-auto mb-10 leading-relaxed">
          Tenha total controle de suas ações com segurança e organização
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-extrabold text-base transition-all shadow-xl shadow-emerald-500/30 flex items-center justify-center gap-3 group"
          >
            <MessageCircle className="w-5 h-5" />
            Criar Minha Plataforma
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </a>

          <a
            href="#login-section"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#131926] hover:bg-[#1A2234] border border-white/10 text-white font-bold text-base transition-all flex items-center justify-center gap-2"
          >
            <UserCheck className="w-5 h-5 text-emerald-400" />
            Acessar Painel
          </a>
        </div>
      </section>

      {/* ── SEÇÃO PRODUTO ── */}
      <section className="relative z-10 py-16 px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-xs uppercase font-extrabold tracking-widest text-emerald-400 mb-2">
            PRODUTO & FUNCIONALIDADES
          </h2>
          <p className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Gerenciamento de Rifas Completo
          </p>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl mx-auto">
            Tudo o que você precisa para operar com lucratividade, agilidade e autonomia total.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1: Modo Operador */}
          <div className="p-6 rounded-3xl bg-[#101522]/90 border border-white/10 hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-5 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Modo Operador</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Você mesmo emite o bilhete rapidamente para vendas físicas, fiadas ou de balcão com total controle.
            </p>
          </div>

          {/* Card 2: Cartela Online */}
          <div className="p-6 rounded-3xl bg-[#101522]/90 border border-white/10 hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-5 group-hover:scale-110 transition-transform">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Cartela Online</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Seu cliente escolhe sozinho os números, efetua a compra e você só aprova o pagamento com 1 clique.
            </p>
          </div>

          {/* Card 3: Controle Financeiro */}
          <div className="p-6 rounded-3xl bg-[#101522]/90 border border-white/10 hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-5 group-hover:scale-110 transition-transform">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Controle Financeiro</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Com controle rigoroso de Pagamentos Pendentes, arrecadação bruta e margem de lucro em tempo real.
            </p>
          </div>

          {/* Card 4: Logomarca da Sua Empresa */}
          <div className="p-6 rounded-3xl bg-[#101522]/90 border border-white/10 hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-5 group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Logo Marca da Sua Empresa</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sua marca em destaque absoluto em todas as telas, comprovantes e no topo da cartela online.
            </p>
          </div>

          {/* Card 5: Cartela Online Personalizada */}
          <div className="p-6 rounded-3xl bg-[#101522]/90 border border-white/10 hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl md:col-span-2 lg:col-span-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-5 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Cartela Online Personalizada</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Página exclusiva com a sua identidade visual, suporte a fotos em alta definição do prêmio, filtros de cotas (meia cota / cota cheia) e cálculo transparente para os participantes.
            </p>
          </div>
        </div>
      </section>

      {/* ── SEÇÃO QUEM SOMOS ── */}
      <section className="relative z-10 py-16 px-4 max-w-5xl mx-auto">
        <div className="p-8 md:p-12 rounded-3xl bg-gradient-to-br from-[#101625] to-[#0A0E18] border border-emerald-500/20 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
            <div className="space-y-4 text-center md:text-left">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                Quem Somos
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                TG Rifa System
              </h2>
              <p className="text-base text-slate-300 max-w-xl font-medium">
                Especialista em Gerenciamento de Rifas Online e Física
              </p>
            </div>

            <div className="shrink-0 p-6 rounded-2xl bg-[#161D2E] border border-white/10 text-center min-w-[240px]">
              <Award className="w-10 h-10 text-amber-400 mx-auto mb-2" />
              <span className="text-3xl font-black text-white block">
                +500
              </span>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mt-1">
                Ações Realizadas com Sucesso
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── SEÇÃO CTA: ENTRE EM CONTATO ── */}
      <section className="relative z-10 py-12 px-4 max-w-4xl mx-auto text-center">
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-[#0F1826] to-teal-950/40 border border-emerald-500/30 shadow-xl space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Pronto para impulsionar suas ações com segurança total?
          </h2>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Fale diretamente com nossa equipe de atendimento no WhatsApp para tirar dúvidas e configurar seu sistema.
          </p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-base transition-all shadow-lg shadow-emerald-500/30"
          >
            <MessageCircle className="w-5 h-5" />
            Entre em Contato via WhatsApp
          </a>
        </div>
      </section>

      {/* ── ULTIMO CARD: JÁ É CADASTRADO? ENTRE NO SEU PAINEL ── */}
      <section id="login-section" className="relative z-10 py-16 px-4 max-w-md mx-auto">
        <div className="p-8 rounded-3xl bg-[#0F1420] border border-emerald-500/30 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold text-white">Já é Cadastrado?</h3>
            <p className="text-xs text-slate-400 font-medium">
              Entre no seu Painel Administrativo
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="home-email" className="text-xs text-slate-300 font-medium">
                Seu E-mail
              </Label>
              <Input
                id="home-email"
                type="email"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#070A0F] border-white/10 text-white h-11 text-sm focus:border-emerald-500 focus:ring-emerald-500/20"
                required
                autoComplete="username"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="home-password" className="text-xs text-slate-300 font-medium">
                Sua Senha
              </Label>
              <Input
                id="home-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-[#070A0F] border-white/10 text-white h-11 text-sm focus:border-emerald-500 focus:ring-emerald-500/20"
                required
                autoComplete="current-password"
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium text-center">
                {loginError}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-emerald-500/25 transition-all"
            >
              {isSubmitting ? 'Acessando...' : 'Acessar Meu Painel'}
            </Button>
          </form>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="relative z-10 border-t border-white/10 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} TG Rifas System. Todos os direitos reservados.</p>
      </footer>
    </div>
  )
}

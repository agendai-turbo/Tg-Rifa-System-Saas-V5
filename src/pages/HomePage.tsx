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
  ArrowRight,
  Sparkles,
  UserCheck,
  Building2,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Flame,
  Check,
  CheckCircle
} from 'lucide-react'

export function HomePage() {
  const { signIn, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [whatsappPhone, setWhatsappPhone] = useState('5511999999999')
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  // Carrega número de contato da tabela global_settings (leitura pública, sem auth)
  useEffect(() => {
    analyticsService.trackView('home')
    globalSettingsService
      .getAll()
      .then((gs) => {
        if (gs.whatsapp_number) setWhatsappPhone(gs.whatsapp_number.replace(/\D/g, ''))
      })
      .catch(() => {})
  }, [])

  // Redirecionamento automático caso o usuário já esteja logado
  useEffect(() => {
    if (!authLoading && user) {
      handleRedirectForUser(user.id, user.email || '')
    }
  }, [user, authLoading])

  const handleRedirectForUser = async (userId: string, userEmail: string) => {
    try {
      const {
        data: { user: freshUser },
      } = await supabase.auth.getUser()
      const role = (freshUser as any)?.app_metadata?.role
      if (role === 'super_admin') {
        navigate('/superadmin/dashboard', { replace: true })
        return
      }
    } catch {
      /* ignora e tenta por tenant */
    }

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

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index)
  }

  // URL do WhatsApp montada a partir do número carregado do global_settings
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
    'Olá! Gostaria de saber mais sobre o TG Rifas System e criar minha plataforma de rifas.'
  )}`

  const faqItems = [
    {
      q: 'Como funciona a criação da minha plataforma de rifas?',
      a: 'Após fechar seu acesso, nossa equipe configura seu sistema com seu link exclusivo, sua logomarca e dados de pagamento. Você recebe o acesso ao painel imediatamente e já pode criar e vender suas rifas.',
    },
    {
      q: 'Preciso entender de programação ou tecnologia para gerenciar?',
      a: 'Não! O TG Rifa System foi desenhado do zero para ser ultra intuitivo. Você pode cadastrar rifas, acompanhar pagamentos e aprovar comprovantes em poucos toques, direto pelo celular ou computador.',
    },
    {
      q: 'Como funciona a baixa automática de pagamentos via PIX?',
      a: 'O participante gera o QR Code PIX na sua cartela online. Assim que ele realiza o pagamento no banco, o sistema reconhece a transação em menos de 3 segundos e altera o status da cota de reservada para paga automaticamente.',
    },
    {
      q: 'Posso vender cotas físicas e fiadas no mesmo sistema?',
      a: 'Sim! Com o exclusivo Modo Operador, você ou seus vendedores podem emitir bilhetes de balcão e registrar vendas fiadas. O sistema mantém tudo organizado no Painel de Inadimplentes.',
    },
    {
      q: 'A marca e o logo serão da minha empresa (White-Label)?',
      a: 'Sim, total personalização! O sistema carrega o nome do seu negócio, sua logomarca no topo da cartela, nos bilhetes dos clientes e nos comprovantes em PDF.',
    },
    {
      q: 'Como funciona a garantia de 7 dias?',
      a: 'Se dentro de 7 dias você achar que o sistema não atendeu às suas expectativas ou necessidades, nós devolvemos 100% do valor pago. Risco zero para você testar!',
    },
  ]

  return (
    <div className="min-h-screen bg-dark-mesh text-foreground font-sans selection:bg-[#00E676] selection:text-black relative overflow-hidden">
      {/* ── GLOWS DE FUNDO DARK UI NEON ── */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-gradient-to-b from-[#00E676]/15 via-emerald-500/10 to-transparent blur-[160px] pointer-events-none rounded-full" />
      <div className="absolute top-[35%] right-[-10%] w-[600px] h-[600px] bg-[#00E676]/10 blur-[180px] pointer-events-none rounded-full" />
      <div className="absolute top-[70%] left-[-10%] w-[500px] h-[500px] bg-teal-500/10 blur-[160px] pointer-events-none rounded-full" />

      {/* ── HEADER DA HOME PAGE ── */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#06090F]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00E676] to-emerald-600 flex items-center justify-center text-black font-black shadow-[0_0_15px_rgba(0,230,118,0.4)]">
              <Zap className="w-6 h-6 fill-black" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-white flex items-center gap-1.5">
                TG Rifa <span className="text-[#00E676]">System</span>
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
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black bg-[#00E676] hover:bg-[#00C853] text-black transition-all shadow-[0_0_20px_rgba(0,230,118,0.35)] hover:scale-105 active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-black" />
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* ── HERO SECTION ── */}
      <section className="relative z-10 pt-16 md:pt-24 pb-20 px-4 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00E676]/10 border border-[#00E676]/30 text-[#00E676] text-xs font-extrabold uppercase tracking-wider mb-8 animate-pulse shadow-[0_0_15px_rgba(0,230,118,0.2)]">
          <Sparkles className="w-4 h-4" />
          TECNOLOGIA ANTI-DUPLICIDADE & PIX AUTOMÁTICO
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white tracking-tight leading-[1.08] mb-8">
          O Método Prático para Você{' '}
          <span className="bg-gradient-to-r from-[#00E676] via-emerald-300 to-teal-400 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(0,230,118,0.3)]">
            Criar, Vender & Lucrar no WhatsApp
          </span>{' '}
          Todos os Dias.
        </h1>

        <p className="text-lg md:text-2xl text-slate-300 font-medium max-w-3xl mx-auto mb-10 leading-relaxed">
          Sem risco de cotas duplicadas, sem descontrole de fiados e com recebimento via PIX instantâneo direto no seu painel.
        </p>

        {/* Chips de Prova Técnica */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10 text-xs font-bold text-slate-300">
          <div className="px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#00E676]" />
            Baixa PIX Automática
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#00E676]" />
            Bloqueio Anti-Duplicidade
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-[#00E676]" />
            100% Mobile First
          </div>
        </div>

        {/* Botões de Ação Principais */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-lg mx-auto">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-9 py-4.5 rounded-2xl bg-[#00E676] hover:bg-[#00C853] text-black font-black text-base transition-all shadow-[0_0_35px_rgba(0,230,118,0.4)] flex items-center justify-center gap-3 group hover:scale-105 active:scale-95"
          >
            <MessageCircle className="w-5 h-5 fill-black" />
            QUERO CRIAR MINHA PLATAFORMA
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </a>

          <a
            href="#login-section"
            className="w-full sm:w-auto px-8 py-4.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white font-bold text-base transition-all flex items-center justify-center gap-2"
          >
            <UserCheck className="w-5 h-5 text-[#00E676]" />
            Acessar Painel
          </a>
        </div>
      </section>

      {/* ── SEÇÃO PAS: DOR x SOLUÇÃO (ANTES x DEPOIS) ── */}
      <section className="relative z-10 py-16 px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs uppercase font-extrabold tracking-widest text-[#00E676] block mb-2">
            O FIM DA DESORGANIZAÇÃO
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Por que 92% dos organizadores perdem dinheiro com planilhas e papel?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* LADO 1: ANTES (A DOR) */}
          <div className="p-8 rounded-3xl bg-red-950/15 border border-red-500/20 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-bold uppercase">
              ⚠️ O jeito antigo e arriscado
            </div>
            <h3 className="text-xl font-bold text-white">Vender no Caderno ou Planilha Manual</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                Cotas vendidas em duplicidade gerando constrangimento e estorno de dinheiro.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                Horas perdidas conferindo comprovantes bancários no extrato do PIX.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                Vendas fiadas esquecidas que saem do seu próprio bolso no final da ação.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                Falta de credibilidade visual que faz os clientes desconfiarem do sorteio.
              </li>
            </ul>
          </div>

          {/* LADO 2: DEPOIS (A SOLUÇÃO) */}
          <div className="p-8 rounded-3xl bg-[#00E676]/10 border border-[#00E676]/30 space-y-4 shadow-[0_0_30px_rgba(0,230,118,0.1)]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E676]/20 text-[#00E676] text-xs font-extrabold uppercase">
              ✨ Com o TG Rifa System
            </div>
            <h3 className="text-xl font-bold text-white">Plataforma Autônoma & Profissional</h3>
            <ul className="space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <Check className="w-5 h-5 text-[#00E676] shrink-0" />
                Bloqueio automático de cota no exato milissegundo da reserva.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-5 h-5 text-[#00E676] shrink-0" />
                Baixa PIX instantânea que libera a cota para o cliente sozinho.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-5 h-5 text-[#00E676] shrink-0" />
                Painel de Inadimplência com cobrança em 1 clique via WhatsApp.
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-5 h-5 text-[#00E676] shrink-0" />
                Sua própria marca, fotos em HD dos prêmios e transparência auditada.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ── SEÇÃO PRODUTO & FUNCIONALIDADES EXTRAÍDAS ── */}
      <section className="relative z-10 py-16 px-4 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-xs uppercase font-extrabold tracking-widest text-[#00E676] block mb-2">
            SISTEMA COMPLETO DE GERENCIAMENTO
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Tudo o que você precisa para operar com 100% de controle
          </h2>
          <p className="text-base text-slate-400 mt-3 max-w-2xl mx-auto font-medium">
            Desenvolvido por quem entende o mercado de rifas digitais e físicas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1: Modo Operador */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 01
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] mb-5 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">Modo Operador (Vendas Físicas)</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Emitir bilhetes de balcão, fiados ou via vendedores de rua com apenas 3 toques na tela, mantendo o caixa centralizado.
            </p>
          </div>

          {/* Card 2: Cartela Online */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 02
            </div>
            <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-5 group-hover:scale-110 transition-transform">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">Cartela Online & Cotas Cheias</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Seu cliente escolhe os números sozinho, aplica descontos de pacotes e paga no PIX sem precisar que você esteja online.
            </p>
          </div>

          {/* Card 3: Controle Financeiro */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 03
            </div>
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-5 group-hover:scale-110 transition-transform">
              <DollarSign className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">Gestão de Inadimplência</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Monitore reservas pendentes prestes a vencer e cobre automaticamente por WhatsApp antes de liberar a cota para outro.
            </p>
          </div>

          {/* Card 4: Sua Marca Própria */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 04
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-5 group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">Sua Marca em Destaque (White Label)</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sua logomarca, nome do seu negócio e comprovantes em PDF totalmente personalizados com a sua identidade visual.
            </p>
          </div>

          {/* Card 5: CRM & Notificações */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 05
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#00E676]/15 border border-[#00E676]/30 flex items-center justify-center text-[#00E676] mb-5 group-hover:scale-110 transition-transform">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">CRM & Notificação WhatsApp</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Envie lembretes de reserva, links diretos de pagamento e confirmações de compra com 1 clique para o WhatsApp do cliente.
            </p>
          </div>

          {/* Card 6: Auditoria & Transparência */}
          <div className="p-7 rounded-3xl bg-[#0C121E]/90 border border-white/10 hover:border-[#00E676]/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(0,230,118,0.15)] relative overflow-hidden">
            <div className="absolute top-4 right-4 text-xs font-black px-2.5 py-1 rounded-full bg-[#00E676]/10 text-[#00E676] border border-[#00E676]/20">
              MOD 06
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-5 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-white mb-2">Histórico & Logs Auditáveis</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Registro inviolável de cada cota comprada, IP do comprador, horário e comprovante para garantir 100% de transparência.
            </p>
          </div>
        </div>
      </section>

      {/* ── COMO FUNCIONA (PASSO A PASSO INTERATIVO) ── */}
      <section className="relative z-10 py-16 px-4 max-w-6xl mx-auto border-t border-white/10">
        <div className="text-center mb-14">
          <span className="text-xs uppercase font-extrabold tracking-widest text-[#00E676] block mb-2">
            PASSO A PASSO SIMPLES
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Como funciona na prática em 4 etapas
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-3xl bg-[#0A0F1A] border border-white/10 text-center relative">
            <div className="w-10 h-10 rounded-full bg-[#00E676] text-black font-black flex items-center justify-center mx-auto mb-4 text-sm shadow-[0_0_15px_rgba(0,230,118,0.4)]">
              1
            </div>
            <h4 className="font-bold text-white mb-2 text-base">Crie sua Rifa</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cadastre o nome do prêmio, fotos em alta qualidade, valor por cota e regulamento em menos de 2 minutos.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0A0F1A] border border-white/10 text-center relative">
            <div className="w-10 h-10 rounded-full bg-[#00E676] text-black font-black flex items-center justify-center mx-auto mb-4 text-sm shadow-[0_0_15px_rgba(0,230,118,0.4)]">
              2
            </div>
            <h4 className="font-bold text-white mb-2 text-base">Compartilhe o Link</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Envie seu link exclusivo nos grupos de WhatsApp, Instagram e Facebook para os participantes escolherem as cotas.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0A0F1A] border border-white/10 text-center relative">
            <div className="w-10 h-10 rounded-full bg-[#00E676] text-black font-black flex items-center justify-center mx-auto mb-4 text-sm shadow-[0_0_15px_rgba(0,230,118,0.4)]">
              3
            </div>
            <h4 className="font-bold text-white mb-2 text-base">Receba via PIX</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              O comprador gera o QR Code PIX e o sistema faz a baixa instantânea e envia o comprovante de reserva.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0A0F1A] border border-white/10 text-center relative">
            <div className="w-10 h-10 rounded-full bg-[#00E676] text-black font-black flex items-center justify-center mx-auto mb-4 text-sm shadow-[0_0_15px_rgba(0,230,118,0.4)]">
              4
            </div>
            <h4 className="font-bold text-white mb-2 text-base">Sorteie & Entregue</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Realize o sorteio auditado com total transparência e entregue o prêmio com a comemoração registrada!
            </p>
          </div>
        </div>
      </section>

      {/* ── SELO DE GARANTIA INCONDICIONAL 7 DIAS ── */}
      <section className="relative z-10 py-16 px-4 max-w-4xl mx-auto text-center">
        <div className="p-10 rounded-3xl bg-gradient-to-b from-[#0E1726] to-[#070D17] border border-[#00E676]/30 shadow-[0_0_40px_rgba(0,230,118,0.1)] relative overflow-hidden">
          <div className="w-24 h-24 rounded-full bg-[#00E676]/10 border-2 border-[#00E676] text-[#00E676] flex flex-col items-center justify-center mx-auto mb-6 shadow-[0_0_25px_rgba(0,230,118,0.3)]">
            <span className="text-3xl font-black leading-none">7</span>
            <span className="text-[9px] font-extrabold uppercase tracking-tighter">DIAS</span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">
            GARANTIA INCONDICIONAL DE 7 DIAS
          </h3>

          <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed mb-6 font-medium">
            Testou a plataforma e por qualquer motivo sentiu que não é para você? Nós devolvemos 100% do seu dinheiro sem perguntas ou burocracia. O risco é todo nosso.
          </p>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00E676]/10 text-[#00E676] text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            100% de Satisfação ou Seu Dinheiro de Volta
          </div>
        </div>
      </section>

      {/* ── ESTATÍSTICAS / PROVA SOCIAL ── */}
      <section className="relative z-10 py-12 px-4 max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
            <span className="text-3xl sm:text-4xl font-black text-white block mb-1">
              +500
            </span>
            <span className="text-xs font-bold text-[#00E676] uppercase tracking-wider">
              Ações Criadas
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
            <span className="text-3xl sm:text-4xl font-black text-white block mb-1">
              R$ 1.5M+
            </span>
            <span className="text-xs font-bold text-[#00E676] uppercase tracking-wider">
              Movimentados
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
            <span className="text-3xl sm:text-4xl font-black text-white block mb-1">
              99.9%
            </span>
            <span className="text-xs font-bold text-[#00E676] uppercase tracking-wider">
              Disponibilidade
            </span>
          </div>

          <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
            <span className="text-3xl sm:text-4xl font-black text-white block mb-1">
              &lt; 3 seg
            </span>
            <span className="text-xs font-bold text-[#00E676] uppercase tracking-wider">
              Baixa PIX
            </span>
          </div>
        </div>
      </section>

      {/* ── CARD DE OFERTA E PRICING (CONVERSÃO) ── */}
      <section className="relative z-10 py-16 px-4 max-w-3xl mx-auto">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-b from-[#0D1525] via-[#080E1A] to-[#050912] border-2 border-[#00E676]/40 shadow-[0_0_50px_rgba(0,230,118,0.2)] text-center relative overflow-hidden">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00E676]/10 border border-[#00E676]/40 text-[#00E676] text-xs font-black uppercase tracking-wider mb-6">
            <Flame className="w-4 h-4 fill-[#00E676]" />
            OFERTA DE ACESSO COMPLETO
          </div>

          <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-2">
            Adquira sua Plataforma Rifa System
          </h3>

          <p className="text-sm text-slate-300 mb-8 max-w-lg mx-auto">
            Tenha seu sistema próprio de rifas configurado com seu link e logomarca com suporte prioritário via WhatsApp.
          </p>

          <div className="space-y-3.5 text-left max-w-md mx-auto mb-10 bg-white/[0.02] p-6 rounded-2xl border border-white/10">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Painel Administrativo Completo com Multi-Tenant</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Modo Operador para Vendas Físicas e Balcão</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Cartela Online Responsiva com Fotos em HD</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Controle de Inadimplência e Arrecadação Bruta</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Comprovantes e Bilhetes em PDF Personalizados</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle className="w-5 h-5 text-[#00E676] shrink-0" />
              <span>Garantia de 7 Dias + Suporte no WhatsApp</span>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-3 w-full py-5 rounded-2xl bg-[#00E676] hover:bg-[#00C853] text-black font-black text-base sm:text-lg transition-all shadow-[0_0_35px_rgba(0,230,118,0.4)] hover:scale-105 active:scale-95"
          >
            <MessageCircle className="w-6 h-6 fill-black" />
            QUERO DESTRAVAR MEU ACESSO AGORA
          </a>
        </div>
      </section>

      {/* ── SEÇÃO FAQ ACORDEÃO (OBJEÇÕES) ── */}
      <section className="relative z-10 py-16 px-4 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs uppercase font-extrabold tracking-widest text-[#00E676] block mb-2">
            TIRE SUAS DÚVIDAS
          </span>
          <h2 className="text-3xl font-black text-white tracking-tight">
            Perguntas Frequentes (FAQ)
          </h2>
        </div>

        <div className="space-y-4">
          {faqItems.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <div
                key={idx}
                className="rounded-2xl bg-[#0B101B] border border-white/10 overflow-hidden transition-colors"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-white text-base hover:text-[#00E676] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-[#00E676] shrink-0" />
                    {item.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[#00E676] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm text-slate-300 leading-relaxed border-t border-white/[0.05]">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* ── PAINEL DE LOGIN INTEGRADO PARA CLIENTES ── */}
      <section id="login-section" className="relative z-10 py-20 px-4 max-w-md mx-auto">
        <div className="p-8 rounded-3xl bg-[#090E17] border border-[#00E676]/30 shadow-[0_0_40px_rgba(0,230,118,0.12)] space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#00E676]/15 text-[#00E676] flex items-center justify-center mx-auto border border-[#00E676]/30 shadow-[0_0_15px_rgba(0,230,118,0.2)]">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-black text-white">Já é Cadastrado?</h3>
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
                className="bg-[#05080E] border-white/10 text-white h-12 text-sm focus:border-[#00E676] focus:ring-[#00E676]/20"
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
                className="bg-[#05080E] border-white/10 text-white h-12 text-sm focus:border-[#00E676] focus:ring-[#00E676]/20"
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
              className="w-full h-12 bg-[#00E676] hover:bg-[#00C853] text-black font-black text-sm rounded-xl shadow-[0_0_20px_rgba(0,230,118,0.3)] transition-all"
            >
              {isSubmitting ? 'Acessando Painel...' : 'Acessar Meu Painel'}
            </Button>
          </form>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="relative z-10 border-t border-white/10 py-10 text-center text-xs text-slate-500 space-y-2">
        <p>© {new Date().getFullYear()} TG Rifas System. Todos os direitos reservados.</p>
        <p className="text-[11px] text-slate-600">
          Tecnologia SaaS em Gerenciamento de Rifas & Cotas Online.
        </p>
      </footer>
    </div>
  )
}

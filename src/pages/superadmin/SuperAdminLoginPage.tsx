import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { globalSettingsService } from '@/services/globalSettingsService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ShieldCheck, Lock, Eye, EyeOff } from 'lucide-react'

/** Verifica se um usuário Supabase é SuperAdmin via app_metadata.role */
function isSuperAdminUser(appMeta: Record<string, any> | null | undefined): boolean {
  if (!appMeta) return false
  return appMeta['role'] === 'super_admin'
}

export function SuperAdminLoginPage() {
  const { signIn, signOut, user, loading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [brandName, setBrandName] = useState('TG Rifas System')

  useEffect(() => {
    globalSettingsService.getAll().then((gs) => {
      if (gs.saas_company_name) setBrandName(gs.saas_company_name)
    }).catch(() => {})
  }, [])

  // Se já está logado e é superadmin → redireciona diretamente
  useEffect(() => {
    if (!loading && user) {
      const meta = (user as any).app_metadata ?? {}
      if (isSuperAdminUser(meta)) {
        navigate('/superadmin/dashboard', { replace: true })
      }
    }
  }, [user, loading, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email, password)

      // Busca o usuário atualizado com app_metadata após login
      const { data: { user: freshUser } } = await supabase.auth.getUser()
      const meta = (freshUser as any)?.app_metadata ?? {}

      if (isSuperAdminUser(meta)) {
        navigate('/superadmin/dashboard', { replace: true })
      } else {
        // Não é superadmin — faz logout e exibe erro
        await signOut()
        setError('Acesso negado. Usuário sem permissão de SuperAdmin.')
      }
    } catch {
      setError('E-mail ou senha incorretos.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#070A0F] flex items-center justify-center p-4 relative overflow-hidden">
      {/* ── Glows decorativos ── */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-gradient-to-b from-emerald-500/12 to-transparent blur-[120px] pointer-events-none rounded-full" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-primary/8 blur-[140px] pointer-events-none rounded-full" />

      {/* ── Grid overlay ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative w-full max-w-sm space-y-6">
        {/* ── Brand Mark ── */}
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            {/* Anel de glow */}
            <div className="absolute inset-0 rounded-2xl bg-emerald-500/20 blur-xl scale-125" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-xl shadow-emerald-500/30 border border-emerald-400/30">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              {brandName}
            </h1>
            <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                SuperAdmin — Acesso Restrito
              </span>
            </div>
          </div>
        </div>

        {/* ── Card de Login ── */}
        <div className="rounded-3xl bg-[#0F1520]/90 border border-white/10 shadow-2xl backdrop-blur-xl overflow-hidden">
          {/* Header do card */}
          <div className="px-7 py-5 border-b border-white/8 bg-gradient-to-r from-emerald-500/5 to-transparent">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-bold text-white">Painel Master</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Acesse o controle completo da plataforma SaaS
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="p-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="sa-email" className="text-xs text-slate-300 font-semibold">
                E-mail do SuperAdmin
              </Label>
              <Input
                id="sa-email"
                type="email"
                placeholder="superadmin@tgrifas.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#070A0F] border-white/10 text-white h-11 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 placeholder:text-slate-600"
                required
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sa-password" className="text-xs text-slate-300 font-semibold">
                Senha
              </Label>
              <div className="relative">
                <Input
                  id="sa-password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-[#070A0F] border-white/10 text-white h-11 text-sm pr-10 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 placeholder:text-slate-600"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-medium text-center">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-12 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/25 transition-all duration-200 mt-2"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Verificando...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  Acessar Painel Master
                </span>
              )}
            </Button>
          </form>
        </div>

        {/* ── Footer ── */}
        <p className="text-center text-[11px] text-slate-600">
          © {new Date().getFullYear()} {brandName} · Área restrita ao administrador do sistema
        </p>
      </div>
    </div>
  )
}

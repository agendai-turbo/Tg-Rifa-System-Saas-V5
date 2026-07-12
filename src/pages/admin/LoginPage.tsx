import { useState, useEffect } from 'react'
import { useNavigate }         from 'react-router-dom'
import { useAuth }             from '@/hooks/useAuth'
import { useSettingsContext }  from '@/context/SettingsContext'
import { Button }              from '@/components/ui/button'
import { Input }               from '@/components/ui/input'
import { Label }               from '@/components/ui/label'
import { Lock, Ticket }        from 'lucide-react'

export function LoginPage() {
  const { signIn, user, loading } = useAuth()
  const { settings }              = useSettingsContext()
  const navigate                  = useNavigate()

  const [email,      setEmail]      = useState('')
  const [password,   setPassword]   = useState('')
  const [error,      setError]      = useState('')
  const [submitting, setSubmitting] = useState(false)

  const companyName = settings.company_name || 'Rifa Online'
  const logoUrl     = settings.logo_url     || ''

  useEffect(() => {
    if (!loading && user) navigate('/admin/dashboard', { replace: true })
  }, [user, loading, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email, password)
      navigate('/admin/dashboard', { replace: true })
    } catch {
      setError('Email ou senha incorretos.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-primary/8 blur-[100px]" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* ── Brand mark ── */}
        <div className="text-center mb-8">
          {logoUrl ? (
            /* Logo da empresa — qualquer dimensão → exibida em 56×56 px object-contain */
            <div className="w-14 h-14 rounded-2xl overflow-hidden mx-auto mb-4 shadow-accent bg-white/5 flex items-center justify-center border border-white/8">
              <img
                src={logoUrl}
                alt={companyName}
                className="w-full h-full object-contain p-1"
              />
            </div>
          ) : (
            /* Fallback padrão */
            <div className="w-14 h-14 gradient-accent rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-accent">
              <Ticket className="w-7 h-7 text-white" />
            </div>
          )}
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">{companyName}</h1>
          <p className="text-muted-foreground text-[13px] mt-1">Entre para acessar o painel</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card p-6 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  {error}
                </p>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

import { Link, useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Ticket, Settings, Users, LogOut, Menu, X, Zap, DollarSign, AlertTriangle, ClipboardList, ShieldCheck, Share2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Button }              from '@/components/ui/button'
import { useAuth }             from '@/hooks/useAuth'
import { useSettingsContext }  from '@/context/SettingsContext'
import { useTenantContext }    from '@/context/TenantContext'
import { useTheme }            from '@/hooks/useTheme'
import { cn, getSlugFromPathname } from '@/lib/utils'

const navItems = [
  { path: '/dashboard',   label: 'Dashboard Rifa',   icon: LayoutDashboard, accent: false },
  { path: '/raffles',     label: 'Rifas',             icon: Ticket,          accent: false },
  { path: '/operator',    label: 'Modo Operador',     icon: Zap,             accent: false },
  { path: '/crm',         label: 'Clientes (CRM)',    icon: Users,           accent: false },
  { path: '/affiliates',  label: 'Afiliados',         icon: Share2,          accent: false },
  { path: '/defaulters',  label: 'Inadimplentes',     icon: AlertTriangle,   accent: true  },
  { path: '/financial',   label: 'Financeiro',        icon: DollarSign,      accent: false },
  { path: '/logs',        label: 'Logs de Operação',  icon: ClipboardList,   accent: false },
  { path: '/settings',    label: 'Configurações',     icon: Settings,        accent: false },
]

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth()
  const navigate     = useNavigate()
  const location     = useLocation()
  const { settings } = useSettingsContext()
  const { tenantSlug, isSuperAdminAccess } = useTenantContext()
  const [menuOpen, setMenuOpen] = useState(false)

  const isSuperAdmin = (user as any)?.app_metadata?.role === 'super_admin' || isSuperAdminAccess

  // Aplica o tema de cores do tenant nas CSS variables globais
  useTheme()

  const companyName = settings.company_name || 'Rifa Admin'
  const logoUrl     = settings.logo_url     || ''

  // Prefixo de rota síncrono: extrai o slug da URL atual OU usa o tenantSlug do contexto
  const currentSlug = getSlugFromPathname(location.pathname) || tenantSlug
  const routePrefix = currentSlug ? `/${currentSlug}/admin` : '/admin'

  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  const handleSignOut = async () => {
    await signOut()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-background flex flex-col">

      {/* ── Topbar ── */}
      <header className="glass-topbar sticky top-0 z-30 h-14 md:h-16 px-4 flex items-center justify-between safe-area-top">
        <div className="flex items-center gap-3">
          {/* Hamburguer — mobile only */}
          <button
            className="md:hidden text-muted-foreground hover:text-foreground transition-colors p-2 -ml-1 rounded-xl hover:bg-white/6 touch-manipulation"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* ── Brand mark ── */}
          <div className="flex items-center gap-2 min-w-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={companyName}
                className="w-7 h-7 rounded-lg object-contain shrink-0 bg-white/5"
                style={{ imageRendering: 'auto' }}
              />
            ) : (
              <div className="w-7 h-7 rounded-lg gradient-accent flex items-center justify-center shadow-button shrink-0">
                <Ticket className="w-3.5 h-3.5 text-white" />
              </div>
            )}
            <span className="font-bold text-foreground text-[15px] tracking-tight truncate max-w-[140px] sm:max-w-none">
              {companyName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isSuperAdminAccess && (
            <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 font-medium hidden sm:inline-block">
              Modo Visualização SuperAdmin
            </span>
          )}

          {isSuperAdmin && (
            <Link
              to="/superadmin/dashboard"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary to-emerald-500 text-white font-bold text-xs shadow-md shadow-primary/20 hover:brightness-110 transition-all shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>SuperAdmin SaaS</span>
            </Link>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-foreground text-[13px] shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">

        {/* ── Sidebar ── */}
        <aside
          id="admin-sidebar"
          role="navigation"
          aria-label="Menu administrativo"
          className={cn(
            'fixed md:static inset-y-0 left-0 z-20',
            'w-[260px] md:w-[232px]',
            'pt-14 md:pt-0',
            'transform transition-transform duration-200 ease-in-out',
            'glass-sidebar',
            menuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          )}
        >
          <nav className="p-3 space-y-0.5 pt-4">
            {isSuperAdmin && (
              <Link
                to="/superadmin/dashboard"
                className="flex items-center gap-3 px-3 py-3 md:py-2.5 rounded-xl text-[14px] md:text-[13.5px] font-medium text-emerald-400 hover:bg-emerald-500/10 transition-all duration-150 mb-2 border border-emerald-500/20"
              >
                <ShieldCheck className="w-[18px] h-[18px] shrink-0 text-emerald-400" />
                SuperAdmin SaaS
              </Link>
            )}

            {navItems.map(({ path, label, icon: Icon, accent }) => {
              const to = `${routePrefix}${path}`
              const isActive = location.pathname === to || location.pathname.startsWith(`${to}/`)
              return (
                <Link
                  key={path}
                  to={to}
                  className={cn(
                    'flex items-center gap-3 px-3 py-3 md:py-2.5 rounded-xl',
                    'text-[14px] md:text-[13.5px] font-medium transition-all duration-150 touch-manipulation',
                    isActive
                      ? accent
                        ? 'bg-red-500/10 text-red-300'
                        : 'bg-white/6 text-foreground'
                      : accent
                        ? 'text-red-400/70 hover:bg-red-500/8 hover:text-red-300'
                        : 'text-muted-foreground hover:bg-white/4 hover:text-foreground'
                  )}
                >
                  <Icon
                    className={cn(
                      'w-[18px] h-[18px] shrink-0',
                      isActive
                        ? accent ? 'text-red-400' : 'text-primary'
                        : accent ? 'text-red-400/70' : 'text-muted-foreground'
                    )}
                    strokeWidth={1.75}
                  />
                  {label}
                  {isActive && <span className={cn('ml-auto w-1.5 h-1.5 rounded-full', accent ? 'bg-red-400' : 'bg-primary')} />}
                </Link>
              )
            })}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 h-px bg-white/5" />
        </aside>

        {/* Overlay mobile */}
        {menuOpen && (
          <div
            role="button"
            aria-label="Fechar menu"
            tabIndex={0}
            className="fixed inset-0 z-10 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setMenuOpen(false)}
            onKeyDown={(e) => e.key === 'Enter' && setMenuOpen(false)}
          />
        )}

        {/* ── Main content ── */}
        <main className="flex-1 p-4 md:p-6 overflow-auto min-h-0 pb-safe">
          {children}
        </main>
      </div>
    </div>
  )
}

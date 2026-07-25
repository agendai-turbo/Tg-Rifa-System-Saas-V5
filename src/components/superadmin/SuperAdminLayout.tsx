import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, LogOut, Layers, DollarSign, Users, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

interface SuperAdminLayoutProps {
  children: React.ReactNode
  activeTab: 'plans' | 'financial' | 'tenants'
  setActiveTab: (tab: 'plans' | 'financial' | 'tenants') => void
}

export function SuperAdminLayout({ children, activeTab, setActiveTab }: SuperAdminLayoutProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#0A0D14] text-foreground flex flex-col font-sans">
      {/* Topbar Master */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F1420]/80 backdrop-blur-md px-4 md:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/dashboard"
            className="p-2 rounded-xl text-muted-foreground hover:text-white hover:bg-white/5 transition-colors flex items-center gap-1.5 text-xs font-medium mr-2"
            title="Voltar ao Painel da Rifa"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Painel Operator</span>
          </Link>
          <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />

          <div className="w-9 h-9 rounded-xl gradient-accent flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-white text-base tracking-tight">SuperAdmin</span>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                SaaS Master
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block">Controle de Planos & Financeiro Global</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-white hover:bg-white/5 text-xs"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            Sair
          </Button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#131926] border border-white/10 w-fit">
          <button
            onClick={() => setActiveTab('plans')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
              activeTab === 'plans'
                ? 'bg-gradient-to-r from-primary to-emerald-500 text-white shadow-md shadow-primary/25'
                : 'text-muted-foreground hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4" />
            Aba Planos
          </button>

          <button
            onClick={() => setActiveTab('financial')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
              activeTab === 'financial'
                ? 'bg-gradient-to-r from-primary to-emerald-500 text-white shadow-md shadow-primary/25'
                : 'text-muted-foreground hover:text-white hover:bg-white/5'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Control Financeiro SaaS
          </button>

          <button
            onClick={() => setActiveTab('tenants')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
              activeTab === 'tenants'
                ? 'bg-gradient-to-r from-primary to-emerald-500 text-white shadow-md shadow-primary/25'
                : 'text-muted-foreground hover:text-white hover:bg-white/5'
            }`}
          >
            <Users className="w-4 h-4" />
            Clientes / Tenants Ativos
          </button>
        </div>

        {/* Content Area */}
        <main className="space-y-6">
          {children}
        </main>
      </div>
    </div>
  )
}

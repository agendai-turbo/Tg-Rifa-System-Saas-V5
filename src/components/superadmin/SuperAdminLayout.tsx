import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LogOut, Layers, DollarSign,
  Users, Settings, ChevronLeft, ChevronRight,
  LayoutDashboard
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

export type SuperAdminTab = 'dashboard' | 'plans' | 'financial' | 'tenants' | 'settings'

interface SuperAdminLayoutProps {
  children: React.ReactNode
  activeTab: SuperAdminTab
  setActiveTab: (tab: SuperAdminTab) => void
}

interface NavItem {
  id: SuperAdminTab
  label: string
  icon: React.ElementType
  path: string
  badge?: string
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/superadmin/dashboard',
  },
  {
    id: 'plans',
    label: 'Planos',
    icon: Layers,
    path: '/superadmin/dashboard',
  },
  {
    id: 'financial',
    label: 'Financeiro SaaS',
    icon: DollarSign,
    path: '/superadmin/dashboard',
  },
  {
    id: 'tenants',
    label: 'Clientes / Tenants',
    icon: Users,
    path: '/superadmin/dashboard',
  },
  {
    id: 'settings',
    label: 'Configurações',
    icon: Settings,
    path: '/superadmin/settings',
  },
]

export function SuperAdminLayout({ children, activeTab, setActiveTab }: SuperAdminLayoutProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  // Estado do sidebar: expandido ou retraído
  const [expanded, setExpanded] = useState(true)

  const handleSignOut = async () => {
    await signOut()
    navigate('/superadmin/login')
  }

  const handleNavClick = (item: NavItem) => {
    setActiveTab(item.id)
    navigate(item.path)
  }

  return (
    <div
      className="min-h-screen min-h-[100dvh] flex font-sans"
      style={{ background: '#0b0e13', color: '#ffffff' }}
    >

      {/* ═══════════════════════════════════════
          SIDEBAR VERTICAL — Expansível/Retrátil
      ═══════════════════════════════════════ */}
      <aside
        style={{
          minHeight: '100dvh',
          background: '#0f1117',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          width: expanded ? '220px' : '64px',
          transition: 'width 300ms ease-in-out',
          position: 'relative',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {/* ── Logo / Brand ── */}
        <div
          style={{
            height: '64px',
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            flexShrink: 0,
            padding: expanded ? '0 16px' : '0',
            gap: expanded ? '12px' : '0',
            justifyContent: expanded ? 'flex-start' : 'center',
          }}
        >
          <img
            src="/logo-rifa-system.png"
            alt="Rifa System Logo"
            style={{
              height: '38px',
              width: 'auto',
              maxHeight: '38px',
              objectFit: 'contain',
              flexShrink: 0,
            }}
          />
          {expanded && (
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                SuperAdmin
              </p>
              <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#3b82f6' }}>
                Rifa System
              </span>
            </div>
          )}
        </div>

        {/* ── Toggle Button ── */}
        <button
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? 'Retrair menu' : 'Expandir menu'}
          style={{
            position: 'absolute',
            right: '-12px',
            top: '76px',
            zIndex: 50,
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: '#151922',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94a3b8',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
            transition: 'border-color 200ms, color 200ms',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(59,130,246,0.5)'
            ;(e.currentTarget as HTMLButtonElement).style.color = '#3b82f6'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)'
            ;(e.currentTarget as HTMLButtonElement).style.color = '#94a3b8'
          }}
        >
          {expanded
            ? <ChevronLeft style={{ width: '14px', height: '14px' }} />
            : <ChevronRight style={{ width: '14px', height: '14px' }} />
          }
        </button>

        {/* ── Navigation Items ── */}
        <nav style={{ flex: 1, padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
          {expanded && (
            <p style={{
              padding: '0 12px 8px',
              fontSize: '9px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
              color: 'rgba(148,163,184,0.4)',
              whiteSpace: 'nowrap',
            }}>
              Navegação
            </p>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                title={!expanded ? item.label : undefined}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: expanded ? '12px' : '0',
                  justifyContent: expanded ? 'flex-start' : 'center',
                  padding: expanded ? '10px 12px' : '10px 0',
                  borderRadius: '10px',
                  border: isActive ? '1px solid rgba(59,130,246,0.25)' : '1px solid transparent',
                  background: isActive
                    ? 'linear-gradient(90deg, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0.05) 100%)'
                    : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 200ms ease',
                  position: 'relative',
                  textAlign: 'left',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                  }
                }}
              >
                <Icon
                  style={{
                    width: '18px',
                    height: '18px',
                    flexShrink: 0,
                    color: isActive ? '#3b82f6' : '#64748b',
                  }}
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                {expanded && (
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: isActive ? '#ffffff' : '#94a3b8',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {item.label}
                  </span>
                )}
                {expanded && item.badge && (
                  <span style={{
                    marginLeft: 'auto',
                    padding: '1px 6px',
                    fontSize: '9px',
                    fontWeight: 700,
                    borderRadius: '9999px',
                    background: 'rgba(59,130,246,0.15)',
                    color: '#3b82f6',
                    border: '1px solid rgba(59,130,246,0.25)',
                  }}>
                    {item.badge}
                  </span>
                )}
                {/* Indicador lateral quando retraído */}
                {!expanded && isActive && (
                  <span style={{
                    position: 'absolute',
                    right: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '3px',
                    height: '20px',
                    borderRadius: '3px 0 0 3px',
                    background: '#3b82f6',
                  }} />
                )}
                {/* Glow no item ativo */}
                {isActive && (
                  <span style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '3px',
                    borderRadius: '0 3px 3px 0',
                    background: 'linear-gradient(180deg, #3b82f6, #a855f7)',
                    boxShadow: '0 0 8px rgba(59,130,246,0.6)',
                  }} />
                )}
              </button>
            )
          })}
        </nav>

        {/* ── Footer do Sidebar ── */}
        <div style={{ flexShrink: 0, padding: '8px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            onClick={handleSignOut}
            title={!expanded ? 'Sair' : undefined}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: expanded ? '12px' : '0',
              justifyContent: expanded ? 'flex-start' : 'center',
              padding: expanded ? '10px 12px' : '10px 0',
              borderRadius: '10px',
              border: '1px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              color: '#64748b',
              transition: 'all 200ms ease',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#ef4444'
              ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.07)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#64748b'
              ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
            }}
          >
            <LogOut style={{ width: '18px', height: '18px', flexShrink: 0 }} strokeWidth={1.75} />
            {expanded && (
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Sair</span>
            )}
          </button>
        </div>
      </aside>

      {/* ═══════════════════════════════
          CONTEÚDO PRINCIPAL
      ═══════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        {/* ── Topbar ── */}
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 20,
            height: '64px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            background: 'rgba(15,17,23,0.85)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <LayoutDashboard style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
            <div>
              <h1 style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff', lineHeight: 1.2, margin: 0 }}>
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Painel'}
              </h1>
              <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>
                Controle de Planos &amp; Financeiro Global
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          </div>
        </header>

        {/* ── Content ── */}
        <main style={{ flex: 1, padding: '24px 32px', overflowY: 'auto', overflowX: 'hidden' }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

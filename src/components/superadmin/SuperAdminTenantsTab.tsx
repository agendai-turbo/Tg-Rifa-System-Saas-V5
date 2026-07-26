import { useState } from 'react'
import {
  Layers, Mail, Phone, Clock, Plus, ChevronDown, ChevronRight,
  Globe, ExternalLink, Calendar, Key, Check, ShieldAlert, Building, Search,
  LayoutDashboard, Trash2, AlertTriangle
} from 'lucide-react'
import { SaaSTenant, SaaSPlan, CreateSaaSTenantPayload } from '@/types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface SuperAdminTenantsTabProps {
  tenants: SaaSTenant[]
  plans: SaaSPlan[]
  onAssignPlan: (tenantId: string, planId: string) => Promise<any>
  onCreateTenant?: (payload: CreateSaaSTenantPayload) => Promise<any>
  onDeleteTenant?: (tenantId: string) => Promise<any>
}

/* ─── Design Tokens ─── */
const BG        = '#0b0e13'
const SURFACE   = '#151922'
const SURFACE2  = '#1a1f2b'
const BORDER    = 'rgba(255,255,255,0.06)'
const BORDER_A  = 'rgba(59,130,246,0.22)'
const TEXT      = '#ffffff'
const TEXT2     = '#cbd5e1'
const TEXT3     = '#94a3b8'
const BLUE      = '#3b82f6'
const GREEN     = '#22c55e'
const PURPLE    = '#a855f7'
const CYAN      = '#06b6d4'

export function SuperAdminTenantsTab({
  tenants,
  plans,
  onAssignPlan,
  onCreateTenant,
  onDeleteTenant
}: SuperAdminTenantsTabProps) {
  /* ── Modal state ── */
  const [isModalOpen,  setIsModalOpen]  = useState(false)
  const [companyName,  setCompanyName]  = useState('')
  const [slug,         setSlug]         = useState('')
  const [ownerEmail,   setOwnerEmail]   = useState('')
  const [ownerPhone,   setOwnerPhone]   = useState('')
  const [password,     setPassword]     = useState('senha2026')
  const [selPlanId,    setSelPlanId]    = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError,  setSubmitError]  = useState('')
  const [submitOk,     setSubmitOk]     = useState(false)

  /* ── Modal exclusão state ── */
  const [tenantToDelete, setTenantToDelete] = useState<SaaSTenant | null>(null)
  const [isDeleting, setIsDeleting]         = useState(false)
  const [deleteError, setDeleteError]       = useState('')

  /* ── Search & expand ── */
  const [searchQuery,      setSearchQuery]      = useState('')
  const [expandedIds,      setExpandedIds]      = useState<Record<string, boolean>>({})

  /* ── Derived lists ── */
  const sorted = [...tenants].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
  const filtered = sorted.filter(t => {
    const q = searchQuery.toLowerCase().trim()
    return !q ||
      t.company_name.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      t.owner_email.toLowerCase().includes(q) ||
      (t.owner_phone && t.owner_phone.includes(q))
  })

  const toggle = (id: string) =>
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }))

  const handleNameChange = (val: string) => {
    setCompanyName(val)
    setSlug(
      val.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-')
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')
    setSubmitOk(false)
    if (!companyName.trim()) return setSubmitError('Informe o nome da empresa.')
    if (!slug.trim())        return setSubmitError('Informe o slug amigável.')
    if (!ownerEmail.trim())  return setSubmitError('Informe o e-mail do cliente.')

    setIsSubmitting(true)
    try {
      if (onCreateTenant) {
        await onCreateTenant({
          company_name: companyName.trim(),
          slug:         slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
          owner_email:  ownerEmail.trim(),
          owner_phone:  ownerPhone.trim() || undefined,
          password:     password || 'senha2026',
          plan_id:      selPlanId || undefined,
        })
      }
      setSubmitOk(true)
      setTimeout(() => {
        setIsModalOpen(false); setSubmitOk(false)
        setCompanyName(''); setSlug(''); setOwnerEmail('')
        setOwnerPhone(''); setPassword('senha2026'); setSelPlanId('')
      }, 1500)
    } catch (err: any) {
      setSubmitError(err?.message || 'Erro ao cadastrar novo cliente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!tenantToDelete || !onDeleteTenant) return
    setIsDeleting(true)
    setDeleteError('')
    try {
      await onDeleteTenant(tenantToDelete.id)
      setTenantToDelete(null)
    } catch (err: any) {
      setDeleteError(err?.message || 'Erro ao excluir cliente.')
    } finally {
      setIsDeleting(false)
    }
  }

  /* ── Shared micro-styles ── */
  const inputBase: React.CSSProperties = {
    background: BG, border: `1px solid ${BORDER}`,
    color: TEXT, outline: 'none', fontFamily: 'inherit',
    borderRadius: '9px',
  }

  return (
    <>
      {/* ─────────────────────────────────────────────
          BARRA DE CONTROLE (busca + botão criar)
      ───────────────────────────────────────────── */}
      <div style={{
        display: 'flex', flexWrap: 'wrap',
        alignItems: 'center', gap: '10px',
        justifyContent: 'space-between',
      }}>
        {/* Campo de busca */}
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '380px' }}>
          <Search style={{
            position: 'absolute', left: '11px', top: '50%',
            transform: 'translateY(-50%)',
            width: '14px', height: '14px', color: TEXT3, pointerEvents: 'none',
          }} />
          <Input
            type="text"
            placeholder="Buscar por cliente, e-mail ou slug..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              ...inputBase,
              width: '100%', height: '38px',
              paddingLeft: '34px', paddingRight: '12px',
              fontSize: '12px',
            }}
          />
        </div>

        {/* Botão Criar novo Usuário */}
        <button
          onClick={() => setIsModalOpen(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: '7px',
            padding: '9px 18px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${BLUE} 0%, ${CYAN} 100%)`,
            border: 'none', color: '#fff',
            fontSize: '12px', fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(59,130,246,0.28)',
            flexShrink: 0, whiteSpace: 'nowrap',
            transition: 'opacity 200ms',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.opacity = '0.85'}
          onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = '1'}
        >
          <Plus style={{ width: '14px', height: '14px', strokeWidth: 3 }} />
          Criar novo Usuário
        </button>
      </div>

      {/* Contador */}
      <div style={{ fontSize: '11px', color: TEXT3 }}>
        {filtered.length} de {tenants.length} cliente{tenants.length !== 1 ? 's' : ''} exibido{tenants.length !== 1 ? 's' : ''}
      </div>

      {/* ─────────────────────────────────────────────
          LISTA DE CARDS
      ───────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div style={{
          padding: '40px 24px', textAlign: 'center',
          fontSize: '12px', color: TEXT3,
          border: `1px dashed ${BORDER}`, borderRadius: '12px',
          background: SURFACE,
        }}>
          Nenhum cliente encontrado para os critérios de busca.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filtered.map(tenant => {
            const plan      = plans.find(p => p.id === tenant.plan_id) || tenant.plan
            const isExpired = tenant.plan_expires_at
              ? new Date(tenant.plan_expires_at) < new Date()
              : false
            const isOpen    = !!expandedIds[tenant.id]
            const initials  = tenant.company_name.substring(0, 2).toUpperCase()
            const dashUrl   = `/${tenant.slug}/admin/dashboard`

            return (
              <div
                key={tenant.id}
                style={{
                  borderRadius: '11px',
                  background: SURFACE,
                  border: `1px solid ${isOpen ? BORDER_A : BORDER}`,
                  boxShadow: '0 2px 10px rgba(0,0,0,0.22)',
                  overflow: 'hidden',
                  transition: 'border-color 200ms',
                }}
              >
                {/* ─── CORPO COMPACTO DO CARD (max 4 linhas) ─── */}
                <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>

                  {/* LINHA 1 — Identidade */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                      {/* Avatar iniciais */}
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                        background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                        color: BLUE, display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontWeight: 700, fontSize: '11px',
                      }}>
                        {initials}
                      </div>
                      {/* Nome + slug */}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, color: TEXT, fontSize: '13px', whiteSpace: 'nowrap' }}>
                            {tenant.company_name}
                          </span>
                          <span style={{
                            fontSize: '9px', fontFamily: 'monospace',
                            background: 'rgba(6,182,212,0.08)',
                            border: '1px solid rgba(6,182,212,0.18)',
                            color: CYAN, padding: '0 5px', borderRadius: '5px', whiteSpace: 'nowrap',
                          }}>
                            /{tenant.slug}
                          </span>
                        </div>
                      </div>
                    </div>
                    {/* Badge status — alinhado à direita */}
                    <span style={{
                      padding: '2px 8px', borderRadius: '6px', flexShrink: 0,
                      fontSize: '9px', fontWeight: 700, textTransform: 'uppercase',
                      background: isExpired
                        ? 'rgba(239,68,68,0.1)'
                        : tenant.status === 'active' ? 'rgba(34,197,94,0.1)' : 'rgba(100,116,139,0.1)',
                      color: isExpired ? '#ef4444' : tenant.status === 'active' ? GREEN : '#64748b',
                      border: `1px solid ${isExpired ? 'rgba(239,68,68,0.2)' : tenant.status === 'active' ? 'rgba(34,197,94,0.2)' : 'rgba(100,116,139,0.15)'}`,
                    }}>
                      {isExpired ? 'Vencida' : tenant.status === 'active' ? 'Ativa' : tenant.status}
                    </span>
                  </div>

                  {/* LINHA 2 — Contato */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                      <Mail style={{ width: '11px', height: '11px', color: BLUE, flexShrink: 0 }} />
                      <span style={{ fontSize: '11px', color: TEXT2, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                        {tenant.owner_email}
                      </span>
                    </div>
                    {tenant.owner_phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Phone style={{ width: '11px', height: '11px', color: GREEN, flexShrink: 0 }} />
                        <span style={{ fontSize: '11px', color: TEXT3 }}>{tenant.owner_phone}</span>
                      </div>
                    )}
                  </div>

                  {/* LINHA 3 — Plano + Vencimento */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {/* Badge plano */}
                    <div style={{
                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                      padding: '2px 8px', borderRadius: '6px',
                      background: BG, border: `1px solid ${BORDER}`,
                    }}>
                      <Layers style={{ width: '11px', height: '11px', color: PURPLE }} />
                      <span style={{ fontWeight: 600, color: PURPLE, fontSize: '10px' }}>
                        {plan ? plan.name : 'Sem Plano'}
                      </span>
                    </div>
                    {tenant.plan_expires_at && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: TEXT3 }}>
                        <Clock style={{ width: '11px', height: '11px', color: CYAN }} />
                        <span>Vence: {new Date(tenant.plan_expires_at).toLocaleDateString('pt-BR')}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: TEXT3 }}>
                      <Calendar style={{ width: '11px', height: '11px' }} />
                      <span>{new Date(tenant.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>

                  {/* LINHA 4 — Ações */}
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '2px', borderTop: `1px solid rgba(255,255,255,0.04)` }}
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Botão ACESSAR */}
                    <a
                      href={dashUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '5px 12px', borderRadius: '7px',
                        background: `linear-gradient(135deg, ${GREEN} 0%, #16a34a 100%)`,
                        color: '#fff', fontSize: '11px', fontWeight: 700,
                        textDecoration: 'none', whiteSpace: 'nowrap',
                        boxShadow: '0 2px 10px rgba(34,197,94,0.22)',
                        transition: 'opacity 150ms',
                        flexShrink: 0,
                      }}
                      onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.opacity = '0.82'}
                      onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.opacity = '1'}
                    >
                      <LayoutDashboard style={{ width: '12px', height: '12px' }} />
                      Acessar
                    </a>

                    {/* Select trocar plano */}
                    <select
                      value={tenant.plan_id || ''}
                      onChange={e => { if (e.target.value) onAssignPlan(tenant.id, e.target.value) }}
                      style={{
                        height: '29px', padding: '0 8px', borderRadius: '7px',
                        background: BG, border: `1px solid ${BORDER}`,
                        color: TEXT, fontSize: '10px', fontWeight: 500,
                        outline: 'none', cursor: 'pointer',
                        flex: '1 1 120px', maxWidth: '200px',
                      }}
                    >
                      <option value="">Trocar plano...</option>
                      {plans.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} (R$ {p.price.toFixed(2)})
                        </option>
                      ))}
                    </select>

                    {/* Botão EXCLUIR CLIENTE */}
                    <button
                      type="button"
                      onClick={() => setTenantToDelete(tenant)}
                      title="Excluir cliente"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                        padding: '5px 10px', borderRadius: '7px',
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.25)',
                        color: '#ef4444', fontSize: '11px', fontWeight: 700,
                        cursor: 'pointer', whiteSpace: 'nowrap',
                        transition: 'all 150ms', flexShrink: 0,
                      }}
                      onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.2)'}
                      onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.1)'}
                    >
                      <Trash2 style={{ width: '12px', height: '12px' }} />
                      Excluir
                    </button>

                    {/* Botão expandir detalhes */}
                    <button
                      onClick={() => toggle(tenant.id)}
                      title={isOpen ? 'Fechar detalhes' : 'Ver detalhes'}
                      style={{
                        marginLeft: 'auto',
                        padding: '5px 10px', borderRadius: '7px',
                        background: isOpen ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${isOpen ? 'rgba(59,130,246,0.2)' : 'transparent'}`,
                        color: isOpen ? BLUE : TEXT3,
                        cursor: 'pointer', fontSize: '10px', fontWeight: 600,
                        display: 'flex', alignItems: 'center', gap: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isOpen
                        ? <><ChevronDown style={{ width: '13px', height: '13px' }} />Fechar</>
                        : <><ChevronRight style={{ width: '13px', height: '13px' }} />Detalhes</>
                      }
                    </button>
                  </div>
                </div>

                {/* ─── GAVETA DE DETALHES ─── */}
                {isOpen && (
                  <div style={{
                    background: SURFACE2,
                    borderTop: `1px solid ${BORDER}`,
                    padding: '14px',
                  }}>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '10px',
                    }}>
                      {/* Card Link de Acesso */}
                      <div style={{
                        padding: '12px', borderRadius: '10px',
                        background: BG, border: `1px solid ${BORDER}`,
                        display: 'flex', flexDirection: 'column', gap: '6px',
                      }}>
                        <span style={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.1em', color: GREEN, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Globe style={{ width: '11px', height: '11px' }} /> Link do Cliente
                        </span>
                        <div style={{
                          fontFamily: 'monospace', color: TEXT2,
                          background: 'rgba(0,0,0,0.3)', padding: '6px 8px',
                          borderRadius: '6px', fontSize: '9px',
                          border: `1px solid ${BORDER}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px',
                          wordBreak: 'break-all',
                        }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {window.location.host}/{tenant.slug}/admin/dashboard
                          </span>
                          <a
                            href={dashUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: GREEN, flexShrink: 0, textDecoration: 'none' }}
                            onClick={e => e.stopPropagation()}
                          >
                            <ExternalLink style={{ width: '12px', height: '12px' }} />
                          </a>
                        </div>
                      </div>

                      {/* Card Supabase Auth */}
                      <div style={{
                        padding: '12px', borderRadius: '10px',
                        background: BG, border: `1px solid ${BORDER}`,
                        display: 'flex', flexDirection: 'column', gap: '6px',
                      }}>
                        <span style={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.1em', color: BLUE, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Key style={{ width: '11px', height: '11px' }} /> Supabase Auth ID
                        </span>
                        <div style={{
                          fontFamily: 'monospace', color: TEXT3,
                          background: 'rgba(0,0,0,0.3)', padding: '6px 8px',
                          borderRadius: '6px', fontSize: '9px',
                          border: `1px solid ${BORDER}`,
                          wordBreak: 'break-all',
                        }}>
                          {tenant.user_id}
                        </div>
                        <span style={{ fontSize: '10px', color: TEXT2 }}>
                          {tenant.owner_email}
                        </span>
                      </div>

                      {/* Card Ciclo */}
                      <div style={{
                        padding: '12px', borderRadius: '10px',
                        background: BG, border: `1px solid ${BORDER}`,
                        display: 'flex', flexDirection: 'column', gap: '6px',
                      }}>
                        <span style={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.1em', color: PURPLE, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Clock style={{ width: '11px', height: '11px' }} /> Ciclo de Assinatura
                        </span>
                        <div style={{ fontSize: '10px', color: TEXT2, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `1px solid rgba(255,255,255,0.04)`, paddingBottom: '4px' }}>
                            <span style={{ color: TEXT3 }}>Início:</span>
                            <span>{tenant.plan_started_at ? new Date(tenant.plan_started_at).toLocaleDateString('pt-BR') : 'N/A'}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: TEXT3 }}>Expira:</span>
                            <span style={{ color: isExpired ? '#ef4444' : GREEN, fontWeight: 700 }}>
                              {tenant.plan_expires_at ? new Date(tenant.plan_expires_at).toLocaleDateString('pt-BR') : 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ─────────────────────────────────────────────
          MODAL — Criar novo Usuário
      ───────────────────────────────────────────── */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 50,
          background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px',
        }}>
          <div
            style={{
              width: '100%', maxWidth: '520px',
              borderRadius: '18px', background: '#0f1117',
              border: `1px solid ${BORDER_A}`,
              boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
              padding: 'clamp(16px, 4vw, 28px)',
              display: 'flex', flexDirection: 'column', gap: '18px',
              maxHeight: '90dvh', overflowY: 'auto',
            }}
            className="animate-in zoom-in-95 duration-200"
          >
            {/* Header Modal */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${BORDER}`, paddingBottom: '14px', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                <div style={{
                  width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
                  background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Building style={{ width: '16px', height: '16px', color: BLUE }} />
                </div>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: TEXT, margin: 0 }}>
                    Criar Novo Usuário
                  </h3>
                  <p style={{ fontSize: '11px', color: TEXT3, margin: 0 }}>
                    Cadastre o operador e crie o acesso ao sistema.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ color: TEXT3, background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', padding: '4px 8px', borderRadius: '6px', flexShrink: 0 }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = TEXT}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = TEXT3}
              >
                ✕
              </button>
            </div>

            {/* Alertas */}
            {submitError && (
              <div style={{ padding: '10px 14px', borderRadius: '9px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <ShieldAlert style={{ width: '13px', height: '13px', flexShrink: 0 }} />
                {submitError}
              </div>
            )}
            {submitOk && (
              <div style={{ padding: '10px 14px', borderRadius: '9px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', color: GREEN, fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Check style={{ width: '13px', height: '13px', flexShrink: 0 }} />
                Usuário criado com sucesso!
              </div>
            )}

            {/* Formulário */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
              {/* Nome da Empresa */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>Nome da Empresa / Ação</Label>
                <Input
                  type="text" placeholder="Ex: Rifas do João"
                  value={companyName} onChange={e => handleNameChange(e.target.value)}
                  style={{ ...inputBase, height: '42px', paddingLeft: '12px', paddingRight: '12px', fontSize: '13px', background: BG, borderColor: 'rgba(255,255,255,0.1)', color: TEXT }}
                  className="h-11 text-sm" required
                />
              </div>

              {/* Slug */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>Slug da URL</Label>
                <div style={{ position: 'relative' }}>
                  <Input
                    type="text" placeholder="ex: rifas-do-joao"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                    style={{ ...inputBase, height: '42px', paddingLeft: '26px', paddingRight: '12px', fontSize: '13px', fontFamily: 'monospace', background: BG, borderColor: 'rgba(255,255,255,0.1)', color: TEXT }}
                    className="h-11" required
                  />
                  <span style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', fontSize: '12px', color: TEXT3, fontFamily: 'monospace' }}>/</span>
                </div>
                <p style={{ fontSize: '10px', color: TEXT3, margin: 0 }}>
                  Acesso em: <code style={{ color: CYAN }}>.../{slug || 'slug'}/admin/dashboard</code>
                </p>
              </div>

              {/* Email + Telefone */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>E-mail (Login)</Label>
                  <Input
                    type="email" placeholder="joao@rifas.com"
                    value={ownerEmail} onChange={e => setOwnerEmail(e.target.value)}
                    style={{ ...inputBase, height: '42px', paddingLeft: '12px', paddingRight: '12px', fontSize: '13px', background: BG, borderColor: 'rgba(255,255,255,0.1)', color: TEXT }}
                    className="h-11" required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>WhatsApp</Label>
                  <Input
                    type="text" placeholder="11999998888"
                    value={ownerPhone} onChange={e => setOwnerPhone(e.target.value)}
                    style={{ ...inputBase, height: '42px', paddingLeft: '12px', paddingRight: '12px', fontSize: '13px', background: BG, borderColor: 'rgba(255,255,255,0.1)', color: TEXT }}
                    className="h-11"
                  />
                </div>
              </div>

              {/* Senha + Plano */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>Senha Inicial</Label>
                  <Input
                    type="text" value={password} onChange={e => setPassword(e.target.value)}
                    style={{ ...inputBase, height: '42px', paddingLeft: '12px', paddingRight: '12px', fontSize: '13px', fontFamily: 'monospace', background: BG, borderColor: 'rgba(255,255,255,0.1)', color: TEXT }}
                    className="h-11" required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <Label style={{ fontSize: '11px', fontWeight: 600, color: TEXT2 }}>Plano Inicial (Opcional)</Label>
                  <select
                    value={selPlanId} onChange={e => setSelPlanId(e.target.value)}
                    style={{ ...inputBase, width: '100%', height: '42px', padding: '0 12px', fontSize: '12px', fontWeight: 500 }}
                  >
                    <option value="">Selecione o plano...</option>
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (R$ {p.price.toFixed(2)} – {p.duration_days}d)</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Botões */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
                <button
                  type="button" onClick={() => setIsModalOpen(false)}
                  style={{ padding: '8px 18px', borderRadius: '9px', border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT3, fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = 'transparent'}
                >
                  Cancelar
                </button>
                <button
                  type="submit" disabled={isSubmitting}
                  style={{
                    padding: '8px 22px', borderRadius: '9px',
                    background: isSubmitting ? 'rgba(59,130,246,0.5)' : `linear-gradient(135deg, ${BLUE} 0%, ${CYAN} 100%)`,
                    border: 'none', color: '#fff', fontSize: '12px', fontWeight: 700,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 16px rgba(59,130,246,0.28)',
                  }}
                >
                  {isSubmitting ? 'Cadastrando...' : 'Cadastrar Usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ─────────────────────────────────────────────
          MODAL DE SEGURANÇA — Excluir Cliente
      ───────────────────────────────────────────── */}
      {tenantToDelete && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 60,
          background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px',
        }}>
          <div
            style={{
              width: '100%', maxWidth: '440px',
              borderRadius: '18px', background: '#0f1117',
              border: '1px solid rgba(239,68,68,0.3)',
              boxShadow: '0 24px 64px rgba(239,68,68,0.15)',
              padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px',
            }}
            className="animate-in zoom-in-95 duration-200"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0,
                background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444',
              }}>
                <AlertTriangle style={{ width: '20px', height: '20px' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                  Excluir Cliente
                </h3>
                <p style={{ fontSize: '11px', color: '#94a3b8', margin: '2px 0 0 0' }}>
                  Ação de segurança irreversível.
                </p>
              </div>
            </div>

            <div style={{
              padding: '14px', borderRadius: '10px',
              background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)',
              fontSize: '13px', color: '#f87171', fontWeight: 500, lineHeight: 1.5,
            }}>
              Você está excluindo <span style={{ color: '#ffffff', fontWeight: 700, textDecoration: 'underline' }}>{tenantToDelete.company_name}</span>.
            </div>

            {deleteError && (
              <div style={{ fontSize: '12px', color: '#ef4444', fontWeight: 600 }}>
                {deleteError}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <button
                type="button"
                onClick={() => setTenantToDelete(null)}
                disabled={isDeleting}
                style={{
                  padding: '9px 18px', borderRadius: '9px',
                  border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
                  color: '#cbd5e1', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                style={{
                  padding: '9px 22px', borderRadius: '9px',
                  background: isDeleting ? 'rgba(239,68,68,0.5)' : '#ef4444',
                  border: 'none', color: '#ffffff', fontSize: '12px', fontWeight: 700,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 16px rgba(239,68,68,0.3)',
                }}
              >
                {isDeleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

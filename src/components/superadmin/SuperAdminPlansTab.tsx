import { useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, Clock, DollarSign, Layers, UserCheck } from 'lucide-react'

import { SaaSPlan, SaaSTenant, CreateSaaSPlanPayload } from '@/types'

interface SuperAdminPlansTabProps {
  plans: SaaSPlan[]
  tenants: SaaSTenant[]
  onCreatePlan: (payload: CreateSaaSPlanPayload) => Promise<any>
  onUpdatePlan: (id: string, payload: Partial<CreateSaaSPlanPayload>) => Promise<any>
  onDeletePlan: (id: string) => Promise<any>
  onAssignPlan: (tenantId: string, planId: string) => Promise<any>
}

/* ─── Design Tokens (JSON TurboGencia) ─── */
const BG = '#0b0e13'
const SURFACE = '#151922'
const SURFACE2 = '#1c2230'
const BORDER = 'rgba(255,255,255,0.07)'
const BORDER_ACCENT = 'rgba(59,130,246,0.22)'
const TEXT = '#ffffff'
const TEXT3 = '#94a3b8'
const ACCENT_BLUE = '#3b82f6'
const ACCENT_GREEN = '#22c55e'
const ACCENT_PURPLE = '#a855f7'
const ACCENT_CYAN = '#06b6d4'

export function SuperAdminPlansTab({
  plans,
  tenants,
  onCreatePlan,
  onUpdatePlan,
  onDeletePlan,
  onAssignPlan
}: SuperAdminPlansTabProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<SaaSPlan | null>(null)

  // Form State
  const [name, setName] = useState('')
  const [price, setPrice] = useState<string>('97.00')
  const [durationDays, setDurationDays] = useState<string>('30')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<'active' | 'inactive'>('active')
  const [isSaving, setIsSaving] = useState(false)

  // Selection for active user assignment
  const [selectedTenantId, setSelectedTenantId] = useState<string>('')
  const [selectedPlanId, setSelectedPlanId] = useState<string>('')
  const [isAssigning, setIsAssigning] = useState(false)
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null)

  const openCreateModal = () => {
    setEditingPlan(null)
    setName('')
    setPrice('97.00')
    setDurationDays('30')
    setDescription('')
    setStatus('active')
    setIsModalOpen(true)
  }

  const openEditModal = (plan: SaaSPlan) => {
    setEditingPlan(plan)
    setName(plan.name)
    setPrice(plan.price.toString())
    setDurationDays(plan.duration_days.toString())
    setDescription(plan.description || '')
    setStatus(plan.status)
    setIsModalOpen(true)
  }

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setIsSaving(true)
    try {
      const payload: CreateSaaSPlanPayload = {
        name: name.trim(),
        price: parseFloat(price) || 0,
        duration_days: parseInt(durationDays, 10) || 30,
        description: description.trim() || undefined,
        status
      }

      if (editingPlan) {
        await onUpdatePlan(editingPlan.id, payload)
      } else {
        await onCreatePlan(payload)
      }

      setIsModalOpen(false)
    } catch (err) {
      console.error(err)
      alert('Erro ao salvar o plano. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleAssignPlanToActiveUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTenantId || !selectedPlanId) {
      alert('Por favor, selecione o Usuário Ativo e o Plano.')
      return
    }

    setIsAssigning(true)
    setAssignSuccess(null)
    try {
      await onAssignPlan(selectedTenantId, selectedPlanId)
      const tenant = tenants.find(t => t.id === selectedTenantId || t.user_id === selectedTenantId)
      const plan = plans.find(p => p.id === selectedPlanId)
      setAssignSuccess(`Plano "${plan?.name}" aplicado com sucesso para o usuário "${tenant?.company_name || 'Ativo'}"!`)
      setTimeout(() => setAssignSuccess(null), 5000)
    } catch (err) {
      console.error(err)
      alert('Erro ao aplicar o plano ao usuário ativo.')
    } finally {
      setIsAssigning(false)
    }
  }

  /* ── Shared style helpers ── */
  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '40px',
    padding: '0 12px',
    borderRadius: '10px',
    background: BG,
    border: `1px solid ${BORDER}`,
    color: TEXT,
    fontSize: '12px',
    outline: 'none',
    fontFamily: 'inherit',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    fontWeight: 600,
    color: TEXT3,
    marginBottom: '6px',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-in fade-in duration-300">

      {/* ── Top Banner ── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '20px 24px',
        borderRadius: '14px',
        background: `linear-gradient(135deg, ${SURFACE} 0%, ${SURFACE2} 50%, ${SURFACE} 100%)`,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Layers style={{ width: '18px', height: '18px', color: ACCENT_BLUE }} />
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: TEXT, margin: 0 }}>
              Gestão de Planos &amp; Orquestração
            </h2>
          </div>
          <p style={{ fontSize: '12px', color: TEXT3, margin: 0 }}>
            Cadastre e modifique Planos do SaaS (Nome, Valor, Duração em Dias) e aplique-os diretamente aos Usuários Ativos.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '10px',
            background: `linear-gradient(135deg, ${ACCENT_BLUE} 0%, ${ACCENT_CYAN} 100%)`,
            border: 'none',
            color: '#ffffff',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: `0 4px 16px rgba(59,130,246,0.3)`,
            flexShrink: 0,
            transition: 'opacity 200ms',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.opacity = '0.85'}
          onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = '1'}
        >
          <Plus style={{ width: '14px', height: '14px', strokeWidth: 3 }} />
          Novo Plano (Ex: FreeTest)
        </button>
      </div>

      {/* ── Grid de Planos ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '16px',
      }}>
        {plans.map(plan => (
          <div
            key={plan.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '20px',
              borderRadius: '12px',
              background: plan.status === 'active' ? SURFACE : `${SURFACE}80`,
              border: plan.status === 'active' ? `1px solid ${BORDER}` : `1px solid rgba(255,255,255,0.03)`,
              boxShadow: plan.status === 'active' ? '0 4px 20px rgba(0,0,0,0.35)' : 'none',
              opacity: plan.status === 'active' ? 1 : 0.55,
              transition: 'border-color 200ms, box-shadow 200ms',
              position: 'relative',
              overflow: 'hidden',
            }}
            onMouseEnter={e => {
              if (plan.status === 'active') {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(59,130,246,0.4)'
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 24px rgba(59,130,246,0.12)`
              }
            }}
            onMouseLeave={e => {
              if (plan.status === 'active') {
                (e.currentTarget as HTMLDivElement).style.borderColor = BORDER
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.35)'
              }
            }}
          >
            {/* Subtle accent line no topo */}
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0,
              height: '2px',
              background: plan.status === 'active'
                ? `linear-gradient(90deg, ${ACCENT_BLUE}, ${ACCENT_PURPLE})`
                : 'rgba(255,255,255,0.05)',
            }} />

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
                <span style={{ fontWeight: 700, color: TEXT, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {plan.name}
                </span>
                <span style={{
                  fontSize: '9px',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  background: plan.status === 'active' ? 'rgba(34,197,94,0.12)' : 'rgba(100,116,139,0.12)',
                  color: plan.status === 'active' ? ACCENT_GREEN : '#64748b',
                  border: `1px solid ${plan.status === 'active' ? 'rgba(34,197,94,0.25)' : 'rgba(100,116,139,0.2)'}`,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}>
                  {plan.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              {/* Preço — número grande */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '12px 0' }}>
                <span style={{ fontSize: '11px', color: TEXT3 }}>R$</span>
                <span style={{ fontSize: '28px', fontWeight: 800, color: TEXT, lineHeight: 1 }}>
                  {plan.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Duração */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '8px',
                background: 'rgba(59,130,246,0.08)',
                border: '1px solid rgba(59,130,246,0.15)',
                marginBottom: '10px',
              }}>
                <Clock style={{ width: '12px', height: '12px', color: ACCENT_CYAN }} />
                <span style={{ fontSize: '11px', fontWeight: 600, color: ACCENT_CYAN }}>
                  {plan.duration_days === 0 ? 'Vitalício / Indefinido' : `${plan.duration_days} Dias de Duração`}
                </span>
              </div>

              {plan.description && (
                <p style={{ fontSize: '11px', color: TEXT3, marginTop: '6px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {plan.description}
                </p>
              )}
            </div>

            {/* Ações */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', paddingTop: '14px', marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <button
                onClick={() => openEditModal(plan)}
                title="Editar Plano"
                style={{
                  padding: '7px',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid transparent',
                  color: TEXT3,
                  cursor: 'pointer',
                  transition: 'all 200ms',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.08)'
                  ;(e.currentTarget as HTMLButtonElement).style.color = TEXT
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                  ;(e.currentTarget as HTMLButtonElement).style.color = TEXT3
                }}
              >
                <Edit2 style={{ width: '14px', height: '14px' }} />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir o plano "${plan.name}"?`)) {
                    onDeletePlan(plan.id)
                  }
                }}
                title="Excluir Plano"
                style={{
                  padding: '7px',
                  borderRadius: '8px',
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid transparent',
                  color: '#ef4444',
                  cursor: 'pointer',
                  transition: 'all 200ms',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.15)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)'
                }}
              >
                <Trash2 style={{ width: '14px', height: '14px' }} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── Orquestração: Aplicar Plano ── */}
      <div style={{
        padding: '24px',
        borderRadius: '14px',
        background: SURFACE2,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            background: 'rgba(168,85,247,0.12)',
            border: '1px solid rgba(168,85,247,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <UserCheck style={{ width: '16px', height: '16px', color: ACCENT_PURPLE }} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: TEXT, margin: 0 }}>
              Orquestração: Aplicar Plano a Usuário Ativo
            </h3>
            <p style={{ fontSize: '11px', color: TEXT3, margin: 0 }}>
              Selecione um Usuário/Cliente Ativo na lista e o Plano desejado. As regras de duração e geração automática de receita no Controle Financeiro do SaaS serão executadas imediatamente.
            </p>
          </div>
        </div>

        {assignSuccess && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'rgba(34,197,94,0.08)',
            border: '1px solid rgba(34,197,94,0.2)',
            color: ACCENT_GREEN,
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <CheckCircle2 style={{ width: '15px', height: '15px', flexShrink: 0 }} />
            {assignSuccess}
          </div>
        )}

        <form onSubmit={handleAssignPlanToActiveUser}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            alignItems: 'flex-end',
          }}>
            {/* Selecionar Usuário Ativo */}
            <div>
              <label style={labelStyle}>1. Usuário / Cliente Ativo</label>
              <select
                value={selectedTenantId}
                onChange={e => setSelectedTenantId(e.target.value)}
                style={{ ...inputStyle, height: '44px' }}
                required
              >
                <option value="">Selecione o Cliente...</option>
                {tenants.map(tenant => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.company_name} ({tenant.owner_email})
                  </option>
                ))}
              </select>
            </div>

            {/* Selecionar Plano */}
            <div>
              <label style={labelStyle}>2. Plano Disponível na Lista</label>
              <select
                value={selectedPlanId}
                onChange={e => setSelectedPlanId(e.target.value)}
                style={{ ...inputStyle, height: '44px' }}
                required
              >
                <option value="">Selecione o Plano...</option>
                {plans.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} - R$ {p.price.toFixed(2)} ({p.duration_days} dias)
                  </option>
                ))}
              </select>
            </div>

            {/* Botão */}
            <div>
              <button
                type="submit"
                disabled={isAssigning || !selectedTenantId || !selectedPlanId}
                style={{
                  width: '100%',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '10px',
                  background: `linear-gradient(135deg, ${ACCENT_BLUE} 0%, ${ACCENT_CYAN} 100%)`,
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: isAssigning || !selectedTenantId || !selectedPlanId ? 'not-allowed' : 'pointer',
                  opacity: isAssigning || !selectedTenantId || !selectedPlanId ? 0.5 : 1,
                  boxShadow: '0 4px 16px rgba(59,130,246,0.25)',
                  transition: 'opacity 200ms',
                }}
              >
                <CheckCircle2 style={{ width: '14px', height: '14px' }} />
                {isAssigning ? 'Processando...' : 'Aplicar Plano ao Usuário'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── Modal Cadastrar / Editar Plano ── */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '460px',
            borderRadius: '16px',
            background: '#0f1117',
            border: `1px solid ${BORDER_ACCENT}`,
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }} className="animate-in zoom-in-95 duration-200">

            {/* Header modal */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${BORDER}`, paddingBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(59,130,246,0.12)',
                  border: '1px solid rgba(59,130,246,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Layers style={{ width: '16px', height: '16px', color: ACCENT_BLUE }} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: TEXT, margin: 0 }}>
                  {editingPlan ? 'Editar Plano SaaS' : 'Novo Plano SaaS'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ color: TEXT3, background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', lineHeight: 1, padding: '4px 6px', borderRadius: '6px' }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = TEXT}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = TEXT3}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitForm} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Nome do Plano <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  placeholder="Ex: FreeTest - 15 Dias Free"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Valor (R$) <span style={{ color: '#ef4444' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={price}
                      onChange={e => setPrice(e.target.value)}
                      style={{ ...inputStyle, paddingLeft: '28px' }}
                      required
                    />
                    <DollarSign style={{ width: '12px', height: '12px', color: TEXT3, position: 'absolute', left: '10px', top: '14px' }} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Duração (Dias) <span style={{ color: '#ef4444' }}>*</span></label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number"
                      placeholder="15"
                      value={durationDays}
                      onChange={e => setDurationDays(e.target.value)}
                      style={{ ...inputStyle, paddingLeft: '28px' }}
                      required
                    />
                    <Clock style={{ width: '12px', height: '12px', color: TEXT3, position: 'absolute', left: '10px', top: '14px' }} />
                  </div>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Descrição (Opcional)</label>
                <textarea
                  rows={2}
                  placeholder="Recursos inclusos no plano..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  style={{
                    ...inputStyle,
                    height: 'auto',
                    padding: '10px 12px',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div>
                <label style={labelStyle}>Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as 'active' | 'inactive')}
                  style={inputStyle}
                >
                  <option value="active">Ativo (Visível para seleção)</option>
                  <option value="inactive">Inativo (Oculto)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: `1px solid ${BORDER}` }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '9px',
                    border: `1px solid ${BORDER}`,
                    background: 'transparent',
                    color: TEXT3,
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'background 200ms',
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = 'transparent'}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '9px',
                    background: `linear-gradient(135deg, ${ACCENT_BLUE} 0%, ${ACCENT_CYAN} 100%)`,
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    opacity: isSaving ? 0.6 : 1,
                    boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                  }}
                >
                  {isSaving ? 'Salvando...' : 'Salvar Plano'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

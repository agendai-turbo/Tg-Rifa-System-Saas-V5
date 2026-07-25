import { useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, Clock, DollarSign, Layers, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SaaSPlan, SaaSTenant, CreateSaaSPlanPayload } from '@/types'

interface SuperAdminPlansTabProps {
  plans: SaaSPlan[]
  tenants: SaaSTenant[]
  onCreatePlan: (payload: CreateSaaSPlanPayload) => Promise<any>
  onUpdatePlan: (id: string, payload: Partial<CreateSaaSPlanPayload>) => Promise<any>
  onDeletePlan: (id: string) => Promise<any>
  onAssignPlan: (tenantId: string, planId: string) => Promise<any>
}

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

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#131926] via-[#182133] to-[#131926] border border-white/10 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Gestão de Planos & Orquestração</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Cadastre e modifique Planos do SaaS (Nome, Valor, Duração em Dias) e aplique-os diretamente aos Usuários Ativos.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-gradient-to-r from-primary to-emerald-500 hover:from-primary/90 hover:to-emerald-600 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-lg shadow-primary/20 flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo Plano (Ex: FreeTest)
        </Button>
      </div>

      {/* Grid de Planos Cadastrados */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map(plan => (
          <div
            key={plan.id}
            className={`relative flex flex-col justify-between p-5 rounded-2xl border transition-all duration-200 ${
              plan.status === 'active'
                ? 'bg-[#131926]/90 border-white/10 hover:border-primary/50 shadow-md'
                : 'bg-[#10141e]/50 border-white/5 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-bold text-white text-base truncate" title={plan.name}>
                  {plan.name}
                </span>
                <span
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                    plan.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                  }`}
                >
                  {plan.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              {/* Preço */}
              <div className="flex items-baseline gap-1 my-3">
                <span className="text-xs text-muted-foreground">R$</span>
                <span className="text-2xl font-extrabold text-white">
                  {plan.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Duração em Dias */}
              <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1.5 w-fit mb-3">
                <Clock className="w-3.5 h-3.5" />
                <span className="font-semibold">
                  {plan.duration_days === 0 ? 'Vitalício / Indefinido' : `${plan.duration_days} Dias de Duração`}
                </span>
              </div>

              {plan.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 my-2">{plan.description}</p>
              )}
            </div>

            {/* Ações */}
            <div className="flex items-center justify-end gap-2 pt-4 mt-2 border-t border-white/5">
              <button
                onClick={() => openEditModal(plan)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
                title="Editar Plano"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir o plano "${plan.name}"?`)) {
                    onDeletePlan(plan.id)
                  }
                }}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                title="Excluir Plano"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* REGRA: Seção de Orquestração dos Planos Aplicada aos Usuários Ativos */}
      <div className="p-6 rounded-2xl bg-[#131926] border border-white/10 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-white">Orquestração: Aplicar Plano a Usuário Ativo</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Selecione um Usuário/Cliente Ativo na lista e o Plano desejado. As regras de duração e geração automática de receita no Controle Financeiro do SaaS serão executadas imediatamente.
        </p>

        {assignSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {assignSuccess}
          </div>
        )}

        <form onSubmit={handleAssignPlanToActiveUser} className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          {/* Selecionar Usuário Ativo */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
              1. Usuário / Cliente Ativo
            </label>
            <select
              value={selectedTenantId}
              onChange={e => setSelectedTenantId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-primary"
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

          {/* Selecionar Plano da Lista */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
              2. Plano Disponível na Lista
            </label>
            <select
              value={selectedPlanId}
              onChange={e => setSelectedPlanId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-primary"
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

          {/* Botão de Execução */}
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={isAssigning || !selectedTenantId || !selectedPlanId}
              className="w-full h-11 bg-gradient-to-r from-primary to-emerald-500 hover:from-primary/90 hover:to-emerald-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isAssigning ? 'Processando...' : 'Aplicar Plano ao Usuário'}
            </Button>
          </div>
        </form>
      </div>

      {/* Modal Modal Cadastrar / Editar Plano */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#131926] border border-white/10 rounded-2xl w-full max-w-md p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white">
                {editingPlan ? 'Editar Plano SaaS' : 'Novo Plano SaaS'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-white text-xs p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Nome do Plano <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex: FreeTest - 15 Dias Free"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Valor (R$) <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={price}
                      onChange={e => setPrice(e.target.value)}
                      className="w-full h-10 px-3 pl-8 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
                      required
                    />
                    <DollarSign className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Duração (Dias) <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="15"
                      value={durationDays}
                      onChange={e => setDurationDays(e.target.value)}
                      className="w-full h-10 px-3 pl-8 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
                      required
                    />
                    <Clock className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-3" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Descrição (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Recursos inclusos no plano..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as 'active' | 'inactive')}
                  className="w-full h-10 px-3 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
                >
                  <option value="active">Ativo (Visível para seleção)</option>
                  <option value="inactive">Inativo (Oculto)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs text-muted-foreground"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-primary hover:bg-primary/90 text-white text-xs font-bold px-4 h-9 rounded-xl"
                >
                  {isSaving ? 'Salvando...' : 'Salvar Plano'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

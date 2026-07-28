import { useState } from 'react'
import {
  Users,
  UserPlus,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageCircle,
  Trash2,
  Edit2,
  DollarSign,
  Ticket,
  Search,
  X,
  Share2,
  Lock,
  Key,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Button } from '@/components/ui/button'
import { useAffiliates } from '@/hooks/useAffiliates'
import { useTenantContext } from '@/context/TenantContext'
import { affiliateService, sha256Hex, type AffiliateLead } from '@/services/affiliateService'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Affiliate, CommissionType } from '@/types'

export function AffiliatesPage() {
  const { affiliates, loading, error, createAffiliate, updateAffiliate, deleteAffiliate, refresh } = useAffiliates()
  const { tenantSlug } = useTenantContext()

  const [searchTerm, setSearchTerm] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingAffiliate, setEditingAffiliate] = useState<Affiliate | null>(null)

  // Campos do formulário
  const [name, setName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [slug, setSlug] = useState('')
  const [commissionType, setCommissionType] = useState<CommissionType>('per_ticket')
  const [commissionValue, setCommissionValue] = useState<number>(1)

  // Portal de Acesso do Afiliado
  const [portalEnabled,  setPortalEnabled]  = useState(false)
  const [portalEmail,    setPortalEmail]    = useState('')
  const [portalPassword, setPortalPassword] = useState('')
  const [showPassword,   setShowPassword]   = useState(false)

  const [formError, setFormError] = useState<string | null>(null)
  const [formSubmitting, setFormSubmitting] = useState(false)

  // Estado de expansão dos cards
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [leadsMap, setLeadsMap] = useState<Record<string, AffiliateLead[]>>({})
  const [loadingLeads, setLoadingLeads] = useState<Record<string, boolean>>({})

  // Estado de cópia de link
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const domain = window.location.origin

  const getAffiliateUrl = (affSlug: string) => {
    if (tenantSlug) {
      return `${domain}/${tenantSlug}/a/${affSlug}`
    }
    return `${domain}/a/${affSlug}`
  }

  const getPortalUrl = () => {
    if (tenantSlug) {
      return `${domain}/${tenantSlug}/portal/afiliado`
    }
    return `${domain}/portal/afiliado`
  }

  const openCreateModal = () => {
    setEditingAffiliate(null)
    setName('')
    setWhatsapp('')
    setSlug('')
    setCommissionType('per_ticket')
    setCommissionValue(1.00)
    setPortalEnabled(false)
    setPortalEmail('')
    setPortalPassword('')
    setShowPassword(false)
    setFormError(null)
    setModalOpen(true)
  }

  const openEditModal = (aff: Affiliate) => {
    setEditingAffiliate(aff)
    setName(aff.name)
    setWhatsapp(aff.whatsapp)
    setSlug(aff.slug)
    setCommissionType(aff.commission_type)
    setCommissionValue(aff.commission_value)
    setPortalEnabled(aff.portal_enabled || false)
    setPortalEmail(aff.portal_email || '')
    setPortalPassword('') // fica em branco se não quiser alterar
    setShowPassword(false)
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!name.trim()) {
      setFormError('Informe o nome do afiliado.')
      return
    }
    if (!whatsapp.trim()) {
      setFormError('Informe o WhatsApp do afiliado.')
      return
    }
    if (!slug.trim()) {
      setFormError('Informe o slug personalizado do link.')
      return
    }

    if (portalEnabled) {
      if (!portalEmail.trim()) {
        setFormError('Informe o email para acesso ao portal.')
        return
      }
      if (!editingAffiliate && !portalPassword.trim()) {
        setFormError('Informe a senha para o primeiro acesso do afiliado ao portal.')
        return
      }
    }

    setFormSubmitting(true)
    try {
      let passHash: string | undefined = undefined
      if (portalEnabled && portalPassword.trim()) {
        passHash = await sha256Hex(portalPassword.trim())
      }

      if (editingAffiliate) {
        await updateAffiliate(editingAffiliate.id, {
          name,
          whatsapp,
          slug,
          commission_type: commissionType,
          commission_value: commissionValue,
          portal_enabled: portalEnabled,
          portal_email: portalEnabled ? portalEmail.trim().toLowerCase() : null,
          ...(passHash ? { portal_password_hash: passHash } : {}),
        })
      } else {
        await createAffiliate({
          name,
          whatsapp,
          slug,
          commission_type: commissionType,
          commission_value: commissionValue,
          portal_enabled: portalEnabled,
          portal_email: portalEnabled ? portalEmail.trim().toLowerCase() : null,
          portal_password_hash: passHash || null,
        })
      }
      setModalOpen(false)
      refresh()
    } catch (err) {
      setFormError((err as Error).message)
    } finally {
      setFormSubmitting(false)
    }
  }

  const handleDelete = async (aff: Affiliate) => {
    if (confirm(`Tem certeza que deseja excluir o afiliado "${aff.name}"? Os pedidos existentes vinculados continuarão intactos.`)) {
      try {
        await deleteAffiliate(aff.id)
      } catch (err) {
        alert('Erro ao excluir afiliado: ' + (err as Error).message)
      }
    }
  }

  const handleCopyLink = (aff: Affiliate) => {
    const url = getAffiliateUrl(aff.slug)
    navigator.clipboard.writeText(url)
    setCopiedId(aff.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const toggleExpand = async (aff: Affiliate) => {
    if (expandedId === aff.id) {
      setExpandedId(null)
      return
    }

    setExpandedId(aff.id)
    if (!leadsMap[aff.id]) {
      setLoadingLeads((prev) => ({ ...prev, [aff.id]: true }))
      try {
        const leads = await affiliateService.getAffiliateLeads(aff.id, aff.slug)
        setLeadsMap((prev) => ({ ...prev, [aff.id]: leads }))
      } catch (err) {
        console.error('Erro ao carregar leads do afiliado:', err)
      } finally {
        setLoadingLeads((prev) => ({ ...prev, [aff.id]: false }))
      }
    }
  }

  // Métricas globais dos afiliados
  const totalAffiliates = affiliates.length
  const totalTicketsSold = affiliates.reduce((sum, a) => sum + (a.sales_count || 0), 0)
  const totalCommissionGenerated = affiliates.reduce((sum, a) => sum + (a.total_commission || 0), 0)

  const filteredAffiliates = affiliates.filter(
    (a) =>
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.whatsapp.includes(searchTerm)
  )

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* ── Top Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
              <Share2 className="w-6 h-6 text-primary" />
              <span>Afiliados & Links de Indicação</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Cadastre influenciadores e vendedores para divulgarem suas ações com links personalizados.
            </p>
          </div>

          <Button
            onClick={openCreateModal}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md shadow-primary/20 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Novo Afiliado</span>
          </Button>
        </div>

        {/* ── Summary Metrics ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/6 bg-card/60 backdrop-blur-md p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium uppercase tracking-wider">Total de Afiliados</span>
              <Users className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-foreground">{totalAffiliates}</p>
          </div>

          <div className="rounded-2xl border border-white/6 bg-card/60 backdrop-blur-md p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium uppercase tracking-wider">Bilhetes Vendidos</span>
              <Ticket className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-emerald-400">{totalTicketsSold} <span className="text-xs font-normal text-muted-foreground">cartelas</span></p>
          </div>

          <div className="rounded-2xl border border-white/6 bg-card/60 backdrop-blur-md p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium uppercase tracking-wider">Comissão Total Gerada</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-amber-400">{formatCurrency(totalCommissionGenerated)}</p>
          </div>
        </div>

        {/* ── Search Bar ── */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nome, slug ou WhatsApp do afiliado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-card border border-white/8 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-all"
          />
        </div>

        {/* ── Affiliates List (Cards Expansíveis) ── */}
        {loading ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-muted-foreground">Carregando afiliados...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {error}
          </div>
        ) : filteredAffiliates.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-dashed border-white/10 bg-card/40 p-8 space-y-3">
            <Users className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">Nenhum Afiliado Encontrado</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {searchTerm ? 'Nenhum resultado corresponde à sua busca.' : 'Você ainda não cadastrou nenhum afiliado ou vendedor para suas ações.'}
              </p>
            </div>
            {!searchTerm && (
              <Button onClick={openCreateModal} variant="outline" className="gap-2 text-xs">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Cadastrar Primeiro Afiliado</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAffiliates.map((aff) => {
              const isExpanded = expandedId === aff.id
              const leads = leadsMap[aff.id] || []
              const isLoadingLeadsForThis = loadingLeads[aff.id]
              const affiliateUrl = getAffiliateUrl(aff.slug)

              return (
                <div
                  key={aff.id}
                  className="rounded-2xl border border-white/8 bg-card/80 shadow-sm hover:border-white/15 transition-all overflow-hidden"
                >
                  {/* ── Card Header (Collapsed View) ── */}
                  <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Info */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-base shrink-0">
                        {aff.name.charAt(0).toUpperCase()}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-foreground truncate">{aff.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/6 text-muted-foreground border border-white/8 font-mono">
                            /{aff.slug}
                          </span>
                          {aff.portal_enabled ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Portal Ativo</span>
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/4 text-muted-foreground/60 border border-white/5 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Sem Portal</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <a
                            href={`https://wa.me/55${aff.whatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{aff.whatsapp}</span>
                          </a>

                          <span className="text-white/20">•</span>

                          <span className="text-muted-foreground">
                            Comissão:{' '}
                            <strong className="text-foreground">
                              {aff.commission_type === 'percentage'
                                ? `${aff.commission_value}% por venda`
                                : `${formatCurrency(aff.commission_value)} / bilhete`}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Stats */}
                    <div className="flex items-center gap-6 bg-white/3 rounded-xl p-3 border border-white/5 shrink-0 justify-around sm:justify-start">
                      <div className="text-center sm:text-left">
                        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Vendas OK</p>
                        <p className="text-base font-bold text-emerald-400">{aff.sales_count || 0} <span className="text-xs font-normal text-muted-foreground">bilhetes</span></p>
                      </div>

                      <div className="w-px h-8 bg-white/10" />

                      <div className="text-center sm:text-left">
                        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Comissão A Pagar</p>
                        <p className="text-base font-bold text-amber-400">{formatCurrency(aff.total_commission || 0)}</p>
                      </div>
                    </div>

                    {/* Right: Actions & Expand Button */}
                    <div className="flex items-center gap-2 justify-end shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopyLink(aff)}
                        className="gap-1.5 text-xs h-9 border-white/10 hover:bg-white/5"
                        title="Copiar Link de Indicação"
                      >
                        {copiedId === aff.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Copiar Link</span>
                          </>
                        )}
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openEditModal(aff)}
                        className="h-9 w-9 text-muted-foreground hover:text-foreground"
                        title="Editar Afiliado"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(aff)}
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                        title="Excluir Afiliado"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleExpand(aff)}
                        className="gap-1 text-xs text-primary hover:text-primary hover:bg-primary/10 ml-1 h-9"
                      >
                        <span>{isExpanded ? 'Recolher' : 'Ver Leads'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  {/* ── Link Box Quick Preview ── */}
                  <div className="px-4 py-2 bg-white/2 border-t border-white/5 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="truncate max-w-md">
                      Link: <span className="text-primary font-mono select-all">{affiliateUrl}</span>
                    </span>
                    <a
                      href={affiliateUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline shrink-0 ml-2"
                    >
                      <span>Testar Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* ── Card Details (Expanded Leads View) ── */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 border-t border-white/8 bg-black/20 space-y-4 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span>Leads e Compradores que vieram por este Afiliado ({leads.length})</span>
                        </h4>
                        <span className="text-[11px] text-muted-foreground">Apenas pedidos confirmados</span>
                      </div>

                      {isLoadingLeadsForThis ? (
                        <div className="py-8 text-center space-y-2">
                          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                          <p className="text-xs text-muted-foreground">Carregando compradores...</p>
                        </div>
                      ) : leads.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center italic">
                          Nenhum lead ou compra confirmada registrada via este link de indicação até o momento.
                        </p>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-white/6">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-white/4 text-muted-foreground uppercase text-[10px] tracking-wider">
                              <tr>
                                <th className="p-3">Nome do Cliente</th>
                                <th className="p-3">WhatsApp</th>
                                <th className="p-3 text-center">Bilhetes Comprados</th>
                                <th className="p-3 text-right">Total Gasto</th>
                                <th className="p-3 text-right">Data do Pedido</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-foreground">
                              {leads.map((lead, idx) => (
                                <tr key={idx} className="hover:bg-white/2">
                                  <td className="p-3 font-medium">{lead.customer_name}</td>
                                  <td className="p-3">
                                    <a
                                      href={`https://wa.me/55${lead.customer_whatsapp}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-emerald-400 hover:underline flex items-center gap-1"
                                    >
                                      <MessageCircle className="w-3 h-3" />
                                      {lead.customer_whatsapp}
                                    </a>
                                  </td>
                                  <td className="p-3 text-center font-bold text-emerald-400">
                                    {lead.total_tickets}
                                  </td>
                                  <td className="p-3 text-right font-medium">
                                    {formatCurrency(lead.total_spent)}
                                  </td>
                                  <td className="p-3 text-right text-muted-foreground">
                                    {formatDate(lead.last_order_at)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Modal de Cadastro / Edição ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-white/10 bg-card p-4 sm:p-6 shadow-2xl relative overflow-hidden">
            {/* Header fixo do modal */}
            <div className="flex items-start justify-between pb-3 border-b border-white/8 shrink-0 pr-8">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  {editingAffiliate ? 'Editar Afiliado' : 'Cadastrar Novo Afiliado'}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Defina o nome, WhatsApp e o slug do link personalizado.
                </p>
              </div>
            </div>

            <button
              onClick={() => setModalOpen(false)}
              className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground p-1.5 rounded-xl hover:bg-white/5 transition-colors z-10"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Conteúdo rolável do formulário */}
            <div className="overflow-y-auto flex-1 py-4 pr-1 space-y-4 custom-scrollbar">
              {formError && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs leading-relaxed">
                  {formError}
                </div>
              )}

              <form id="affiliate-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Nome do Afiliado / Influenciador *</label>
                  <input
                    type="text"
                    placeholder="Ex: João Pedro Vendedor"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">WhatsApp (apenas números) *</label>
                  <input
                    type="text"
                    placeholder="Ex: 11999998888"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Slug do Link Personalizado *</label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground bg-white/4 px-2.5 py-2.5 rounded-xl border border-white/8 shrink-0">
                      /{tenantSlug || 'admin'}/a/
                    </span>
                    <input
                      type="text"
                      placeholder="ex: joaopedro"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                      className="flex-1 h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary font-mono"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    Será usado no link: <span className="font-mono text-primary">{getAffiliateUrl(slug || 'slug')}</span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Tipo de Comissão</label>
                    <select
                      value={commissionType}
                      onChange={(e) => setCommissionType(e.target.value as CommissionType)}
                      className="w-full h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground focus:outline-none focus:border-primary"
                    >
                      <option value="per_ticket">R$ por Bilhete Vendido</option>
                      <option value="percentage">% do Total da Compra</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      {commissionType === 'percentage' ? 'Porcentagem (%)' : 'Valor por Bilhete (R$)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="1.00"
                      value={commissionValue}
                      onChange={(e) => setCommissionValue(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground focus:outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>

                {/* ── Seção Portal de Acesso do Afiliado ── */}
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/3 border border-white/8 gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                        <Key className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">Habilitar Acesso ao Portal</p>
                        <p className="text-[11px] text-muted-foreground truncate">Permite ao afiliado fazer login e ver suas vendas</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={portalEnabled}
                        onChange={(e) => setPortalEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                    </label>
                  </div>

                  {portalEnabled && (
                    <div className="space-y-3 p-3.5 rounded-xl bg-black/20 border border-white/8 animate-in fade-in duration-200">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">Email de Acesso *</label>
                        <input
                          type="email"
                          placeholder="afiliado@email.com"
                          value={portalEmail}
                          onChange={(e) => setPortalEmail(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                          required={portalEnabled}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          {editingAffiliate ? 'Nova Senha (deixe em branco para manter a atual)' : 'Senha de Acesso *'}
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            value={portalPassword}
                            onChange={(e) => setPortalPassword(e.target.value)}
                            className="w-full h-10 px-3 pr-10 rounded-xl bg-background border border-white/10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                            required={portalEnabled && !editingAffiliate}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            tabIndex={-1}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-muted-foreground truncate">
                        Link do Portal:{' '}
                        <a href={getPortalUrl()} target="_blank" rel="noreferrer" className="text-primary font-mono hover:underline inline-flex items-center gap-1">
                          <span>{getPortalUrl()}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              </form>
            </div>

            {/* Footer fixo do modal */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10 shrink-0">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button form="affiliate-form" type="submit" disabled={formSubmitting} className="gap-2">
                {formSubmitting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                <span>{editingAffiliate ? 'Salvar Alterações' : 'Cadastrar Afiliado'}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

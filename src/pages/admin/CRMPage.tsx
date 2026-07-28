import { AdminLayout }         from '@/components/admin/AdminLayout'
import { CustomerFormModal }  from '@/components/admin/CustomerFormModal'
import { useCRM }             from '@/hooks/useCRM'
import { customerService }    from '@/services/customerService'
import { Input }              from '@/components/ui/input'
import { Button }             from '@/components/ui/button'
import { Badge }              from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  Users, MessageCircle, Search, RefreshCw,
  ChevronDown, ChevronUp, UserPlus, Pencil,
  FileText, Trash2, CheckCircle2,
  Download, Upload, X, Trophy, Medal,
} from 'lucide-react'
import { useState, useRef } from 'react'
import type { Customer } from '@/types'

export function CRMPage() {
  const {
    customers, allCustomers, loading, error,
    search, setSearch, refresh,
    createCustomer, updateCustomer, removeCustomer, markOrderAsPaid,
  } = useCRM()

  const [expanded,         setExpanded]         = useState<string | null>(null)
  const [modalOpen,        setModalOpen]         = useState(false)
  const [editTarget,       setEditTarget]        = useState<Customer | undefined>(undefined)
  const [deleteId,         setDeleteId]          = useState<string | null>(null)
  const [deleteLoading,    setDeleteLoading]     = useState(false)
  const [paidLoadingId,    setPaidLoadingId]     = useState<string | null>(null)

  // ── Export / Import ───────────────────────────────────────────
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importPreview,  setImportPreview]  = useState<{ name: string; whatsapp: string; notes: string }[] | null>(null)
  const [importSkipped,  setImportSkipped]  = useState(0)
  const [importLoading,  setImportLoading]  = useState(false)
  const [importError,    setImportError]    = useState('')
  const [importSuccess,  setImportSuccess]  = useState('')

  const toggle = (id: string) => setExpanded((prev) => (prev === id ? null : id))

  const openCreate = () => { setEditTarget(undefined); setModalOpen(true) }
  const openEdit   = (c: Customer) => { setEditTarget(c); setModalOpen(true) }

  const handleSave = async (data: { name: string; whatsapp: string; notes: string }) => {
    if (editTarget) {
      await updateCustomer(editTarget.id, data)
    } else {
      await createCustomer(data)
    }
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    setDeleteLoading(true)
    try {
      await removeCustomer(deleteId)
    } finally {
      setDeleteLoading(false)
      setDeleteId(null)
    }
  }

  const handleMarkAsPaid = async (orderId: string) => {
    setPaidLoadingId(orderId)
    try {
      await markOrderAsPaid(orderId)
    } finally {
      setPaidLoadingId(null)
    }
  }

  // ── Export ────────────────────────────────────────────────────
  const handleExport = () => {
    customerService.exportToCSV(customers)
  }

  // ── Import ────────────────────────────────────────────────────
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(''); setImportSuccess(''); setImportLoading(true)
    try {
      const { toImport, skipped } = await customerService.importFromCSV(file)
      setImportPreview(toImport)
      setImportSkipped(skipped)
    } catch (err) {
      setImportError((err as Error).message)
    } finally {
      setImportLoading(false)
      // Reseta o input para permitir re-importar o mesmo arquivo
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleConfirmImport = async () => {
    if (!importPreview || importPreview.length === 0) return
    setImportLoading(true)
    try {
      const count = await customerService.confirmImport(importPreview)
      setImportSuccess(`${count} cliente${count !== 1 ? 's' : ''} importado${count !== 1 ? 's' : ''} com sucesso!`)
      setImportPreview(null)
      await refresh()
    } catch (err) {
      setImportError((err as Error).message)
    } finally {
      setImportLoading(false)
    }
  }

  const [showRanking, setShowRanking] = useState(false)

  // ── Ranking Top 7 Melhores Clientes ────────────────────────────
  const top7Customers = [...allCustomers]
    .map((customer) => {
      const confirmedOrders = (customer.orders ?? []).filter((o) => o.status === 'confirmed')
      const totalSpent = confirmedOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0)
      const totalTickets = confirmedOrders.reduce((sum, o) => sum + (o.ticket_numbers?.length || 0), 0)
      return {
        ...customer,
        totalSpent,
        totalTickets,
      }
    })
    .filter((c) => c.totalSpent > 0 || c.totalTickets > 0)
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 7)

  return (
    <AdminLayout>
      <div className="space-y-5">

        {/* ── Header ── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
            <Users className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
            CRM — Clientes
            <Badge variant="secondary" className="text-[11px] font-normal">
              {allCustomers.length} cadastrados
            </Badge>
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Input oculto para seleção de arquivo */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleImportFile}
            />

            {/* Botão de Ranking Expansível */}
            {top7Customers.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRanking((v) => !v)}
                className={`gap-1.5 border-[#F5B92F]/40 text-[#F5B92F] hover:bg-[#F5B92F]/10 ${showRanking ? 'bg-[#F5B92F]/15 ring-1 ring-[#F5B92F]/50' : ''}`}
              >
                <Trophy className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Ranking</span>
                {showRanking ? (
                  <ChevronUp className="w-3.5 h-3.5 ml-0.5" strokeWidth={2} />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5" strokeWidth={2} />
                )}
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={importLoading || loading}>
              <Upload className={`w-3.5 h-3.5 ${importLoading ? 'animate-pulse' : ''}`} strokeWidth={1.75} />
              <span className="hidden sm:inline">Importar</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} disabled={loading || allCustomers.length === 0}>
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Exportar</span>
            </Button>
            <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
            <Button size="sm" onClick={openCreate}>
              <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden xs:inline">Novo cliente</span>
            </Button>
          </div>
        </div>

        {/* ── SEÇÃO: RANKING TOP 7 MELHORES CLIENTES (EXPANSÍVEL) ── */}
        {showRanking && top7Customers.length > 0 && (
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/10 via-card to-card p-4 sm:p-5 space-y-4 shadow-card animate-in fade-in duration-200">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-[15px] font-bold text-foreground flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F5B92F]" strokeWidth={2} />
                Top 7 Melhores Clientes
                <span className="text-[11px] font-normal text-muted-foreground">(Atrelados ao ID WhatsApp CRM)</span>
              </h2>
              <Badge variant="outline" className="border-[#F5B92F]/40 text-[#F5B92F] text-[10px]">
                Ranking em Tempo Real
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
              {top7Customers.map((customer, idx) => {
                const rank = idx + 1
                const isGold   = rank === 1
                const isSilver = rank === 2
                const isBronze = rank === 3

                const cardBg = isGold
                  ? 'bg-[#F5B92F]/15 border-[#F5B92F]/40 text-[#F5B92F]'
                  : isSilver
                  ? 'bg-slate-400/15 border-slate-400/40 text-slate-300'
                  : isBronze
                  ? 'bg-amber-700/15 border-amber-600/40 text-amber-500'
                  : 'bg-white/4 border-white/8 text-muted-foreground'

                const badgeText = isGold ? '🥇 1º Lugar' : isSilver ? '🥈 2º Lugar' : isBronze ? '🥉 3º Lugar' : `${rank}º`

                return (
                  <div
                    key={customer.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between space-y-2 transition-all hover:scale-[1.02] ${cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        {badgeText}
                      </span>
                      <Medal className="w-3.5 h-3.5 opacity-80" strokeWidth={1.75} />
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[13px] font-bold text-foreground truncate" title={customer.name}>
                        {customer.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-mono truncate" title={`ID CRM: ${customer.whatsapp}`}>
                        {customer.whatsapp}
                      </p>
                    </div>

                    <div className="pt-1 border-t border-white/6 flex flex-col gap-0.5">
                      <span className="text-[12px] font-extrabold text-foreground">
                        {formatCurrency(customer.totalSpent)}
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        {customer.totalTickets} bilhetes
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── Busca ── */}
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
          <Input
            placeholder="Buscar por nome ou WhatsApp…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* ── Info: regra de cadastro automático ── */}
        <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 border border-primary/15 px-3.5 py-3">
          <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Todo cliente que efetuar uma compra é{' '}
            <span className="text-foreground font-medium">identificado automaticamente</span>{' '}
            pelo WhatsApp e adicionado aqui. Você também pode cadastrar clientes manualmente.
          </p>
        </div>

        {/* ── Estados ── */}
        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && customers.length === 0 && (
          <div className="text-center py-14 text-muted-foreground space-y-3">
            <Users className="w-10 h-10 mx-auto opacity-20" strokeWidth={1.5} />
            <p className="text-[13px]">
              {search ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}
            </p>
            {!search && (
              <Button size="sm" variant="outline" onClick={openCreate}>
                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                Cadastrar primeiro cliente
              </Button>
            )}
          </div>
        )}

        {/* ── Lista de clientes ── */}
        <div className="space-y-3">
          {customers.map((customer) => {
            const orders      = customer.orders ?? []
            const totalSpent  = orders
              .filter((o: { status: string }) => o.status === 'confirmed')
              .reduce((sum: number, o: { total_amount: number }) => sum + Number(o.total_amount), 0)
            const isOpen      = expanded === customer.id

            return (
              <div
                key={customer.id}
                className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden hover:border-white/10 transition-colors"
              >
                {/* ── Cabeçalho do cliente (clicável) ── */}
                <div className="flex items-stretch">
                  <button
                    onClick={() => toggle(customer.id)}
                    className="flex-1 text-left p-4 hover:bg-white/3 transition-colors min-w-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {/* Nome + badges */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-[14px] text-foreground">{customer.name}</p>
                          {/* ID curto: primeiros 8 chars do UUID */}
                          <code className="text-[10px] bg-white/6 px-1.5 py-0.5 rounded text-muted-foreground font-mono select-all">
                            #{customer.id.slice(0, 8)}
                          </code>
                          <Badge variant="outline" className="text-[11px]">
                            {orders.length} pedido{orders.length !== 1 ? 's' : ''}
                          </Badge>
                          {totalSpent > 0 && (
                            <Badge variant="success" className="text-[11px]">
                              {formatCurrency(totalSpent)}
                            </Badge>
                          )}
                          {customer.origin_affiliate_name && (
                            <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                              Indicação: {customer.origin_affiliate_name}
                            </Badge>
                          )}
                        </div>

                        {/* WhatsApp */}
                        <a
                          href={`https://wa.me/55${customer.whatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[12px] text-[#3DD16A] flex items-center gap-1 hover:underline mt-1 w-fit"
                        >
                          <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                          {customer.whatsapp}
                        </a>

                        {/* Notas (se existir) */}
                        {customer.notes && (
                          <p className="text-[11px] text-muted-foreground mt-1.5 flex items-start gap-1 line-clamp-2">
                            <FileText className="w-3 h-3 shrink-0 mt-0.5" strokeWidth={1.75} />
                            {customer.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-muted-foreground hidden sm:block">
                          desde {formatDate(customer.created_at)}
                        </span>
                        {isOpen
                          ? <ChevronUp className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                          : <ChevronDown className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                        }
                      </div>
                    </div>
                  </button>

                  {/* ── Ações rápidas (fora do botão principal) ── */}
                  <div className="flex flex-col items-center justify-center gap-1 px-3 border-l border-white/6">
                    <button
                      onClick={() => openEdit(customer)}
                      aria-label="Editar cliente"
                      title="Editar"
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/6 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      onClick={() => setDeleteId(customer.id)}
                      aria-label="Remover cliente"
                      title="Remover"
                      className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/8 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {/* ── Pedidos expandidos ── */}
                {isOpen && (
                  <div className="border-t border-white/6 bg-white/2 p-4 space-y-3">
                    {orders.length === 0 ? (
                      <p className="text-[12px] text-muted-foreground">
                        Sem participações registradas.
                      </p>
                    ) : (
                      (orders as import('@/types').CustomerOrder[]).map((order) => {
                        const numbers = (order.ticket_numbers ?? [])
                          .slice()
                          .sort((a: number, b: number) => a - b)

                        const statusMap: Record<string, { label: string; variant: 'warning' | 'success' | 'destructive' | 'secondary' }> = {
                          pending:   { label: 'Pendente',   variant: 'warning'     },
                          confirmed: { label: 'Confirmado', variant: 'success'     },
                          canceled:  { label: 'Cancelado',  variant: 'destructive' },
                        }
                        const s = statusMap[order.status] ?? { label: order.status, variant: 'secondary' as const }

                        return (
                          <div
                            key={order.id}
                            className="rounded-xl border border-white/8 bg-background p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[13px] font-medium text-foreground">
                                {order.raffle_name ?? 'Rifa'}
                              </p>
                              <div className="flex flex-col items-end gap-1">
                                {order.payment_pending && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400 whitespace-nowrap">
                                    Pagamento Pendente
                                  </span>
                                )}
                                <Badge variant={s.variant} className="text-[11px]">{s.label}</Badge>
                              </div>
                            </div>
                            <p className="text-[12px] text-muted-foreground break-words">
                              <span className="font-medium text-foreground">Bilhetes:</span>{' '}
                              {numbers.length > 0
                                ? numbers.map((n: number) => String(n).padStart(2, '0')).join(', ')
                                : '—'}
                            </p>
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>{formatCurrency(order.total_amount)}</span>
                              <span>{formatDate(order.created_at)}</span>
                            </div>
                            {/* Botão "Confirmou pagamento" — aparece apenas em pedidos fiados */}
                            {order.payment_pending && (
                              <Button
                                size="sm"
                                variant="success"
                                className="w-full mt-1"
                                disabled={paidLoadingId === order.id}
                                onClick={() => handleMarkAsPaid(order.id)}
                              >
                                {paidLoadingId === order.id ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    Confirmando…
                                  </span>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                                    Confirmou pagamento
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        )
                      })
                    )}

                    <Button asChild size="sm" variant="success" className="w-full">
                      <a
                        href={`https://wa.me/55${customer.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                        Contato direto via WhatsApp
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Modal criar / editar cliente ── */}
      <CustomerFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={editTarget}
        onSave={handleSave}
      />

      {/* ── Dialog de confirmação de exclusão ── */}
      {deleteId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar exclusão"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDeleteId(null)}
          />
          {/* Card */}
          <div className="relative w-full max-w-sm rounded-2xl border border-white/8 bg-card shadow-card-hover p-6 space-y-4 animate-in slide-in-from-bottom-4 duration-300">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6 text-destructive" strokeWidth={1.5} />
              </div>
              <h3 className="font-semibold text-[16px] text-foreground">Remover cliente?</h3>
              <p className="text-[13px] text-muted-foreground">
                Esta ação remove o cadastro do cliente do CRM. Os pedidos anteriores permanecem no histórico.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDeleteId(null)}
                disabled={deleteLoading}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={confirmDelete}
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Removendo…' : 'Remover'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ══ Modal de Preview de Importação ══ */}
      {importPreview !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setImportPreview(null)} />
          <div className="relative w-full max-w-md rounded-2xl border border-white/8 bg-card shadow-card-hover p-6 space-y-4 animate-in slide-in-from-bottom-4 duration-300 max-h-[80dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[16px] text-foreground flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary" strokeWidth={1.75} />
                Preview de Importação
              </h3>
              <button type="button" onClick={() => setImportPreview(null)}
                className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-center">
                <p className="text-[22px] font-bold text-emerald-400">{importPreview.length}</p>
                <p className="text-[11px] text-muted-foreground">novo{importPreview.length !== 1 ? 's' : ''} a importar</p>
              </div>
              {importSkipped > 0 && (
                <div className="flex-1 rounded-xl bg-yellow-500/10 border border-yellow-500/20 px-4 py-3 text-center">
                  <p className="text-[22px] font-bold text-yellow-400">{importSkipped}</p>
                  <p className="text-[11px] text-muted-foreground">já cadastrado{importSkipped !== 1 ? 's' : ''} (ignorado{importSkipped !== 1 ? 's' : ''})</p>
                </div>
              )}
            </div>

            {importPreview.length > 0 ? (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {importPreview.slice(0, 10).map((rec, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/3 border border-white/6 text-[12px]">
                    <span className="font-medium text-foreground truncate">{rec.name}</span>
                    <span className="text-muted-foreground shrink-0">{rec.whatsapp}</span>
                  </div>
                ))}
                {importPreview.length > 10 && (
                  <p className="text-center text-[11px] text-muted-foreground py-1">
                    + {importPreview.length - 10} outros…
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-[13px] text-muted-foreground">
                  Nenhum cliente novo para importar.
                  {importSkipped > 0 && ' Todos já estão cadastrados.'}
                </p>
              </div>
            )}

            {importError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{importError}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1"
                onClick={() => setImportPreview(null)} disabled={importLoading}>
                Cancelar
              </Button>
              <Button type="button" className="flex-1" onClick={handleConfirmImport}
                disabled={importLoading || importPreview.length === 0}>
                {importLoading ? 'Importando…' : `Importar ${importPreview.length} cliente${importPreview.length !== 1 ? 's' : ''}`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ══ Toast de Importação Erro ══ */}
      {importError && !importPreview && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-destructive border border-destructive/50 shadow-lg px-4 py-3 max-w-xs animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-2">
            <p className="text-[13px] text-white">{importError}</p>
            <button type="button" onClick={() => setImportError('')} className="text-white/70 hover:text-white ml-2">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ══ Toast de Importação Sucesso ══ */}
      {importSuccess && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-emerald-600 border border-emerald-500/50 shadow-lg px-4 py-3 max-w-xs animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-white shrink-0" strokeWidth={1.75} />
            <p className="text-[13px] text-white">{importSuccess}</p>
            <button type="button" onClick={() => setImportSuccess('')} className="text-white/70 hover:text-white ml-2">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

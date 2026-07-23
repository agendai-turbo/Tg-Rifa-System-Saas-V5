import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminLayout }          from '@/components/admin/AdminLayout'
import { CreateRaffleForm }     from '@/components/admin/CreateRaffleForm'
import { ImageUploader }        from '@/components/admin/ImageUploader'
import { RaffleDashboardModal } from '@/components/admin/RaffleDashboardModal'
import { RaffleHistoryModal }   from '@/components/admin/RaffleHistoryModal'
import { RaffleFinancialModal } from '@/components/admin/RaffleFinancialModal'
import { useRaffles, useFinishedRaffles } from '@/hooks/useRaffle'
import { raffleService }        from '@/services/raffleService'
import { Button }  from '@/components/ui/button'
import { Badge }   from '@/components/ui/badge'
import { Input }   from '@/components/ui/input'
import { Label }   from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import {
  Trophy, Calendar, Hash, ExternalLink,
  ImageIcon, BarChart2, PlusCircle,
  Pencil, Trash2, AlertTriangle,
  History, ChevronDown, ChevronUp,
  DollarSign, CheckCircle2, RotateCcw,
  Lock,
} from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Raffle } from '@/types'

export function RafflesPage() {
  const { raffles, loading, error, refresh } = useRaffles()

  // ── Histórico (ações encerradas) ──────────────────────────
  const [showHistory, setShowHistory] = useState(false)
  const { raffles: finishedRaffles, loading: histLoading, refresh: refreshHistory } =
    useFinishedRaffles(showHistory)
  const [historyRaffle, setHistoryRaffle] = useState<Raffle | null>(null)

  // ── Criar rifa ────────────────────────────────────────────
  const [createOpen, setCreateOpen] = useState(false)

  // ── Gerenciar foto ────────────────────────────────────────
  const [photoRaffle,  setPhotoRaffle]  = useState<Raffle | null>(null)
  const [newImageFile, setNewImageFile] = useState<File | null>(null)
  const [removeSaved,  setRemoveSaved]  = useState(false)
  const [imageLoading, setImageLoading] = useState(false)
  const [imageError,   setImageError]   = useState('')

  // ── Ver Ação (dashboard) ──────────────────────────────────
  const [dashboardRaffle, setDashboardRaffle] = useState<Raffle | null>(null)

  // ── Financeiro da ação ────────────────────────────────────
  const [financialRaffle, setFinancialRaffle] = useState<Raffle | null>(null)

  // ── Encerrar ação (close) ─────────────────────────────────
  const [closeRaffle,  setCloseRaffle]  = useState<Raffle | null>(null)
  const [closeLoading, setCloseLoading] = useState(false)
  const [closeError,   setCloseError]   = useState('')

  // ── Restaurar ação (reopen) ───────────────────────────────
  const [reopenRaffle,  setReopenRaffle]  = useState<Raffle | null>(null)
  const [reopenLoading, setReopenLoading] = useState(false)
  const [reopenError,   setReopenError]   = useState('')

  // ── Editar rifa ───────────────────────────────────────────
  const [editRaffle,     setEditRaffle]     = useState<Raffle | null>(null)
  const [editName,       setEditName]       = useState('')
  const [editPrize,      setEditPrize]      = useState('')
  const [editPrizeValue, setEditPrizeValue] = useState('')
  const [editPrice,      setEditPrice]      = useState('')
  const [editDate,       setEditDate]       = useState('')
  const [editLoading,    setEditLoading]    = useState(false)
  const [editError,      setEditError]      = useState('')

  // ── Excluir rifa ──────────────────────────────────────────
  const [deleteRaffle,  setDeleteRaffle]  = useState<Raffle | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError,   setDeleteError]   = useState('')

  // ── Handlers: foto ───────────────────────────────────────
  const openPhotoModal = (raffle: Raffle) => {
    setPhotoRaffle(raffle); setNewImageFile(null)
    setRemoveSaved(false);  setImageError('')
  }
  const closePhotoModal = () => {
    setPhotoRaffle(null); setNewImageFile(null)
    setRemoveSaved(false); setImageError('')
  }
  const handleSaveImage = async () => {
    if (!photoRaffle) return
    setImageLoading(true); setImageError('')
    try {
      if (newImageFile) {
        if (photoRaffle.image_url) await raffleService.deleteImage(photoRaffle.image_url)
        const url = await raffleService.uploadImage(photoRaffle.id, newImageFile)
        await raffleService.update(photoRaffle.id, { image_url: url })
      } else if (removeSaved && photoRaffle.image_url) {
        await raffleService.deleteImage(photoRaffle.image_url)
        await raffleService.update(photoRaffle.id, { image_url: null })
      }
      await refresh(); closePhotoModal()
    } catch (e) { setImageError((e as Error).message) }
    finally { setImageLoading(false) }
  }

  // ── Handlers: editar ─────────────────────────────────────
  const openEditModal = (raffle: Raffle) => {
    setEditRaffle(raffle); setEditName(raffle.name); setEditPrize(raffle.prize)
    setEditPrizeValue(raffle.prize_value !== null ? String(raffle.prize_value) : '')
    setEditPrice(String(raffle.ticket_price)); setEditDate(raffle.draw_date); setEditError('')
  }
  const closeEditModal = () => { setEditRaffle(null); setEditError('') }
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editRaffle) return
    if (!editName || !editPrize || !editPrice || !editDate)
      return setEditError('Preencha todos os campos.')
    setEditLoading(true); setEditError('')
    try {
      await raffleService.update(editRaffle.id, {
        name: editName, prize: editPrize,
        prize_value:  editPrizeValue ? parseFloat(editPrizeValue) : null,
        ticket_price: parseFloat(editPrice), draw_date: editDate,
      })
      await refresh(); closeEditModal()
    } catch (e) { setEditError((e as Error).message) }
    finally { setEditLoading(false) }
  }

  // ── Handlers: excluir ────────────────────────────────────
  const openDeleteModal  = (raffle: Raffle) => { setDeleteRaffle(raffle); setDeleteError('') }
  const closeDeleteModal = () => { setDeleteRaffle(null); setDeleteError('') }
  const handleDelete = async () => {
    if (!deleteRaffle) return
    setDeleteLoading(true); setDeleteError('')
    try {
      if (deleteRaffle.image_url) await raffleService.deleteImage(deleteRaffle.image_url)
      await raffleService.delete(deleteRaffle.id)
      await refresh(); closeDeleteModal()
    } catch (e) { setDeleteError((e as Error).message) }
    finally { setDeleteLoading(false) }
  }

  // ── Handlers: encerrar (close) ───────────────────────────
  const openCloseModal  = (raffle: Raffle) => { setCloseRaffle(raffle); setCloseError('') }
  const closeCloseModal = () => { setCloseRaffle(null); setCloseError('') }
  const handleClose = async () => {
    if (!closeRaffle) return
    setCloseLoading(true); setCloseError('')
    try {
      await raffleService.close(closeRaffle.id)
      await refresh()
      if (showHistory) refreshHistory()
      closeCloseModal()
    } catch (e) { setCloseError((e as Error).message) }
    finally { setCloseLoading(false) }
  }

  // ── Handlers: restaurar (reopen) ─────────────────────────
  const openReopenModal  = (raffle: Raffle) => { setReopenRaffle(raffle); setReopenError('') }
  const closeReopenModal = () => { setReopenRaffle(null); setReopenError('') }
  const handleReopen = async () => {
    if (!reopenRaffle) return
    setReopenLoading(true); setReopenError('')
    try {
      await raffleService.reopen(reopenRaffle.id)
      await refresh(); refreshHistory()
      closeReopenModal()
    } catch (e) { setReopenError((e as Error).message) }
    finally { setReopenLoading(false) }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* ── Header ── */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight text-foreground">
            Gerenciar Rifas
          </h1>
          <Button type="button" onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
            <PlusCircle className="w-4 h-4" strokeWidth={1.75} />
            Criar Rifa
          </Button>
        </div>

        {/* ── Lista de rifas ativas ── */}
        <div className="space-y-3">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            Rifas criadas
          </h2>
          {loading && (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
              <p className="text-[12px] text-destructive">{error}</p>
            </div>
          )}
          {!loading && raffles.length === 0 && (
            <div className="rounded-2xl border border-white/6 bg-card p-10 text-center space-y-3">
              <p className="text-muted-foreground text-[13px]">Nenhuma rifa criada ainda.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
                <PlusCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                Criar primeira rifa
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {raffles.map((raffle) => (
              <div key={raffle.id}
                className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden hover:border-white/10 transition-colors"
              >
                {/* Imagem */}
                {raffle.image_url ? (
                  <div className="relative w-full aspect-video overflow-hidden">
                    <img src={raffle.image_url} alt={raffle.name}
                      className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  </div>
                ) : (
                  <div className="w-full aspect-video bg-white/3 border-b border-white/6 flex items-center justify-center">
                    <div className="text-center space-y-1.5 opacity-40">
                      <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" strokeWidth={1.5} />
                      <p className="text-[11px] text-muted-foreground">Sem foto</p>
                    </div>
                  </div>
                )}

                {/* Conteúdo */}
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-[15px] text-foreground leading-snug">{raffle.name}</h3>
                    <Badge variant="success" className="shrink-0">Ativa</Badge>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                      <Trophy className="w-3.5 h-3.5 text-[#F5B92F] shrink-0" strokeWidth={1.75} />
                      {raffle.prize}
                    </p>
                    <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={1.75} />
                      {raffle.total_numbers} números · {formatCurrency(raffle.ticket_price)} cada
                    </p>
                    <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                      Sorteio em {formatDate(raffle.draw_date)}
                    </p>
                  </div>

                  <div className="h-px bg-white/6" />

                  {/* Ver Ação */}
                  <Button type="button" size="sm" className="w-full"
                    onClick={() => setDashboardRaffle(raffle)}>
                    <BarChart2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Ver Ação
                  </Button>

                  {/* Financeiro */}
                  <Button type="button" size="sm" variant="outline"
                    className="w-full gap-1.5 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                    onClick={() => setFinancialRaffle(raffle)}>
                    <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Financeiro
                  </Button>

                  {/* Ação Concluída */}
                  <Button type="button" size="sm" variant="outline"
                    className="w-full gap-1.5 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                    onClick={() => openCloseModal(raffle)}>
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Ação Concluída
                  </Button>

                  <div className="h-px bg-white/6" />

                  {/* Ações secundárias */}
                  <div className="grid grid-cols-4 gap-2">
                    <Button type="button" variant="outline" size="sm" className="col-span-2"
                      onClick={() => openPhotoModal(raffle)}>
                      <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {raffle.image_url ? 'Foto' : 'Add foto'}
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/rifa/${raffle.slug ?? raffle.id}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </Link>
                    </Button>
                    <div className="flex gap-1.5">
                      <Button type="button" variant="outline" size="sm"
                        className="flex-1 px-0" title="Editar rifa"
                        onClick={() => openEditModal(raffle)}>
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </Button>
                      <Button type="button" variant="outline" size="sm"
                        className="flex-1 px-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        title="Excluir rifa" onClick={() => openDeleteModal(raffle)}>
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Histórico de Ações Encerradas ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" strokeWidth={1.75} />
              Ações Encerradas
            </h2>
            <Button type="button" variant="outline" size="sm" className="gap-1.5 text-[12px]"
              onClick={() => setShowHistory((v) => !v)}>
              {showHistory
                ? <><ChevronUp   className="w-3.5 h-3.5" strokeWidth={1.75} />Ocultar Histórico</>
                : <><ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />Ver Histórico de Ações</>
              }
            </Button>
          </div>

          {showHistory && (
            <>
              {histLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {!histLoading && finishedRaffles.length === 0 && (
                <div className="rounded-2xl border border-white/6 bg-card p-8 text-center">
                  <p className="text-[13px] text-muted-foreground">Nenhuma ação encerrada ainda.</p>
                </div>
              )}
              {!histLoading && finishedRaffles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {finishedRaffles.map((raffle) => (
                    <div key={raffle.id}
                      className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden opacity-80 hover:opacity-100 transition-opacity"
                    >
                      {raffle.image_url ? (
                        <div className="relative w-full aspect-video overflow-hidden">
                          <img src={raffle.image_url} alt={raffle.name}
                            className="w-full h-full object-cover grayscale" loading="lazy" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                          <div className="absolute bottom-2 left-3">
                            <Badge variant="secondary" className="text-[10px] bg-black/60 border-white/20">
                              Encerrada
                            </Badge>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full aspect-video bg-white/2 border-b border-white/6 flex items-center justify-center">
                          <div className="text-center space-y-1.5 opacity-30">
                            <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" strokeWidth={1.5} />
                            <Badge variant="secondary" className="text-[10px]">Encerrada</Badge>
                          </div>
                        </div>
                      )}

                      <div className="p-4 space-y-3">
                        <h3 className="font-semibold text-[14px] text-foreground leading-snug">
                          {raffle.name}
                        </h3>
                        <div className="space-y-1.5">
                          <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                            <Trophy className="w-3.5 h-3.5 text-[#F5B92F] shrink-0" strokeWidth={1.75} />
                            {raffle.prize}
                          </p>
                          <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                            <Hash className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={1.75} />
                            {raffle.total_numbers} números · {formatCurrency(raffle.ticket_price)} cada
                          </p>
                          <p className="text-[12px] text-muted-foreground flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                            Sorteio em {formatDate(raffle.draw_date)}
                          </p>
                          {raffle.closed_at && (
                            <p className="text-[11px] text-orange-400/80 flex items-center gap-2">
                              <Lock className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                              Encerrada em {new Intl.DateTimeFormat('pt-BR', {
                                day:'2-digit', month:'2-digit', year:'numeric',
                                hour:'2-digit', minute:'2-digit'
                              }).format(new Date(raffle.closed_at))}
                            </p>
                          )}
                        </div>

                        <div className="h-px bg-white/6" />

                        <div className="grid grid-cols-2 gap-2">
                          <Button type="button" size="sm" variant="outline"
                            className="gap-1.5" onClick={() => setHistoryRaffle(raffle)}>
                            <History className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Ver Histórico
                          </Button>
                          <Button type="button" size="sm" variant="outline"
                            className="gap-1.5 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                            onClick={() => setFinancialRaffle(raffle)}>
                            <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Financeiro
                          </Button>
                        </div>

                        {/* Restaurar */}
                        <Button type="button" size="sm" variant="outline"
                          className="w-full gap-1.5 border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                          onClick={() => openReopenModal(raffle)}>
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Restaurar Ação
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

      </div>

      {/* ══════ MODAL: Criar Rifa ══════ */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg w-full mx-auto max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <PlusCircle className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Nova Rifa
            </DialogTitle>
            <DialogDescription>Preencha os dados para criar uma nova ação.</DialogDescription>
          </DialogHeader>
          <CreateRaffleForm onCreated={() => { 
            // CORREÇÃO MOBILE: Timeout mais longo e força refresh com headers especiais
            setTimeout(async () => {
              try {
                await refresh(true) // forceRefresh = true para limpar cache
                setCreateOpen(false)
              } catch (error) {
                console.error('Erro ao atualizar lista após criar rifa:', error)
                // Mesmo com erro, fecha o modal para evitar travamento
                setCreateOpen(false)
                // Força reload da página como último recurso em caso de problemas de cache
                setTimeout(() => {
                  window.location.reload()
                }, 1000)
              }
            }, 1500) // Aumentado para 1.5s
          }} />
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Dashboard da ação ══════ */}
      {dashboardRaffle && (
        <RaffleDashboardModal raffle={dashboardRaffle} open={Boolean(dashboardRaffle)}
          onClose={() => setDashboardRaffle(null)} />
      )}

      {/* ══════ MODAL: Financeiro da ação ══════ */}
      {financialRaffle && (
        <RaffleFinancialModal raffle={financialRaffle} open={Boolean(financialRaffle)}
          onClose={() => setFinancialRaffle(null)} />
      )}

      {/* ══════ MODAL: Ação Concluída — confirmação ══════ */}
      <Dialog open={Boolean(closeRaffle)} onOpenChange={closeCloseModal}>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="w-4 h-4 text-orange-400" strokeWidth={1.75} />
              Confirmar Encerramento
            </DialogTitle>
            <DialogDescription>
              Confirme que o sorteio já ocorreu e a ação deve ser encerrada.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-xl bg-orange-500/5 border border-orange-500/20 px-4 py-3 space-y-1">
              <p className="text-[13px] font-semibold text-foreground">{closeRaffle?.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {closeRaffle?.total_numbers} números · {closeRaffle ? formatCurrency(closeRaffle.ticket_price) : ''} cada
              </p>
            </div>
            <div className="rounded-xl bg-white/3 border border-white/8 px-4 py-3">
              <div className="flex gap-2 text-[12px] text-muted-foreground">
                <AlertTriangle className="w-4 h-4 shrink-0 text-orange-400 mt-0.5" strokeWidth={1.75} />
                <span>
                  A rifa será movida para <strong className="text-foreground">Ações Encerradas</strong> e
                  não ficará mais disponível para novas compras. Esta ação pode ser desfeita com "Restaurar".
                </span>
              </div>
            </div>
            {closeError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{closeError}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1"
                onClick={closeCloseModal} disabled={closeLoading}>
                Cancelar
              </Button>
              <Button type="button"
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white border-0"
                onClick={handleClose} disabled={closeLoading}>
                {closeLoading
                  ? 'Encerrando…'
                  : <><CheckCircle2 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />Confirmar Encerramento</>
                }
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Restaurar ação ══════ */}
      <Dialog open={Boolean(reopenRaffle)} onOpenChange={closeReopenModal}>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <RotateCcw className="w-4 h-4 text-blue-400" strokeWidth={1.75} />
              Restaurar Ação
            </DialogTitle>
            <DialogDescription>
              A ação voltará para a lista de rifas ativas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-xl bg-blue-500/5 border border-blue-500/20 px-4 py-3 space-y-1">
              <p className="text-[13px] font-semibold text-foreground">{reopenRaffle?.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {reopenRaffle?.total_numbers} números · {reopenRaffle ? formatCurrency(reopenRaffle.ticket_price) : ''} cada
              </p>
            </div>
            {reopenError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{reopenError}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1"
                onClick={closeReopenModal} disabled={reopenLoading}>
                Cancelar
              </Button>
              <Button type="button"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white border-0"
                onClick={handleReopen} disabled={reopenLoading}>
                {reopenLoading
                  ? 'Restaurando…'
                  : <><RotateCcw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />Sim, Restaurar</>
                }
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Gerenciar foto ══════ */}
      <Dialog open={Boolean(photoRaffle)} onOpenChange={closePhotoModal}>
        <DialogContent className="max-w-md mx-auto max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <ImageIcon className="w-4 h-4 text-primary" strokeWidth={1.75} />
              {photoRaffle?.image_url ? 'Gerenciar foto' : 'Adicionar foto'}
            </DialogTitle>
            <DialogDescription>
              {photoRaffle?.name} · ideal 1200 × 630 px · máx. 5 MB
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <ImageUploader
              currentUrl={removeSaved ? null : photoRaffle?.image_url}
              onFileChange={setNewImageFile}
              onRemoveSaved={() => setRemoveSaved(true)}
            />
            {imageError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{imageError}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1"
                onClick={closePhotoModal} disabled={imageLoading}>Cancelar</Button>
              <Button type="button" className="flex-1" onClick={handleSaveImage}
                disabled={imageLoading || (!newImageFile && !removeSaved)}>
                {imageLoading ? 'Salvando…' : 'Salvar foto'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Editar rifa ══════ */}
      <Dialog open={Boolean(editRaffle)} onOpenChange={closeEditModal}>
        <DialogContent className="max-w-md mx-auto max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <Pencil className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Editar Rifa
            </DialogTitle>
            <DialogDescription>
              Atualize os dados da ação. A quantidade de números não pode ser alterada.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome da rifa</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)}
                placeholder="Ex: Rifa do iPhone 15" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-prize">Prêmio</Label>
              <Input id="edit-prize" value={editPrize} onChange={(e) => setEditPrize(e.target.value)}
                placeholder="Ex: iPhone 15 Pro" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-price">Valor por número (R$)</Label>
                <Input id="edit-price" type="number" min="0.01" step="0.01"
                  value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-date">Data do sorteio</Label>
                <Input id="edit-date" type="date"
                  value={editDate} onChange={(e) => setEditDate(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-prize-value">
                Valor do prêmio (R$){' '}
                <span className="text-muted-foreground font-normal">— para cálculo financeiro</span>
              </Label>
              <Input id="edit-prize-value" type="number" min="0" step="0.01"
                placeholder="Ex: 1500,00" value={editPrizeValue}
                onChange={(e) => setEditPrizeValue(e.target.value)} />
            </div>
            {editError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{editError}</p>
              </div>
            )}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="flex-1"
                onClick={closeEditModal} disabled={editLoading}>Cancelar</Button>
              <Button type="submit" className="flex-1" disabled={editLoading}>
                {editLoading ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Confirmar exclusão ══════ */}
      <Dialog open={Boolean(deleteRaffle)} onOpenChange={closeDeleteModal}>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <AlertTriangle className="w-4 h-4 text-destructive" strokeWidth={1.75} />
              Excluir Rifa
            </DialogTitle>
            <DialogDescription>
              Esta ação é irreversível. Todos os pedidos e tickets serão excluídos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-xl bg-destructive/5 border border-destructive/20 px-4 py-3">
              <p className="text-[13px] font-semibold text-foreground">{deleteRaffle?.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {deleteRaffle?.total_numbers} números · {deleteRaffle ? formatCurrency(deleteRaffle.ticket_price) : ''} cada
              </p>
            </div>
            {deleteError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{deleteError}</p>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1"
                onClick={closeDeleteModal} disabled={deleteLoading}>Cancelar</Button>
              <Button type="button" onClick={handleDelete} disabled={deleteLoading}
                className="flex-1 bg-destructive hover:bg-destructive/90 text-white">
                {deleteLoading ? 'Excluindo…' : 'Sim, excluir'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════ MODAL: Histórico da ação encerrada ══════ */}
      {historyRaffle && (
        <RaffleHistoryModal raffle={historyRaffle} open={Boolean(historyRaffle)}
          onClose={() => setHistoryRaffle(null)} />
      )}

    </AdminLayout>
  )
}

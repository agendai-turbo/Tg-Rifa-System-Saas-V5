import { useState } from 'react'
import { Link }              from 'react-router-dom'
import { AdminLayout }       from '@/components/admin/AdminLayout'
import { CreateRaffleForm }  from '@/components/admin/CreateRaffleForm'
import { ImageUploader }     from '@/components/admin/ImageUploader'
import { useRaffles }        from '@/hooks/useRaffle'
import { raffleService }     from '@/services/raffleService'
import { Button }            from '@/components/ui/button'
import { Badge }             from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Trophy, Calendar, Hash, ExternalLink, ImageIcon } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Raffle } from '@/types'

export function RafflesPage() {
  const { raffles, loading, error, refresh } = useRaffles()

  // ── Estado do modal de gerenciar foto ─────────────────────
  const [editingRaffle,  setEditingRaffle]  = useState<Raffle | null>(null)
  const [newImageFile,   setNewImageFile]   = useState<File | null>(null)
  const [removeSaved,    setRemoveSaved]    = useState(false)
  const [imageLoading,   setImageLoading]   = useState(false)
  const [imageError,     setImageError]     = useState('')

  const openImageModal = (raffle: Raffle) => {
    setEditingRaffle(raffle)
    setNewImageFile(null)
    setRemoveSaved(false)
    setImageError('')
  }
  const closeImageModal = () => {
    setEditingRaffle(null)
    setNewImageFile(null)
    setRemoveSaved(false)
    setImageError('')
  }

  const handleSaveImage = async () => {
    if (!editingRaffle) return
    setImageLoading(true)
    setImageError('')
    try {
      if (newImageFile) {
        // Remove foto antiga se existir
        if (editingRaffle.image_url) {
          await raffleService.deleteImage(editingRaffle.image_url)
        }
        const url = await raffleService.uploadImage(editingRaffle.id, newImageFile)
        await raffleService.update(editingRaffle.id, { image_url: url })
      } else if (removeSaved && editingRaffle.image_url) {
        await raffleService.deleteImage(editingRaffle.image_url)
        await raffleService.update(editingRaffle.id, { image_url: null })
      }
      await refresh()
      closeImageModal()
    } catch (e) {
      setImageError((e as Error).message)
    } finally {
      setImageLoading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight text-foreground">
          Gerenciar Rifas
        </h1>

        <CreateRaffleForm onCreated={refresh} />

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
            <p className="text-muted-foreground text-[13px] text-center py-8">
              Nenhuma rifa criada ainda.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {raffles.map((raffle) => (
              <div
                key={raffle.id}
                className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden hover:border-white/10 transition-colors"
              >
                {/* ── Imagem da rifa ── */}
                {raffle.image_url ? (
                  <div className="relative w-full aspect-video overflow-hidden">
                    <img
                      src={raffle.image_url}
                      alt={raffle.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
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

                {/* ── Conteúdo do card ── */}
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
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                      Sorteio em {formatDate(raffle.draw_date)}
                    </p>
                  </div>

                  <div className="h-px bg-white/6" />

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => openImageModal(raffle)}
                    >
                      <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {raffle.image_url ? 'Gerenciar foto' : 'Adicionar foto'}
                    </Button>
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to={`/rifa/${raffle.id}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Ver pública
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Modal: Gerenciar foto da rifa ── */}
      <Dialog open={Boolean(editingRaffle)} onOpenChange={closeImageModal}>
        <DialogContent className="max-w-md mx-auto max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <ImageIcon className="w-4 h-4 text-primary" strokeWidth={1.75} />
              {editingRaffle?.image_url ? 'Gerenciar foto' : 'Adicionar foto'}
            </DialogTitle>
            <DialogDescription>
              {editingRaffle?.name} · ideal 1200 × 630 px · máx. 5 MB
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <ImageUploader
              currentUrl={removeSaved ? null : editingRaffle?.image_url}
              onFileChange={setNewImageFile}
              onRemoveSaved={() => setRemoveSaved(true)}
            />

            {imageError && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-[12px] text-destructive">{imageError}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={closeImageModal}
                disabled={imageLoading}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={handleSaveImage}
                disabled={imageLoading || (!newImageFile && !removeSaved)}
              >
                {imageLoading ? 'Salvando…' : 'Salvar foto'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

/**
 * ImageUploader
 * Componente de upload de imagem para rifas.
 *
 * Padrão recomendado:
 *   • Dimensões: 1200 × 630 px (ratio 16:9)
 *   • Tamanho máx: 5 MB
 *   • Formatos: JPEG, PNG, WebP
 *
 * Comportamento:
 *   • Ao clicar em "Adicionar foto" → abre seletor de arquivo
 *   • Preview inline antes do upload
 *   • Botão para remover a foto selecionada / já salva
 *   • Upload ocorre apenas quando o form é submetido (file é passado pro pai)
 */

import { useRef, useState } from 'react'
import { Image, X, Upload, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const MAX_MB    = 5
const MAX_BYTES = MAX_MB * 1024 * 1024
const ACCEPTED  = ['image/jpeg', 'image/png', 'image/webp']

interface ImageUploaderProps {
  currentUrl?: string | null   // URL salva no banco (edição)
  onFileChange: (file: File | null) => void
  onRemoveSaved?: () => void   // chamado ao remover URL já salva
  className?: string
}

export function ImageUploader({
  currentUrl,
  onFileChange,
  onRemoveSaved,
  className,
}: ImageUploaderProps) {
  const inputRef             = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState('')

  // Imagem a exibir: preview local > URL salva > nada
  const displayUrl = preview ?? currentUrl ?? null

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('')
    const file = e.target.files?.[0]
    if (!file) return

    if (!ACCEPTED.includes(file.type)) {
      setFileError('Formato não suportado. Use JPEG, PNG ou WebP.')
      return
    }
    if (file.size > MAX_BYTES) {
      setFileError(`Arquivo muito grande. Máximo ${MAX_MB} MB.`)
      return
    }

    // Gera preview local (URL de objeto)
    const url = URL.createObjectURL(file)
    setPreview(url)
    onFileChange(file)
    // Limpa o input para permitir re-selecionar o mesmo arquivo
    e.target.value = ''
  }

  const handleRemove = () => {
    if (preview) {
      URL.revokeObjectURL(preview)
      setPreview(null)
      onFileChange(null)
    } else if (currentUrl) {
      onRemoveSaved?.()
    }
    setFileError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={cn('space-y-2', className)}>
      {/* Input oculto */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        className="sr-only"
        aria-label="Selecionar imagem da rifa"
        onChange={handleSelect}
      />

      {displayUrl ? (
        /* ── Preview da imagem ── */
        <div className="relative rounded-xl overflow-hidden border border-white/8 bg-white/4">
          <img
            src={displayUrl}
            alt="Preview da rifa"
            className="w-full aspect-video object-cover"
            style={{ maxHeight: 220 }}
          />
          {/* Overlay com botões */}
          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="bg-black/60 border-white/20 text-white hover:bg-black/80"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
              Trocar foto
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="bg-black/60 border-destructive/30"
              onClick={handleRemove}
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
              Remover
            </Button>
          </div>
          {/* Badge de status */}
          <div className="absolute top-2 right-2">
            {preview
              ? <span className="text-[10px] bg-primary/80 text-white px-2 py-0.5 rounded-full font-medium">
                  Nova foto
                </span>
              : <span className="text-[10px] bg-[#3DD16A]/80 text-white px-2 py-0.5 rounded-full font-medium">
                  Foto atual
                </span>
            }
          </div>
        </div>
      ) : (
        /* ── Botão seletor ── */
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            'w-full rounded-xl border border-dashed border-white/15 bg-white/3',
            'hover:border-primary/40 hover:bg-primary/5',
            'transition-all duration-200 cursor-pointer',
            'flex flex-col items-center justify-center gap-2',
            'py-6 px-4 text-center',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
          )}
          aria-label="Selecionar foto para a rifa"
        >
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center">
            <Image className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[13px] font-medium text-foreground">
              Adicionar foto <span className="text-muted-foreground font-normal">(opcional)</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              JPEG, PNG ou WebP · máx. {MAX_MB} MB · ideal 1200 × 630 px
            </p>
          </div>
        </button>
      )}

      {/* Erro de validação */}
      {fileError && (
        <div className="flex items-start gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" strokeWidth={2} />
          <p className="text-[12px] text-destructive">{fileError}</p>
        </div>
      )}
    </div>
  )
}

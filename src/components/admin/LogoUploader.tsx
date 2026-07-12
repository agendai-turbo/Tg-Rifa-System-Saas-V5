/**
 * LogoUploader
 * Upload de logo da empresa em PNG.
 *
 * Especificações:
 *   • Formato obrigatório: PNG
 *   • Tamanho máximo:       2 MB
 *   • Qualquer dimensão de entrada é aceita
 *   • Exibição: object-contain → sem distorção, sem corte
 *   • Nome fixo no bucket: logo.png (sobrescrita automática ao trocar)
 *
 * O componente emite o File selecionado para o pai gerenciar o upload.
 */

import { useRef, useState } from 'react'
import { Upload, X, ImageIcon, AlertCircle } from 'lucide-react'
import { Button }   from '@/components/ui/button'
import { cn }       from '@/lib/utils'

const MAX_MB    = 2
const MAX_BYTES = MAX_MB * 1024 * 1024

interface LogoUploaderProps {
  /** URL pública atual (já salva no Supabase) */
  currentUrl?:   string | null
  companyName?:  string
  onFileChange:  (file: File | null) => void
  onRemove?:     () => void
  className?:    string
}

export function LogoUploader({
  currentUrl,
  companyName = 'Logo',
  onFileChange,
  onRemove,
  className,
}: LogoUploaderProps) {
  const inputRef               = useRef<HTMLInputElement>(null)
  const [preview, setPreview]  = useState<string | null>(null)
  const [fileError, setFileError] = useState('')

  const displayUrl = preview ?? currentUrl ?? null

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('')
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'image/png') {
      setFileError('Apenas arquivos PNG são aceitos para a logo.')
      return
    }
    if (file.size > MAX_BYTES) {
      setFileError(`Arquivo muito grande. Máximo ${MAX_MB} MB.`)
      return
    }

    const url = URL.createObjectURL(file)
    setPreview(url)
    onFileChange(file)
    e.target.value = ''
  }

  const handleRemove = () => {
    if (preview) {
      URL.revokeObjectURL(preview)
      setPreview(null)
      onFileChange(null)
    } else if (currentUrl) {
      onRemove?.()
    }
    setFileError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Input oculto — apenas PNG */}
      <input
        ref={inputRef}
        type="file"
        accept="image/png"
        className="sr-only"
        aria-label="Selecionar logo da empresa (PNG)"
        onChange={handleSelect}
      />

      <div className="flex items-start gap-4">
        {/* ── Preview ou placeholder ── */}
        <div
          className={cn(
            'w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden',
            displayUrl
              ? 'border-white/10 bg-white/5'
              : 'border-dashed border-white/15 bg-white/3'
          )}
        >
          {displayUrl ? (
            <img
              src={displayUrl}
              alt={companyName}
              /* object-contain preserva proporção de qualquer imagem enviada */
              className="w-full h-full object-contain p-1.5"
            />
          ) : (
            <ImageIcon className="w-7 h-7 text-muted-foreground/40" strokeWidth={1.5} />
          )}
        </div>

        {/* ── Ações ── */}
        <div className="flex-1 space-y-2">
          {displayUrl && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] px-2 py-0.5 rounded-full font-medium border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)', color: 'hsl(var(--muted-foreground))' }}>
                {preview ? '⬆ Nova logo' : '✓ Logo atual'}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
              {displayUrl ? 'Trocar logo' : 'Selecionar logo'}
            </Button>

            {displayUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemove}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="w-3.5 h-3.5" strokeWidth={2} />
                Remover
              </Button>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            Apenas <strong className="text-foreground/70">PNG</strong> · máx. {MAX_MB} MB ·
            qualquer dimensão (recomendado: quadrado)
          </p>
        </div>
      </div>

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

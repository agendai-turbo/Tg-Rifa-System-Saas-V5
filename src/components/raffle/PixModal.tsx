import { Copy, MessageCircle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'

interface PixModalProps {
  open: boolean
  onClose: () => void
  totalAmount: number
  customerName: string
  customerWhatsapp: string
  selectedNumbers: number[]
  pixKey: string
  whatsappNumber: string
}

export function PixModal({
  open,
  onClose,
  totalAmount,
  customerName,
  selectedNumbers,
  pixKey,
  whatsappNumber,
}: PixModalProps) {
  const [copied, setCopied] = useState(false)

  const copyPix = async () => {
    await navigator.clipboard.writeText(pixKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const whatsappMsg = encodeURIComponent(
    `Olá! Sou ${customerName} e acabei de reservar os números: ${selectedNumbers.join(', ')}.\n` +
    `Total: ${formatCurrency(totalAmount)}\n` +
    `Segue o comprovante do PIX em anexo.`
  )

  const rawNumber = whatsappNumber.replace(/\D/g, '')

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm mx-auto max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#3DD16A]">
            <CheckCircle2 className="w-5 h-5" strokeWidth={2} />
            Reserva feita com sucesso!
          </DialogTitle>
          <DialogDescription>
            Realize o pagamento via PIX para confirmar sua participação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Total */}
          <div className="rounded-2xl bg-primary/8 border border-primary/15 p-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground mb-1">
              Total a pagar
            </p>
            <p className="text-[28px] sm:text-[32px] font-bold text-primary leading-none">
              {formatCurrency(totalAmount)}
            </p>
          </div>

          {/* PIX key */}
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4 space-y-2">
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
              Chave PIX
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-background border border-white/8 px-3 py-2 rounded-xl text-[12px] text-foreground break-all">
                {pixKey || (
                  <span className="text-muted-foreground italic">Não configurado</span>
                )}
              </code>
              <button
                onClick={copyPix}
                disabled={!pixKey}
                aria-label="Copiar chave PIX"
                className="w-9 h-9 rounded-xl border border-white/8 bg-white/5 hover:bg-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all disabled:opacity-40"
              >
                {copied ? (
                  <CheckCircle2 className="w-4 h-4 text-[#3DD16A]" strokeWidth={2} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
            {copied && (
              <p className="text-[11px] text-[#3DD16A]">Chave copiada!</p>
            )}
          </div>

          {/* Warning */}
          <div className="rounded-xl bg-[#F5B92F]/8 border border-[#F5B92F]/20 px-3 py-2.5">
            <p className="text-[12px] text-[#F5B92F]">
              Após o pagamento, envie o comprovante via WhatsApp para confirmar seus números.
            </p>
          </div>

          {/* WhatsApp CTA */}
          <Button
            asChild
            variant="success"
            size="lg"
            className="w-full"
            disabled={!rawNumber}
          >
            <a
              href={`https://wa.me/${rawNumber}?text=${whatsappMsg}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
              Enviar comprovante via WhatsApp
            </a>
          </Button>

          <p className="text-[11px] text-center text-muted-foreground">
            Seus números:{' '}
            <span className="font-semibold text-foreground">
              {selectedNumbers.join(', ')}
            </span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

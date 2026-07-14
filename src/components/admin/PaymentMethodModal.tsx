import { useState } from 'react'
import { Banknote, QrCode, Clock, CheckCircle2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PaymentMethod } from '@/types'

interface PaymentMethodModalProps {
  open: boolean
  onClose: () => void
  onConfirm: (method: PaymentMethod) => Promise<void>
  customerName: string
  totalAmount: number
}

const methods: {
  value: PaymentMethod
  label: string
  description: string
  icon: React.ElementType
  color: string
  bg: string
  border: string
}[] = [
  {
    value:       'pix',
    label:       'PIX',
    description: 'Pagamento via PIX confirmado',
    icon:        QrCode,
    color:       'text-[#3DD16A]',
    bg:          'bg-[#3DD16A]/8 hover:bg-[#3DD16A]/15',
    border:      'border-[#3DD16A]/20 data-[selected=true]:border-[#3DD16A]/60',
  },
  {
    value:       'dinheiro',
    label:       'Dinheiro',
    description: 'Pagamento em espécie',
    icon:        Banknote,
    color:       'text-blue-400',
    bg:          'bg-blue-400/8 hover:bg-blue-400/15',
    border:      'border-blue-400/20 data-[selected=true]:border-blue-400/60',
  },
  {
    value:       'a_prazo',
    label:       'A Prazo',
    description: 'Número reservado — pagamento pendente',
    icon:        Clock,
    color:       'text-red-400',
    bg:          'bg-red-400/8 hover:bg-red-400/15',
    border:      'border-red-400/20 data-[selected=true]:border-red-400/60',
  },
]

export function PaymentMethodModal({
  open,
  onClose,
  onConfirm,
  customerName,
  totalAmount,
}: PaymentMethodModalProps) {
  const [selected, setSelected] = useState<PaymentMethod | null>(null)
  const [loading,  setLoading]  = useState(false)

  if (!open) return null

  const handleConfirm = async () => {
    if (!selected) return
    setLoading(true)
    try {
      await onConfirm(selected)
      setSelected(null)
      onClose()
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (loading) return
    setSelected(null)
    onClose()
  }

  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar tipo de pagamento"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Card */}
      <div className="relative w-full max-w-sm rounded-2xl border border-white/8 bg-card shadow-card-hover p-6 space-y-5 animate-in slide-in-from-bottom-4 duration-300">

        {/* Fechar */}
        <button
          onClick={handleClose}
          disabled={loading}
          aria-label="Fechar"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/6 transition-colors disabled:opacity-40"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        {/* Título */}
        <div className="space-y-1 pr-6">
          <h3 className="font-semibold text-[16px] text-foreground leading-snug">
            Confirmar pagamento
          </h3>
          <p className="text-[12px] text-muted-foreground">
            <span className="text-foreground font-medium">{customerName}</span>
            {' · '}
            <span className="text-foreground font-medium">{fmt(totalAmount)}</span>
          </p>
        </div>

        {/* Opções */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.06em]">
            Tipo de pagamento
          </p>
          {methods.map((m) => {
            const Icon = m.icon
            const isSelected = selected === m.value
            return (
              <button
                key={m.value}
                data-selected={isSelected}
                onClick={() => setSelected(m.value)}
                disabled={loading}
                className={`w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-150 disabled:opacity-50 ${m.bg} ${m.border} ${
                  isSelected ? 'ring-2 ring-white/10' : ''
                }`}
              >
                <div className={`p-2 rounded-lg bg-white/5 shrink-0`}>
                  <Icon className={`w-4 h-4 ${m.color}`} strokeWidth={1.75} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[13px] font-semibold ${isSelected ? m.color : 'text-foreground'}`}>
                    {m.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{m.description}</p>
                </div>
                {isSelected && (
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${m.color}`} strokeWidth={2} />
                )}
              </button>
            )
          })}
        </div>

        {/* Aviso A Prazo */}
        {selected === 'a_prazo' && (
          <div className="rounded-xl bg-red-500/8 border border-red-500/20 px-3.5 py-3">
            <p className="text-[11px] text-red-400 leading-relaxed">
              <span className="font-semibold">Atenção:</span> o número será reservado mas o valor{' '}
              <span className="font-semibold">não entrará no financeiro</span> até o pagamento ser confirmado
              manualmente no CRM.
            </p>
          </div>
        )}

        {/* Ações */}
        <div className="flex gap-2 pt-1">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            variant="success"
            className="flex-1"
            onClick={handleConfirm}
            disabled={!selected || loading}
          >
            {loading ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Confirmando…
              </span>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                Confirmar
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

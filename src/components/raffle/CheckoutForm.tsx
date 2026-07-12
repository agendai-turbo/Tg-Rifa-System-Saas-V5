import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCurrency } from '@/lib/utils'
import { X } from 'lucide-react'

interface CheckoutFormProps {
  selectedNumbers: number[]
  ticketPrice: number
  raffleId: string
  onSubmit: (name: string, whatsapp: string) => Promise<void>
  onClear: () => void
}

export function CheckoutForm({
  selectedNumbers,
  ticketPrice,
  onSubmit,
  onClear,
}: CheckoutFormProps) {
  const [name, setName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const total = selectedNumbers.length * ticketPrice

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) return setError('Informe seu nome.')
    if (!whatsapp.trim() || whatsapp.replace(/\D/g, '').length < 10)
      return setError('Informe um WhatsApp válido.')

    setLoading(true)
    try {
      await onSubmit(name.trim(), whatsapp.replace(/\D/g, ''))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (selectedNumbers.length === 0) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 md:relative md:bottom-auto md:left-auto md:right-auto">
      {/* Mobile: glass bar com safe-area para notch/barra de navegação */}
      <div className="glass-topbar border-t border-white/8 md:rounded-2xl md:border md:border-white/8 md:bg-card md:shadow-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4">
        <div className="max-w-lg mx-auto">
          {/* Summary row */}
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-[12px] uppercase tracking-[0.04em] text-muted-foreground">
                {selectedNumbers.length} número{selectedNumbers.length > 1 ? 's' : ''} selecionado{selectedNumbers.length > 1 ? 's' : ''}
              </p>
              <p className="text-[22px] font-bold text-primary leading-tight">
                {formatCurrency(total)}
              </p>
            </div>
            <button
              onClick={onClear}
              className="text-[12px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Limpar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="name" className="mb-1.5 block">Seu nome</Label>
              <Input
                id="name"
                placeholder="João Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="whatsapp" className="mb-1.5 block">WhatsApp</Label>
              <Input
                id="whatsapp"
                placeholder="(11) 99999-9999"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                type="tel"
                required
              />
            </div>

            {error && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2">
                <p className="text-[12px] text-destructive">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading
                ? 'Reservando...'
                : `Reservar ${selectedNumbers.length} número${selectedNumbers.length > 1 ? 's' : ''} – ${formatCurrency(total)}`}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

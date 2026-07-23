import { useState } from 'react'
import { Button }        from '@/components/ui/button'
import { Input }         from '@/components/ui/input'
import { Label }         from '@/components/ui/label'
import { ImageUploader } from '@/components/admin/ImageUploader'
import { raffleService } from '@/services/raffleService'
import { ticketService } from '@/services/ticketService'
import { PlusCircle }    from 'lucide-react'

interface CreateRaffleFormProps {
  onCreated: () => void
}

export function CreateRaffleForm({ onCreated }: CreateRaffleFormProps) {
  const [name,         setName]         = useState('')
  const [prize,        setPrize]        = useState('')
  const [prizeValue,   setPrizeValue]   = useState('')
  const [ticketPrice,  setTicketPrice]  = useState('')
  const [totalNumbers, setTotalNumbers] = useState('')
  const [drawDate,     setDrawDate]     = useState('')
  const [imageFile,    setImageFile]    = useState<File | null>(null)
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name || !prize || !ticketPrice || !totalNumbers || !drawDate) {
      return setError('Preencha todos os campos obrigatórios.')
    }

    const total = parseInt(totalNumbers)
    if (isNaN(total) || total < 1 || total > 10000) {
      return setError('Quantidade de números deve ser entre 1 e 10 000.')
    }

    setLoading(true)
    try {
      console.log('🔍 Debug - Dados do formulário:', {
        name,
        prize,
        prizeValue,
        ticketPrice,
        totalNumbers,
        drawDate, // Data selecionada pelo usuário
      })

      // 1. Cria a rifa sem imagem primeiro (para obter o ID)
      const rafflePayload = {
        name,
        prize,
        prize_value:   prizeValue ? parseFloat(prizeValue) : null,
        ticket_price:  parseFloat(ticketPrice),
        total_numbers: total,
        draw_date:     drawDate, // CRITICAL: usar exatamente a data selecionada
        image_url:     null,
        status:        'active' as const,
        closed_at:     null,
      }

      console.log('📤 Debug - Payload enviado para raffleService.create:', rafflePayload)

      const raffle = await raffleService.create(rafflePayload)

      console.log('📥 Debug - Rifa criada retornada pelo serviço:', {
        id: raffle.id,
        name: raffle.name,
        draw_date: raffle.draw_date,
        'draw_date tipo': typeof raffle.draw_date,
        'rifa completa': JSON.stringify(raffle, null, 2)
      })

      // 2. Se o operador selecionou uma imagem, faz o upload e atualiza
      if (imageFile) {
        const imageUrl = await raffleService.uploadImage(raffle.id, imageFile)
        await raffleService.update(raffle.id, { image_url: imageUrl })
      }

      // 3. Gera os tickets com timeout maior para mobile
      await ticketService.generateTickets(raffle.id, total)
      
      // Reset do formulário
      setName('')
      setPrize('')
      setPrizeValue('')
      setTicketPrice('')
      setTotalNumbers('')
      setDrawDate('')
      setImageFile(null)
      
      // CORREÇÃO MOBILE: Timeout maior para garantir que o banco finalizou todas as operações
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      onCreated()
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'Erro desconhecido ao criar rifa'
      console.error('Erro ao criar rifa:', e)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-white/6 bg-card shadow-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
          <PlusCircle className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} />
        </div>
        <h2 className="text-[15px] font-semibold text-foreground">Nova Rifa</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* ── Foto (opcional) ── */}
        <div className="space-y-1.5">
          <Label className="text-[13px]">Foto da rifa</Label>
          <ImageUploader
            currentUrl={null}
            onFileChange={setImageFile}
          />
        </div>

        {/* ── Campos textuais ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="raffle-name">Nome da rifa</Label>
            <Input
              id="raffle-name"
              placeholder="Ex: Rifa do iPhone 15"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prize">Prêmio</Label>
            <Input
              id="prize"
              placeholder="Ex: iPhone 15 Pro"
              value={prize}
              onChange={(e) => setPrize(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ticket-price">Valor por número (R$)</Label>
            <Input
              id="ticket-price"
              placeholder="Ex: 10,00"
              type="number"
              min="0.01"
              step="0.01"
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="total-numbers">Quantidade de números</Label>
            <Input
              id="total-numbers"
              placeholder="Ex: 100"
              type="number"
              min="1"
              max="10000"
              value={totalNumbers}
              onChange={(e) => setTotalNumbers(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prize-value">
              Valor do prêmio (R$) <span className="text-muted-foreground font-normal">— opcional, para cálculo financeiro</span>
            </Label>
            <Input
              id="prize-value"
              placeholder="Ex: 1500,00"
              type="number"
              min="0"
              step="0.01"
              value={prizeValue}
              onChange={(e) => setPrizeValue(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="draw-date">Data do sorteio</Label>
            <Input
              id="draw-date"
              type="date"
              value={drawDate}
              onChange={(e) => setDrawDate(e.target.value)}
              required
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? 'Criando rifa…' : 'Criar Rifa'}
        </Button>
      </form>
    </div>
  )
}

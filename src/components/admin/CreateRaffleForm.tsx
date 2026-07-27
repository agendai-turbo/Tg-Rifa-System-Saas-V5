import { useState } from 'react'
import { Button }        from '@/components/ui/button'
import { Input }         from '@/components/ui/input'
import { Label }         from '@/components/ui/label'
import { ImageUploader } from '@/components/admin/ImageUploader'
import { raffleService } from '@/services/raffleService'
import { ticketService } from '@/services/ticketService'
import { useTenantContext } from '@/context/TenantContext'
import { PlusCircle, Calendar, Info, Zap }    from 'lucide-react'
import type { DrawType } from '@/types'

interface CreateRaffleFormProps {
  onCreated: () => void
}

export function CreateRaffleForm({ onCreated }: CreateRaffleFormProps) {
  const { tenantId } = useTenantContext()
  const [name,         setName]         = useState('')
  const [prize,        setPrize]        = useState('')
  const [prizeValue,   setPrizeValue]   = useState('')
  const [ticketPrice,  setTicketPrice]  = useState('')
  const [totalNumbers, setTotalNumbers] = useState('')
  const [drawDate,     setDrawDate]     = useState('')
  const [drawType,     setDrawType]     = useState<DrawType>('fixed_date')
  const [imageFile,    setImageFile]    = useState<File | null>(null)
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState('')

  // Data/hora atual (informativa — exibida na criação)
  const createdAtDisplay = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date())

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name || !prize || !ticketPrice || !totalNumbers) {
      return setError('Preencha todos os campos obrigatórios.')
    }
    if (drawType === 'fixed_date' && !drawDate) {
      return setError('Selecione a data do sorteio ou escolha o modo automático.')
    }
    if (!tenantId) {
      return setError('Nenhum tenant ativo encontrado. Por favor, acesse através de uma tenance no SuperAdmin Dashboard.')
    }

    const total = parseInt(totalNumbers)
    if (isNaN(total) || total < 1 || total > 10000) {
      return setError('Quantidade de números deve ser entre 1 e 10 000.')
    }

    setLoading(true)
    try {
      console.log('🔍 Debug - Dados do formulário:', {
        name, prize, prizeValue, ticketPrice, totalNumbers, drawDate, drawType, tenantId
      })

      // Para "sold_out", usamos uma data sentinel de 9999-12-31 (nunca expira)
      const finalDrawDate = drawType === 'sold_out' ? '9999-12-31' : drawDate

      // 1. Cria a rifa sem imagem primeiro (para obter o ID)
      const rafflePayload = {
        name,
        prize,
        prize_value:   prizeValue ? parseFloat(prizeValue) : null,
        ticket_price:  parseFloat(ticketPrice),
        total_numbers: total,
        draw_date:     finalDrawDate,
        draw_type:     drawType,
        image_url:     null,
        status:        'active' as const,
        closed_at:     null,
        deleted_at:    null,
        tenant_id:     tenantId,
      }

      console.log('📤 Debug - Payload enviado para raffleService.create:', rafflePayload)

      const raffle = await raffleService.create(rafflePayload)

      console.log('📥 Debug - Rifa criada:', { id: raffle.id, name: raffle.name })

      // 2. Upload de imagem se selecionada
      if (imageFile) {
        try {
          const imageUrl = await raffleService.uploadImage(raffle.id, imageFile)
          await raffleService.update(raffle.id, { image_url: imageUrl })
        } catch (imgError: any) {
          console.warn('⚠️ Não foi possível fazer upload da foto da rifa (verifique as permissões RLS do Storage):', imgError)
        }
      }

      // 3. Gera os tickets com o tenant_id da tenance
      await ticketService.generateTickets(raffle.id, total, tenantId)

      // Reset do formulário
      setName(''); setPrize(''); setPrizeValue(''); setTicketPrice('')
      setTotalNumbers(''); setDrawDate(''); setDrawType('fixed_date'); setImageFile(null)

      // Timeout para garantir operações do banco
      await new Promise(resolve => setTimeout(resolve, 1000))

      onCreated()
    } catch (e: any) {
      const errorMessage = e?.message || e?.details || (typeof e === 'string' ? e : 'Erro ao salvar a rifa no banco de dados.')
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

        {/* ── Data de criação (informativa) ── */}
        <div className="flex items-center gap-2 rounded-xl bg-white/3 border border-white/8 px-3 py-2.5">
          <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Data de criação</p>
            <p className="text-[12px] text-foreground font-medium">{createdAtDisplay}</p>
          </div>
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
          <div className="space-y-2 sm:col-span-2">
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

          {/* ── Data do Sorteio — dois modos ── */}
          <div className="space-y-3 sm:col-span-2">
            <Label>Data do Sorteio</Label>

            {/* Seletor de modo */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDrawType('fixed_date')}
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-left transition-all ${
                  drawType === 'fixed_date'
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-white/8 bg-white/3 text-muted-foreground hover:border-white/15'
                }`}
              >
                <Calendar className={`w-4 h-4 shrink-0 ${drawType === 'fixed_date' ? 'text-primary' : 'text-muted-foreground'}`} strokeWidth={1.75} />
                <div>
                  <p className="text-[12px] font-semibold">Data Fixa</p>
                  <p className="text-[10px] opacity-70">Definir uma data</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDrawType('sold_out')}
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-left transition-all ${
                  drawType === 'sold_out'
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-white/8 bg-white/3 text-muted-foreground hover:border-white/15'
                }`}
              >
                <Zap className={`w-4 h-4 shrink-0 ${drawType === 'sold_out' ? 'text-primary' : 'text-muted-foreground'}`} strokeWidth={1.75} />
                <div>
                  <p className="text-[12px] font-semibold">Automático</p>
                  <p className="text-[10px] opacity-70">Ao vender tudo</p>
                </div>
              </button>
            </div>

            {/* Input de data — apenas no modo fixed_date */}
            {drawType === 'fixed_date' && (
              <Input
                id="draw-date"
                type="date"
                value={drawDate}
                onChange={(e) => setDrawDate(e.target.value)}
                required
              />
            )}

            {/* Informação do modo automático */}
            {drawType === 'sold_out' && (
              <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 border border-primary/15 px-3.5 py-3">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" strokeWidth={1.75} />
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  O sorteio será realizado{' '}
                  <span className="text-foreground font-medium">automaticamente assim que todos os bilhetes forem vendidos.</span>{' '}
                  Você poderá alterar para uma data fixa a qualquer momento nas configurações da rifa.
                </p>
              </div>
            )}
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

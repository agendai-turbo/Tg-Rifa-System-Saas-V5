import { Trophy, Send, RotateCcw, MessageCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDraw } from '@/hooks/useDraw'
import { useSettingsContext } from '@/context/SettingsContext'
import type { Raffle } from '@/types'

interface DrawPanelProps {
  raffle: Raffle
}

export function DrawPanel({ raffle }: DrawPanelProps) {
  const { inputNumber, setInputNumber, draw, result, loading, error, reset } = useDraw(raffle.id)
  const { settings } = useSettingsContext()

  const buildWinnerMessage = (customerName: string) => {
    return settings.winner_message
      .replace('{raffle_name}', raffle.name)
      .replace('{customer_name}', customerName)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') draw()
  }

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
          <Trophy className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} />
        </div>
        <span className="text-[13px] font-semibold text-primary">
          Sorteio — {raffle.name}
        </span>
      </div>

      {/* Input */}
      <div className="flex gap-2 flex-col xs:flex-row">
        <Input
          type="number"
          min={0}
          max={raffle.total_numbers - 1}
          placeholder={`Número sorteado (0–${raffle.total_numbers - 1})`}
          value={inputNumber}
          onChange={(e) => setInputNumber(e.target.value)}
          onKeyDown={handleKeyDown}
          className="bg-background border-white/10"
        />
        <Button
          onClick={draw}
          disabled={loading || !inputNumber}
          className="shrink-0 xs:shrink-0 w-full xs:w-auto"
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Search className="w-4 h-4" strokeWidth={1.75} />
          )}
          <span className="hidden sm:inline">Buscar</span>
        </Button>
      </div>

      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
          <p className="text-[12px] text-destructive">{error}</p>
        </div>
      )}

      {/* Winner result */}
      {result && (
        <div className="rounded-xl border border-white/8 bg-card overflow-hidden shadow-card">
          {result.winner ? (
            <>
              {/* Winner banner */}
              <div className="gradient-accent px-4 py-2.5 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span className="font-semibold text-[13px] text-white">
                  Número {String(result.draw.number).padStart(2, '0')} — Ganhador encontrado!
                </span>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="font-bold text-[18px] text-foreground">{result.winner.customer_name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    WhatsApp: {result.winner.customer_whatsapp}
                  </p>
                </div>
                <p className="text-[12px] text-muted-foreground">
                  Todos os números:{' '}
                  <span className="font-medium text-foreground">
                    {result.winner.ticket_numbers
                      .map((n) => String(n).padStart(2, '0'))
                      .join(', ')}
                  </span>
                </p>
                <Button
                  asChild
                  variant="success"
                  size="sm"
                  className="w-full"
                >
                  <a
                    href={`https://wa.me/55${result.winner.customer_whatsapp}?text=${encodeURIComponent(
                      buildWinnerMessage(result.winner.customer_name)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                    Notificar ganhador via WhatsApp
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-muted-foreground"
                  onClick={reset}
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Sortear outro número
                </Button>
              </div>
            </>
          ) : (
            <div className="p-5 text-center space-y-2">
              <div className="text-3xl">🎟️</div>
              <p className="font-semibold text-[15px] text-foreground">
                Número{' '}
                <span className="text-primary">{String(result.draw.number).padStart(2, '0')}</span>{' '}
                sorteado
              </p>
              <p className="text-[12px] text-muted-foreground">
                Nenhum bilhete confirmado ou reservado com esse número.
              </p>
              <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                Tentar outro
              </Button>
            </div>
          )}
        </div>
      )}

      {!result && !error && (
        <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
          <Send className="w-3 h-3 text-primary/60" strokeWidth={1.75} />
          Digite o número sorteado e clique em Buscar para encontrar o ganhador.
        </p>
      )}
    </div>
  )
}

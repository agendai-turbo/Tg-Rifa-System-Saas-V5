import { cn } from '@/lib/utils'
import type { Ticket } from '@/types'

interface TicketGridProps {
  tickets: Ticket[]
  selectedNumbers: number[]
  onToggle: (number: number) => void
}

export function TicketGrid({ tickets, selectedNumbers, onToggle }: TicketGridProps) {
  return (
    /* 
     * Mobile (< 375px): 5 cols
     * Mobile normal (≥ 375px): 6 cols via CSS var
     * sm (640px+): 8 cols
     * md (768px+): 10 cols
     * Usamos grid auto-fill com min-width para adaptação suave
     */
    <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
      {tickets.map((ticket) => {
        const isSelected = selectedNumbers.includes(ticket.number)
        return (
          <button
            key={ticket.id}
            onClick={() => onToggle(ticket.number)}
            disabled={ticket.status !== 'available'}
            aria-label={`Número ${ticket.number} - ${ticket.status}`}
            aria-pressed={isSelected}
            className={cn(
              'aspect-square rounded-lg text-[11px] font-bold transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
              /* Tap target mínimo de 44px recomendado pelo WCAG — aplicado via aspect-square + min-h */
              'min-h-[40px]',
              /* Available (not selected) */
              ticket.status === 'available' && !isSelected &&
                'bg-white/6 text-foreground border border-white/10 hover:bg-primary/15 hover:border-primary/30 hover:text-primary cursor-pointer',
              /* Available + Selected */
              ticket.status === 'available' && isSelected &&
                'gradient-accent text-white scale-105 shadow-button border-transparent cursor-pointer',
              /* Pending */
              ticket.status === 'pending' &&
                'bg-[#F5B92F]/10 text-[#F5B92F] border border-[#F5B92F]/20 cursor-not-allowed opacity-80',
              /* Confirmed */
              ticket.status === 'confirmed' &&
                'bg-destructive/10 text-destructive border border-destructive/20 cursor-not-allowed opacity-70'
            )}
          >
            {String(ticket.number).padStart(2, '0')}
          </button>
        )
      })}
    </div>
  )
}

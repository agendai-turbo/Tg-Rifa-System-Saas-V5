export function TicketLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-[12px]">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 h-4 rounded-md bg-white/6 border border-white/10 inline-block shrink-0" />
        Disponível
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 h-4 rounded-md bg-[#F5B92F]/10 border border-[#F5B92F]/20 inline-block shrink-0" />
        Reservado
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 h-4 rounded-md bg-destructive/10 border border-destructive/20 inline-block shrink-0" />
        Pago
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 h-4 rounded-md gradient-accent inline-block shrink-0 shadow-button" />
        100% selecionado
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 h-4 rounded-md bg-[#F5B92F]/20 border border-[#F5B92F]/50 inline-block shrink-0" />
        50% selecionado
      </span>
    </div>
  )
}

/**
 * RaffleDashboardModal
 * Dashboard completa da ação para o operador:
 *  - Grid interativo com número em cada célula (verde=confirmado, amarelo=pendente, vermelho=disponível)
 *  - Clique no número → popover com dados do comprador
 *  - Resumo: confirmados / pendentes / disponíveis
 *  - Lista de pedidos com números em destaque, WhatsApp, data/hora
 *  - Geração de PDF com tabela numerada, logo e timestamp
 */
import { useState, useEffect, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge }  from '@/components/ui/badge'
import { useTickets } from '@/hooks/useTickets'
import { useOrders  } from '@/hooks/useOrders'
import { useSettingsContext } from '@/context/SettingsContext'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  MessageCircle,
  FileDown,
  FileText,
  CheckCircle2,
  Clock,
  CircleDot,
  LayoutGrid,
  ListOrdered,
  X,
} from 'lucide-react'
import type { Raffle, Order } from '@/types'

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatDateTime(isoStr: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(isoStr))
}

function whatsappLink(phone: string, name: string): string {
  const cleaned = phone.replace(/\D/g, '')
  const msg = encodeURIComponent(`Olá ${name}! Entrando em contato sobre sua participação na rifa.`)
  return `https://wa.me/${cleaned}?text=${msg}`
}

// ─── BuyerPopover ─────────────────────────────────────────────────────────────
// Pequeno card flutuante que aparece ao clicar num número ocupado

interface BuyerPopoverProps {
  number: number
  order:  Order
  onClose: () => void
}

function BuyerPopover({ number, order, onClose }: BuyerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const adjustPosition = () => {
      const el = popoverRef.current
      if (!el || !el.parentElement) return

      const cellRect = el.parentElement.getBoundingClientRect()
      // Encontra o container limite do modal (DialogContent) ou fallback para a janela
      const containerEl = el.closest('[role="dialog"]') || document.body
      const containerRect = containerEl.getBoundingClientRect()

      const popoverWidth = el.offsetWidth || 230
      const popoverHeight = el.offsetHeight || 150
      const margin = 12

      // Determina as margens máximas permitidas na tela e no container do modal
      const maxRight = Math.min(containerRect.right - margin, window.innerWidth - margin)
      const minLeft = Math.max(containerRect.left + margin, margin)

      // 1. Tenta posicionar centralizado em relação à célula
      let leftInViewport = cellRect.left + cellRect.width / 2 - popoverWidth / 2

      // 2. Se extrapolar a margem direita (ex: número 9 no canto), alinha para dentro do modal
      if (leftInViewport + popoverWidth > maxRight) {
        leftInViewport = maxRight - popoverWidth
      }

      // 3. Se extrapolar a margem esquerda (ex: número 0 no canto), empurra para dentro
      if (leftInViewport < minLeft) {
        leftInViewport = minLeft
      }

      // Converte o X da viewport para deslocamento relativo à célula pai
      const relativeLeft = leftInViewport - cellRect.left

      el.style.left = `${relativeLeft}px`
      el.style.right = 'auto'
      el.style.transform = 'none'

      // Ajuste vertical (Y): abre para baixo se houver espaço no modal; senão abre para cima
      const spaceBelow = Math.min(containerRect.bottom, window.innerHeight) - cellRect.bottom
      const spaceAbove = cellRect.top - Math.max(containerRect.top, 0)

      if (spaceBelow < popoverHeight + margin && spaceAbove > spaceBelow) {
        el.style.top = 'auto'
        el.style.bottom = 'calc(100% + 6px)'
      } else {
        el.style.top = 'calc(100% + 6px)'
        el.style.bottom = 'auto'
      }
    }

    const timer = setTimeout(adjustPosition, 0)
    const handleResize = () => setTimeout(adjustPosition, 16)
    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 50)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  return (
    <div
      ref={popoverRef}
      className="absolute z-50 w-[220px] rounded-xl border border-white/10 bg-[#1a1a2e] shadow-xl p-3 space-y-2"
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-blue-400">#{number}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>

      <div className="space-y-0.5">
        <p className="text-[13px] font-semibold text-foreground leading-snug">{order.customer_name}</p>
        <p className="text-[11px] text-muted-foreground">{order.customer_whatsapp}</p>
        <p className="text-[10px] text-muted-foreground">{formatDateTime(order.created_at)}</p>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col gap-1">
          {order.payment_pending && (
            <span className="text-[9px] font-semibold text-red-400 bg-red-500/15 border border-red-500/30 rounded-full px-1.5 py-0.5 leading-none">
              Pag. Pendente
            </span>
          )}
          <Badge variant={order.status === 'confirmed' ? 'success' : 'warning'} className="text-[10px]">
            {order.status === 'confirmed' ? 'Confirmado' : 'Pendente'}
          </Badge>
        </div>
        <a
          href={whatsappLink(order.customer_whatsapp, order.customer_name)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-6 px-2 text-[10px] border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
          >
            <MessageCircle className="w-3 h-3 mr-1" strokeWidth={1.75} />
            WhatsApp
          </Button>
        </a>
      </div>
    </div>
  )
}

// ─── TicketCell ───────────────────────────────────────────────────────────────

interface TicketCellProps {
  number:    number
  status:    'confirmed' | 'fiado' | 'quota50' | 'available'
  order?:    Order
  isActive:  boolean
  onToggle:  (n: number) => void
  onClose:   () => void
}

function TicketCell({ number, status, order, isActive, onToggle, onClose }: TicketCellProps) {
  const colorClass =
    status === 'confirmed' ? 'bg-emerald-500 border-emerald-400/40 text-white hover:bg-emerald-400'
    : status === 'fiado'    ? 'bg-red-500 border-red-400/40 text-white hover:bg-red-400'
    : status === 'quota50'  ? 'bg-yellow-400 border-yellow-300/40 text-black hover:bg-yellow-300'
    :                         'bg-white/6 border border-white/10 text-foreground hover:bg-white/10'

  const isTaken = status !== 'available'

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => isTaken ? onToggle(number) : undefined}
        className={[
          'w-full aspect-square rounded-md border text-[10px] font-bold leading-none',
          'flex items-center justify-center transition-all duration-100',
          colorClass,
          isTaken ? 'cursor-pointer' : 'cursor-default',
          isActive ? 'ring-2 ring-white ring-offset-1 ring-offset-black scale-110 z-10' : '',
        ].join(' ')}
        aria-label={`Número ${number} – ${status}`}
      >
        {number}
      </button>

      {isActive && order && (
        <BuyerPopover number={number} order={order} onClose={onClose} />
      )}
    </div>
  )
}

// ─── InteractiveTicketGrid ────────────────────────────────────────────────────

interface InteractiveTicketGridProps {
  total:        number
  confirmedSet: Set<number>
  fiadoSet:     Set<number>
  quota50Set:   Set<number>
  /** Mapa número → pedido (para os números ocupados) */
  numberToOrder: Map<number, Order>
}

function InteractiveTicketGrid({
  total, confirmedSet, fiadoSet, quota50Set, numberToOrder,
}: InteractiveTicketGridProps) {
  const [activeNumber, setActiveNumber] = useState<number | null>(null)

  const handleToggle = (n: number) => {
    setActiveNumber((prev) => (prev === n ? null : n))
  }

  return (
    <div
      className="grid gap-[3px] p-3 rounded-xl bg-black/20 border border-white/6"
      style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button[aria-label]') === null) {
          setActiveNumber(null)
        }
      }}
    >
      {Array.from({ length: total }, (_, i) => {
        const status: 'confirmed' | 'fiado' | 'quota50' | 'available' =
          confirmedSet.has(i) ? 'confirmed'
          : fiadoSet.has(i)   ? 'fiado'
          : quota50Set.has(i) ? 'quota50'
          : 'available'

        return (
          <TicketCell
            key={i}
            number={i}
            status={status}
            order={numberToOrder.get(i)}
            isActive={activeNumber === i}
            onToggle={handleToggle}
            onClose={() => setActiveNumber(null)}
          />
        )
      })}
    </div>
  )
}

// ─── GridLegend ──────────────────────────────────────────────────────────────

function GridLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-[2px] bg-emerald-500 inline-block" />
        Confirmado
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-[2px] bg-red-500 inline-block" />
        Pagamento Pendente (Fiado)
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-[2px] bg-yellow-400 inline-block" />
        50% Disponível
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-[2px] bg-white/6 border border-white/10 inline-block" />
        Disponível
      </span>
      <span className="flex items-center gap-1.5 text-blue-400/80">
        Clique no número para ver o comprador
      </span>
    </div>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

interface Props {
  raffle:  Raffle
  open:    boolean
  onClose: () => void
}

export function RaffleDashboardModal({ raffle, open, onClose }: Props) {
  const { tickets, loading: ticketsLoading } = useTickets(raffle.id)
  const { allOrders, loading: ordersLoading } = useOrders(raffle.id)
  const { settings } = useSettingsContext()

  const activeOrders = allOrders.filter((o) => o.status !== 'canceled')

  // Mapa: número do ticket → pedido (para o popover do grid)
  const numberToOrder = new Map<number, Order>()
  activeOrders.forEach((order) => {
    ;(order.tickets ?? []).forEach((t) => {
      numberToOrder.set(t.number, order)
    })
  })

  // ── Derived data ─────────────────────────────────────────────────────────────
  // Confirmados: status='confirmed' AND payment_pending=false
  const confirmedSet = new Set(
    tickets
      .filter((t) => t.status === 'confirmed')
      .map((t) => t.number)
      .filter((num) => {
        const order = numberToOrder.get(num)
        return order && !order.payment_pending
      })
  )

  // Fiado: status='confirmed' AND payment_pending=true
  const fiadoSet = new Set(
    tickets
      .filter((t) => t.status === 'confirmed')
      .map((t) => t.number)
      .filter((num) => {
        const order = numberToOrder.get(num)
        return order && order.payment_pending
      })
  )

  // 50% Disponível: tickets com quota=50 (apenas os confirmados com cota 50%)
  const quota50Set = new Set(
    tickets
      .filter((t) => t.status === 'confirmed' && t.quota === 50)
      .map((t) => t.number)
  )

  // Disponível: status='available'
  const availableSet = new Set(
    tickets.filter((t) => t.status === 'available').map((t) => t.number)
  )

  const confirmedCount = confirmedSet.size
  const fiadoCount     = fiadoSet.size
  const quota50Count   = quota50Set.size
  const availableCount = availableSet.size

  const loading = ticketsLoading || ordersLoading

  // ── PDF ───────────────────────────────────────────────────────────────────────
  const handleGeneratePDF = () => {
    // Calcular dados financeiros para o PDF
    let totalRevenue = 0 // Valor total das vendas (confirmados + fiados)
    let paidRevenue = 0  // Valor recebido (confirmados sem fiado)
    let pendingRevenue = 0 // Valor pendente (fiados)
    let totalTicketsSold = 0

    activeOrders.forEach((order) => {
      const orderAmount = order.tickets?.reduce((sum, ticket) => {
        if (ticket.custom_amount) {
          return sum + Number(ticket.custom_amount)
        }
        const quota = ticket.quota ?? 100
        return sum + (raffle.ticket_price * (quota / 100))
      }, 0) ?? 0

      totalTicketsSold += order.tickets?.length ?? 0

      if (order.status === 'confirmed') {
        if (order.payment_pending) {
          pendingRevenue += orderAmount
        } else {
          paidRevenue += orderAmount
        }
        totalRevenue += orderAmount
      }
    })

    const totalExpected = raffle.total_numbers * raffle.ticket_price

    const now = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date())

    const logoHtml = settings.logo_url
      ? `<img src="${settings.logo_url}" alt="Logo" style="max-height:64px;max-width:200px;object-fit:contain;" />`
      : `<span style="font-size:22px;font-weight:700;color:#f97316;">${settings.company_name || 'Rifa Online'}</span>`

    const rows = activeOrders.flatMap((order) => {
      const nums = (order.tickets ?? []).map((t) => t.number).sort((a, b) => a - b)
      if (nums.length === 0) return []
      
      return nums.map((num, idx) => {
        const ticket = order.tickets?.find(t => t.number === num)
        const unitValue = ticket?.custom_amount 
          ? Number(ticket.custom_amount)
          : (raffle.ticket_price * ((ticket?.quota ?? 100) / 100))
        
        const nums = (order.tickets ?? []).map((t) => t.number)
        const orderTotal = order.tickets?.reduce((sum, t) => {
          if (t.custom_amount) return sum + Number(t.custom_amount)
          const quota = t.quota ?? 100
          return sum + (raffle.ticket_price * (quota / 100))
        }, 0) ?? 0

        return `
        <tr>
          <td style="padding:6px 10px;border:1px solid #e5e7eb;text-align:center;">${num}</td>
          ${idx === 0
            ? `<td rowspan="${nums.length}" style="padding:6px 10px;border:1px solid #e5e7eb;vertical-align:middle;">${order.customer_name}</td>
               <td rowspan="${nums.length}" style="padding:6px 10px;border:1px solid #e5e7eb;vertical-align:middle;text-align:center;">
                 <span style="font-weight:600;color:${order.payment_pending ? '#dc2626' : (order.status === 'confirmed' ? '#059669' : '#d97706')};">
                   ${order.payment_pending ? 'PENDENTE PAGAMENTO' : (order.status === 'confirmed' ? 'PAGO' : 'Pendente')}
                 </span>
               </td>
               <td rowspan="${nums.length}" style="padding:6px 10px;border:1px solid #e5e7eb;vertical-align:middle;text-align:right;">${formatCurrency(unitValue)}</td>
               <td rowspan="${nums.length}" style="padding:6px 10px;border:1px solid #e5e7eb;vertical-align:middle;text-align:right;">${formatCurrency(orderTotal)}</td>
               <td rowspan="${nums.length}" style="padding:6px 10px;border:1px solid #e5e7eb;vertical-align:middle;">${formatDateTime(order.created_at)}</td>`
            : ''
          }
        </tr>`
      })
    }).join('')

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório – ${raffle.name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #111; background: #fff; }
    .hero { background: #111827; color: #fff; padding: 28px 32px; display: flex; align-items: center; justify-content: space-between; }
    .hero-info h1 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .hero-info p  { font-size: 13px; color: #9ca3af; }
    .body { padding: 24px 32px; }
    .meta { display: flex; gap: 24px; margin-bottom: 20px; flex-wrap: wrap; }
    .meta-item { font-size: 13px; color: #374151; }
    .meta-item strong { display: block; font-size: 11px; text-transform: uppercase; color: #6b7280; letter-spacing: .04em; margin-bottom: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
    thead th { background: #f3f4f6; padding: 8px 10px; border: 1px solid #e5e7eb; text-align: left; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #6b7280; }
    tbody tr:nth-child(even) td { background: #f9fafb; }
    .summary { display: flex; gap: 16px; margin-top: 24px; flex-wrap: wrap; }
    .summary-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 18px; flex: 1; min-width: 140px; }
    .summary-card .label { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #6b7280; margin-bottom: 4px; }
    .summary-card .value { font-size: 22px; font-weight: 700; }
    .financial-summary { margin-top: 24px; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
    .financial-title { background: #f97316; color: #fff; padding: 10px 16px; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
    .financial-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: #e5e7eb; }
    .financial-item { background: #fff; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; }
    .financial-item.highlight { background: #fffbeb; }
    .financial-label { font-size: 10px; text-transform: uppercase; letter-spacing: .03em; color: #6b7280; }
    .financial-value { font-size: 16px; font-weight: 700; color: #111; }
    .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: right; }
  </style>
</head>
<body>
  <div class="hero">
    ${logoHtml}
    <div class="hero-info" style="text-align:right;">
      <h1>${raffle.name}</h1>
      <p>Prêmio: ${raffle.prize}</p>
    </div>
  </div>
  <div class="body">
    <div class="meta">
      <div class="meta-item"><strong>Sorteio</strong>${formatDate(raffle.draw_date)}</div>
      <div class="meta-item"><strong>Total de números</strong>${raffle.total_numbers}</div>
      <div class="meta-item"><strong>Valor por número</strong>${formatCurrency(raffle.ticket_price)}</div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Número</th><th>Nome</th><th>Status</th><th>Valor Unit.</th><th>Total</th><th>Data e Hora</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="6" style="text-align:center;padding:16px;color:#9ca3af;">Nenhum pedido registrado.</td></tr>'}</tbody>
    </table>
    <div class="summary">
      <div class="summary-card">
        <div class="label">Confirmados</div>
        <div class="value" style="color:#059669;">${confirmedCount}</div>
      </div>
      <div class="summary-card">
        <div class="label">Fiado Pendente</div>
        <div class="value" style="color:#dc2626;">${fiadoCount}</div>
      </div>
      <div class="summary-card">
        <div class="label">50% Disponível</div>
        <div class="value" style="color:#eab308;">${quota50Count}</div>
      </div>
      <div class="summary-card">
        <div class="label">Disponíveis</div>
        <div class="value" style="color:#6b7280;">${availableCount}</div>
      </div>
    </div>
    <div class="financial-summary">
      <div class="financial-title">Resumo Financeiro</div>
      <div class="financial-grid">
        <div class="financial-item">
          <span class="financial-label">Total de Bilhetes Vendidos</span>
          <span class="financial-value">${totalTicketsSold}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Bilhetes Pagos</span>
          <span class="financial-value" style="color:#059669;">${confirmedCount}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Bilhetes Pendentes</span>
          <span class="financial-value" style="color:#d97706;">${fiadoCount}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Valor Arrecadado (Pago)</span>
          <span class="financial-value" style="color:#059669;">${formatCurrency(paidRevenue)}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Valor Pendente</span>
          <span class="financial-value" style="color:#d97706;">${formatCurrency(pendingRevenue)}</span>
        </div>
        <div class="financial-item highlight">
          <span class="financial-label">Valor Total Esperado</span>
          <span class="financial-value" style="color:#1f2937;">${formatCurrency(totalRevenue)}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Total de Números da Ação</span>
          <span class="financial-value">${raffle.total_numbers}</span>
        </div>
        <div class="financial-item">
          <span class="financial-label">Valor Unitário do Bilhete</span>
          <span class="financial-value">${formatCurrency(raffle.ticket_price)}</span>
        </div>
        <div class="financial-item highlight">
          <span class="financial-label">Total Financeiro da Ação</span>
          <span class="financial-value" style="color:#f97316;">${formatCurrency(totalExpected)}</span>
        </div>
      </div>
    </div>
    <div class="footer">Relatório gerado em: ${now}</div>
  </div>
</body>
</html>`

    const win = window.open('', '_blank')
    if (!win) {
      alert('Por favor, permita popups no seu navegador mobile para visualizar e imprimir o PDF.')
      return
    }
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => {
      try {
        win.print()
      } catch (err) {
        console.warn('Mobile print call warning:', err)
      }
    }, 500)
  }

  // ── Comprovante Individual do Bilhete (Modelo Ticket Rifa) ─────────────────────
  const handleGenerateReceiptPDF = (order: Order) => {
    const nums = (order.tickets ?? []).map((t) => t.number).sort((a, b) => a - b)
    const formattedNumbers = nums.length > 0
      ? nums.map((n) => String(n).padStart(2, '0')).join(', ')
      : '00'

    const orderAmount = order.tickets?.reduce((sum, ticket) => {
      if (ticket.custom_amount) return sum + Number(ticket.custom_amount)
      const quota = ticket.quota ?? 100
      return sum + (raffle.ticket_price * (quota / 100))
    }, 0) ?? order.total_amount ?? 0

    const isPaid = !order.payment_pending && order.status === 'confirmed'

    // Cores principais conforme solicitação extra: Verde (Pago) ou Vermelho (Pendente)
    const mainColor   = isPaid ? '#059669' : '#dc2626'
    const lightBg     = isPaid ? '#f0fdf4' : '#fef2f2'
    const borderColor = isPaid ? '#a7f3d0' : '#fecaca'
    const badgeText   = isPaid ? 'PAGO / CONFIRMADO' : 'PENDENTE PAGAMENTO'

    const now = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date())

    const logoHtml = settings.logo_url
      ? `<img src="${settings.logo_url}" alt="Logo" style="max-height:48px;max-width:140px;object-fit:contain;" />`
      : `<span style="font-size:18px;font-weight:800;color:${mainColor};letter-spacing:-0.02em;">${settings.company_name || 'RIFA ONLINE'}</span>`

    const drawDateText = raffle.draw_type === 'sold_out'
      ? 'AO VENDER TODOS OS BILHETES'
      : formatDate(raffle.draw_date)

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Bilhete – ${order.customer_name} – #${formattedNumbers}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Courier New', Courier, 'Segoe UI', monospace, sans-serif; color: #111827; background: #e5e7eb; padding: 30px; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
    
    /* Container do Ticket Horizontal inspirado na imagem */
    .ticket-wrapper {
      width: 100%;
      max-width: 720px;
      background: #ffffff;
      border: 2px solid ${mainColor};
      border-radius: 12px;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.12);
      overflow: hidden;
      position: relative;
    }
    
    /* Decoração de ondas/cantos nas extremidades conforme imagem */
    .corner-decor-top {
      position: absolute;
      top: -20px;
      right: -20px;
      width: 100px;
      height: 100px;
      background: ${lightBg};
      border-radius: 50%;
      z-index: 1;
      pointer-events: none;
    }
    .corner-decor-bottom {
      position: absolute;
      bottom: -20px;
      left: -20px;
      width: 100px;
      height: 100px;
      background: ${lightBg};
      border-radius: 50%;
      z-index: 1;
      pointer-events: none;
    }

    /* ── SEÇÃO SUPERIOR: CORPO DO BILHETE ── */
    .ticket-main {
      padding: 24px 30px;
      position: relative;
      z-index: 2;
      background: #ffffff;
    }
    
    .main-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .main-title-box {
      text-align: center;
      flex: 1;
    }

    .main-title {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 0.12em;
      color: #111827;
      text-transform: uppercase;
      margin-bottom: 4px;
    }

    .main-sub {
      font-size: 13px;
      font-weight: 700;
      color: #4b5563;
      letter-spacing: 0.05em;
    }

    .raffle-details {
      text-align: center;
      margin-top: 10px;
      padding: 10px;
      background: ${lightBg};
      border-radius: 8px;
      border: 1px solid ${borderColor};
    }

    .raffle-name {
      font-size: 15px;
      font-weight: 800;
      color: #111827;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .raffle-prize {
      font-size: 13px;
      font-weight: 700;
      color: ${mainColor};
      margin-top: 2px;
      text-transform: uppercase;
    }

    /* ── LINHA TRACEJADA (PICOTADO DA RIFA) ── */
    .stub-line {
      width: 100%;
      height: 0;
      border-top: 2px dashed ${mainColor};
      position: relative;
      z-index: 3;
      margin: 0;
    }

    /* ── SEÇÃO INFERIOR: CANHOTO / DADOS DO CLIENTE ── */
    .ticket-stub {
      padding: 20px 30px;
      position: relative;
      z-index: 2;
      background: #fafafa;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }

    .stub-left {
      display: flex;
      align-items: center;
      gap: 20px;
      flex: 1;
    }

    .stub-fields {
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }

    .field-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
    }

    .field-label {
      color: #4b5563;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      min-width: 90px;
    }

    .field-value-line {
      flex: 1;
      border-bottom: 1px solid #9ca3af;
      padding-bottom: 2px;
      color: #111827;
      font-weight: 800;
    }

    .stub-right {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      min-width: 160px;
    }

    .stub-title {
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #111827;
      text-transform: uppercase;
    }

    .status-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 800;
      color: #ffffff;
      background: ${mainColor};
      letter-spacing: 0.05em;
    }

    .footer-note {
      font-size: 9px;
      color: #9ca3af;
      text-align: center;
      padding: 6px 0;
      background: #f3f4f6;
      border-top: 1px solid #e5e7eb;
    }
  </style>
</head>
<body>

  <div class="ticket-wrapper">
    <div class="corner-decor-top"></div>
    <div class="corner-decor-bottom"></div>

    <!-- PARTE SUPERIOR: BILHETE PRINCIPAL -->
    <div class="ticket-main">
      <div class="main-header">
        <div>${logoHtml}</div>
        <div class="main-title-box">
          <div class="main-title">BILHETE DA RIFA</div>
          <div class="main-sub">
            Nº <span style="font-size:16px;font-weight:900;color:${mainColor};">${formattedNumbers}</span>
            &nbsp;&nbsp;|&nbsp;&nbsp;
            VALOR: R$ ${formatCurrency(orderAmount)}
          </div>
        </div>
      </div>

      <div class="raffle-details">
        <div class="raffle-name">${raffle.name} — DATA: ${drawDateText}</div>
        <div class="raffle-prize">PRÊMIO PRINCIPAL: ${raffle.prize}</div>
      </div>
    </div>

    <!-- LINHA TRACEJADA / PICOTADO DA RIFA -->
    <div class="stub-line"></div>

    <!-- PARTE INFERIOR: CANHOTO DO CLIENTE -->
    <div class="ticket-stub">
      <div class="stub-left">
        <div>${logoHtml}</div>
        <div class="stub-fields">
          <div class="field-row">
            <span class="field-label">NOME:</span>
            <span class="field-value-line">${order.customer_name}</span>
          </div>
          <div class="field-row">
            <span class="field-label">TELEFONE:</span>
            <span class="field-value-line">${order.customer_whatsapp}</span>
          </div>
          <div class="field-row">
            <span class="field-label">DATA COMPRA:</span>
            <span class="field-value-line">${formatDateTime(order.created_at)}</span>
          </div>
        </div>
      </div>

      <div class="stub-right">
        <div class="stub-title">BILHETE DA RIFA</div>
        <div style="font-size:12px;font-weight:800;color:#374151;">
          Nº <span style="font-size:14px;color:${mainColor};">${formattedNumbers}</span>
        </div>
        <span class="status-badge">${badgeText}</span>
      </div>
    </div>

    <div class="footer-note">
      Comprovante Oficial RifaV2 • Gerado em ${now}
    </div>
  </div>

</body>
</html>`

    const win = window.open('', '_blank')
    if (!win) {
      alert('Por favor, permita popups no seu navegador mobile para visualizar e imprimir o comprovante.')
      return
    }
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => {
      try {
        win.print()
      } catch (err) {
        console.warn('Mobile print call warning:', err)
      }
    }, 500)
  }

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full mx-auto max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2 text-[16px]">
            <LayoutGrid className="w-4 h-4 text-primary shrink-0" strokeWidth={1.75} />
            {raffle.name}
          </DialogTitle>
          <DialogDescription>
            Prêmio: {raffle.prize} · Sorteio: {formatDate(raffle.draw_date)}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-5 pt-1">

            {/* ── 1. Grid interativo ── */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                Mapa de Números
              </h3>
              <InteractiveTicketGrid
                total={raffle.total_numbers}
                confirmedSet={confirmedSet}
                fiadoSet={fiadoSet}
                quota50Set={quota50Set}
                numberToOrder={numberToOrder}
              />
              <GridLegend />
            </section>

            <div className="h-px bg-white/6" />

            {/* ── 2. Resumo ── */}
            <section>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mb-3">
                Resumo
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5 sm:p-3 text-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[20px] sm:text-[22px] font-bold text-emerald-400">{confirmedCount}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Confirmados</p>
                </div>
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-2.5 sm:p-3 text-center">
                  <Clock className="w-4 h-4 text-red-400 mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[20px] sm:text-[22px] font-bold text-red-400">{fiadoCount}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Fiado Pendente</p>
                </div>
                <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/5 p-2.5 sm:p-3 text-center">
                  <Clock className="w-4 h-4 text-yellow-400 mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[20px] sm:text-[22px] font-bold text-yellow-400">{quota50Count}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">50% Disponível</p>
                </div>
                <div className="rounded-xl border border-white/6 bg-white/3 p-2.5 sm:p-3 text-center">
                  <CircleDot className="w-4 h-4 text-muted-foreground mx-auto mb-1" strokeWidth={1.75} />
                  <p className="text-[20px] sm:text-[22px] font-bold text-muted-foreground">{availableCount}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Disponíveis</p>
                </div>
              </div>
            </section>

            <div className="h-px bg-white/6" />

            {/* ── 3. Lista de pedidos ── */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground flex items-center gap-1.5">
                  <ListOrdered className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Bilhetes Comprados ({activeOrders.length})
                </h3>
                <Button type="button" size="sm" onClick={handleGeneratePDF} className="gap-2 text-[11px] sm:text-[12px] h-8 shrink-0">
                  <FileDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Gerar PDF / Imprimir
                </Button>
              </div>

              {activeOrders.length === 0 ? (
                <p className="text-[13px] text-muted-foreground text-center py-6">
                  Nenhum pedido registrado ainda.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeOrders.map((order) => {
                    const nums = (order.tickets ?? [])
                      .map((t) => t.number)
                      .sort((a, b) => a - b)

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-white/6 bg-card p-3 sm:p-4 space-y-3 min-w-0"
                      >
                        {/* Números em destaque */}
                        <div className="flex flex-wrap gap-1.5">
                          {nums.map((n) => (
                            <span
                              key={n}
                              className="text-[14px] sm:text-[15px] font-bold text-blue-400 bg-blue-400/10 border border-blue-400/20 rounded-md px-2 py-0.5 leading-tight"
                            >
                              {n}
                            </span>
                          ))}
                          {nums.length === 0 && (
                            <span className="text-[12px] text-muted-foreground italic">sem tickets</span>
                          )}
                        </div>

                        {/* Infos do cliente */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <p className="text-[14px] font-semibold text-foreground break-words">
                              {order.customer_name}
                            </p>
                            <p className="text-[12px] text-muted-foreground font-mono">
                              {order.customer_whatsapp}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatDateTime(order.created_at)}
                            </p>
                          </div>

                          <div className="flex flex-col sm:items-end gap-2 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-white/5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {order.payment_pending && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                                  Pag. Pendente
                                </span>
                              )}
                              <Badge
                                variant={order.status === 'confirmed' ? 'success' : 'warning'}
                                className="text-[10px]"
                              >
                                {order.status === 'confirmed' ? 'Confirmado' : 'Pendente'}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 sm:h-7 px-2.5 sm:px-2 text-[11px] border-primary/30 text-primary hover:bg-primary/10 flex-1 sm:flex-none"
                                onClick={() => handleGenerateReceiptPDF(order)}
                              >
                                <FileText className="w-3.5 h-3.5 sm:w-3 sm:h-3 mr-1" strokeWidth={1.75} />
                                Gerar Comprovante
                              </Button>
                              <a
                                href={whatsappLink(order.customer_whatsapp, order.customer_name)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 sm:flex-none"
                              >
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="w-full h-8 sm:h-7 px-2.5 sm:px-2 text-[11px] border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 sm:w-3 sm:h-3 mr-1" strokeWidth={1.75} />
                                  WhatsApp
                                </Button>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>


          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

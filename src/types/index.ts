export type TicketStatus = 'available' | 'pending' | 'confirmed'
export type OrderStatus  = 'pending' | 'confirmed' | 'canceled'

export interface Raffle {
  id: string
  name: string
  prize: string
  ticket_price: number
  total_numbers: number
  draw_date: string
  image_url: string | null   // ← foto opcional da rifa
  created_at: string
}

export interface Ticket {
  id: string
  raffle_id: string
  number: number
  status: TicketStatus
  order_id: string | null
}

export interface Order {
  id: string
  customer_name: string
  customer_whatsapp: string
  raffle_id: string
  total_amount: number
  status: OrderStatus
  created_at: string
  tickets?: Ticket[]
}

export interface CreateOrderPayload {
  customer_name: string
  customer_whatsapp: string
  raffle_id: string
  ticket_numbers: number[]
  total_amount: number
}

// ── CRM ──────────────────────────────────────────────────────
export interface Customer {
  id: string
  name: string
  whatsapp: string
  notes: string | null       // ← observações do operador
  created_at: string
  updated_at: string
  // joined fields
  orders?: CustomerOrder[]
}

export interface CustomerOrder {
  id: string
  raffle_id: string
  raffle_name?: string
  total_amount: number
  status: OrderStatus
  created_at: string
  ticket_numbers: number[]
}

export interface CreateCustomerPayload {
  name: string
  whatsapp: string
  notes?: string
}

export interface UpdateCustomerPayload {
  name?: string
  whatsapp?: string
  notes?: string
}

// ── Sorteio ───────────────────────────────────────────────────
export interface DrawNumber {
  id: string
  raffle_id: string
  number: number
  drawn_at: string
}

export interface DrawResult {
  draw: DrawNumber
  winner: {
    customer_name: string
    customer_whatsapp: string
    order_id: string
    ticket_numbers: number[]
  } | null
}

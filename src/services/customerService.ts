import { supabase } from '@/lib/supabase'
import type { Customer, CreateCustomerPayload, UpdateCustomerPayload } from '@/types'

export const customerService = {
  /**
   * Upsert automático: chamado quando um cliente faz uma compra.
   * Se o WhatsApp já existe, atualiza o nome; caso contrário, cria.
   * Nunca sobrescreve `notes` para não perder anotações do operador.
   *
   * Estratégia defensiva:
   *   1. Tenta upsert nativo do Supabase.
   *   2. Se falhar (constraint anônima, RLS, etc.), faz select + insert/update manual.
   */
  async upsert(name: string, whatsapp: string): Promise<Customer> {
    // Garante que o whatsapp está normalizado (apenas dígitos)
    const normalizedWhatsapp = whatsapp.replace(/\D/g, '')
    const trimmedName = name.trim()
    const now = new Date().toISOString()

    // Tentativa 1 — upsert nativo
    const { data, error } = await supabase
      .from('customers')
      .upsert(
        { name: trimmedName, whatsapp: normalizedWhatsapp, updated_at: now },
        { onConflict: 'whatsapp', ignoreDuplicates: false }
      )
      .select()
      .single()

    if (!error && data) return data

    // Tentativa 2 — fallback manual: verifica se já existe e insere ou atualiza
    const { data: existing } = await supabase
      .from('customers')
      .select('*')
      .eq('whatsapp', normalizedWhatsapp)
      .maybeSingle()

    if (existing) {
      // Atualiza o nome mantendo as notas do operador
      const { data: updated, error: updateError } = await supabase
        .from('customers')
        .update({ name: trimmedName, updated_at: now })
        .eq('whatsapp', normalizedWhatsapp)
        .select()
        .single()
      if (updateError) throw updateError
      return updated
    }

    // Não existe: insere como novo cliente
    const { data: created, error: insertError } = await supabase
      .from('customers')
      .insert({ name: trimmedName, whatsapp: normalizedWhatsapp })
      .select()
      .single()

    if (insertError) throw insertError
    return created
  },

  /**
   * Cria um cliente manualmente pelo operador (CRM).
   * Lança erro se o WhatsApp já estiver cadastrado.
   */
  async create(payload: CreateCustomerPayload): Promise<Customer> {
    // Verifica duplicata antes de inserir para dar mensagem clara
    const existing = await supabase
      .from('customers')
      .select('id')
      .eq('whatsapp', payload.whatsapp.replace(/\D/g, ''))
      .maybeSingle()

    if (existing.data) {
      throw new Error('Já existe um cliente com esse número de WhatsApp.')
    }

    const { data, error } = await supabase
      .from('customers')
      .insert({
        name:     payload.name.trim(),
        whatsapp: payload.whatsapp.replace(/\D/g, ''),
        notes:    payload.notes?.trim() ?? null,
      })
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Atualiza dados de um cliente (nome, whatsapp, notas).
   */
  async update(id: string, payload: UpdateCustomerPayload): Promise<Customer> {
    const updates: Record<string, string | null> = {
      updated_at: new Date().toISOString(),
    }
    if (payload.name    !== undefined) updates.name    = payload.name.trim()
    if (payload.whatsapp !== undefined) updates.whatsapp = payload.whatsapp.replace(/\D/g, '')
    if (payload.notes   !== undefined) updates.notes   = payload.notes?.trim() ?? null

    const { data, error } = await supabase
      .from('customers')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Remove um cliente do CRM (soft via admin).
   */
  async remove(id: string): Promise<void> {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  async getAll(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data ?? []
  },

  async getById(id: string): Promise<Customer> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Retorna a visão completa do CRM: clientes + pedidos + tickets + rifa.
   *
   * Estratégia: dois SELECTs separados + merge em memória.
   * Evita depender de FK automática entre customers ↔ orders no PostgREST,
   * pois a ligação é por customer_whatsapp (texto) — sem join nativo.
   */
  async getCRMList(): Promise<Customer[]> {
    // 1. Busca todos os clientes
    const { data: customers, error: custErr } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (custErr) throw custErr
    if (!customers || customers.length === 0) return []

    // 2. Busca todos os pedidos (com tickets e rifa associada)
    const { data: orders, error: ordErr } = await supabase
      .from('orders')
      .select(`
        id,
        raffle_id,
        customer_whatsapp,
        total_amount,
        status,
        created_at,
        tickets(number),
        raffles(name)
      `)
      .order('created_at', { ascending: false })

    if (ordErr) throw ordErr

    // 3. Agrupa pedidos por whatsapp normalizado
    const ordersByWhatsapp = new Map<string, typeof orders>()
    for (const order of orders ?? []) {
      const key = (order.customer_whatsapp ?? '').replace(/\D/g, '')
      if (!ordersByWhatsapp.has(key)) ordersByWhatsapp.set(key, [])
      ordersByWhatsapp.get(key)!.push(order)
    }

    // 4. Monta a lista de clientes com os pedidos agrupados
    return customers.map((c) => {
      const key = (c.whatsapp ?? '').replace(/\D/g, '')
      const customerOrders = ordersByWhatsapp.get(key) ?? []
      return {
        ...c,
        orders: customerOrders.map((o) => ({
          id:             o.id,
          raffle_id:      o.raffle_id,
          raffle_name:    (o.raffles as unknown as { name: string } | null)?.name ?? undefined,
          total_amount:   Number(o.total_amount),
          status:         o.status,
          created_at:     o.created_at,
          ticket_numbers: ((o.tickets ?? []) as { number: number }[])
            .map((t) => t.number)
            .sort((a, b) => a - b),
        })),
      } as Customer
    })
  },
}

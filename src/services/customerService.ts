import { supabase } from '@/lib/supabase'
import type { Customer, CreateCustomerPayload, UpdateCustomerPayload } from '@/types'

export const customerService = {
  /**
   * Upsert automático: chamado quando um cliente faz uma compra.
   * Se o WhatsApp já existe, atualiza o nome; caso contrário, cria.
   * Nunca sobrescreve `notes` para não perder anotações do operador.
   */
  async upsert(name: string, whatsapp: string): Promise<Customer> {
    const { data, error } = await supabase
      .from('customers')
      .upsert(
        { name, whatsapp, updated_at: new Date().toISOString() },
        { onConflict: 'whatsapp', ignoreDuplicates: false }
      )
      .select()
      .single()

    if (error) throw error
    return data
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
   */
  async getCRMList(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select(`
        *,
        orders:orders(
          id,
          raffle_id,
          total_amount,
          status,
          created_at,
          tickets(number),
          raffles(name)
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data ?? []) as Customer[]
  },
}

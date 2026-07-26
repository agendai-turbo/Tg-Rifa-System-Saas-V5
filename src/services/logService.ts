import { supabase } from '@/lib/supabase'
import type { OperationLog, LogActionType } from '@/types'

export interface AddLogPayload {
  raffle_id:   string | null
  raffle_name: string
  action_type: LogActionType
  description: string
  old_value?:  string | null
  new_value?:  string | null
  tenant_id?:  string | null
}

export const logService = {
  /**
   * Grava uma entrada no log de operações.
   * Falha silenciosa: se o log não puder ser gravado, não bloqueia o fluxo principal.
   */
  async add(payload: AddLogPayload): Promise<void> {
    try {
      const { error } = await supabase
        .from('raffle_operation_logs')
        .insert({
          raffle_id:   payload.raffle_id,
          raffle_name: payload.raffle_name,
          action_type: payload.action_type,
          description: payload.description,
          old_value:   payload.old_value ?? null,
          new_value:   payload.new_value ?? null,
          tenant_id:   payload.tenant_id ?? null,
        })
      if (error) console.warn('[logService] Erro ao gravar log:', error.message)
    } catch (e) {
      console.warn('[logService] Exceção ao gravar log:', e)
    }
  },

  /**
   * Busca todos os logs, mais recentes primeiro.
   * Suporta filtros opcionais.
   */
  async getAll(filters?: {
    raffle_id?:   string
    action_type?: LogActionType
    limit?:       number
    tenant_id?:   string | null
  }): Promise<OperationLog[]> {
    let query = supabase
      .from('raffle_operation_logs')
      .select('*')
      .order('created_at', { ascending: false })

    if (filters?.tenant_id)   query = query.eq('tenant_id', filters.tenant_id)
    if (filters?.raffle_id)   query = query.eq('raffle_id', filters.raffle_id)
    if (filters?.action_type) query = query.eq('action_type', filters.action_type)
    if (filters?.limit)       query = query.limit(filters.limit)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },
}

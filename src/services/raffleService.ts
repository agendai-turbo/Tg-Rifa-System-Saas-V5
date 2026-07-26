import { supabase } from '@/lib/supabase'
import type { Raffle } from '@/types'
import { generateRaffleSlug, formatCurrency } from '@/lib/utils'
import { logService } from '@/services/logService'

// Bucket público criado via migration 003
const BUCKET = 'raffle-images'

export const raffleService = {
  /** Retorna apenas rifas ativas (status = 'active') do tenant informado */
  async getAll(tenantId?: string | null, forceRefresh = false): Promise<Raffle[]> {
    // Headers para forçar refresh em caso de problemas de cache mobile
    const headers: Record<string, string> = {}
    if (forceRefresh) {
      headers['Cache-Control'] = 'no-cache'
      headers['Pragma'] = 'no-cache'
    }

    let query = supabase
      .from('raffles')
      .select('*')
      .eq('status', 'active')
      .is('deleted_at', null)          // Exclui rifas na lixeira
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    
    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },

  /** Busca a rifa ativa mais recente por data de criação */
  async getLatestActive(tenantId?: string | null): Promise<Raffle | null> {
    let query = supabase
      .from('raffles')
      .select('*')
      .eq('status', 'active')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data, error } = await query.maybeSingle()
    if (error) throw error
    return data
  },

  /**
   * Rifas encerradas: status = 'closed'
   * (inclui as encerradas manualmente e as retrocompatíveis com draw_numbers)
   */
  async getFinished(tenantId?: string | null): Promise<Raffle[]> {
    let query = supabase
      .from('raffles')
      .select('*')
      .eq('status', 'closed')
      .is('deleted_at', null)          // Exclui rifas na lixeira
      .order('closed_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },

  /**
   * Busca rifas na lixeira (deleted_at não nulo, dentro dos últimos 30 dias).
   */
  async getTrash(tenantId?: string | null): Promise<Raffle[]> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    let query = supabase
      .from('raffles')
      .select('*')
      .not('deleted_at', 'is', null)
      .gte('deleted_at', thirtyDaysAgo)
      .order('deleted_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },

  /**
   * Move a rifa para a lixeira (soft-delete).
   * Grava log da operação.
   */
  async softDelete(id: string, raffleName: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    await logService.add({
      raffle_id:   id,
      raffle_name: raffleName,
      action_type: 'deleted',
      description: `Rifa "${raffleName}" movida para a lixeira`,
    })
    return data
  },

  /**
   * Restaura a rifa da lixeira.
   * Grava log da operação.
   */
  async restoreFromTrash(id: string, raffleName: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ deleted_at: null })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    await logService.add({
      raffle_id:   id,
      raffle_name: raffleName,
      action_type: 'restored',
      description: `Rifa "${raffleName}" restaurada da lixeira`,
    })
    return data
  },

  /**
   * Exclusão permanente (hard delete) — somente após confirmação extra.
   * Grava log antes de deletar (raffle_id ficará null no log após delete).
   */
  async hardDelete(id: string, raffleName: string): Promise<void> {
    // Loga antes de deletar para preservar o histórico
    await logService.add({
      raffle_id:   id,
      raffle_name: raffleName,
      action_type: 'purged',
      description: `Rifa "${raffleName}" excluída permanentemente`,
    })
    const { error } = await supabase
      .from('raffles')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  /**
   * Encerra uma rifa manualmente.
   * Grava status='closed' e closed_at = agora.
   */
  async close(id: string, raffleName: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    await logService.add({
      raffle_id:   id,
      raffle_name: raffleName,
      action_type: 'closed',
      description: `Rifa "${raffleName}" encerrada manualmente`,
    })
    return data
  },

  /**
   * Restaura uma rifa encerrada de volta para ativa.
   */
  async reopen(id: string, raffleName: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ status: 'active', closed_at: null })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    await logService.add({
      raffle_id:   id,
      raffle_name: raffleName,
      action_type: 'reopened',
      description: `Rifa "${raffleName}" restaurada para ativa`,
    })
    return data
  },

  /**
   * Busca rifa por slug (URL amigável) ou por id (fallback retrocompatível).
   * Tenta busca com e sem filtro de tenant_id para garantir que links públicos abram.
   */
  async getBySlugOrId(slugOrId: string, tenantId?: string | null): Promise<Raffle> {
    // 1. Tenta buscar pelo slug com tenantId (se disponível)
    if (tenantId) {
      const { data: bySlugTenant } = await supabase
        .from('raffles')
        .select('*')
        .eq('slug', slugOrId)
        .eq('tenant_id', tenantId)
        .maybeSingle()
      if (bySlugTenant) return bySlugTenant
    }

    // 2. Busca pelo slug globalmente (garante acesso infalível via link direto da rifa)
    const { data: bySlug, error: slugError } = await supabase
      .from('raffles')
      .select('*')
      .eq('slug', slugOrId)
      .maybeSingle()

    if (slugError) throw slugError
    if (bySlug) return bySlug

    // 3. Fallback: busca pelo id (rifas antigas ou consulta direta por UUID)
    if (tenantId) {
      const { data: byIdTenant } = await supabase
        .from('raffles')
        .select('*')
        .eq('id', slugOrId)
        .eq('tenant_id', tenantId)
        .maybeSingle()
      if (byIdTenant) return byIdTenant
    }

    const { data: byId, error: idError } = await supabase
      .from('raffles')
      .select('*')
      .eq('id', slugOrId)
      .maybeSingle()

    if (idError) throw idError
    if (byId) return byId

    throw new Error('Rifa não encontrada.')
  },

  async create(payload: Omit<Raffle, 'id' | 'slug' | 'created_at'>): Promise<Raffle> {
    console.log('🔧 Debug raffleService.create - Payload recebido:', payload)
    
    // CORREÇÃO CRÍTICA: Usa a draw_date da rifa em vez da data atual do sistema
    const raffleDate = new Date(payload.draw_date + 'T00:00:00') // Force local timezone
    let slug = generateRaffleSlug(payload.name, raffleDate)
    console.log('🔧 Debug raffleService.create - Slug gerado:', slug)

    let finalPayload = { ...payload, slug }
    console.log('🔧 Debug raffleService.create - Payload final para Supabase:', finalPayload)

    let { data, error } = await supabase
      .from('raffles')
      .insert(finalPayload)
      .select()
      .single()

    // Retry automático se houver colisão de slug (HTTP 409 / Code 23505)
    if (error && (error.code === '23505' || (error as any).status === 409 || error.message?.includes('duplicate key'))) {
      console.warn('⚠️ Conflito de slug detectado. Gerando slug com novo código exclusivo...')
      slug = generateRaffleSlug(payload.name, raffleDate)
      finalPayload = { ...payload, slug }
      const retryResult = await supabase
        .from('raffles')
        .insert(finalPayload)
        .select()
        .single()
      data = retryResult.data
      error = retryResult.error
    }

    if (error) throw error
    
    console.log('🔧 Debug raffleService.create - Resposta Supabase:', { data, error })

    // Grava log de criação
    await logService.add({
      raffle_id:   data.id,
      raffle_name: data.name,
      action_type: 'created',
      description: `Rifa "${data.name}" criada com ${data.total_numbers} números a ${formatCurrency(data.ticket_price)}`,
      tenant_id:   data.tenant_id ?? payload.tenant_id,
    })

    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('raffles')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  /**
   * Atualiza campos de uma rifa.
   * Se logMeta for informado, grava um log de operação para o campo alterado.
   */
  async update(
    id: string,
    payload: Partial<Omit<Raffle, 'id' | 'slug' | 'created_at'>>,
    logMeta?: {
      raffleName: string
      description: string
      oldValue?:   string
      newValue?:   string
    }
  ): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    if (logMeta) {
      await logService.add({
        raffle_id:   id,
        raffle_name: logMeta.raffleName,
        action_type: 'updated',
        description: logMeta.description,
        old_value:   logMeta.oldValue,
        new_value:   logMeta.newValue,
      })
    }
    return data
  },

  /**
   * Faz upload de uma imagem para o bucket raffle-images.
   * Padrão de nome: {raffle_id}/{timestamp}.{ext}
   * Retorna a URL pública do arquivo.
   *
   * Dimensões recomendadas: 1200 × 630 px (ratio 16:9 ideal para mobile + desktop)
   * Tamanho máximo: 5 MB | Formatos: JPEG, PNG, WebP
   */
  async uploadImage(raffleId: string, file: File): Promise<string> {
    const ext  = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const path = `${raffleId}/${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return data.publicUrl
  },

  /**
   * Remove a imagem antiga do bucket ao trocar de foto.
   * Recebe a URL pública e extrai o path relativo.
   */
  async deleteImage(publicUrl: string): Promise<void> {
    try {
      // extrai o path após "/raffle-images/"
      const marker = `/raffle-images/`
      const idx = publicUrl.indexOf(marker)
      if (idx === -1) return
      const path = publicUrl.slice(idx + marker.length)
      await supabase.storage.from(BUCKET).remove([path])
    } catch {
      // Falha silenciosa — não bloqueia o fluxo principal
    }
  },
}

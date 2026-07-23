import { supabase } from '@/lib/supabase'
import type { Raffle } from '@/types'
import { generateRaffleSlug } from '@/lib/utils'

// Bucket público criado via migration 003
const BUCKET = 'raffle-images'

export const raffleService = {
  /** Retorna apenas rifas ativas (status = 'active') */
  async getAll(forceRefresh = false): Promise<Raffle[]> {
    // Headers para forçar refresh em caso de problemas de cache mobile
    const headers: Record<string, string> = {}
    if (forceRefresh) {
      headers['Cache-Control'] = 'no-cache'
      headers['Pragma'] = 'no-cache'
    }

    const { data, error } = await supabase
      .from('raffles')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data ?? []
  },

  /**
   * Rifas encerradas: status = 'closed'
   * (inclui as encerradas manualmente e as retrocompatíveis com draw_numbers)
   */
  async getFinished(): Promise<Raffle[]> {
    const { data, error } = await supabase
      .from('raffles')
      .select('*')
      .eq('status', 'closed')
      .order('closed_at', { ascending: false })
    if (error) throw error
    return data ?? []
  },

  /**
   * Encerra uma rifa manualmente.
   * Grava status='closed' e closed_at = agora.
   */
  async close(id: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  /**
   * Restaura uma rifa encerrada de volta para ativa.
   */
  async reopen(id: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update({ status: 'active', closed_at: null })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  /**
   * Busca rifa por slug (URL amigável) ou por id (fallback retrocompatível).
   * Tenta slug primeiro; se não encontrar, tenta pelo id.
   */
  async getBySlugOrId(slugOrId: string): Promise<Raffle> {
    // Tenta pelo slug primeiro
    const { data: bySlug, error: slugError } = await supabase
      .from('raffles')
      .select('*')
      .eq('slug', slugOrId)
      .maybeSingle()

    if (slugError) throw slugError
    if (bySlug) return bySlug

    // Fallback: busca pelo id (rifas antigas sem slug)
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
    console.log('🔧 Debug raffleService.create - Data da rifa interpretada:', {
      input: payload.draw_date,
      interpretedDate: raffleDate.toISOString(),
      day: raffleDate.getDate(),
      month: raffleDate.getMonth() + 1,
      year: raffleDate.getFullYear()
    })
    
    const slug = generateRaffleSlug(payload.name, raffleDate)
    console.log('🔧 Debug raffleService.create - Slug gerado:', slug)

    const finalPayload = { ...payload, slug }
    console.log('🔧 Debug raffleService.create - Payload final para Supabase:', finalPayload)

    const { data, error } = await supabase
      .from('raffles')
      .insert(finalPayload)
      .select()
      .single()

    if (error) throw error
    
    console.log('🔧 Debug raffleService.create - Resposta Supabase:', { data, error })
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('raffles')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  async update(id: string, payload: Partial<Omit<Raffle, 'id' | 'slug' | 'created_at'>>): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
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

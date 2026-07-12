import { supabase } from '@/lib/supabase'
import type { Raffle } from '@/types'

// Bucket público criado via migration 003
const BUCKET = 'raffle-images'

export const raffleService = {
  async getAll(): Promise<Raffle[]> {
    const { data, error } = await supabase
      .from('raffles')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  },

  async getById(id: string): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  },

  async create(payload: Omit<Raffle, 'id' | 'created_at'>): Promise<Raffle> {
    const { data, error } = await supabase
      .from('raffles')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id: string, payload: Partial<Omit<Raffle, 'id' | 'created_at'>>): Promise<Raffle> {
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

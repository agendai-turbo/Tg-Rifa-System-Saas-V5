import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
  return phone
}

export function formatDate(dateStr: string): string {
  try {
    // CORREÇÃO MOBILE: Parse manual para evitar problemas de timezone e compatibilidade
    const parts = dateStr.split('-')
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10) - 1 // JavaScript months are 0-indexed
      const day = parseInt(parts[2], 10)
      
      // Validação básica
      if (isNaN(year) || isNaN(month) || isNaN(day)) {
        throw new Error('Data inválida')
      }
      
      // Cria data local (sem timezone) - compatível com todos os browsers
      const localDate = new Date(year, month, day)
      
      // Formatação manual mais compatível
      const dayStr = String(localDate.getDate()).padStart(2, '0')
      const monthStr = String(localDate.getMonth() + 1).padStart(2, '0')
      const yearStr = String(localDate.getFullYear())
      
      return `${dayStr}/${monthStr}/${yearStr}`
    }
    
    // Fallback para formatos diferentes - mais robusto
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) {
      return dateStr // Retorna original se não conseguir parsear
    }
    
    const dayStr = String(date.getDate()).padStart(2, '0')
    const monthStr = String(date.getMonth() + 1).padStart(2, '0')
    const yearStr = String(date.getFullYear())
    
    return `${dayStr}/${monthStr}/${yearStr}`
  } catch (error) {
    console.warn('Erro ao formatar data:', error, 'Input:', dateStr)
    return dateStr // Retorna original em caso de erro
  }
}

/**
 * Gera um código alfanumérico aleatório exclusivo com até N caracteres (padrão: 8).
 */
export function generateUniqueCode(length = 8): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * Gera um slug amigável e exclusivo para a URL pública da rifa.
 * Formato: {slug-da-acao}-{DD-MM-AAAA}-{codigo-exclusivo-8-chars}
 *
 * Exemplo: "Ação 2000 Reais no PIX" criada em 26/07/2026
 *   → "acao-2000-reais-no-pix-26-07-2026-k8f2m9p1"
 */
export function generateRaffleSlug(name: string, date: Date = new Date()): string {
  const day   = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year  = date.getFullYear()
  const dateStr = `${day}-${month}-${year}`

  const safeName = name
    .normalize('NFD')                          // decompõe acentos
    .replace(/[\u0300-\u036f]/g, '')           // remove diacríticos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')             // remove caracteres especiais
    .replace(/\s+/g, '-')                      // espaços → hífen
    .replace(/-+/g, '-')                       // hífens duplos → um
    .slice(0, 50)                              // limita comprimento para manter a URL limpa

  const uniqueCode = generateUniqueCode(8)
  return `${safeName}-${dateStr}-${uniqueCode}`
}

/**
 * Extrai o slug do tenant diretamente do caminho da URL (síncrono).
 * Exemplo: "/tg-rifa/admin/dashboard" → "tg-rifa"
 */
export function getSlugFromPathname(pathname: string): string | null {
  const parts = pathname.split('/').filter(Boolean)
  const adminIndex = parts.indexOf('admin')
  if (adminIndex > 0) {
    const candidate = parts[adminIndex - 1]
    if (candidate !== 'superadmin') return candidate
  }
  return null
}


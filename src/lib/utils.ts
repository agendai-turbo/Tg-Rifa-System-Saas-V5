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
  // CORREÇÃO: Parse manual para evitar problemas de timezone
  // "2026-08-20" deve sempre ser 20/08/2026, independente do timezone
  const parts = dateStr.split('-')
  if (parts.length === 3) {
    const year = parseInt(parts[0])
    const month = parseInt(parts[1]) - 1 // JavaScript months are 0-indexed
    const day = parseInt(parts[2])
    
    // Cria data local (sem timezone)
    const localDate = new Date(year, month, day)
    
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC' // Força UTC para evitar conversões
    }).format(localDate)
  }
  
  // Fallback para formatos diferentes
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(dateStr))
}

/**
 * Gera um slug amigável para a URL da rifa.
 * Formato: DD-MM-AAAA-nome-da-acao
 *
 * Exemplo: "Rifa do iPhone 15" criada em 12/07/2026
 *   → "12-07-2026-rifa-do-iphone-15"
 */
export function generateRaffleSlug(name: string, date: Date = new Date()): string {
  const day   = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year  = date.getFullYear()

  const safeName = name
    .normalize('NFD')                          // decompõe acentos
    .replace(/[\u0300-\u036f]/g, '')           // remove diacríticos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')             // remove caracteres especiais
    .replace(/\s+/g, '-')                      // espaços → hífen
    .replace(/-+/g, '-')                       // hífens duplos → um
    .slice(0, 60)                              // limita comprimento

  const uniqueHash = Math.random().toString(36).substring(2, 6)
  return `${day}-${month}-${year}-${safeName}-${uniqueHash}`
}

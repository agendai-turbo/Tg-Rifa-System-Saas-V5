/**
 * useOperator
 * Hook central do Modo Operador — vendas presenciais pelo admin.
 *
 * Fluxo:
 *  1. Operador seleciona uma rifa ativa
 *  2. Clica nos números que o cliente quer (escolhendo 50% ou 100% por número)
 *  3. Vincula a um cliente cadastrado (busca) ou cria na hora
 *  4. Confirma → cria pedido JÁ como "confirmed" (venda presencial = pagamento à vista)
 */

import { useState, useCallback, useRef } from 'react'
import { orderService }    from '@/services/orderService'
import { customerService } from '@/services/customerService'
import type { Customer, Raffle, CreateOrderPayload, TicketQuota } from '@/types'

export type OperatorStep = 'tickets' | 'customer' | 'confirm'

export interface OperatorSaleResult {
  orderId: string
  customerName: string
  numbers: number[]
  total: number
  quotaMap: Record<number, TicketQuota>
  /** true = venda fiada (pagamento pendente) */
  isCredit: boolean
}

export function useOperator() {
  // ── Rifa selecionada ─────────────────────────────────────
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null)

  // ── Números escolhidos pelo operador ─────────────────────
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([])

  // ── Mapa número → cota escolhida ─────────────────────────
  const [quotaMap, setQuotaMap] = useState<Record<number, TicketQuota>>({})

  // ── Mapa número → valor customizado (em reais) ───────────
  const [customAmountMap, setCustomAmountMap] = useState<Record<number, number>>({})

  // ── Mapa número → porcentagem do prêmio ──────────────────
  const [customPercentageMap, setCustomPercentageMap] = useState<Record<number, number>>({})

  // ── Cliente vinculado ao pedido ───────────────────────────
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  // ── Passo do wizard ───────────────────────────────────────
  const [step, setStep] = useState<OperatorStep>('tickets')

  // ── Estado de loading/erro ────────────────────────────────
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  // ── Guard de reentrância (evita double submit) ────────────
  // Usamos ref em vez de state para bloquear imediatamente,
  // antes do ciclo de re-renderização do React.
  const submittingRef = useRef(false)

  // ── Resultado da última venda (para exibir confirmação) ───
  const [lastSale, setLastSale] = useState<OperatorSaleResult | null>(null)

  // ─────────────────────────────────────────────────────────

  const selectRaffle = useCallback((raffle: Raffle | null) => {
    setSelectedRaffle(raffle)
    setSelectedNumbers([])
    setQuotaMap({})
    setCustomAmountMap({})
    setCustomPercentageMap({})
    setSelectedCustomer(null)
    setStep('tickets')
    setLastSale(null)
    setError(null)
  }, [])

  /**
   * Define (ou redefine) a cota de um número.
   * Se o número não estava selecionado, seleciona-o com a cota fornecida.
   * 
   * Para cotas customizadas:
   *  - quota recebe 'custom'
   *  - customAmountMap armazena o valor real
   *  - customPercentageMap calcula a porcentagem
   */
  const setNumberQuota = useCallback((number: number, quota: TicketQuota | 'custom', customAmount?: number) => {
    setSelectedNumbers((prev) =>
      prev.includes(number) ? prev : [...prev, number]
    )
    
    if (quota === 'custom' && customAmount && customAmount > 0 && selectedRaffle) {
      // Calcula a porcentagem do prêmio
      const percentage = (customAmount / selectedRaffle.ticket_price) * 100
      setQuotaMap((prev) => ({ ...prev, [number]: 100 })) // Store como 100 para compatibilidade
      // Armazenar custom amount em nova estrutura
      setCustomAmountMap((prev) => ({ ...prev, [number]: customAmount }))
      setCustomPercentageMap((prev) => ({ ...prev, [number]: percentage }))
    } else {
      // Quota padrão (50 ou 100)
      setQuotaMap((prev) => ({ ...prev, [number]: quota as TicketQuota }))
      // Limpar custom amounts
      setCustomAmountMap((prev) => {
        const next = { ...prev }
        delete next[number]
        return next
      })
      setCustomPercentageMap((prev) => {
        const next = { ...prev }
        delete next[number]
        return next
      })
    }
  }, [selectedRaffle])

  /**
   * Remove um número da seleção (toggle: se já selecionado, desseleciona).
   * Se o número não está selecionado, não faz nada — a seleção agora
   * é feita via setNumberQuota (com popup de cota).
   */
  const toggleNumber = useCallback((number: number) => {
    if (selectedNumbers.includes(number)) {
      setSelectedNumbers((prev) => prev.filter((n) => n !== number))
      setQuotaMap((prev) => {
        const next = { ...prev }
        delete next[number]
        return next
      })
      setCustomAmountMap((prev) => {
        const next = { ...prev }
        delete next[number]
        return next
      })
      setCustomPercentageMap((prev) => {
        const next = { ...prev }
        delete next[number]
        return next
      })
    }
  }, [selectedNumbers])

  const clearNumbers = useCallback(() => {
    setSelectedNumbers([])
    setQuotaMap({})
    setCustomAmountMap({})
    setCustomPercentageMap({})
  }, [])

  const goToCustomer = useCallback(() => {
    if (selectedNumbers.length === 0) return
    setError(null)
    setStep('customer')
  }, [selectedNumbers])

  const goBackToTickets = useCallback(() => {
    setStep('tickets')
    setError(null)
  }, [])

  const selectCustomer = useCallback((customer: Customer) => {
    setSelectedCustomer(customer)
    setStep('confirm')
    setError(null)
  }, [])

  const goBackToCustomer = useCallback(() => {
    setStep('customer')
    setError(null)
  }, [])

  /**
   * Cria um novo cliente e já o seleciona para o pedido.
   */
  const createAndSelectCustomer = useCallback(async (
    name: string,
    whatsapp: string,
    notes?: string
  ): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      let customer: Customer
      const existing = await customerService.getAll().then((list) =>
        list.find((c) => c.whatsapp === whatsapp.replace(/\D/g, ''))
      )

      if (existing) {
        customer = await customerService.update(existing.id, { name, notes })
      } else {
        customer = await customerService.create({ name, whatsapp, notes })
      }

      setSelectedCustomer(customer)
      setStep('confirm')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  /**
   * Finaliza a venda:
   *  - Cria o pedido como "confirmed" direto (pagamento presencial)
   *  - Confirma os tickets associados com as cotas/valores escolhidos
   */
  const confirmSale = useCallback(async (): Promise<void> => {
    if (!selectedRaffle || !selectedCustomer || selectedNumbers.length === 0) return
    // Guard: impede duplo clique / chamada simultânea
    if (submittingRef.current) return
    submittingRef.current = true

    setLoading(true)
    setError(null)
    try {
      const totalAmount = selectedNumbers.reduce((sum, n) => {
        // Usa custom amount se definido, senão usa quota
        if (customAmountMap[n]) {
          return sum + customAmountMap[n]
        }
        const quota = quotaMap[n] ?? 100
        return sum + selectedRaffle.ticket_price * (quota / 100)
      }, 0)

      const payload: CreateOrderPayload = {
        customer_name:     selectedCustomer.name,
        customer_whatsapp: selectedCustomer.whatsapp,
        raffle_id:         selectedRaffle.id,
        ticket_numbers:    selectedNumbers,
        total_amount:      totalAmount,
        quota_map:         quotaMap,
        custom_amount_map: customAmountMap,
        custom_percentage_map: customPercentageMap,
      }

      const order = await orderService.create(payload)
      await orderService.confirm(order.id)

      setLastSale({
        orderId:      order.id,
        customerName: selectedCustomer.name,
        numbers:      [...selectedNumbers],
        total:        totalAmount,
        quotaMap:     { ...quotaMap },
        isCredit:     false,
      })

      setSelectedNumbers([])
      setQuotaMap({})
      setCustomAmountMap({})
      setCustomPercentageMap({})
      setSelectedCustomer(null)
      setStep('tickets')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
      submittingRef.current = false
    }
  }, [selectedRaffle, selectedCustomer, selectedNumbers, quotaMap, customAmountMap, customPercentageMap])

  /**
   * Finaliza a venda como "fiada":
   *  - Número fica confirmado (reservado)
   *  - payment_pending = true (cliente deve pagar depois)
   */
  const confirmCreditSale = useCallback(async (): Promise<void> => {
    if (!selectedRaffle || !selectedCustomer || selectedNumbers.length === 0) return
    // Guard: impede duplo clique / chamada simultânea
    if (submittingRef.current) return
    submittingRef.current = true

    setLoading(true)
    setError(null)
    try {
      const totalAmount = selectedNumbers.reduce((sum, n) => {
        // Usa custom amount se definido, senão usa quota
        if (customAmountMap[n]) {
          return sum + customAmountMap[n]
        }
        const quota = quotaMap[n] ?? 100
        return sum + selectedRaffle.ticket_price * (quota / 100)
      }, 0)

      const payload: CreateOrderPayload = {
        customer_name:     selectedCustomer.name,
        customer_whatsapp: selectedCustomer.whatsapp,
        raffle_id:         selectedRaffle.id,
        ticket_numbers:    selectedNumbers,
        total_amount:      totalAmount,
        quota_map:         quotaMap,
        custom_amount_map: customAmountMap,
        custom_percentage_map: customPercentageMap,
      }

      const order = await orderService.create(payload)
      await orderService.confirmCredit(order.id)

      setLastSale({
        orderId:      order.id,
        customerName: selectedCustomer.name,
        numbers:      [...selectedNumbers],
        total:        totalAmount,
        quotaMap:     { ...quotaMap },
        isCredit:     true,
      })

      setSelectedNumbers([])
      setQuotaMap({})
      setCustomAmountMap({})
      setCustomPercentageMap({})
      setSelectedCustomer(null)
      setStep('tickets')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
      submittingRef.current = false
    }
  }, [selectedRaffle, selectedCustomer, selectedNumbers, quotaMap, customAmountMap, customPercentageMap])

  const dismissLastSale = useCallback(() => setLastSale(null), [])

  const total = selectedRaffle
    ? selectedNumbers.reduce((sum, n) => {
        // Usa custom amount se definido, senão usa quota
        if (customAmountMap[n]) {
          return sum + customAmountMap[n]
        }
        const quota = quotaMap[n] ?? 100
        return sum + selectedRaffle.ticket_price * (quota / 100)
      }, 0)
    : 0

  return {
    // Estado
    selectedRaffle,
    selectedNumbers,
    quotaMap,
    customAmountMap,
    customPercentageMap,
    selectedCustomer,
    step,
    loading,
    error,
    lastSale,
    total,
    // Ações
    selectRaffle,
    toggleNumber,
    setNumberQuota,
    clearNumbers,
    goToCustomer,
    goBackToTickets,
    selectCustomer,
    goBackToCustomer,
    createAndSelectCustomer,
    confirmSale,
    confirmCreditSale,
    dismissLastSale,
  }
}

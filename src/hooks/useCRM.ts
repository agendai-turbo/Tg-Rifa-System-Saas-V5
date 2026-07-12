import { useState, useEffect, useCallback } from 'react'
import { customerService } from '@/services/customerService'
import type { Customer, CreateCustomerPayload, UpdateCustomerPayload } from '@/types'

export function useCRM() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)
  const [search,    setSearch]    = useState('')

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await customerService.getCRMList()
      setCustomers(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const filtered = customers.filter((c) => {
    if (!search) return true
    const q = search.toLowerCase()
    return c.name?.toLowerCase().includes(q) || c.whatsapp?.includes(q)
  })

  // ── Criar cliente manualmente ─────────────────────────────
  const createCustomer = useCallback(async (payload: CreateCustomerPayload): Promise<Customer> => {
    const customer = await customerService.create(payload)
    // Otimistic: insere no topo da lista local (sem pedidos ainda)
    setCustomers((prev) => [{ ...customer, orders: [] }, ...prev])
    return customer
  }, [])

  // ── Editar cliente ─────────────────────────────────────────
  const updateCustomer = useCallback(async (id: string, payload: UpdateCustomerPayload): Promise<Customer> => {
    const updated = await customerService.update(id, payload)
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    )
    return updated
  }, [])

  // ── Remover cliente ────────────────────────────────────────
  const removeCustomer = useCallback(async (id: string): Promise<void> => {
    await customerService.remove(id)
    setCustomers((prev) => prev.filter((c) => c.id !== id))
  }, [])

  return {
    customers: filtered,
    allCustomers: customers,
    loading,
    error,
    search,
    setSearch,
    refresh: fetchCustomers,
    createCustomer,
    updateCustomer,
    removeCustomer,
  }
}

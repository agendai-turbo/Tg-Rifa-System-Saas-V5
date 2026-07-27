import { useState, useEffect, useCallback } from 'react'
import { customerService } from '@/services/customerService'
import { orderService } from '@/services/orderService'
import { useTenantContext } from '@/context/TenantContext'
import type { Customer, CreateCustomerPayload, UpdateCustomerPayload } from '@/types'

export function useCRM() {
  const { tenantId } = useTenantContext()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)
  const [search,    setSearch]    = useState('')

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await customerService.getCRMList(tenantId)
      setCustomers(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const filtered = customers
    .filter((c) => {
      if (!search) return true
      const q = search.toLowerCase()
      return c.name?.toLowerCase().includes(q) || c.whatsapp?.includes(q)
    })
    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'pt-BR'))

  // ── Criar cliente manualmente ─────────────────────────────
  const createCustomer = useCallback(async (payload: CreateCustomerPayload): Promise<Customer> => {
    const customer = await customerService.create({ ...payload, tenant_id: tenantId })
    setCustomers((prev) => [{ ...customer, orders: [] }, ...prev])
    return customer
  }, [tenantId])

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

  // ── Confirmar pagamento de pedido fiado ───────────────────
  const markOrderAsPaid = useCallback(async (orderId: string): Promise<void> => {
    await orderService.markAsPaid(orderId)
    // Atualiza localmente o pedido sem re-fetch completo
    setCustomers((prev) =>
      prev.map((c) => ({
        ...c,
        orders: (c.orders ?? []).map((o) =>
          o.id === orderId
            ? { ...o, payment_pending: false }
            : o
        ),
      }))
    )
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
    markOrderAsPaid,
  }
}

import { useState, useEffect, useCallback } from 'react'
import { orderService } from '@/services/orderService'
import { useTenantContext } from '@/context/TenantContext'
import type { Order, CreateOrderPayload, OrderStatus, PaymentMethod } from '@/types'

export function useOrders(raffleId?: string) {
  const { tenantId } = useTenantContext()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'all'>('all')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await orderService.getAll(raffleId, tenantId)
      setOrders(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [raffleId, tenantId])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const createOrder = async (payload: CreateOrderPayload): Promise<Order> => {
    const order = await orderService.create(payload)
    await fetchOrders()
    return order
  }

  const confirmOrder = async (orderId: string) => {
    await orderService.confirm(orderId, tenantId)
    await fetchOrders()
  }

  const confirmOrderWithPayment = async (orderId: string, method: PaymentMethod) => {
    await orderService.confirmWithPayment(orderId, method, tenantId)
    await fetchOrders()
  }

  const cancelOrder = async (orderId: string) => {
    await orderService.cancel(orderId, tenantId)
    await fetchOrders()
  }

  const markOrderAsPaid = async (orderId: string) => {
    await orderService.markAsPaid(orderId, tenantId)
    await fetchOrders()
  }

  const filteredOrders =
    filterStatus === 'all' ? orders : orders.filter((o) => o.status === filterStatus)

  return {
    orders: filteredOrders,
    allOrders: orders,
    loading,
    error,
    filterStatus,
    setFilterStatus,
    createOrder,
    confirmOrder,
    confirmOrderWithPayment,
    cancelOrder,
    markOrderAsPaid,
    refresh: fetchOrders,
  }
}

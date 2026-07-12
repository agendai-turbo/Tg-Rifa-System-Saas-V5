import { useState, useCallback } from 'react'
import { drawService } from '@/services/drawService'
import type { DrawResult } from '@/types'

export function useDraw(raffleId: string) {
  const [inputNumber, setInputNumber] = useState('')
  const [result, setResult] = useState<DrawResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const draw = useCallback(async () => {
    const num = parseInt(inputNumber)
    if (isNaN(num) || num < 0) {
      setError('Informe um número válido.')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await drawService.registerAndFind(raffleId, num)
      setResult(res)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [raffleId, inputNumber])

  const reset = () => {
    setResult(null)
    setInputNumber('')
    setError(null)
  }

  return { inputNumber, setInputNumber, draw, result, loading, error, reset }
}

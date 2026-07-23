/**
 * MobileDiagnostic
 * Componente de diagnóstico para identificar problemas específicos em dispositivos móveis
 */

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface DiagnosticInfo {
  userAgent: string
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isChrome: boolean
  isSafari: boolean
  supportsIntl: boolean
  timezoneOffset: number
  currentTime: string
}

export function MobileDiagnostic() {
  const [diagnostic, setDiagnostic] = useState<DiagnosticInfo | null>(null)
  const [showDiagnostic, setShowDiagnostic] = useState(false)

  useEffect(() => {
    const userAgent = navigator.userAgent
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
    const isIOS = /iPad|iPhone|iPod/.test(userAgent)
    const isAndroid = /Android/.test(userAgent)
    const isChrome = /Chrome/.test(userAgent)
    const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent)

    setDiagnostic({
      userAgent,
      isMobile,
      isIOS,
      isAndroid,
      isChrome,
      isSafari,
      supportsIntl: typeof Intl !== 'undefined',
      timezoneOffset: new Date().getTimezoneOffset(),
      currentTime: new Date().toISOString(),
    })
  }, [])

  if (!diagnostic) return null

  const testDate = '2026-08-20'
  const testFormatted = (() => {
    try {
      const parts = testDate.split('-')
      const year = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10) - 1
      const day = parseInt(parts[2], 10)
      const localDate = new Date(year, month, day)
      const dayStr = String(localDate.getDate()).padStart(2, '0')
      const monthStr = String(localDate.getMonth() + 1).padStart(2, '0')
      const yearStr = String(localDate.getFullYear())
      return `${dayStr}/${monthStr}/${yearStr}`
    } catch {
      return 'ERRO'
    }
  })()

  if (!showDiagnostic) {
    return (
      <Button 
        variant="outline" 
        size="sm"
        onClick={() => setShowDiagnostic(true)}
        className="fixed bottom-4 left-4 z-50 opacity-50 hover:opacity-100"
      >
        🔧 Diagnóstico
      </Button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 p-4 overflow-auto">
      <div className="bg-white rounded-lg p-4 max-w-lg mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Diagnóstico Mobile</h3>
          <Button variant="outline" size="sm" onClick={() => setShowDiagnostic(false)}>
            ✕
          </Button>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <Badge variant={diagnostic.isMobile ? 'default' : 'secondary'}>
              {diagnostic.isMobile ? '📱 Mobile' : '💻 Desktop'}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Badge variant={diagnostic.isIOS ? 'default' : 'outline'}>
              {diagnostic.isIOS ? '🍎 iOS' : 'Não iOS'}
            </Badge>
            <Badge variant={diagnostic.isAndroid ? 'default' : 'outline'}>
              {diagnostic.isAndroid ? '🤖 Android' : 'Não Android'}
            </Badge>
            <Badge variant={diagnostic.isChrome ? 'default' : 'outline'}>
              {diagnostic.isChrome ? '🌐 Chrome' : 'Não Chrome'}
            </Badge>
            <Badge variant={diagnostic.isSafari ? 'default' : 'outline'}>
              {diagnostic.isSafari ? '🧭 Safari' : 'Não Safari'}
            </Badge>
          </div>

          <div>
            <strong>Teste de Data:</strong>
            <div className="bg-gray-100 p-2 rounded text-xs">
              Input: {testDate} → Output: <strong>{testFormatted}</strong>
              {testFormatted === '20/08/2026' ? 
                <Badge variant="default" className="ml-2">✅ OK</Badge> : 
                <Badge variant="destructive" className="ml-2">❌ ERRO</Badge>
              }
            </div>
          </div>

          <div>
            <strong>Timezone:</strong> {diagnostic.timezoneOffset} minutos
          </div>

          <div>
            <strong>Suporte Intl:</strong> 
            <Badge variant={diagnostic.supportsIntl ? 'default' : 'destructive'}>
              {diagnostic.supportsIntl ? '✅ Sim' : '❌ Não'}
            </Badge>
          </div>

          <div>
            <strong>User Agent:</strong>
            <div className="bg-gray-100 p-2 rounded text-xs break-all">
              {diagnostic.userAgent}
            </div>
          </div>

          <div>
            <strong>Hora Atual:</strong> {diagnostic.currentTime}
          </div>
        </div>
      </div>
    </div>
  )
}
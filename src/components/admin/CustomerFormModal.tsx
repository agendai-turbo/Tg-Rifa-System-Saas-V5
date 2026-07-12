/**
 * CustomerFormModal
 * Modal reutilizável para CRIAR ou EDITAR um cliente no CRM.
 * - Modo criar: `customer` = undefined
 * - Modo editar: `customer` = Customer existente
 */

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input }  from '@/components/ui/input'
import { Label }  from '@/components/ui/label'
import { UserPlus, Save, MessageCircle, User, FileText } from 'lucide-react'
import type { Customer } from '@/types'

interface CustomerFormModalProps {
  open:       boolean
  onClose:    () => void
  customer?:  Customer                       // undefined = criar, Customer = editar
  onSave:     (data: { name: string; whatsapp: string; notes: string }) => Promise<void>
}

export function CustomerFormModal({ open, onClose, customer, onSave }: CustomerFormModalProps) {
  const isEditing = Boolean(customer)

  const [name,     setName]     = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [notes,    setNotes]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  // Preenche os campos ao abrir em modo edição
  useEffect(() => {
    if (open) {
      setName(customer?.name     ?? '')
      setWhatsapp(customer?.whatsapp ?? '')
      setNotes(customer?.notes   ?? '')
      setError('')
    }
  }, [open, customer])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanWpp = whatsapp.replace(/\D/g, '')
    if (!name.trim())           return setError('Informe o nome do cliente.')
    if (cleanWpp.length < 10)   return setError('Informe um WhatsApp válido com DDD.')

    setLoading(true)
    try {
      await onSave({ name: name.trim(), whatsapp: cleanWpp, notes })
      onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            {isEditing
              ? <><Save   className="w-4 h-4 text-primary" strokeWidth={1.75} />Editar Cliente</>
              : <><UserPlus className="w-4 h-4 text-primary" strokeWidth={1.75} />Novo Cliente</>
            }
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Atualize os dados de cadastro do cliente.'
              : 'Cadastre um cliente manualmente. Clientes que comprarem são adicionados automaticamente.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label htmlFor="cm-name" className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.75} />
              Nome completo
            </Label>
            <Input
              id="cm-name"
              placeholder="João Silva"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          {/* WhatsApp */}
          <div className="space-y-1.5">
            <Label htmlFor="cm-wpp" className="flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#3DD16A]" strokeWidth={1.75} />
              WhatsApp <span className="text-[11px] text-muted-foreground">(com DDD)</span>
            </Label>
            <Input
              id="cm-wpp"
              placeholder="(11) 99999-9999"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              type="tel"
              inputMode="numeric"
              required
            />
            {whatsapp.replace(/\D/g, '').length >= 10 && (
              <p className="text-[11px] text-muted-foreground">
                Link:{' '}
                <code className="bg-white/6 px-1.5 py-0.5 rounded text-foreground/80">
                  wa.me/55{whatsapp.replace(/\D/g, '')}
                </code>
              </p>
            )}
          </div>

          {/* Notas internas */}
          <div className="space-y-1.5">
            <Label htmlFor="cm-notes" className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.75} />
              Observações internas{' '}
              <span className="text-[11px] text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <textarea
              id="cm-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotações privadas sobre este cliente…"
              className="flex w-full rounded-[10px] border border-white/8 bg-[#1E1E20] px-3 py-2.5 text-[13px] text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:border-primary/50 resize-none transition-colors"
            />
          </div>

          {/* Erro */}
          {error && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
              <p className="text-[12px] text-destructive">{error}</p>
            </div>
          )}

          {/* Ações */}
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={loading}
            >
              {loading
                ? 'Salvando…'
                : isEditing
                  ? <><Save className="w-3.5 h-3.5" strokeWidth={2} />Salvar</>
                  : <><UserPlus className="w-3.5 h-3.5" strokeWidth={2} />Cadastrar</>
              }
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

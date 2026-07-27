/**
 * OperatorCustomerSelector
 * Passo 2 do Modo Operador: vincula um cliente ao pedido.
 *
 * - Busca em tempo real entre clientes cadastrados (nome ou WhatsApp)
 * - Exibe histórico resumido de pedidos do cliente
 * - Botão "Novo cliente" abre formulário inline de cadastro rápido
 */

import { useState, useMemo, useEffect } from 'react'
import { Search, UserPlus, User, MessageCircle, ChevronLeft, Check } from 'lucide-react'
import { Button }   from '@/components/ui/button'
import { Input }    from '@/components/ui/input'
import { Label }    from '@/components/ui/label'
import { Badge }    from '@/components/ui/badge'
import { useTenantContext } from '@/context/TenantContext'
import { customerService } from '@/services/customerService'
import type { Customer } from '@/types'

interface OperatorCustomerSelectorProps {
  onSelect:       (customer: Customer) => void
  onCreateAndSelect: (name: string, whatsapp: string, notes?: string) => Promise<void>
  onBack:         () => void
  loading:        boolean
  error:          string | null
}

export function OperatorCustomerSelector({
  onSelect,
  onCreateAndSelect,
  onBack,
  loading,
  error,
}: OperatorCustomerSelectorProps) {
  const { tenantId } = useTenantContext()
  const [customers,   setCustomers]   = useState<Customer[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [search,      setSearch]      = useState('')
  const [mode,        setMode]        = useState<'search' | 'create'>('search')

  // Campos do formulário de criação rápida
  const [newName,     setNewName]     = useState('')
  const [newWpp,      setNewWpp]      = useState('')
  const [newNotes,    setNewNotes]    = useState('')
  const [formError,   setFormError]   = useState('')

  // Carrega lista de clientes filtrada pelo tenant
  useEffect(() => {
    setLoadingList(true)
    customerService.getAll(tenantId)
      .then(setCustomers)
      .catch(() => {/* silent: usuário pode criar na hora */})
      .finally(() => setLoadingList(false))
  }, [tenantId])

  const filtered = useMemo(() => {
    if (!search.trim()) return customers
    const q = search.toLowerCase()
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.whatsapp.includes(q)
    )
  }, [customers, search])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const cleanWpp = newWpp.replace(/\D/g, '')
    if (!newName.trim())         return setFormError('Informe o nome do cliente.')
    if (cleanWpp.length < 10)    return setFormError('WhatsApp inválido — inclua o DDD.')
    await onCreateAndSelect(newName.trim(), cleanWpp, newNotes.trim() || undefined)
  }

  return (
    <div className="space-y-4">

      {/* ── Header do passo ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/6 transition-colors"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
        </button>
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Selecionar Cliente</h2>
          <p className="text-[12px] text-muted-foreground">Busque ou cadastre na hora</p>
        </div>
        <Button
          size="sm"
          variant={mode === 'create' ? 'default' : 'outline'}
          className="ml-auto"
          onClick={() => setMode(mode === 'create' ? 'search' : 'create')}
        >
          <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
          {mode === 'create' ? 'Buscar' : 'Novo'}
        </Button>
      </div>

      {/* ── Erro global ── */}
      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
          <p className="text-[12px] text-destructive">{error}</p>
        </div>
      )}

      {/* ──────────── Modo: Cadastro Rápido ──────────── */}
      {mode === 'create' && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-[12px] font-medium text-primary flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
            Cadastro rápido
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="op-new-name" className="text-[12px]">Nome</Label>
            <Input
              id="op-new-name"
              placeholder="João Silva"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-new-wpp" className="text-[12px] flex items-center gap-1">
              <MessageCircle className="w-3 h-3 text-[#3DD16A]" />
              WhatsApp
            </Label>
            <Input
              id="op-new-wpp"
              placeholder="(11) 99999-9999"
              value={newWpp}
              onChange={(e) => setNewWpp(e.target.value)}
              type="tel"
              inputMode="numeric"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-new-notes" className="text-[12px]">
              Observações{' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input
              id="op-new-notes"
              placeholder="Contato via indicação, pagar amanhã…"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
            />
          </div>

          {formError && (
            <p className="text-[12px] text-destructive">{formError}</p>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Cadastrando…' : 'Cadastrar e selecionar'}
          </Button>
        </form>
      )}

      {/* ──────────── Modo: Busca ──────────── */}
      {mode === 'search' && (
        <>
          {/* Campo de busca */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              placeholder="Buscar por nome ou WhatsApp…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>

          {/* Lista */}
          {loadingList ? (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 space-y-3 text-muted-foreground">
              <User className="w-8 h-8 mx-auto opacity-20" strokeWidth={1.5} />
              <p className="text-[13px]">
                {search ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado.'}
              </p>
              <Button size="sm" variant="outline" onClick={() => setMode('create')}>
                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                Cadastrar agora
              </Button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-0.5">
              {filtered.map((customer) => {
                const orderCount = customer.orders?.length ?? 0
                return (
                  <button
                    key={customer.id}
                    onClick={() => onSelect(customer)}
                    className="w-full text-left rounded-xl border border-white/6 bg-card p-3.5 hover:border-primary/30 hover:bg-primary/5 transition-all group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-[13px] text-foreground">{customer.name}</p>
                          {orderCount > 0 && (
                            <Badge variant="secondary" className="text-[11px]">
                              {orderCount} pedido{orderCount !== 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[12px] text-[#3DD16A] flex items-center gap-1 mt-0.5">
                          <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                          {customer.whatsapp}
                        </p>
                      </div>
                      <Check className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0" strokeWidth={2} />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}

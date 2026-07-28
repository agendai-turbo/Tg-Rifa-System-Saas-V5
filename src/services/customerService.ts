import { supabase } from '@/lib/supabase'
import type { Customer, CreateCustomerPayload, UpdateCustomerPayload } from '@/types'

export const customerService = {
  /**
   * Upsert automático: chamado quando um cliente faz uma compra.
   * Se o WhatsApp já existe, atualiza o nome; caso contrário, cria.
   * Nunca sobrescreve `notes` para não perder anotações do operador.
   *
   * Estratégia defensiva:
   *   1. Tenta upsert nativo do Supabase.
   *   2. Se falhar (constraint anônima, RLS, etc.), faz select + insert/update manual.
   */
  async upsert(name: string, whatsapp: string, tenantId?: string | null): Promise<Customer> {
    // Garante que o whatsapp está normalizado (apenas dígitos)
    const normalizedWhatsapp = whatsapp.replace(/\D/g, '')
    const trimmedName = name.trim()
    const now = new Date().toISOString()

    // 1. Verifica se já existe um cliente com este WhatsApp para o MESMO TENANT
    let existingQuery = supabase
      .from('customers')
      .select('*')
      .eq('whatsapp', normalizedWhatsapp)

    if (tenantId) {
      existingQuery = existingQuery.eq('tenant_id', tenantId)
    }

    const { data: existing } = await existingQuery.maybeSingle()

    if (existing) {
      // Se existe no mesmo tenant, atualiza o nome mantendo as notas do operador
      const { data: updated, error: updateError } = await supabase
        .from('customers')
        .update({ name: trimmedName, updated_at: now })
        .eq('id', existing.id)
        .select()
        .single()

      if (!updateError && updated) return updated
      return existing
    }

    // 2. Não existe no tenant: insere novo cliente com tenantId (se fornecido)
    const insertData: Record<string, unknown> = {
      name: trimmedName,
      whatsapp: normalizedWhatsapp,
    }
    if (tenantId) {
      insertData.tenant_id = tenantId
    }

    const { data: created, error: insertError } = await supabase
      .from('customers')
      .insert(insertData)
      .select()
      .single()

    if (!insertError && created) return created

    // Fallback de segurança contra condição de corrida
    let retryQuery = supabase
      .from('customers')
      .select('*')
      .eq('whatsapp', normalizedWhatsapp)

    if (tenantId) {
      retryQuery = retryQuery.eq('tenant_id', tenantId)
    }

    const { data: retry } = await retryQuery.maybeSingle()

    if (retry) return retry

    throw insertError || new Error('Falha ao cadastrar cliente no CRM.')
  },

  /**
   * Cria um cliente manualmente pelo operador (CRM).
   * Lança erro se o WhatsApp já estiver cadastrado no mesmo tenant.
   */
  async create(payload: CreateCustomerPayload): Promise<Customer> {
    let duplicateQuery = supabase
      .from('customers')
      .select('id')
      .eq('whatsapp', payload.whatsapp.replace(/\D/g, ''))

    if (payload.tenant_id) {
      duplicateQuery = duplicateQuery.eq('tenant_id', payload.tenant_id)
    }

    const existing = await duplicateQuery.maybeSingle()

    if (existing.data) {
      throw new Error('Já existe um cliente com esse número de WhatsApp nesta conta.')
    }

    const insertData: Record<string, unknown> = {
      name:     payload.name.trim(),
      whatsapp: payload.whatsapp.replace(/\D/g, ''),
      notes:    payload.notes?.trim() ?? null,
    }
    if (payload.tenant_id) {
      insertData.tenant_id = payload.tenant_id
    }

    const { data, error } = await supabase
      .from('customers')
      .insert(insertData)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Atualiza dados de um cliente (nome, whatsapp, notas).
   */
  async update(id: string, payload: UpdateCustomerPayload): Promise<Customer> {
    const updates: Record<string, string | null> = {
      updated_at: new Date().toISOString(),
    }
    if (payload.name    !== undefined) updates.name    = payload.name.trim()
    if (payload.whatsapp !== undefined) updates.whatsapp = payload.whatsapp.replace(/\D/g, '')
    if (payload.notes   !== undefined) updates.notes   = payload.notes?.trim() ?? null

    const { data, error } = await supabase
      .from('customers')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Remove um cliente do CRM (soft via admin).
   */
  async remove(id: string): Promise<void> {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)
    if (error) throw error
  },

  async getAll(tenantId?: string | null): Promise<Customer[]> {
    let query = supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },

  async getById(id: string): Promise<Customer> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Retorna a visão completa do CRM: clientes + pedidos + tickets + rifa.
   *
   * Estratégia: dois SELECTs separados + merge em memória.
   * Evita depender de FK automática entre customers ↔ orders no PostgREST,
   * pois a ligação é por customer_whatsapp (texto) — sem join nativo.
   */
  /**
   * Retorna todos os pedidos com pagamento pendente (venda fiada),
   * agrupados por cliente.
   */
  async getDefaulters(tenantId?: string | null): Promise<Customer[]> {
    // 1. Busca pedidos fiados (confirmados + payment_pending) filtrados por tenant
    let query = supabase
      .from('orders')
      .select(`
        id,
        raffle_id,
        customer_id,
        customer_name,
        customer_whatsapp,
        total_amount,
        status,
        payment_pending,
        created_at,
        tickets(number),
        raffles(name)
      `)
      .eq('status', 'confirmed')
      .eq('payment_pending', true)
      .order('created_at', { ascending: false })
    if (tenantId) query = query.eq('tenant_id', tenantId)
    const { data: orders, error: ordErr } = await query

    if (ordErr) throw ordErr
    if (!orders || orders.length === 0) return []

    // 2. Agrupa por whatsapp (mesmo cliente pode ter múltiplos pedidos fiados)
    const byWhatsapp = new Map<string, {
      id: string | null
      name: string
      whatsapp: string
      orders: typeof orders
    }>()

    for (const order of orders) {
      const key = (order.customer_whatsapp ?? '').replace(/\D/g, '')
      if (!byWhatsapp.has(key)) {
        byWhatsapp.set(key, {
          id:       order.customer_id ?? null,
          name:     order.customer_name,
          whatsapp: key,
          orders:   [],
        })
      }
      byWhatsapp.get(key)!.orders.push(order)
    }

    // 3. Monta estrutura Customer compatível com o restante do app
    return Array.from(byWhatsapp.values()).map(({ id, name, whatsapp, orders: cOrders }) => ({
      id:         id ?? whatsapp,        // fallback se não tiver customer cadastrado
      name,
      whatsapp,
      notes:      null,
      created_at: cOrders[0].created_at,
      updated_at: cOrders[0].created_at,
      orders: cOrders.map((o) => ({
        id:             o.id,
        raffle_id:      o.raffle_id,
        raffle_name:    (o.raffles as unknown as { name: string } | null)?.name ?? undefined,
        total_amount:   Number(o.total_amount),
        status:         o.status as import('@/types').OrderStatus,
        payment_pending: o.payment_pending as boolean,
        created_at:     o.created_at,
        ticket_numbers: ((o.tickets ?? []) as { number: number }[])
          .map((t) => t.number)
          .sort((a, b) => a - b),
      })),
    })) as Customer[]
  },

  async getCRMList(tenantId?: string | null): Promise<Customer[]> {
    // 1. Busca clientes cadastrados filtrados por tenant
    let custQuery = supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
    if (tenantId) custQuery = custQuery.eq('tenant_id', tenantId)

    const { data: rawCustomers, error: custErr } = await custQuery
    if (custErr) throw custErr

    // 2. Busca todos os pedidos do tenant (com FK de raffles e tickets)
    let ordQuery = supabase
      .from('orders')
      .select(`
        id,
        raffle_id,
        customer_name,
        customer_whatsapp,
        total_amount,
        status,
        payment_pending,
        affiliate_slug,
        created_at,
        tickets(number),
        raffles(name)
      `)
      .order('created_at', { ascending: false })
    if (tenantId) ordQuery = ordQuery.eq('tenant_id', tenantId)

    const { data: orders, error: ordErr } = await ordQuery
    if (ordErr) throw ordErr

    // 3. Agrupa pedidos por whatsapp normalizado
    const ordersByWhatsapp = new Map<string, typeof orders>()
    for (const order of orders ?? []) {
      const key = (order.customer_whatsapp ?? '').replace(/\D/g, '')
      if (!key) continue
      if (!ordersByWhatsapp.has(key)) ordersByWhatsapp.set(key, [])
      ordersByWhatsapp.get(key)!.push(order)
    }

    // Mapa final de clientes por whatsapp (evita duplicidade)
    const customerMap = new Map<string, Customer>()

    // Popula clientes da tabela public.customers
    for (const c of rawCustomers ?? []) {
      const key = (c.whatsapp ?? '').replace(/\D/g, '')
      if (!key) continue
      const customerOrders = ordersByWhatsapp.get(key) ?? []
      const firstAffiliateSlug = customerOrders.find((o) => o.affiliate_slug)?.affiliate_slug || null

      customerMap.set(key, {
        ...c,
        origin_affiliate_name: firstAffiliateSlug ? `/${firstAffiliateSlug}` : null,
        orders: customerOrders.map((o) => ({
          id:             o.id,
          raffle_id:      o.raffle_id,
          raffle_name:    (o.raffles as unknown as { name: string } | null)?.name ?? undefined,
          total_amount:   Number(o.total_amount),
          status:         o.status as import('@/types').OrderStatus,
          payment_pending: (o.payment_pending as boolean) ?? false,
          affiliate_slug:  o.affiliate_slug,
          created_at:     o.created_at,
          ticket_numbers: ((o.tickets ?? []) as { number: number }[])
            .map((t) => t.number)
            .sort((a, b) => a - b),
        })),
      })
    }

    // Garante que pedidos cujos clientes não estavam cadastrados na tabela customers também apareçam no CRM
    for (const [key, cOrders] of ordersByWhatsapp.entries()) {
      if (!customerMap.has(key) && cOrders.length > 0) {
        const first = cOrders[0]
        const firstAffiliateSlug = cOrders.find((o) => o.affiliate_slug)?.affiliate_slug || null

        customerMap.set(key, {
          id:         first.id,
          name:       first.customer_name || 'Cliente',
          whatsapp:   key,
          notes:      null,
          created_at: first.created_at,
          updated_at: first.created_at,
          tenant_id:  tenantId ?? null,
          origin_affiliate_name: firstAffiliateSlug ? `/${firstAffiliateSlug}` : null,
          orders: cOrders.map((o) => ({
            id:             o.id,
            raffle_id:      o.raffle_id,
            raffle_name:    (o.raffles as unknown as { name: string } | null)?.name ?? undefined,
            total_amount:   Number(o.total_amount),
            status:         o.status as import('@/types').OrderStatus,
            payment_pending: (o.payment_pending as boolean) ?? false,
            affiliate_slug:  o.affiliate_slug,
            created_at:     o.created_at,
            ticket_numbers: ((o.tickets ?? []) as { number: number }[])
              .map((t) => t.number)
              .sort((a, b) => a - b),
          })),
        })
      }
    }

    return Array.from(customerMap.values())
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'pt-BR'))
  },

  // ── Export / Import CSV ──────────────────────────────────────

  /**
   * Exporta a lista de clientes + histórico completo de compras para CSV.
   *
   * Formato: tabular flat (uma linha por pedido).
   * Clientes sem pedidos geram uma única linha com colunas de pedido em branco.
   * Encoding: UTF-8 com BOM para compatibilidade com Excel Brasil.
   * Separador: ponto-e-vírgula (padrão pt-BR).
   */
  exportToCSV(customers: import('@/types').Customer[]): void {
    const BOM = '\uFEFF'
    const SEP = ';'
    const HEADERS = [
      'nome', 'whatsapp', 'notas', 'data_cadastro',
      'pedido_id', 'rifa', 'bilhetes', 'valor_pedido', 'status_pedido',
      'pagamento_pendente', 'data_pedido',
    ].join(SEP)

    const escapeCell = (val: string | number | null | undefined): string => {
      const str = val == null ? '' : String(val)
      // Se contém ponto-e-vírgula, vírgula, aspas ou quebra de linha → envolve em aspas
      if (/[;,"\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`
      return str
    }

    const formatDateBR = (iso: string): string => {
      try {
        return new Intl.DateTimeFormat('pt-BR').format(new Date(iso))
      } catch { return iso }
    }

    const rows: string[] = [HEADERS]

    for (const customer of customers) {
      const orders = customer.orders ?? []
      if (orders.length === 0) {
        rows.push([
          escapeCell(customer.name),
          escapeCell(customer.whatsapp),
          escapeCell(customer.notes),
          escapeCell(formatDateBR(customer.created_at)),
          '', '', '', '', '', '', '',
        ].join(SEP))
      } else {
        for (const order of orders) {
          const bilhetes = (order.ticket_numbers ?? [])
            .sort((a, b) => a - b)
            .map((n) => String(n).padStart(2, '0'))
            .join(', ')
          rows.push([
            escapeCell(customer.name),
            escapeCell(customer.whatsapp),
            escapeCell(customer.notes),
            escapeCell(formatDateBR(customer.created_at)),
            escapeCell(order.id),
            escapeCell(order.raffle_name ?? ''),
            escapeCell(bilhetes),
            escapeCell(order.total_amount),
            escapeCell(order.status),
            escapeCell(order.payment_pending ? 'sim' : 'não'),
            escapeCell(formatDateBR(order.created_at)),
          ].join(SEP))
        }
      }
    }

    const csv = BOM + rows.join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const today = new Date().toISOString().slice(0, 10)
    link.href     = url
    link.download = `clientes_${today}.csv`
    link.click()
    URL.revokeObjectURL(url)
  },

  /**
   * Importa clientes de um arquivo CSV.
   * Retorna um preview dos registros antes de inserir no banco.
   * Colunas mínimas esperadas: nome;whatsapp
   * Colunas opcionais: notas
   * Duplicatas (whatsapp existente) são ignoradas silenciosamente.
   */
  async importFromCSV(file: File): Promise<{
    toImport: { name: string; whatsapp: string; notes: string }[]
    skipped:  number
  }> {
    const text = await file.text()
    // Remove BOM se presente
    const clean = text.replace(/^\uFEFF/, '').trim()
    const lines = clean.split(/\r?\n/).filter(Boolean)

    if (lines.length < 2) {
      throw new Error('Arquivo CSV vazio ou sem dados (mínimo: cabeçalho + 1 linha).')
    }

    // Detecta separador automaticamente (ponto-e-vírgula ou vírgula)
    const sep = lines[0].includes(';') ? ';' : ','
    const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''))

    const colNome     = headers.indexOf('nome')
    const colWhats    = headers.indexOf('whatsapp')
    const colNotas    = headers.indexOf('notas')

    if (colNome === -1 || colWhats === -1) {
      throw new Error('Colunas obrigatórias não encontradas. O CSV precisa ter: nome;whatsapp')
    }

    const parseCell = (cell: string) => cell.trim().replace(/^"|"$/g, '').replace(/""/g, '"')

    const records: { name: string; whatsapp: string; notes: string }[] = []
    const seen = new Set<string>()

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep)
      const name     = parseCell(cols[colNome]     ?? '')
      const whatsapp = parseCell(cols[colWhats]    ?? '').replace(/\D/g, '')
      const notes    = colNotas >= 0 ? parseCell(cols[colNotas] ?? '') : ''

      if (!name || !whatsapp || seen.has(whatsapp)) continue
      seen.add(whatsapp)
      records.push({ name, whatsapp, notes })
    }

    // Verifica quais whatsapps já existem no banco
    const whatsapps = records.map((r) => r.whatsapp)
    const { data: existing } = await supabase
      .from('customers')
      .select('whatsapp')
      .in('whatsapp', whatsapps)

    const existingSet = new Set((existing ?? []).map((c) => c.whatsapp))
    const toImport = records.filter((r) => !existingSet.has(r.whatsapp))
    const skipped  = records.length - toImport.length

    return { toImport, skipped }
  },

  /**
   * Confirma a importação: insere em lote os clientes aprovados no preview.
   */
  async confirmImport(
    records: { name: string; whatsapp: string; notes: string }[]
  ): Promise<number> {
    if (records.length === 0) return 0
    const payload = records.map((r) => ({
      name:     r.name,
      whatsapp: r.whatsapp,
      notes:    r.notes || null,
    }))
    const { error, data } = await supabase
      .from('customers')
      .insert(payload)
      .select('id')
    if (error) throw error
    return data?.length ?? 0
  },
}

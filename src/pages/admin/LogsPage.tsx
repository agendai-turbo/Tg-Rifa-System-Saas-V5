import { useState } from 'react'
import { AdminLayout }  from '@/components/admin/AdminLayout'
import { useLogs }      from '@/hooks/useLogs'
import { Button }       from '@/components/ui/button'
import { Input }        from '@/components/ui/input'
import { Badge }        from '@/components/ui/badge'
import {
  ClipboardList, RefreshCw, Search,
  PlusCircle, Pencil, Lock, RotateCcw,
  Trash2, PackageX, Ticket, Filter,
} from 'lucide-react'
import type { LogActionType, OperationLog } from '@/types'

// ── Helpers ──────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).format(new Date(iso))
}

const ACTION_CONFIG: Record<LogActionType, {
  label:   string
  color:   string
  bgColor: string
  Icon:    React.ElementType
}> = {
  created:        { label: 'Criação',          color: 'text-emerald-400',  bgColor: 'bg-emerald-500/10 border-emerald-500/20', Icon: PlusCircle   },
  updated:        { label: 'Atualização',       color: 'text-blue-400',     bgColor: 'bg-blue-500/10 border-blue-500/20',       Icon: Pencil       },
  closed:         { label: 'Encerramento',      color: 'text-orange-400',   bgColor: 'bg-orange-500/10 border-orange-500/20',   Icon: Lock         },
  reopened:       { label: 'Restauração',       color: 'text-cyan-400',     bgColor: 'bg-cyan-500/10 border-cyan-500/20',       Icon: RotateCcw    },
  deleted:        { label: 'Lixeira',           color: 'text-red-400',      bgColor: 'bg-red-500/10 border-red-500/20',         Icon: Trash2       },
  restored:       { label: 'Rest. Lixeira',     color: 'text-violet-400',   bgColor: 'bg-violet-500/10 border-violet-500/20',   Icon: PackageX     },
  purged:         { label: 'Excluída Def.',     color: 'text-destructive',  bgColor: 'bg-destructive/10 border-destructive/20', Icon: Trash2       },
  ticket_canceled:{ label: 'Bilhete Cancelado', color: 'text-yellow-400',   bgColor: 'bg-yellow-500/10 border-yellow-500/20',   Icon: Ticket       },
}

const ACTION_TYPES: LogActionType[] = [
  'created', 'updated', 'closed', 'reopened',
  'deleted', 'restored', 'purged', 'ticket_canceled',
]

// ── Componente principal ──────────────────────────────────────

export function LogsPage() {
  const { logs, loading, error, refresh } = useLogs({ limit: 500 })

  const [search,     setSearch]     = useState('')
  const [filterType, setFilterType] = useState<LogActionType | 'all'>('all')

  const filtered = logs.filter((log) => {
    const matchType   = filterType === 'all' || log.action_type === filterType
    const q           = search.toLowerCase()
    const matchSearch = !q
      || log.description.toLowerCase().includes(q)
      || log.raffle_name.toLowerCase().includes(q)
      || (log.old_value ?? '').toLowerCase().includes(q)
      || (log.new_value ?? '').toLowerCase().includes(q)
    return matchType && matchSearch
  })

  // Contagem de logs hoje
  const todayLogs = logs.filter((l) => {
    const d = new Date(l.created_at)
    const n = new Date()
    return d.getDate() === n.getDate() &&
           d.getMonth() === n.getMonth() &&
           d.getFullYear() === n.getFullYear()
  }).length

  const exportLogs = () => {
    const BOM  = '\uFEFF'
    const SEP  = ';'
    const rows = [
      ['data_hora', 'acao', 'rifa', 'descricao', 'valor_anterior', 'valor_novo'].join(SEP),
      ...filtered.map((l) => [
        `"${formatDateTime(l.created_at)}"`,
        ACTION_CONFIG[l.action_type]?.label ?? l.action_type,
        `"${l.raffle_name}"`,
        `"${l.description}"`,
        `"${l.old_value ?? ''}"`,
        `"${l.new_value ?? ''}"`,
      ].join(SEP)),
    ]
    const csv  = BOM + rows.join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href     = url
    link.download = `logs_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AdminLayout>
      <div className="space-y-5">

        {/* ── Header ── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
            <ClipboardList className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
            Logs de Operação
            {todayLogs > 0 && (
              <Badge variant="secondary" className="text-[11px] font-normal">
                {todayLogs} hoje
              </Badge>
            )}
          </h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportLogs} disabled={loading || filtered.length === 0}>
              <ClipboardList className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Exportar CSV</span>
            </Button>
            <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>

        {/* ── Info ── */}
        <div className="flex items-start gap-2.5 rounded-xl bg-primary/5 border border-primary/15 px-3.5 py-3">
          <ClipboardList className="w-4 h-4 text-primary shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            Registro completo de todas as ações realizadas pelo operador:{' '}
            <span className="text-foreground font-medium">criação, edição, encerramento, lixeira e exclusão de rifas.</span>{' '}
            Os logs são gravados automaticamente e não podem ser editados.
          </p>
        </div>

        {/* ── Filtros ── */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
            <Input
              placeholder="Buscar em logs…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <Filter className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.75} />
            <Button
              size="sm" variant={filterType === 'all' ? 'default' : 'outline'}
              className="text-[11px] h-8 px-3"
              onClick={() => setFilterType('all')}
            >
              Todos
            </Button>
            {ACTION_TYPES.map((type) => {
              const cfg = ACTION_CONFIG[type]
              return (
                <Button
                  key={type}
                  size="sm"
                  variant={filterType === type ? 'default' : 'outline'}
                  className="text-[11px] h-8 px-3"
                  onClick={() => setFilterType(filterType === type ? 'all' : type)}
                >
                  {cfg.label}
                </Button>
              )
            })}
          </div>
        </div>

        {/* ── Estado de carregamento ── */}
        {loading && (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
            <p className="text-[12px] text-destructive">{error}</p>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-14 text-muted-foreground space-y-3">
            <ClipboardList className="w-10 h-10 mx-auto opacity-20" strokeWidth={1.5} />
            <p className="text-[13px]">
              {search || filterType !== 'all'
                ? 'Nenhum log encontrado para os filtros aplicados.'
                : 'Nenhum log de operação registrado ainda.'}
            </p>
          </div>
        )}

        {/* ── Timeline de logs ── */}
        {!loading && filtered.length > 0 && (
          <div className="relative space-y-1">
            {/* Linha vertical da timeline */}
            <div className="absolute left-[22px] top-6 bottom-0 w-px bg-white/6 pointer-events-none" />

            {filtered.map((log) => (
              <LogEntry key={log.id} log={log} />
            ))}
          </div>
        )}

        {/* Resumo total */}
        {!loading && filtered.length > 0 && (
          <p className="text-center text-[11px] text-muted-foreground py-2">
            {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
            {(search || filterType !== 'all') && ` (filtrado de ${logs.length} total)`}
          </p>
        )}

      </div>
    </AdminLayout>
  )
}

// ── Componente de cada entrada de log ──────────────────────────

function LogEntry({ log }: { log: OperationLog }) {
  const cfg = ACTION_CONFIG[log.action_type] ?? {
    label: log.action_type, color: 'text-muted-foreground',
    bgColor: 'bg-white/4 border-white/8', Icon: ClipboardList,
  }
  const { Icon } = cfg

  return (
    <div className="flex gap-3 py-2 group">
      {/* Ícone da ação na linha da timeline */}
      <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 z-10 ${cfg.bgColor}`}>
        <Icon className={`w-4 h-4 ${cfg.color}`} strokeWidth={1.75} />
      </div>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0 rounded-2xl border border-white/6 bg-card px-4 py-3 space-y-1 hover:border-white/10 transition-colors">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant="secondary"
              className={`text-[10px] font-semibold border ${cfg.bgColor} ${cfg.color}`}
            >
              {cfg.label}
            </Badge>
            <span className="text-[12px] font-semibold text-foreground truncate max-w-[200px]">
              {log.raffle_name}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
            {formatDateTime(log.created_at)}
          </span>
        </div>

        <p className="text-[12px] text-muted-foreground leading-relaxed">
          {log.description}
        </p>

        {/* Diff de valores (old → new) */}
        {(log.old_value || log.new_value) && (
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {log.old_value && (
              <code className="text-[11px] bg-destructive/10 text-destructive px-2 py-0.5 rounded line-through">
                {log.old_value}
              </code>
            )}
            {log.old_value && log.new_value && (
              <span className="text-[10px] text-muted-foreground">→</span>
            )}
            {log.new_value && (
              <code className="text-[11px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded">
                {log.new_value}
              </code>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

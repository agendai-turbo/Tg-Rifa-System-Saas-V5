import { DollarSign, TrendingUp, Calendar, Users, BarChart3, ArrowUpRight, CheckCircle } from 'lucide-react'
import { SaaSFinancialEntry, SaaSFinancialMetrics, SaaSFinancialPeriod } from '@/types'

interface SuperAdminFinancialTabProps {
  entries: SaaSFinancialEntry[]
  metrics: SaaSFinancialMetrics
  chartData: { label: string; amount: number; count: number }[]
  period: SaaSFinancialPeriod
  setPeriod: (period: SaaSFinancialPeriod) => void
  customStartDate: string
  setCustomStartDate: (date: string) => void
  customEndDate: string
  setCustomEndDate: (date: string) => void
}

/* ─── Design Tokens (JSON TurboGencia) ─── */
const BG = '#0b0e13'
const SURFACE = '#151922'
const SURFACE2 = '#1c2230'
const BORDER = 'rgba(255,255,255,0.07)'
const TEXT = '#ffffff'
const TEXT2 = '#cbd5e1'
const TEXT3 = '#94a3b8'
const ACCENT_BLUE = '#3b82f6'
const ACCENT_GREEN = '#22c55e'
const ACCENT_PURPLE = '#a855f7'
const ACCENT_CYAN = '#06b6d4'

export function SuperAdminFinancialTab({
  entries,
  metrics,
  chartData,
  period,
  setPeriod,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate
}: SuperAdminFinancialTabProps) {
  const maxAmount = Math.max(...chartData.map(d => d.amount), 1)

  const periodLabel = period === 'day' ? 'Dia' : period === 'week' ? 'Semana' : period === 'month' ? 'Mês' : 'Personalizado'

  /* ── Metric cards config ── */
  const metricCards = [
    {
      label: 'Receita Acumulada',
      value: `R$ ${metrics.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      note: 'Total bruto das assinaturas',
      icon: DollarSign,
      accent: ACCENT_GREEN,
      bgAccent: 'rgba(34,197,94,0.08)',
      borderAccent: 'rgba(34,197,94,0.18)',
    },
    {
      label: 'Receita do Mês',
      value: `R$ ${metrics.monthRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      note: 'Entradas neste mês',
      icon: TrendingUp,
      accent: ACCENT_BLUE,
      bgAccent: 'rgba(59,130,246,0.08)',
      borderAccent: 'rgba(59,130,246,0.18)',
    },
    {
      label: 'Receita da Semana',
      value: `R$ ${metrics.weekRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      note: 'Últimos 7 dias',
      icon: Calendar,
      accent: ACCENT_CYAN,
      bgAccent: 'rgba(6,182,212,0.08)',
      borderAccent: 'rgba(6,182,212,0.18)',
    },
    {
      label: 'Clientes SaaS Ativos',
      value: String(metrics.activeCount),
      note: 'Tenants em operação',
      icon: Users,
      accent: ACCENT_PURPLE,
      bgAccent: 'rgba(168,85,247,0.08)',
      borderAccent: 'rgba(168,85,247,0.18)',
    },
  ]

  const periodBtns: { key: SaaSFinancialPeriod; label: string }[] = [
    { key: 'day', label: 'Dia' },
    { key: 'week', label: 'Semana' },
    { key: 'month', label: 'Mês' },
    { key: 'custom', label: 'Personalizado' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-in fade-in duration-300">

      {/* ── Top Banner ── */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '20px 24px',
        borderRadius: '14px',
        background: `linear-gradient(135deg, ${SURFACE} 0%, ${SURFACE2} 50%, ${SURFACE} 100%)`,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <DollarSign style={{ width: '18px', height: '18px', color: ACCENT_GREEN }} />
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: TEXT, margin: 0 }}>
              Controle Financeiro Master do SaaS
            </h2>
          </div>
          <p style={{ fontSize: '12px', color: TEXT3, margin: 0 }}>
            Cada cliente ativado gera uma receita correspondente ao valor do plano contratado. Acompanhe o gráfico e filtros por período.
          </p>
        </div>

        {/* Seletores de Período */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '2px',
          padding: '4px',
          borderRadius: '10px',
          background: BG,
          border: `1px solid ${BORDER}`,
          flexShrink: 0,
        }}>
          {periodBtns.map(btn => (
            <button
              key={btn.key}
              onClick={() => setPeriod(btn.key)}
              style={{
                padding: '6px 14px',
                borderRadius: '7px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 200ms',
                background: period === btn.key ? ACCENT_BLUE : 'transparent',
                color: period === btn.key ? '#ffffff' : TEXT3,
                boxShadow: period === btn.key ? '0 2px 8px rgba(59,130,246,0.35)' : 'none',
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Período Personalizado ── */}
      {period === 'custom' && (
        <div style={{
          padding: '16px 20px',
          borderRadius: '12px',
          background: SURFACE,
          border: `1px solid ${BORDER}`,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '16px',
        }} className="animate-in fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar style={{ width: '15px', height: '15px', color: ACCENT_BLUE }} />
            <span style={{ fontSize: '12px', fontWeight: 600, color: TEXT }}>Filtrar por Intervalo:</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: TEXT3 }}>De:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '8px',
                background: BG,
                border: `1px solid ${BORDER}`,
                color: TEXT,
                fontSize: '12px',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: TEXT3 }}>Até:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '8px',
                background: BG,
                border: `1px solid ${BORDER}`,
                color: TEXT,
                fontSize: '12px',
                outline: 'none',
              }}
            />
          </div>
        </div>
      )}

      {/* ── Cards de Métricas ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
      }}>
        {metricCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div
              key={i}
              style={{
                padding: '20px',
                borderRadius: '12px',
                background: SURFACE,
                border: `1px solid ${BORDER}`,
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                position: 'relative',
                overflow: 'hidden',
                transition: 'border-color 200ms, box-shadow 200ms',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.borderColor = card.borderAccent
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px ${card.borderAccent}`
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.borderColor = BORDER
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.3)'
              }}
            >
              {/* Accent line */}
              <div style={{
                position: 'absolute',
                top: 0, left: 0, right: 0,
                height: '2px',
                background: card.accent,
                opacity: 0.7,
              }} />

              {/* Icon */}
              <div style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: card.bgAccent,
                border: `1px solid ${card.borderAccent}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Icon style={{ width: '15px', height: '15px', color: card.accent }} />
              </div>

              <div style={{ marginTop: '4px' }}>
                <p style={{ fontSize: '11px', color: TEXT3, margin: '0 0 8px 0', fontWeight: 500 }}>
                  {card.label}
                </p>
                <div style={{ fontSize: '26px', fontWeight: 800, color: TEXT, lineHeight: 1.1, marginBottom: '8px' }}>
                  {card.value}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: card.accent, fontWeight: 500 }}>
                  <ArrowUpRight style={{ width: '13px', height: '13px' }} />
                  {card.note}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Gráfico Interativo de Faturamento ── */}
      <div style={{
        padding: '24px',
        borderRadius: '14px',
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 style={{ width: '17px', height: '17px', color: ACCENT_BLUE }} />
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: TEXT, margin: 0 }}>
              Gráfico de Entradas Financeiras ({periodLabel})
            </h3>
          </div>
          <span style={{ fontSize: '11px', color: TEXT3 }}>Valores expressos em Reais (R$)</span>
        </div>

        {chartData.length === 0 ? (
          <div style={{
            padding: '48px 24px',
            textAlign: 'center',
            fontSize: '12px',
            color: TEXT3,
            border: `1px dashed rgba(255,255,255,0.08)`,
            borderRadius: '10px',
          }}>
            Nenhuma entrada registrada para o período selecionado.
          </div>
        ) : (
          <div style={{
            height: '256px',
            display: 'flex',
            alignItems: 'flex-end',
            gap: '8px',
            paddingTop: '32px',
            paddingBottom: '8px',
            paddingLeft: '8px',
            paddingRight: '8px',
            borderBottom: `1px solid rgba(255,255,255,0.07)`,
            overflowX: 'auto',
          }}>
            {chartData.map((d, i) => {
              const heightPercent = Math.max((d.amount / maxAmount) * 100, 8)
              return (
                <div
                  key={i}
                  style={{
                    flex: '1 0 36px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    height: '100%',
                    justifyContent: 'flex-end',
                    position: 'relative',
                  }}
                  className="group"
                >
                  {/* Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'rgba(0,0,0,0.9)',
                      color: ACCENT_CYAN,
                      fontWeight: 700,
                      fontSize: '10px',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      whiteSpace: 'nowrap',
                      border: `1px solid rgba(6,182,212,0.3)`,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                      pointerEvents: 'none',
                      zIndex: 10,
                    }}
                  >
                    R$ {d.amount.toFixed(2)} ({d.count}x)
                  </div>

                  {/* Barra */}
                  <div style={{
                    width: '100%',
                    maxWidth: '48px',
                    background: 'rgba(255,255,255,0.04)',
                    borderRadius: '6px 6px 0 0',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'flex-end',
                  }}>
                    <div
                      style={{
                        height: `${heightPercent}%`,
                        width: '100%',
                        background: `linear-gradient(180deg, ${ACCENT_CYAN} 0%, ${ACCENT_BLUE} 100%)`,
                        borderRadius: '6px 6px 0 0',
                        boxShadow: `0 0 12px rgba(59,130,246,0.25)`,
                        transition: 'filter 200ms',
                      }}
                      className="group-hover:brightness-125"
                    />
                  </div>

                  {/* Rótulo */}
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 500,
                    color: TEXT3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                  }}
                    className="group-hover:text-white transition-colors"
                  >
                    {d.label}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Tabela de Entradas ── */}
      <div style={{
        padding: '24px',
        borderRadius: '14px',
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: TEXT, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle style={{ width: '15px', height: '15px', color: ACCENT_GREEN }} />
            Histórico de Entradas das Ativações de Clientes
          </h3>
          <span style={{
            padding: '2px 10px',
            borderRadius: '9999px',
            background: 'rgba(255,255,255,0.05)',
            border: `1px solid ${BORDER}`,
            fontSize: '11px',
            color: TEXT3,
            fontWeight: 500,
          }}>
            {entries.length} registro(s)
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', fontSize: '12px', color: TEXT3, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{
                background: BG,
                borderBottom: `1px solid ${BORDER}`,
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: TEXT3,
              }}>
                {['Data Ativação', 'Cliente / Tenant', 'Plano Contratado', 'Valor da Entrada', 'Validade do Acesso', 'Status'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', fontWeight: 700 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: TEXT3 }}>
                    Nenhuma entrada financeira encontrada.
                  </td>
                </tr>
              ) : (
                entries.map(entry => (
                  <tr
                    key={entry.id}
                    style={{ borderBottom: `1px solid rgba(255,255,255,0.04)`, transition: 'background 200ms' }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(255,255,255,0.025)'}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'}
                  >
                    <td style={{ padding: '14px 16px', color: TEXT2, fontWeight: 500 }}>
                      {new Date(entry.activated_at).toLocaleDateString('pt-BR')} às {new Date(entry.activated_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: TEXT }}>
                      {entry.tenant_name}
                    </td>
                    <td style={{ padding: '14px 16px', color: ACCENT_GREEN, fontWeight: 600 }}>
                      {entry.plan_name}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 800, color: TEXT, fontSize: '13px' }}>
                      R$ {entry.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '14px 16px', color: TEXT3 }}>
                      {entry.period_end ? new Date(entry.period_end).toLocaleDateString('pt-BR') : 'Sem data'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        padding: '2px 10px',
                        borderRadius: '9999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        background: 'rgba(34,197,94,0.08)',
                        color: ACCENT_GREEN,
                        border: '1px solid rgba(34,197,94,0.2)',
                        whiteSpace: 'nowrap',
                      }}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

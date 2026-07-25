import { Users, Layers, Mail, Phone, Clock } from 'lucide-react'
import { SaaSTenant, SaaSPlan } from '@/types'

interface SuperAdminTenantsTabProps {
  tenants: SaaSTenant[]
  plans: SaaSPlan[]
  onAssignPlan: (tenantId: string, planId: string) => Promise<any>
}

export function SuperAdminTenantsTab({ tenants, plans, onAssignPlan }: SuperAdminTenantsTabProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#131926] via-[#182133] to-[#131926] border border-white/10 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Gerenciamento de Clientes / Tenants</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Visualização dos lojistas cadastrados no SaaS, planos ativos e alteração rápida de plano.
          </p>
        </div>
      </div>

      {/* Lista de Tenants */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tenants.map(tenant => {
          const currentPlan = plans.find(p => p.id === tenant.plan_id) || tenant.plan
          const isExpired = tenant.plan_expires_at ? new Date(tenant.plan_expires_at) < new Date() : false

          return (
            <div
              key={tenant.id}
              className="p-5 rounded-2xl bg-[#131926] border border-white/10 space-y-4 shadow-lg hover:border-white/20 transition-all"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/5 pb-3">
                <div>
                  <h3 className="font-extrabold text-white text-base">{tenant.company_name}</h3>
                  <span className="text-xs text-muted-foreground font-mono">slug: /{tenant.slug}</span>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                    isExpired
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : tenant.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                  }`}
                >
                  {isExpired ? 'Plano Vencido' : tenant.status}
                </span>
              </div>

              {/* Informações de Contato */}
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-primary" />
                  <span className="text-white">{tenant.owner_email}</span>
                </div>
                {tenant.owner_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{tenant.owner_phone}</span>
                  </div>
                )}
              </div>

              {/* Detalhes do Plano */}
              <div className="p-3 rounded-xl bg-[#0B0F17] border border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    Plano Atual:
                  </span>
                  <span className="font-bold text-emerald-400">
                    {currentPlan ? currentPlan.name : 'Nenhum Plano'}
                  </span>
                </div>

                {tenant.plan_expires_at && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      Vencimento:
                    </span>
                    <span className={`font-semibold ${isExpired ? 'text-red-400' : 'text-white'}`}>
                      {new Date(tenant.plan_expires_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>

              {/* Alterar Plano Rápido */}
              <div className="flex items-center gap-2 pt-2">
                <label className="text-[11px] font-semibold text-muted-foreground shrink-0">Trocar Plano:</label>
                <select
                  value={tenant.plan_id || ''}
                  onChange={e => {
                    if (e.target.value) {
                      onAssignPlan(tenant.id, e.target.value)
                    }
                  }}
                  className="w-full h-9 px-3 rounded-xl bg-[#0B0F17] border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-primary"
                >
                  <option value="">Selecione para trocar...</option>
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (R$ {p.price.toFixed(2)} - {p.duration_days}d)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { AdminLayout }         from '@/components/admin/AdminLayout'
import { LogoUploader }        from '@/components/admin/LogoUploader'
import { useSettings }         from '@/hooks/useSettings'
import { useSettingsContext }  from '@/context/SettingsContext'
import { settingsService }     from '@/services/settingsService'
import { useAuth }             from '@/hooks/useAuth'
import { Button }              from '@/components/ui/button'
import { Input }               from '@/components/ui/input'
import { Label }               from '@/components/ui/label'
import { THEMES, applyTheme, getThemeById } from '@/hooks/useTheme'
import {
  Settings, Save, CheckCircle2,
  MessageCircle, QrCode, Trophy,
  Building2, ImageIcon, LockKeyhole, Percent, Palette
} from 'lucide-react'

export function SettingsPage() {
  const { settings, loading, error, saveSettings } = useSettings()
  const { refreshSettings }                        = useSettingsContext()
  const { user, updateUser }                       = useAuth()

  // ── Pagamento e Contato ──────────────────────────────────
  const [pixKey,     setPixKey]     = useState('')
  const [whatsapp,   setWhatsapp]   = useState('')
  const [saving,     setSaving]     = useState(false)
  const [saved,      setSaved]      = useState(false)
  const [formError,  setFormError]  = useState('')

  // ── Mensagem de premiação ────────────────────────────────
  const [winnerMessage, setWinnerMessage] = useState('')
  const [savingMsg,     setSavingMsg]     = useState(false)
  const [savedMsg,      setSavedMsg]      = useState(false)

  // ── Nome da empresa ──────────────────────────────────────
  const [companyName,     setCompanyName]     = useState('')
  const [savingCompany,   setSavingCompany]   = useState(false)
  const [savedCompany,    setSavedCompany]    = useState(false)
  const [companyError,    setCompanyError]    = useState('')

  // ── Regras de Venda & Cotas (50% / 100%) ──────────────────
  const [allow50Quota, setAllow50Quota] = useState(true)
  const [savingQuota,  setSavingQuota]  = useState(false)
  const [savedQuota,   setSavedQuota]   = useState(false)
  const [quotaError,   setQuotaError]   = useState('')

  // ── Tema de Cores ────────────────────────────────────────────
  const [themeColor,    setThemeColor]    = useState('orange')
  const [savingTheme,   setSavingTheme]   = useState(false)
  const [savedTheme,    setSavedTheme]    = useState(false)

  // ── Logo ─────────────────────────────────────────────────
  const [logoFile,     setLogoFile]     = useState<File | null>(null)
  const [removeLogo,   setRemoveLogo]   = useState(false)
  const [savingLogo,   setSavingLogo]   = useState(false)
  const [savedLogo,    setSavedLogo]    = useState(false)
  const [logoError,    setLogoError]    = useState('')
  // URL exibida no uploader (pode ser a atual ou null ao remover)
  const [logoDisplayUrl, setLogoDisplayUrl] = useState<string | null>(null)

  // ── Acesso e Segurança ───────────────────────────────────
  const [email,         setEmail]         = useState('')
  const [password,      setPassword]      = useState('')
  const [confirmPass,   setConfirmPass]   = useState('')
  const [savingSec,     setSavingSec]     = useState(false)
  const [savedSec,      setSavedSec]      = useState(false)
  const [secError,      setSecError]      = useState('')
  const [secSuccess,    setSecSuccess]    = useState('')

  // Preenche os campos quando as settings carregarem
  useEffect(() => {
    if (!loading) {
      setPixKey(settings.pix_key)
      setWhatsapp(settings.whatsapp_number)
      setWinnerMessage(settings.winner_message)
      setCompanyName(settings.company_name)
      setLogoDisplayUrl(settings.logo_url || null)
      setAllow50Quota(settings.allow_50_quota ?? true)
      setThemeColor(settings.theme_color || 'orange')
      // Reseta seleção de arquivo ao (re)carregar
      setLogoFile(null)
      setRemoveLogo(false)
    }
  }, [loading, settings])

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email)
    }
  }, [user])

  // ── Handlers ─────────────────────────────────────────────

  const handleSelectTheme = async (id: string) => {
    setThemeColor(id)
    // Aplica preview instantâneo antes de salvar
    applyTheme(getThemeById(id))
    setSavingTheme(true)
    try {
      await saveSettings({ theme_color: id })
      await refreshSettings()
      setSavedTheme(true)
      setTimeout(() => setSavedTheme(false), 3000)
    } catch { /* silencioso */ }
    finally { setSavingTheme(false) }
  }

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const cleanWpp = whatsapp.replace(/\D/g, '')
    if (!pixKey.trim())        return setFormError('Informe a chave PIX.')
    if (cleanWpp.length < 10)  return setFormError('Informe um WhatsApp válido (com DDD).')
    setSaving(true)
    try {
      await saveSettings({ pix_key: pixKey.trim(), whatsapp_number: cleanWpp })
      setSaved(true); setTimeout(() => setSaved(false), 3000)
    } catch (e) { setFormError((e as Error).message) }
    finally { setSaving(false) }
  }

  const handleSaveMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!winnerMessage.trim()) return
    setSavingMsg(true)
    try {
      await saveSettings({ winner_message: winnerMessage.trim() })
      setSavedMsg(true); setTimeout(() => setSavedMsg(false), 3000)
    } catch { /* silencioso */ }
    finally { setSavingMsg(false) }
  }

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    setCompanyError('')
    if (!companyName.trim()) return setCompanyError('Informe o nome da empresa.')
    setSavingCompany(true)
    try {
      await saveSettings({ company_name: companyName.trim() })
      await refreshSettings()          // propaga para todo o app imediatamente
      setSavedCompany(true); setTimeout(() => setSavedCompany(false), 3000)
    } catch (e) { setCompanyError((e as Error).message) }
    finally { setSavingCompany(false) }
  }

  const handleToggleQuota50 = async (newValue: boolean) => {
    setAllow50Quota(newValue)
    setQuotaError('')
    setSavingQuota(true)
    try {
      await saveSettings({ allow_50_quota: newValue })
      await refreshSettings()
      setSavedQuota(true)
      setTimeout(() => setSavedQuota(false), 3000)
    } catch (e) {
      setQuotaError((e as Error).message)
    } finally {
      setSavingQuota(false)
    }
  }

  const handleSaveLogo = async () => {
    setLogoError('')
    if (!logoFile && !removeLogo) return  // nada mudou

    setSavingLogo(true)
    try {
      if (removeLogo) {
        await settingsService.removeLogo()
        setLogoDisplayUrl(null)
        setRemoveLogo(false)
      } else if (logoFile) {
        const url = await settingsService.uploadLogo(logoFile)
        await saveSettings({ logo_url: url })
        setLogoDisplayUrl(url)
        setLogoFile(null)
      }
      await refreshSettings()          // propaga logo para topbar, login, home
      setSavedLogo(true); setTimeout(() => setSavedLogo(false), 3000)
    } catch (e) { setLogoError((e as Error).message) }
    finally { setSavingLogo(false) }
  }

  // Botão salvar logo ativo apenas se houver mudança pendente
  const logoHasChanges = Boolean(logoFile) || removeLogo

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault()
    setSecError('')
    setSecSuccess('')
    
    const updates: { email?: string; password?: string } = {}
    
    if (email !== user?.email) {
      updates.email = email
    }
    
    if (password) {
      if (password.length < 6) {
        return setSecError('A nova senha deve ter pelo menos 6 caracteres.')
      }
      if (password !== confirmPass) {
        return setSecError('As senhas não coincidem.')
      }
      updates.password = password
    }
    
    if (Object.keys(updates).length === 0) return

    setSavingSec(true)
    try {
      await updateUser(updates)
      setSavedSec(true)
      setTimeout(() => setSavedSec(false), 3000)
      
      if (updates.email) {
        setSecSuccess('E-mail atualizado. Você precisará confirmar nos links enviados para ambos os e-mails (antigo e novo) para efetivar a troca.')
      } else {
        setSecSuccess('Senha atualizada com sucesso.')
      }
      setPassword('')
      setConfirmPass('')
    } catch (e) {
      setSecError((e as Error).message)
    } finally {
      setSavingSec(false)
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-xl space-y-6">

        {/* ── Título ── */}
        <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight flex items-center gap-2 text-foreground">
          <Settings className="w-5 h-5 md:w-6 md:h-6 text-primary" strokeWidth={1.75} />
          Configurações
        </h1>

        {/* ══════════════════════════════════════════════════
            CARD — Tema de Cores
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
              <Palette className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Tema de Cores
            </h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Escolha a cor de destaque do painel administrativo. A mudança é aplicada imediatamente e salva automaticamente.
            </p>
          </div>

          <div className="p-5 space-y-4">
            {/* Grade de 7 temas */}
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
              {THEMES.map((theme) => {
                const isActive = themeColor === theme.id
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.name}
                    onClick={() => handleSelectTheme(theme.id)}
                    disabled={savingTheme}
                    className={[
                      'group relative flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all duration-200',
                      'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
                      isActive
                        ? 'border-white/30 bg-white/8 scale-105 shadow-lg'
                        : 'border-white/6 bg-white/2 hover:bg-white/6 hover:border-white/15',
                    ].join(' ')}
                  >
                    {/* Bolinha de cor */}
                    <span
                      className="w-8 h-8 rounded-full shadow-md transition-transform duration-200 group-hover:scale-110 flex items-center justify-center"
                      style={{ background: `linear-gradient(135deg, ${theme.gradientFrom} 0%, ${theme.gradientTo} 100%)` }}
                    >
                      {isActive && (
                        <svg className="w-4 h-4 text-white drop-shadow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </span>
                    {/* Nome */}
                    <span className={[
                      'text-[10px] font-medium leading-tight text-center transition-colors',
                      isActive ? 'text-foreground' : 'text-muted-foreground',
                    ].join(' ')}>
                      {theme.name}
                    </span>
                    {/* Anel de ativo */}
                    {isActive && (
                      <span
                        className="absolute inset-0 rounded-xl pointer-events-none"
                        style={{ boxShadow: `0 0 0 2px ${theme.preview}88` }}
                      />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Preview da cor ativa */}
            <div className="rounded-xl bg-white/[0.025] border border-white/6 p-3 flex items-center gap-3">
              <span
                className="w-5 h-5 rounded-full shrink-0 shadow"
                style={{ background: `linear-gradient(135deg, ${getThemeById(themeColor).gradientFrom}, ${getThemeById(themeColor).gradientTo})` }}
              />
              <div>
                <p className="text-[12px] font-semibold text-foreground">
                  {getThemeById(themeColor).name}
                  {themeColor === 'orange' && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md bg-primary/15 text-primary font-medium">Padrão</span>}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Cor aplicada em botões, ícones e destaques do painel
                </p>
              </div>
              {savedTheme && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 ml-auto shrink-0" strokeWidth={2} />
              )}
              {savingTheme && (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin ml-auto shrink-0" />
              )}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD 1 — Logo da Empresa
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Logo da Empresa
            </h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Exibida no canto superior da topbar, na tela de login e na página inicial.
              Substitui o ícone padrão e o favicon dinamicamente.
            </p>
          </div>

          <div className="p-5 space-y-4">
            {loading ? (
              <div className="flex justify-center py-6">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                <LogoUploader
                  currentUrl={logoDisplayUrl}
                  companyName={companyName || 'Empresa'}
                  onFileChange={(file) => {
                    setLogoFile(file)
                    setRemoveLogo(false)
                    if (!file) setLogoDisplayUrl(settings.logo_url || null)
                  }}
                  onRemove={() => {
                    setRemoveLogo(true)
                    setLogoFile(null)
                    setLogoDisplayUrl(null)
                  }}
                />

                {/* Prévia de onde a logo aparece */}
                {(logoDisplayUrl || logoFile) && (
                  <div className="rounded-xl border border-white/8 bg-white/3 p-3 space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                      Prévia — Topbar Admin
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg overflow-hidden border border-white/8 bg-white/5 flex items-center justify-center shrink-0">
                        <img
                          src={logoFile ? URL.createObjectURL(logoFile) : (logoDisplayUrl ?? '')}
                          alt="preview"
                          className="w-full h-full object-contain p-0.5"
                        />
                      </div>
                      <span className="font-bold text-foreground text-[14px]">
                        {companyName || 'Nome da Empresa'}
                      </span>
                    </div>
                  </div>
                )}

                {logoError && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                    <p className="text-[12px] text-destructive">{logoError}</p>
                  </div>
                )}

                <Button
                  type="button"
                  onClick={handleSaveLogo}
                  disabled={savingLogo || !logoHasChanges}
                  className="w-full sm:w-auto"
                >
                  {savingLogo ? 'Salvando…' : savedLogo ? (
                    <><CheckCircle2 className="w-4 h-4" strokeWidth={2} />Salvo!</>
                  ) : (
                    <><Save className="w-4 h-4" strokeWidth={1.75} />Salvar logo</>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD — Regras de Venda & Cotas (50% / 100%)
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Percent className="w-4 h-4 text-amber-400" />
              Regras de Venda & Cotas (50% / 100%)
            </h2>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Defina se a sua plataforma permite a venda de cotas fracionadas de 50%.
            </p>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/6">
              <div>
                <span className="text-[13px] font-bold text-foreground block">
                  Permitir Venda 50%
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  {allow50Quota
                    ? 'Selecionado: Permite aos clientes e operadores escolherem entre 50% ou 100% da cota.'
                    : 'Desmarcado: Vendas restritas exclusivamente a 100% da cota.'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleToggleQuota50(!allow50Quota)}
                disabled={savingQuota}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  allow50Quota ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    allow50Quota ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {quotaError && (
              <p className="text-[12px] font-medium text-destructive">{quotaError}</p>
            )}

            {savedQuota && (
              <p className="text-[12px] font-medium text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Configuração salva com sucesso!
              </p>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD 2 — Nome da Empresa
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Nome da Empresa
            </h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Aparece na topbar, na tela de login, na página inicial e no título do navegador.
            </p>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex justify-center py-6">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <form onSubmit={handleSaveCompany} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="company-name">Nome da empresa</Label>
                  <Input
                    id="company-name"
                    placeholder="Ex: Rifas do João"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    maxLength={60}
                    required
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {companyName.length}/60 caracteres
                  </p>
                </div>

                {/* Preview do título */}
                {companyName.trim() && (
                  <div className="rounded-xl bg-white/3 border border-white/8 px-3 py-2.5 flex items-center gap-2">
                    <span className="text-[11px] uppercase tracking-[0.04em] text-muted-foreground font-medium shrink-0">
                      Título:
                    </span>
                    <span className="text-[12px] text-foreground truncate">
                      {companyName.trim()} — Rifas Online
                    </span>
                  </div>
                )}

                {companyError && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                    <p className="text-[12px] text-destructive">{companyError}</p>
                  </div>
                )}

                <Button type="submit" disabled={savingCompany} className="w-full sm:w-auto">
                  {savingCompany ? 'Salvando…' : savedCompany ? (
                    <><CheckCircle2 className="w-4 h-4" strokeWidth={2} />Salvo!</>
                  ) : (
                    <><Save className="w-4 h-4" strokeWidth={1.75} />Salvar nome</>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD 3 — Pagamento e Contato
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground">Pagamento e Contato</h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Dados exibidos para o cliente após a reserva dos números.
            </p>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <form onSubmit={handleSavePayment} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="pix-key" className="flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} />
                    Chave PIX
                  </Label>
                  <Input
                    id="pix-key"
                    placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-[#3DD16A]" strokeWidth={1.75} />
                    Número do WhatsApp
                  </Label>
                  <Input
                    id="whatsapp"
                    placeholder="Ex: 11999999999"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    type="tel"
                    required
                  />
                  {whatsapp && (
                    <p className="text-[11px] text-muted-foreground">
                      Link:{' '}
                      <code className="bg-white/6 px-1.5 py-0.5 rounded text-foreground/80">
                        https://wa.me/{whatsapp.replace(/\D/g, '')}
                      </code>
                    </p>
                  )}
                </div>

                {error     && <p className="text-[12px] text-destructive">{error}</p>}
                {formError && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                    <p className="text-[12px] text-destructive">{formError}</p>
                  </div>
                )}

                <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                  {saving ? 'Salvando…' : saved ? (
                    <><CheckCircle2 className="w-4 h-4" strokeWidth={2} />Salvo!</>
                  ) : (
                    <><Save className="w-4 h-4" strokeWidth={1.75} />Salvar</>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD 4 — Mensagem de Premiação
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#F5B92F]" strokeWidth={1.75} />
              Mensagem de Premiação
            </h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Mensagem enviada ao ganhador via WhatsApp. Use{' '}
              <code className="bg-white/8 px-1.5 py-0.5 rounded text-primary/80 text-[11px]">
                {'{raffle_name}'}
              </code>{' '}
              e{' '}
              <code className="bg-white/8 px-1.5 py-0.5 rounded text-primary/80 text-[11px]">
                {'{customer_name}'}
              </code>{' '}
              para inserir dados automaticamente.
            </p>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex justify-center py-4">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <form onSubmit={handleSaveMessage} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="winner-msg">Texto da mensagem</Label>
                  <textarea
                    id="winner-msg"
                    rows={4}
                    value={winnerMessage}
                    onChange={(e) => setWinnerMessage(e.target.value)}
                    placeholder="Parabéns! Você foi o vencedor da ação {raffle_name}!"
                    className="flex w-full rounded-[10px] border border-white/8 bg-[#1E1E20] px-3 py-2.5 text-[13px] text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:border-primary/50 resize-none transition-colors"
                    required
                  />
                </div>

                {winnerMessage && (
                  <div className="rounded-xl bg-[#3DD16A]/8 border border-[#3DD16A]/20 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#3DD16A] mb-1.5">
                      Preview
                    </p>
                    <p className="text-[12px] text-foreground/80">
                      {winnerMessage
                        .replace('{raffle_name}', 'Rifa do iPhone 15')
                        .replace('{customer_name}', 'João Silva')}
                    </p>
                  </div>
                )}

                <Button type="submit" disabled={savingMsg} className="w-full sm:w-auto">
                  {savingMsg ? 'Salvando…' : savedMsg ? (
                    <><CheckCircle2 className="w-4 h-4" strokeWidth={2} />Salvo!</>
                  ) : (
                    <><Save className="w-4 h-4" strokeWidth={1.75} />Salvar mensagem</>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            CARD 5 — Acesso e Segurança
        ══════════════════════════════════════════════════ */}
        <div className="rounded-2xl border border-white/6 bg-card shadow-card overflow-hidden">
          <div className="p-5 border-b border-white/6">
            <h2 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
              <LockKeyhole className="w-4 h-4 text-primary" strokeWidth={1.75} />
              Acesso e Segurança
            </h2>
            <p className="text-[12px] text-muted-foreground mt-1">
              Altere seu e-mail de acesso ou sua senha. (Caso altere o e-mail, será necessário confirmá-lo através dos links enviados para sua caixa de entrada).
            </p>
          </div>
          <div className="p-5">
            <form onSubmit={handleSaveSecurity} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sec-email">E-mail de acesso</Label>
                <Input
                  id="sec-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@exemplo.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sec-pass">Nova Senha (deixe em branco para não alterar)</Label>
                <Input
                  id="sec-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              {password && (
                <div className="space-y-2">
                  <Label htmlFor="sec-confirm">Confirme a Nova Senha</Label>
                  <Input
                    id="sec-confirm"
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Repita a senha"
                  />
                </div>
              )}

              {secError && (
                <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                  <p className="text-[12px] text-destructive">{secError}</p>
                </div>
              )}

              {secSuccess && (
                <div className="rounded-xl bg-[#3DD16A]/10 border border-[#3DD16A]/20 px-3 py-2.5">
                  <p className="text-[12px] text-[#3DD16A]">{secSuccess}</p>
                </div>
              )}

              <Button type="submit" disabled={savingSec} className="w-full sm:w-auto">
                {savingSec ? 'Salvando…' : savedSec ? (
                  <><CheckCircle2 className="w-4 h-4" strokeWidth={2} />Salvo!</>
                ) : (
                  <><Save className="w-4 h-4" strokeWidth={1.75} />Salvar segurança</>
                )}
              </Button>
            </form>
          </div>
        </div>

      </div>
    </AdminLayout>
  )
}

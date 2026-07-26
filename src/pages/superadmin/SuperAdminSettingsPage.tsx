import { useState, useEffect, useRef } from 'react'
import { SuperAdminLayout } from '@/components/superadmin/SuperAdminLayout'
import { globalSettingsService } from '@/services/globalSettingsService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Phone, Check, Save, MessageSquare, ShieldCheck,
  Building, ImageIcon, Upload, Trash2, Globe
} from 'lucide-react'

export function SuperAdminSettingsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [currentLogoUrl, setCurrentLogoUrl] = useState('')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  const [loading, setLoading]           = useState(true)
  const [savingPhone, setSavingPhone]   = useState(false)
  const [savingBrand, setSavingBrand]   = useState(false)
  const [savingLogo, setSavingLogo]     = useState(false)
  const [phoneSuccess, setPhoneSuccess] = useState(false)
  const [brandSuccess, setBrandSuccess] = useState(false)
  const [logoSuccess, setLogoSuccess]   = useState(false)
  const [error, setError]               = useState('')

  // Carrega as configurações globais ao montar
  useEffect(() => {
    globalSettingsService.getAll().then((gs) => {
      setWhatsappNumber(gs.whatsapp_number)
      setCompanyName(gs.saas_company_name)
      setCurrentLogoUrl(gs.saas_logo_url)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.png') && file.type !== 'image/png') {
      setError('Apenas arquivos PNG são aceitos para a logo.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('O arquivo deve ter no máximo 2 MB.')
      return
    }
    setError('')
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  const handleSaveLogo = async () => {
    if (!logoFile) return
    setSavingLogo(true)
    setError('')
    try {
      const url = await globalSettingsService.uploadLogo(logoFile)
      setCurrentLogoUrl(url)
      setLogoFile(null)
      setLogoPreview(null)
      // Atualiza o favicon dinamicamente
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ||
        document.createElement('link')
      link.rel = 'icon'
      link.href = url
      document.head.appendChild(link)
      setLogoSuccess(true)
      setTimeout(() => setLogoSuccess(false), 3000)
    } catch (err: any) {
      setError(err?.message || 'Erro ao enviar a logo.')
    } finally {
      setSavingLogo(false)
    }
  }

  const handleRemoveLogo = async () => {
    setSavingLogo(true)
    try {
      await globalSettingsService.removeLogo()
      setCurrentLogoUrl('')
      setLogoFile(null)
      setLogoPreview(null)
    } catch (err: any) {
      setError(err?.message || 'Erro ao remover a logo.')
    } finally {
      setSavingLogo(false)
    }
  }

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPhone(true)
    setPhoneSuccess(false)
    setError('')
    try {
      const cleanPhone = whatsappNumber.replace(/\D/g, '')
      if (cleanPhone.length < 10) {
        setError('Informe um número válido com DDD e código do país.')
        return
      }
      await globalSettingsService.updateAll({ whatsapp_number: cleanPhone })
      setWhatsappNumber(cleanPhone)
      setPhoneSuccess(true)
      setTimeout(() => setPhoneSuccess(false), 3000)
    } catch (err: any) {
      setError(err?.message || 'Erro ao salvar o telefone de contato.')
    } finally {
      setSavingPhone(false)
    }
  }

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingBrand(true)
    setBrandSuccess(false)
    setError('')
    try {
      if (!companyName.trim()) { setError('Informe o nome da plataforma.'); return }
      await globalSettingsService.updateAll({ saas_company_name: companyName.trim() })
      setBrandSuccess(true)
      setTimeout(() => setBrandSuccess(false), 3000)
    } catch (err: any) {
      setError(err?.message || 'Erro ao salvar informações da marca.')
    } finally {
      setSavingBrand(false)
    }
  }

  const displayLogo = logoPreview || (currentLogoUrl || null)

  return (
    <SuperAdminLayout activeTab="settings" setActiveTab={() => {}}>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            Configurações Globais do SaaS
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Dados institucionais, logo e canais exibidos na Home Page principal.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* ══════════════════════════════════════
                CARD 1 — LOGO MARCA / FAVICON GLOBAL
            ══════════════════════════════════════ */}
            <div className="rounded-2xl bg-[#0F1520] border border-emerald-500/25 shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-white/8 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/25">
                  <ImageIcon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Logo Marca do Sistema</h2>
                  <p className="text-[11px] text-slate-400">
                    Usada como FavIcon em todo o sistema e na Home Page. Somente PNG, máx 2 MB.
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  <Globe className="w-3 h-3" />
                  Favicon
                </span>
              </div>

              <div className="p-6 space-y-5">
                {/* Preview */}
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-white/15 bg-white/3 flex items-center justify-center overflow-hidden shrink-0">
                    {displayLogo ? (
                      <img src={displayLogo} alt="Logo Preview" className="w-full h-full object-contain p-2" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-slate-600" />
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    {/* Simulação do favicon */}
                    {displayLogo && (
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#1A2235] border border-white/8">
                        <img src={displayLogo} alt="favicon" className="w-4 h-4 object-contain" />
                        <span className="text-xs text-slate-300 font-medium">TG Rifas System — Painel</span>
                        <span className="ml-auto text-[10px] text-emerald-400 font-bold">Preview Favicon</span>
                      </div>
                    )}
                    <p className="text-[11px] text-slate-500">
                      {currentLogoUrl ? '✅ Logo ativa no sistema' : '⚠️ Nenhuma logo cadastrada'}
                    </p>
                  </div>
                </div>

                {/* Input e botões */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,image/png"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/8 text-white text-xs font-semibold transition-all"
                  >
                    <Upload className="w-4 h-4 text-emerald-400" />
                    {logoFile ? logoFile.name : 'Selecionar PNG…'}
                  </button>

                  <Button
                    type="button"
                    onClick={handleSaveLogo}
                    disabled={savingLogo || !logoFile}
                    className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold text-xs px-5 h-10 shadow-md shadow-emerald-500/20 flex items-center gap-2"
                  >
                    {savingLogo ? (
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    ) : logoSuccess ? (
                      <><Check className="w-4 h-4" /> Salvo!</>
                    ) : (
                      <><Save className="w-4 h-4" /> Salvar Logo</>
                    )}
                  </Button>

                  {currentLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      disabled={savingLogo}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/25 bg-red-500/8 hover:bg-red-500/15 text-red-400 text-xs font-semibold transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remover
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ══════════════════════════════════════
                CARD 2 — TELEFONE DE CONTATO
            ══════════════════════════════════════ */}
            <div className="rounded-2xl bg-[#0F1520] border border-white/10 shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-white/8 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/25">
                  <Phone className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Telefone de Contato</h2>
                  <p className="text-[11px] text-slate-400">
                    Botão "Entre em Contato" via WhatsApp na Home Page.
                  </p>
                </div>
                <span className="ml-auto px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                  CTA Principal
                </span>
              </div>

              <form onSubmit={handleSavePhone} className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="text-xs text-slate-300 font-semibold">
                    Número do WhatsApp (com DDD e Código do País)
                  </Label>
                  <div className="relative">
                    <Input
                      id="whatsapp"
                      type="text"
                      placeholder="Ex: 5511999999999"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="bg-[#070A0F] border-white/10 text-white pl-10 h-11 text-sm font-mono focus:border-emerald-500"
                      required
                    />
                    <MessageSquare className="w-4 h-4 text-emerald-400 absolute left-3 top-3.5" />
                  </div>
                  {whatsappNumber && (
                    <p className="text-[11px] text-slate-500">
                      Link: <code className="text-emerald-400 font-mono">https://wa.me/{whatsappNumber.replace(/\D/g, '')}</code>
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-3">
                  {phoneSuccess && <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1"><Check className="w-4 h-4" /> Salvo!</span>}
                  <Button type="submit" disabled={savingPhone} className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-semibold px-5 h-10">
                    <Save className="w-4 h-4 mr-2" />
                    {savingPhone ? 'Salvando...' : 'Salvar Telefone'}
                  </Button>
                </div>
              </form>
            </div>

            {/* ══════════════════════════════════════
                CARD 3 — NOME DA MARCA SAAS
            ══════════════════════════════════════ */}
            <div className="rounded-2xl bg-[#0F1520] border border-white/10 shadow-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-white/8 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center border border-primary/25">
                  <Building className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Marca & Identidade SaaS</h2>
                  <p className="text-[11px] text-slate-400">Nome exibido na Home Page e no login do SuperAdmin.</p>
                </div>
              </div>

              <form onSubmit={handleSaveBrand} className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName" className="text-xs text-slate-300 font-semibold">
                    Nome da Plataforma SaaS
                  </Label>
                  <Input
                    id="companyName"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="bg-[#070A0F] border-white/10 text-white h-11 text-sm focus:border-primary"
                    placeholder="Ex: TG Rifas System"
                    required
                  />
                </div>
                <div className="flex justify-end gap-3">
                  {brandSuccess && <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1"><Check className="w-4 h-4" /> Salvo!</span>}
                  <Button type="submit" disabled={savingBrand} variant="outline" className="border-white/15 text-white hover:bg-white/5 text-xs font-semibold px-5 h-10">
                    <Save className="w-4 h-4 mr-2" />
                    {savingBrand ? 'Salvando...' : 'Salvar Marca'}
                  </Button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </SuperAdminLayout>
  )
}

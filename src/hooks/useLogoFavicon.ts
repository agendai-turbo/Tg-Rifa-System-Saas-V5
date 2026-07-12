/**
 * useLogoFavicon
 * Atualiza dinamicamente o <link rel="icon"> e o <title> do documento
 * sempre que a logo ou o nome da empresa mudarem nas settings.
 *
 * Como funciona:
 *  1. Se logo_url existir → usa a logo como favicon (PNG)
 *  2. Se não existir      → mantém o favicon padrão (favicon.png)
 *  3. Sempre atualiza o <title> com o company_name
 */

import { useEffect } from 'react'

interface UseLogoFaviconOptions {
  logoUrl:     string
  companyName: string
}

export function useLogoFavicon({ logoUrl, companyName }: UseLogoFaviconOptions) {
  // ── Favicon dinâmico ──────────────────────────────────────
  useEffect(() => {
    const target = logoUrl || '/favicon.png'

    // Remove todos os favicons existentes antes de inserir o novo
    document
      .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach((el) => el.remove())

    const link = document.createElement('link')
    link.rel   = 'icon'
    link.type  = 'image/png'
    link.href  = target
    document.head.appendChild(link)

    // Apple touch icon também (iOS home screen)
    document
      .querySelectorAll('link[rel="apple-touch-icon"]')
      .forEach((el) => {
        ;(el as HTMLLinkElement).href = logoUrl || '/icons/icon-152x152.png'
      })
  }, [logoUrl])

  // ── Title dinâmico ────────────────────────────────────────
  useEffect(() => {
    const name = companyName.trim() || 'Rifa Online'
    document.title = `${name} — Rifas Online`
  }, [companyName])
}

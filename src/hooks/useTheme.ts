import { useEffect } from 'react'
import { useSettingsContext } from '@/context/SettingsContext'

// ── Definição dos 7 temas disponíveis ──────────────────────────
export interface ThemeDefinition {
  id: string
  name: string
  /** HSL sem parênteses, ex: "19 91% 53%" */
  primary: string
  /** ring = mesma cor para focus-ring */
  ring: string
  /** Cor de início do gradiente accent (hex) */
  gradientFrom: string
  /** Cor de fim do gradiente accent (hex) */
  gradientTo: string
  /** Cor do glow do botão (rgba) */
  shadowColor: string
  /** Cor de prévia para o seletor */
  preview: string
}

export const THEMES: ThemeDefinition[] = [
  {
    id:           'orange',
    name:         'Laranja',
    primary:      '19 91% 53%',
    ring:         '19 91% 53%',
    gradientFrom: '#FF6A2C',
    gradientTo:   '#E8431A',
    shadowColor:  'rgba(245, 88, 28, 0.45)',
    preview:      '#F5581C',
  },
  {
    id:           'violet',
    name:         'Violeta',
    primary:      '262 83% 58%',
    ring:         '262 83% 58%',
    gradientFrom: '#7C3AED',
    gradientTo:   '#5B21B6',
    shadowColor:  'rgba(124, 58, 237, 0.45)',
    preview:      '#7C3AED',
  },
  {
    id:           'blue',
    name:         'Azul',
    primary:      '217 91% 60%',
    ring:         '217 91% 60%',
    gradientFrom: '#3B82F6',
    gradientTo:   '#2563EB',
    shadowColor:  'rgba(59, 130, 246, 0.45)',
    preview:      '#3B82F6',
  },
  {
    id:           'emerald',
    name:         'Esmeralda',
    primary:      '152 76% 40%',
    ring:         '152 76% 40%',
    gradientFrom: '#10B981',
    gradientTo:   '#059669',
    shadowColor:  'rgba(16, 185, 129, 0.45)',
    preview:      '#10B981',
  },
  {
    id:           'rose',
    name:         'Rosa',
    primary:      '346 87% 57%',
    ring:         '346 87% 57%',
    gradientFrom: '#F43F5E',
    gradientTo:   '#E11D48',
    shadowColor:  'rgba(244, 63, 94, 0.45)',
    preview:      '#F43F5E',
  },
  {
    id:           'amber',
    name:         'Âmbar',
    primary:      '38 92% 50%',
    ring:         '38 92% 50%',
    gradientFrom: '#F59E0B',
    gradientTo:   '#D97706',
    shadowColor:  'rgba(245, 158, 11, 0.45)',
    preview:      '#F59E0B',
  },
  {
    id:           'cyan',
    name:         'Ciano',
    primary:      '199 89% 48%',
    ring:         '199 89% 48%',
    gradientFrom: '#06B6D4',
    gradientTo:   '#0891B2',
    shadowColor:  'rgba(6, 182, 212, 0.45)',
    preview:      '#06B6D4',
  },
]

/** Aplica as CSS variables de um tema no :root do documento */
export function applyTheme(theme: ThemeDefinition) {
  const root = document.documentElement
  root.style.setProperty('--primary',            theme.primary)
  root.style.setProperty('--primary-foreground', '0 0% 100%')
  root.style.setProperty('--ring',               theme.ring)
  root.style.setProperty('--theme-grad-from',    theme.gradientFrom)
  root.style.setProperty('--theme-grad-to',      theme.gradientTo)
  root.style.setProperty('--theme-shadow',       theme.shadowColor)
  root.setAttribute('data-theme', theme.id)

  // ── Mantém meta theme-color escuro (#0B0B0C) para combinar com a topbar ──
  const head = document.head
  const existing = document.querySelector('meta[name="theme-color"]')
  if (existing) existing.remove()
  const newMeta = document.createElement('meta')
  newMeta.name    = 'theme-color'
  newMeta.content = '#0B0B0C'
  head.appendChild(newMeta)

  const metaTile = document.querySelector('meta[name="msapplication-TileColor"]')
  if (metaTile) metaTile.setAttribute('content', '#0B0B0C')
  const metaNav = document.querySelector('meta[name="msapplication-navbutton-color"]')
  if (metaNav) metaNav.setAttribute('content', '#0B0B0C')
}

/** Retorna o ThemeDefinition de um id, com fallback para orange */
export function getThemeById(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

/**
 * Inicializa o tema de forma SÍNCRONA lendo o localStorage.
 * O settingsService já persiste as settings localmente a cada fetch,
 * então podemos recuperar o theme_color sem esperar o Supabase.
 * Chamado em main.tsx ANTES do React renderizar — elimina o "flash laranja".
 */
export function initThemeFromStorage() {
  try {
    // O settingsService salva settings com a chave "saas_settings_{tenantId}"
    // Varremos todos os itens em busca de um theme_color diferente do padrão
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('saas_settings_')) {
        const raw = localStorage.getItem(key)
        if (raw) {
          const parsed = JSON.parse(raw) as { theme_color?: string }
          const themeId = parsed?.theme_color
          if (themeId) {
            applyTheme(getThemeById(themeId))
            return
          }
        }
      }
    }
  } catch {
    // Sem localStorage (private mode) — mantém o laranja padrão do CSS
  }
}

/**
 * Hook que lê o tema das settings do contexto e aplica
 * automaticamente as CSS variables ao montar/atualizar.
 */
export function useTheme() {
  const { settings } = useSettingsContext()
  const themeId      = settings.theme_color || 'orange'
  const currentTheme = getThemeById(themeId)

  useEffect(() => {
    applyTheme(currentTheme)
  }, [themeId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { currentTheme, availableThemes: THEMES }
}

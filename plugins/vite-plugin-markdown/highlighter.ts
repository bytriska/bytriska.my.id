import type {
  BuiltinLanguage,
  BuiltinTheme,
  BundledLanguage,
  Highlighter,
  LanguageInput,
  ShikiTransformer,
  ThemeRegistrationAny,
} from 'shiki'
import type { Awaitable } from './utils/types.ts'
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
} from '@shikijs/transformers'
import { createHighlighter } from 'shiki'
import { parseFenceInfo } from './utils/parse.ts'

type Theme = ThemeRegistrationAny | BuiltinTheme

interface DualTheme extends Record<string, Theme> {
  light: Theme
  dark: Theme
}

export type ThemeOptions = Theme | DualTheme

export type HighlighterHook = (highlighter: Highlighter) => Awaitable<void>

export interface HighlighterOptions {
  /**
   * Configure shiki theme.
   *
   * @example { theme: 'github-dark' }
   * @example { theme: { light: 'github-light', dark: 'github-dark' } }
   */
  theme: ThemeOptions
  /**
   * Custom language or built-in languages to preload.
   */
  languages: (LanguageInput | BuiltinLanguage)[]
  /**
   * Used when a code block's language is missing or not loaded.
   * Add it to `languages` so it is available.
   * @default 'txt'
   */
  fallbackLang?: string
  /**
   * Add custom shiki transformers
   */
  shikiTransformers?: ShikiTransformer[]
  /**
   * Configure shiki instance.
   */
  shikiSetup?: HighlighterHook
}

export interface MarkdownHighlighter {
  loadLanguages: (langs: string[]) => Promise<void>
  highlight: (code: string, lang: string, meta: string) => string
  dispose: () => void
}

function isDualTheme(theme: ThemeOptions): theme is DualTheme {
  return typeof theme === 'object' && 'light' in theme && 'dark' in theme
}

export async function createMarkdownHighlighter(
  options: HighlighterOptions
): Promise<MarkdownHighlighter> {
  const { theme, fallbackLang = 'txt' } = options

  const highlighter = await createHighlighter({
    themes: isDualTheme(theme) ? [theme.light, theme.dark] : [theme],
    langs: options.languages,
  })

  await options.shikiSetup?.(highlighter)

  const transformers: ShikiTransformer[] = [
    transformerDisableVueInterpolation(),
    transformerNotationHighlight(),
    transformerNotationDiff(),
    transformerNotationFocus(),
    transformerNotationErrorLevel(),
    transformerMetaHighlight(),
    transformerLineNumbers(),
    ...(options.shikiTransformers ?? []),
  ]

  const themeConfig = isDualTheme(theme)
    ? { themes: theme, defaultColor: false as const }
    : { theme }

  const isLoaded = (lang: string) => highlighter.getLoadedLanguages().includes(lang)

  const isBundled = (lang: string): lang is BundledLanguage =>
    lang in highlighter.getBundledLanguages()

  function resolveLang(lang: string) {
    if (isLoaded(lang)) return lang
    return isLoaded(fallbackLang) ? fallbackLang : 'txt'
  }

  return {
    async loadLanguages(langs) {
      const missing = langs.filter(isBundled).filter(lang => !isLoaded(lang))
      await highlighter.loadLanguage(...missing)
    },
    highlight(code, lang, meta) {
      return highlighter.codeToHtml(code, {
        ...themeConfig,
        lang: resolveLang(lang),
        meta: { __raw: meta },
        transformers,
      })
    },
    dispose() {
      highlighter.dispose()
    },
  }
}

function transformerDisableVueInterpolation(): ShikiTransformer {
  return {
    name: 'local:transformer-disable-vue-interpolation',
    pre(node) {
      node.properties['v-pre'] = ''
    },
  }
}

function transformerLineNumbers(): ShikiTransformer {
  return {
    name: 'local:transformer-line-numbers',
    pre(node) {
      const { lineNumbers } = parseFenceInfo(this.options.meta?.__raw ?? '')
      if (lineNumbers !== true && typeof lineNumbers !== 'number') return

      this.addClassToHast(node, 'line-numbers')
      if (typeof lineNumbers !== 'number') return

      const style = String(node.properties.style ?? '')
        .trim()
        .replace(/;$/, '')

      node.properties.style = [style, `--line-numbers-start: ${lineNumbers}`]
        .filter(Boolean)
        .join('; ')
        .concat(';')
    },
  }
}

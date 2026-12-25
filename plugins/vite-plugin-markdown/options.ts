import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { PageRegistry } from '../page-registry/registry.ts'
import type { MarkdownOptions, RenderResult } from './markdown.ts'

export type CollectionFilter = (entry: MarkdownEntry) => boolean

export interface MarkdownPluginOptions {
  /**
   * Shared page registry, fed by Vue Router
   */
  pages?: PageRegistry

  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string

  /**
   * Configure markdown renderer
   */
  markdown?: Partial<MarkdownOptions>
}

export type ResolvedOptions = Required<Omit<MarkdownPluginOptions, 'markdown' | 'pages'>> & {
  markdown: MarkdownOptions
  pages?: MarkdownPluginOptions['pages']
}

export function resolveOptions(options: MarkdownPluginOptions): ResolvedOptions {
  const { markdown = {} } = options

  return {
    ...options,
    applyTemplate: options.applyTemplate ?? (({ html }) => `<div>${html}</div>`),
    markdown: {
      ...markdown,
      theme: markdown.theme ?? { light: 'github-light', dark: 'github-dark' },
      languages: markdown.languages ?? [],
    },
  }
}

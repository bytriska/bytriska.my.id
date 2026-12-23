import type { CollectionOptions } from './collection.ts'
import type { MarkdownOptions, RenderResult } from './markdown.ts'
import path from 'node:path'

export interface MarkdownPluginOptions {
  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string

  /**
   * Folder to scan for files and generate content metadata.
   * @default 'src/pages'
   */
  contentDir?: string

  /**
   * Generate markdown virtual collection
   */
  collections?: Record<string, CollectionOptions>

  /**
   * Configure markdown renderer
   */
  markdown?: Partial<MarkdownOptions>
}

export type ResolvedOptions = Required<Omit<MarkdownPluginOptions, 'markdown'>> & {
  markdown: MarkdownOptions
}

export function resolveOptions(options: MarkdownPluginOptions): ResolvedOptions {
  const { markdown = {} } = options

  return {
    applyTemplate: options.applyTemplate ?? (({ html }) => `<div>${html}</div>`),
    collections: options.collections ?? {},
    contentDir: path.resolve(options.contentDir ?? 'src/pages'),
    markdown: {
      ...markdown,
      theme: markdown.theme ?? { light: 'github-light', dark: 'github-dark' },
      languages: markdown.languages ?? [],
    },
  }
}

import type { MarkdownOptions, RenderResult } from './markdown.ts'
import type { Awaitable } from './utils.ts'

export interface MarkdownVueOptions {
  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string

  /**
   * Transform markdown frontmatter before it is emitted
   */
  transformFrontmatter?: (
    frontmatter: RenderResult['frontmatter'],
    file: string
  ) => Awaitable<RenderResult['frontmatter'] | void>

  /**
   * Configure markdown renderer
   */
  markdown?: Partial<MarkdownOptions>
}

export type ResolvedOptions = Required<
  Omit<MarkdownVueOptions, 'transformFrontmatter' | 'markdown'>
> & {
  transformFrontmatter?: MarkdownVueOptions['transformFrontmatter']
  markdown: MarkdownOptions
}

export function resolveOptions(options: MarkdownVueOptions): ResolvedOptions {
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

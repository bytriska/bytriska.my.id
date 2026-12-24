import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { MarkdownOptions, RenderResult } from './markdown.ts'
import type { PageMap } from './pages.ts'
import type { Awaitable } from './utils/types.ts'

export type CollectionFilter = (entry: MarkdownEntry) => boolean

export interface MarkdownPluginOptions {
  /**
   * Markdown pages collected from vue router
   */
  pages: PageMap

  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string

  /**
   * Custom collections, filtered from the built-in `all` collection.
   * @example { post: entry => entry.path.startsWith('/posts/') }
   */
  collections?: Record<string, CollectionFilter>

  /** Transform collection */
  transformCollection?: (
    name: string,
    entries: MarkdownEntry[]
  ) => Awaitable<MarkdownEntry[] | void>

  /**
   * Configure markdown renderer
   */
  markdown?: Partial<MarkdownOptions>
}

export type ResolvedOptions = Required<
  Omit<MarkdownPluginOptions, 'markdown' | 'transformCollection'>
> & {
  markdown: MarkdownOptions
  transformCollection?: MarkdownPluginOptions['transformCollection']
}

export function resolveOptions(options: MarkdownPluginOptions): ResolvedOptions {
  const { markdown = {}, collections = {} } = options

  if ('all' in collections) {
    throw new Error(
      '[vite-plugin-markdown] cannot use "all" collection name, "all" collection is already used as built-in collection name'
    )
  }

  return {
    ...options,
    applyTemplate: options.applyTemplate ?? (({ html }) => `<div>${html}</div>`),
    pages: options.pages,
    collections: { ...options.collections, all: () => true },
    markdown: {
      ...markdown,
      theme: markdown.theme ?? { light: 'github-light', dark: 'github-dark' },
      languages: markdown.languages ?? [],
    },
  }
}

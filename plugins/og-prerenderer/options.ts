import type { PageContext } from '../page-context/context.ts'
import type { PageRecord } from '../page-context/types.ts'
import { defaultTemplate } from './template.ts'

export interface OgFallbackOptions {
  title: string
  description: string
}

export interface OgSizeOptions {
  width: number
  height: number
}

export interface OgPrerendererOptions {
  /**
   * Shared page context, fed by Vue Router
   */
  pages: PageContext

  /**
   * Used for the page that doesn't define meta title and description
   */
  fallback: OgFallbackOptions

  /**
   * Custom size of og image
   *
   * @default
   * { width: '1200', height: '630' }
   */
  size?: OgSizeOptions

  /**
   * Directory for cached images, use it for this plugin only
   *
   * @default 'node_modules/.cache/og-prerenderer'
   */
  cacheDir?: string

  /**
   * Template html to generate og image
   */
  template?: (props: PageRecord) => string
}

export type ResolvedOptions = Required<OgPrerendererOptions>
export function resolveOptions(options: OgPrerendererOptions): ResolvedOptions {
  return {
    ...options,
    size: options.size ?? { width: 1200, height: 630 },
    cacheDir: options.cacheDir ?? 'node_modules/.cache/og-prerenderer',
    template: options.template ?? defaultTemplate,
  }
}

import type { Plugin } from 'vite'
import type { PageContext } from '../page-context/context.ts'
import type { PageRecord } from '../page-context/types.ts'
import type { StandardSchemaV1 } from './standard-schema.ts'
import * as v from 'valibot'
import { ogImagePath } from '../og-prerenderer/index.ts'

const MARKDOWN_RE = /\.md$/
const PREFIX = 'virtual:page-collections/'
const RESOLVED_PREFIX = `\0${PREFIX}`

const commonPageMeta = v.looseObject({
  title: v.string(),
  description: v.string(),
  layout: v.string(),
})

async function validate(schema: StandardSchemaV1, input: unknown, file: string) {
  const result = await schema['~standard'].validate(input)
  if (result.issues) {
    const issues = result.issues.map(issue => issue.message).join(', ')
    throw new Error(`[vite-plugin-virtual-page-collections] ${file}: ${issues}`)
  }
  return result.value
}

export interface SeoMeta {
  url: string
  type: 'website' | 'article'
  ogImage?: string
}

export type PageMetaBase = v.InferOutput<typeof commonPageMeta>
export interface PageEntry {
  path: string
  layout: PageMetaBase['layout']
  meta: PageMetaBase & SeoMeta
}

export interface CollectionOptions {
  filter?: (entry: PageEntry) => boolean
  schema?: StandardSchemaV1<unknown, Record<string, unknown>>
}

export interface PageCollectionsOptions {
  /**
   * Shared page context, fed by Vue Router
   */
  pages: PageContext

  /**
   * Public origin, used for `meta.url` and `meta.ogImage`
   */
  siteUrl: string

  /**
   * Used as a fallback values for pages without a title or description
   */
  fallback: { title: string; description: string }

  /**
   * Custom collections, filtered from the built-in `all` collection.
   * @example { post: { filter: entry => entry.path.startsWith('/posts/') } }
   */
  collections?: Record<string, CollectionOptions>

  /**
   * Transform a collection before it is emitted
   */
  transformCollection?: (
    name: string,
    entries: PageEntry[]
  ) => PageEntry[] | void | Promise<PageEntry[] | void>
}

export function virtualPageCollections(options: PageCollectionsOptions): Plugin {
  let base = '/'

  if (options.collections && 'all' in options.collections) {
    throw new Error('[vite-plugin-virtual-page-collections] "all" is a built-in collection name')
  }

  const collections: Record<string, CollectionOptions> = {
    ...options.collections,
    all: {},
  }
  const moduleIds = Object.keys(collections).map(name => RESOLVED_PREFIX + name)

  function createSeoMeta(page: PageRecord, meta: PageMetaBase): SeoMeta {
    const url = new URL(base.replace(/\/$/, '') + page.path, options.siteUrl)
    const ogUrl = new URL(ogImagePath(page.path, base), options.siteUrl)
    return {
      url: url.href,
      type: meta.layout === 'post' ? 'article' : 'website',
      ogImage: page.meta.draft ? undefined : ogUrl.href,
    }
  }

  async function createEntry(page: PageRecord, { filter, schema }: CollectionOptions) {
    const input = MARKDOWN_RE.test(page.file)
      ? page.meta
      : { layout: 'home', ...options.fallback, ...page.meta }

    let meta = (await validate(commonPageMeta, input, page.file)) as PageMetaBase
    const toEntry = (): PageEntry => ({
      path: page.path,
      layout: meta.layout,
      meta: { ...meta, ...createSeoMeta(page, meta) },
    })

    if (filter && !filter(toEntry())) return
    if (schema) meta = (await validate(schema, meta, page.file)) as PageMetaBase

    return toEntry()
  }

  return {
    name: 'local:vite-plugin-virtual-page-collections',
    configResolved(config) {
      base = config.base
    },
    configureServer(server) {
      const unsubscribe = options.pages.onChange(() => {
        for (const environment of Object.values(server.environments)) {
          for (const id of moduleIds) {
            const mod = environment.moduleGraph.getModuleById(id)
            if (mod) void environment.reloadModule(mod)
          }
        }
      })

      server.httpServer?.once('close', unsubscribe)
    },
    resolveId: {
      filter: { id: new RegExp(`^${PREFIX}`) },
      handler: id => `\0${id}`,
    },
    load: {
      filter: { id: new RegExp(`^${RESOLVED_PREFIX}`) },
      async handler(id) {
        const name = id.slice(RESOLVED_PREFIX.length)
        if (!Object.hasOwn(collections, name)) {
          this.error(`[vite-plugin-virtual-page-collections] unknown collection "${name}"`)
        }

        const records = await options.pages.getPages()
        const results = await Promise.all(
          records
            .filter(page => !page.dynamic)
            .map(page => {
              this.addWatchFile(page.file)
              return createEntry(page, collections[name]!)
            })
        )

        const filtered = results.filter(entry => entry !== undefined)
        const transformed = (await options.transformCollection?.(name, filtered)) ?? filtered
        return `export default ${JSON.stringify(transformed)}`
      },
    },
    hotUpdate(update) {
      if (!options.pages.has(update.file)) return

      const affected = moduleIds
        .map(id => this.environment.moduleGraph.getModuleById(id))
        .filter(mod => mod !== undefined)

      if (affected.length) return [...update.modules, ...affected]
    },
  }
}

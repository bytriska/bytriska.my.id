import type { Plugin } from 'vite'
import type { PageContext } from '../page-context/context.ts'
import type { StandardSchemaV1 } from './standard-schema.ts'
import * as v from 'valibot'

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
    const issues = result.issues.map(issue => issue.message).join(',')
    throw new Error(`[vite-plugin-virtual-page-collections]] ${file}: ${issues}`)
  }
  return result.value
}

export type PageMetaBase = v.InferOutput<typeof commonPageMeta>
export interface PageEntry {
  path: string
  layout: PageMetaBase['layout']
  meta: PageMetaBase
}

export interface CollectionOptions {
  filter?: (entry: PageEntry) => boolean
  schema?: StandardSchemaV1<unknown, Record<string, unknown>>
}

export interface PageCollectionsOptions {
  /**
   *  Shared page context, fed by Vue Router
   */
  pages: PageContext

  /**
   * Custom collections, filtered from the built-in `all` collection.
   * @example { post: { filter: entry => entry.path.startsWith('/posts/') } }
   */
  collections?: Record<string, CollectionOptions>

  /**
   *  Transform a collection before it is emitted
   */
  transformCollection?: (
    name: string,
    entries: PageEntry[]
  ) => PageEntry[] | void | Promise<PageEntry[] | void>
}

export function virtualPageCollections(options: PageCollectionsOptions): Plugin {
  const { pages, transformCollection } = options

  if (options.collections && 'all' in options.collections) {
    throw new Error('[vite-plugin-virtual-page-collections] "all" is a built-in collection name')
  }

  const collections: Record<string, CollectionOptions> = {
    ...options.collections,
    all: {},
  }
  const moduleIds = Object.keys(collections).map(name => RESOLVED_PREFIX + name)

  return {
    name: 'local:vite-plugin-virtual-page-collections',
    configureServer(server) {
      const unsubscribe = pages.onChange(() => {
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

        const { filter = () => true, schema } = collections[name]
        const records = await pages.getPages()
        const results = await Promise.all(
          records
            .filter(page => MARKDOWN_RE.test(page.file))
            .map(async page => {
              this.addWatchFile(page.file)
              const meta = (await validate(commonPageMeta, page.meta, page.file)) as PageMetaBase
              const entry = { path: page.path, layout: meta.layout, meta } as PageEntry

              if (!filter(entry)) return
              if (!schema) return entry

              const validMeta = (await validate(schema, meta, page.file)) as PageMetaBase
              return { ...entry, layout: validMeta.layout, meta: validMeta }
            })
        )

        const filtered = results.filter(entry => entry !== undefined)
        const transformed = (await transformCollection?.(name, filtered)) ?? filtered
        return `export default ${JSON.stringify(transformed)}`
      },
    },
    hotUpdate(update) {
      if (!MARKDOWN_RE.test(update.file) || !pages.has(update.file)) return

      const affected = moduleIds
        .map(id => this.environment.moduleGraph.getModuleById(id))
        .filter(mod => mod !== undefined)

      if (affected.length) return [...update.modules, ...affected]
    },
  }
}

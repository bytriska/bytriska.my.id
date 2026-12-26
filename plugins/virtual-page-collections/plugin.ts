import type { Plugin } from 'vite'
import type { Layout } from '../../src/lib/contents/schema.ts'
import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { PageRegistry } from '../page-registry/registry.ts'
import type { PageRecord } from '../page-registry/types.ts'
import * as v from 'valibot'
import { schemas } from '../../src/lib/contents/schema.ts'

const MARKDOWN_RE = /\.md$/
const PREFIX = 'virtual:page-collections/'
const RESOLVED_PREFIX = `\0${PREFIX}`

export type CollectionFilter = (entry: MarkdownEntry) => boolean

export interface PageCollectionsOptions {
  /**
   *  Shared page registry, fed by Vue Router
   */
  pages: PageRegistry

  /**
   * Custom collections, filtered from the built-in `all` collection.
   * @example { post: entry => entry.path.startsWith('/posts/') }
   */
  collections?: Record<string, CollectionFilter>

  /**
   *  Transform a collection before it is emitted
   */
  transformCollection?: (
    name: string,
    entries: MarkdownEntry[]
  ) => MarkdownEntry[] | void | Promise<MarkdownEntry[] | void>
}

export function virtualPageCollections(options: PageCollectionsOptions): Plugin {
  const { pages, transformCollection } = options

  if (options.collections && 'all' in options.collections) {
    throw new Error('[vite-plugin-virtual-page-collections] "all" is a built-in collection name')
  }

  const collections: Record<string, CollectionFilter> = {
    ...options.collections,
    all: () => true,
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

        const records = await pages.getPages()
        const entries = records
          .filter(page => MARKDOWN_RE.test(page.file))
          .map(page => {
            this.addWatchFile(page.file)
            return createEntry(page)
          })

        const filtered = entries.filter(collections[name]!)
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

function createEntry({ file, path, meta, headings }: PageRecord): MarkdownEntry {
  const layout = meta.layout as Layout

  const schema = schemas[layout]
  if (!schema) {
    throw new Error(`[vite-plugin-virtual-page-collections] ${file}: unknown layout "${String(layout)}"`)
  }

  const parsed = v.safeParse(schema, meta)
  if (!parsed.success) {
    throw new Error(`[vite-plugin-virtual-page-collections]] ${file}: ${v.summarize(parsed.issues)}`)
  }

  return { path, layout, frontmatter: parsed.output, headers: headings } as MarkdownEntry
}

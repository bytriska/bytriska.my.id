import type { Plugin } from 'vite'
import type { Layout } from '../../src/lib/contents/schema.ts'
import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { RenderResult } from './markdown.ts'
import type { MarkdownPluginOptions } from './options.ts'
import fs from 'node:fs'
import * as v from 'valibot'
import { schemas } from '../../src/lib/contents/schema.ts'
import { createMarkdownCompiler } from './compiler.ts'
import { resolveOptions } from './options.ts'

const MARKDOWN_RE = /\.md$/
const COLLECTION_PREFIX = 'virtual:markdown-collection/'
const RESOLVED_COLLECTION_PREFIX = `\0${COLLECTION_PREFIX}`

export function markdown(options: MarkdownPluginOptions): Plugin[] {
  const resolved = resolveOptions(options)
  const compiler = createMarkdownCompiler(resolved)
  const collectionIds = Object.keys(resolved.collections).map(id => RESOLVED_COLLECTION_PREFIX + id)

  async function loadEntry(file: string, route: string) {
    let source: string
    try {
      source = await fs.promises.readFile(file, 'utf-8')
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return
      throw e
    }

    const process = compiler.compile(source, file)
    const meta = await process.meta
    return createEntry(file, route, meta)
  }

  async function loadEntries(watch: (file: string) => void) {
    const pages = await resolved.pages.getPages()
    const entries = await Promise.all(
      [...pages]
        .sort(([, a], [, b]) => a.localeCompare(b))
        .map(([file, route]) => {
          watch(file)
          return loadEntry(file, route)
        })
    )

    return entries.filter(e => e !== undefined)
  }

  const markdownPlugin: Plugin = {
    name: 'local:vite-plugin-markdown',
    enforce: 'pre',
    configResolved(config) {
      if (config.command === 'build') compiler.useSharedCache()
    },
    transform: {
      filter: { id: MARKDOWN_RE },
      handler(code, id) {
        const res = compiler.compile(code, id)
        return res.sfc
      },
    },
    configureServer(server) {
      server.httpServer?.once('close', compiler.dispose)
    },
    async closeBundle() {
      // in watch and dev mode the renderer must survive between rebuilds
      if (!this.meta.watchMode) await compiler.dispose()
    },
    closeWatcher() {
      return compiler.dispose()
    },
  }

  const collectionsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:collections',
    configResolved(config) {
      if (config.command === 'build') compiler.useSharedCache()
    },
    configureServer(server) {
      const unsubscribe = resolved.pages.onChange(() => {
        for (const environment of Object.values(server.environments)) {
          for (const id of collectionIds) {
            const mod = environment.moduleGraph.getModuleById(id)
            if (mod) void environment.reloadModule(mod)
          }
        }
      })

      server.httpServer?.once('close', unsubscribe)
    },
    resolveId: {
      filter: { id: new RegExp(`^${COLLECTION_PREFIX}`) },
      handler: id => `\0${id}`,
    },
    load: {
      filter: { id: new RegExp(`^${RESOLVED_COLLECTION_PREFIX}`) },
      async handler(id) {
        const name = id.slice(RESOLVED_COLLECTION_PREFIX.length)
        if (!Object.hasOwn(resolved.collections, name)) {
          throw this.error(
            `[vite-plugin-markdown:collections] failed to load collection ${name}, unknown collection name`
          )
        }

        const entries = await loadEntries(file => this.addWatchFile(file))
        const filtered = entries.filter(resolved.collections[name])
        const transformed = (await resolved.transformCollection?.(name, filtered)) ?? filtered
        return `export default ${JSON.stringify(transformed)}`
      },
    },
    async hotUpdate(update) {
      const pages = await resolved.pages.getPages()
      if (!pages.has(update.file)) return

      const affected = collectionIds
        .map(id => this.environment.moduleGraph.getModuleById(id))
        .filter(mod => mod !== undefined)

      if (affected.length) return [...update.modules, ...affected]
    },
  }

  return [markdownPlugin, collectionsPlugin]
}

function createEntry(file: string, route: string, meta: RenderResult): MarkdownEntry {
  const frontmatter = meta.frontmatter ?? {}
  const layout = frontmatter.layout as Layout

  const schema = schemas[layout]
  if (!schema) {
    throw new Error(`[markdown] ${file}: unknown layout "${String(layout)}"`)
  }

  const parsed = v.safeParse(schema, frontmatter)
  if (!parsed.success) {
    throw new Error(`[markdown] ${file}: ${v.summarize(parsed.issues)}`)
  }

  return {
    path: route,
    layout,
    frontmatter: parsed.output,
    headers: meta.headers,
  } as MarkdownEntry
}

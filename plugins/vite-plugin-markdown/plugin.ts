import type { EnvironmentModuleNode, Plugin } from 'vite'
import type { Layout } from '../../src/lib/contents/schema.ts'
import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { Collection } from './collection.ts'
import type { RenderResult } from './markdown.ts'
import type { MarkdownPluginOptions } from './options.ts'
import fs from 'node:fs'
import path from 'node:path'
import { globSync } from 'tinyglobby'
import * as v from 'valibot'
import { schemas } from '../../src/lib/contents/schema.ts'
import { createCollection } from './collection.ts'
import { createMarkdownCompiler } from './compiler.ts'
import { resolveOptions } from './options.ts'

const MARKDOWN_RE = /\.md$/
const CONTENTS_ID = 'virtual:markdown-contents'
const RESOLVED_CONTENTS_ID = `\0${CONTENTS_ID}`
const COLLECTION_PREFIX = 'virtual:markdown-collection/'
const RESOLVED_COLLECTION_PREFIX = `\0${COLLECTION_PREFIX}`

export function markdown(options: MarkdownPluginOptions = {}): Plugin[] {
  const resolved = resolveOptions(options)
  const compiler = createMarkdownCompiler(resolved)
  const collections = new Map<string, Collection>()

  function loadEntries(files: string[], watch: (file: string) => void) {
    return Promise.all(
      files.map(async file => {
        watch(file)
        const source = await fs.promises.readFile(file, 'utf-8')
        const res = compiler.compile(source, file)
        const meta = await res.meta
        return createEntry(file, meta, resolved.contentDir)
      })
    )
  }

  const markdownPlugin: Plugin = {
    name: 'local:vite-plugin-markdown',
    enforce: 'pre',
    sharedDuringBuild: true,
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

  const contentsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:contents',
    sharedDuringBuild: true,
    configureServer(server) {
      server.watcher.add(resolved.contentDir)
    },
    resolveId: {
      filter: { id: new RegExp(`^${CONTENTS_ID}$`) },
      handler: () => RESOLVED_CONTENTS_ID,
    },
    load: {
      filter: { id: new RegExp(`^${RESOLVED_CONTENTS_ID}$`) },
      async handler() {
        const files = globSync('**/*.md', { cwd: resolved.contentDir, absolute: true }).sort()
        const entries = await loadEntries(files, file => this.addWatchFile(file))
        return `export const entries = ${JSON.stringify(entries)}; export default entries;`
      },
    },
    hotUpdate(update) {
      if (!MARKDOWN_RE.test(update.file) || !isInside(resolved.contentDir, update.file)) return

      const mod = this.environment.moduleGraph.getModuleById(RESOLVED_CONTENTS_ID)
      if (mod) return [...update.modules, mod]
    },
  }

  const collectionsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:collections',
    configResolved(config) {
      for (const [name, collectionOptions] of Object.entries(resolved.collections)) {
        collections.set(name, createCollection(collectionOptions, config.root))
      }
    },
    configureServer(server) {
      for (const { dir } of collections.values()) server.watcher.add(dir)
    },
    resolveId: {
      filter: { id: new RegExp(`^${COLLECTION_PREFIX}`) },
      handler: id => `\0${id}`,
    },
    load: {
      filter: { id: new RegExp(`^${RESOLVED_COLLECTION_PREFIX}`) },
      async handler(id) {
        const name = id.slice(RESOLVED_COLLECTION_PREFIX.length)
        const collection = collections.get(name)
        if (!collection) throw this.error(`[markdown] unknown collection "${name}"`)

        const entries = await loadEntries(collection.files(), file => this.addWatchFile(file))
        return `export default ${JSON.stringify(entries)}`
      },
    },
    hotUpdate(update) {
      const affected: EnvironmentModuleNode[] = []

      for (const [name, collection] of collections) {
        if (!collection.matches(update.file)) continue

        const mod = this.environment.moduleGraph.getModuleById(RESOLVED_COLLECTION_PREFIX + name)
        if (mod) affected.push(mod)
      }

      if (affected.length) return [...update.modules, ...affected]
    },
  }

  return [markdownPlugin, contentsPlugin, collectionsPlugin]
}

function createEntry(file: string, rendered: RenderResult, contentDir: string): MarkdownEntry {
  const frontmatter = rendered.frontmatter ?? {}
  const layout = frontmatter.layout as Layout

  const schema = schemas[layout]
  if (!schema) {
    throw new Error(`[markdown] ${file}: unknown layout "${String(layout)}"`)
  }

  const parsed = v.safeParse(schema, frontmatter)
  if (!parsed.success) {
    throw new Error(`[markdown] ${file}: ${v.summarize(parsed.issues)}`)
  }

  const route = path.relative(contentDir, file).split(path.sep).join('/').replace(MARKDOWN_RE, '')

  return {
    path: `/${route}`,
    layout,
    frontmatter: parsed.output,
    headers: rendered.headers,
  } as MarkdownEntry
}

function isInside(dir: string, file: string) {
  const relative = path.relative(dir, file)
  return !relative.startsWith('..') && !path.isAbsolute(relative)
}

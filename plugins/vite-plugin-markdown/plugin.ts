import type { Plugin } from 'vite'
import type { Layout } from '../../src/lib/contents/schema.ts'
import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { Collection } from './collection.ts'
import type { MarkdownOptions, RenderResult } from './markdown.ts'
import type { Options } from './options.ts'
import fs from 'node:fs'
import path from 'node:path'
import { globSync } from 'tinyglobby'
import * as v from 'valibot'
import { schemas } from '../../src/lib/contents/schema.ts'
import { createCollection } from './collection.ts'
import { createMarkdownRenderer } from './markdown.ts'
import { resolveOptions } from './options.ts'

interface CompileResult {
  result: Promise<RenderResult>
  output: Promise<string>
}

interface CacheEntry extends CompileResult {
  source: string
}

const MARKDOWN_RE = /\.md$/
const MODULE_ID_VIRTUAL_PREFIX = '\0'
const MARKDOWN_CONTENTS_MODULE_ID = 'virtual:markdown-contents'
const MARKDOWN_COLLECTION_MODULE_ID = 'virtual:markdown-collection/'

export function markdown(options: Options = {}): Plugin[] {
  const resolvedOptions = resolveOptions(options)

  let ctx: Promise<RenderContext> | undefined
  const collections = new Map<string, Collection>()

  function getRenderContext() {
    return (ctx ??= createRenderContext(resolvedOptions.markdown).catch(e => {
      ctx = undefined
      throw e
    }))
  }

  async function disposeRenderContext() {
    if (!ctx) return

    const current = ctx
    ctx = undefined

    const context = await current.catch(() => undefined)
    if (!context) return

    context.cache.clear()

    try {
      await context.dispose()
    } catch (error) {
      console.error('[vite-plugin-markdown] dispose failed', error)
    }
  }

  async function compile(source: string, id: string): Promise<CompileResult> {
    const ctx = await getRenderContext()

    const hit = ctx.cache.get(id)
    if (hit && hit.source === source) return { output: hit.output, result: hit.result }

    const result = ctx.render(source)
    const output = result.then(assembleSfc)

    const entry: CacheEntry = { source, output, result }
    ctx.cache.set(id, entry)

    /**
     * Never cache a failure, the check is to prevent changing new entry
     * over a late failure entry from pending process.
     */
    output.catch(() => {
      if (ctx.cache.get(id) === entry) ctx.cache.delete(id)
    })

    return { output, result }
  }

  async function assembleSfc(payload: RenderResult) {
    const templateBlock = `<template>${resolvedOptions.applyTemplate(payload)}</template>`

    return [
      payload.sfc?.script?.content,
      payload.sfc?.scriptSetup?.content,
      templateBlock,
      ...(payload.sfc?.styles.map(b => b.content) ?? []),
      ...(payload.sfc?.customBlocks.map(b => b.content) ?? []),
    ]
      .filter(Boolean)
      .join('\n')
  }

  function loadEntries(files: string[], watch: (file: string) => void) {
    return Promise.all(
      files.map(async file => {
        watch(file)
        const code = await fs.promises.readFile(file, 'utf-8')
        const { result } = await compile(code, file)
        return toEntry(file, await result)
      })
    )
  }

  function toEntry(file: string, result: RenderResult): MarkdownEntry {
    const raw = result.frontmatter ?? {}
    const layout = raw.layout as Layout

    const schema = schemas[layout]
    if (!schema) {
      throw new Error(`[markdown] ${file}: unknown layout "${String(layout)}"`)
    }

    const parsed = v.safeParse(schema, raw)
    if (!parsed.success) {
      throw new Error(`[markdown] ${file}: ${v.summarize(parsed.issues)}`)
    }

    return {
      path: `/${path.relative(resolvedOptions.contentsFolder, file).replace(MARKDOWN_RE, '')}`,
      layout,
      frontmatter: parsed.output,
      headers: result.headers,
    } as MarkdownEntry
  }

  const markdownPlugin: Plugin = {
    name: 'local:vite-plugin-markdown',
    enforce: 'pre',
    sharedDuringBuild: true,
    transform: {
      filter: { id: MARKDOWN_RE },
      async handler(code, id) {
        return compile(code, id).then(res => res.output)
      },
    },
    configureServer(server) {
      server.httpServer?.once('close', disposeRenderContext)
    },
    async closeWatcher() {
      await disposeRenderContext()
    },
  }

  const markdownContentsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:contents',
    sharedDuringBuild: true,
    resolveId: {
      filter: { id: new RegExp(`^${MARKDOWN_CONTENTS_MODULE_ID}$`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX}${MARKDOWN_CONTENTS_MODULE_ID}$`) },
      async handler() {
        const files = globSync('**/*.md', { cwd: resolvedOptions.contentsFolder, absolute: true })
        const entries = await loadEntries(files, f => this.addWatchFile(f))

        return `export const entries = ${JSON.stringify(entries)}; export default entries;`
      },
    },
    hotUpdate(ctx) {
      if (!MARKDOWN_RE.test(ctx.file)) return

      const mod = this.environment.moduleGraph.getModuleById(
        MODULE_ID_VIRTUAL_PREFIX + MARKDOWN_CONTENTS_MODULE_ID
      )
      if (mod) return [...ctx.modules, mod]
    },
  }

  const collectionsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:collections',
    configResolved(config) {
      for (const [key, opts] of Object.entries(resolvedOptions.collections)) {
        collections.set(key, createCollection(opts, config.root))
      }
    },
    configureServer(server) {
      for (const { dir } of collections.values()) server.watcher.add(dir)
    },
    resolveId: {
      filter: { id: new RegExp(`^${MARKDOWN_COLLECTION_MODULE_ID}`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX + MARKDOWN_COLLECTION_MODULE_ID}`) },
      async handler(id) {
        const key = id.slice(1 + MARKDOWN_COLLECTION_MODULE_ID.length)
        const collection = collections.get(key)
        if (!collection) this.error(`[markdown] unknown collection "${key}"`)

        const entries = await loadEntries(collection.files(), f => this.addWatchFile(f))
        return `export default ${JSON.stringify(entries)}`
      },
    },
    hotUpdate(ctx) {
      const affected = [...collections]
        .filter(([, collection]) => collection.matches(ctx.file))
        .map(([key]) =>
          this.environment.moduleGraph.getModuleById(
            `${MODULE_ID_VIRTUAL_PREFIX + MARKDOWN_COLLECTION_MODULE_ID + key}`
          )
        )
        .filter(mod => mod !== undefined)

      if (affected.length) return [...ctx.modules, ...affected]
    },
  }

  return [markdownPlugin, markdownContentsPlugin, collectionsPlugin]
}

interface RenderContext {
  cache: Map<string, CacheEntry>
  render: (source: string) => Promise<RenderResult>
  dispose: () => Promise<void>
}

async function createRenderContext(options: MarkdownOptions): Promise<RenderContext> {
  const renderer = await createMarkdownRenderer(options)
  const queue = new Set<Promise<unknown>>()

  let disposing: Promise<void> | undefined

  return {
    cache: ((globalThis as any).__VITE_PLUGIN_MARKDOWN_RENDER_CACHE ??= new Map()),
    render(source) {
      if (disposing) {
        return Promise.reject(new Error('[vite-plugin-markdown] RenderContext is disposed'))
      }

      const task = renderer.render(source)
      queue.add(task)

      /** force promise to resolve, so it never cause unhandled rejection */
      const settle = () => void queue.delete(task)
      task.then(settle, settle)

      return task
    },
    async dispose() {
      return (disposing ??= (async function () {
        await Promise.allSettled(queue)
        await renderer.dispose()
      })())
    },
  }
}

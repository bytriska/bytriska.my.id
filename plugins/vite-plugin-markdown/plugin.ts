import type { Plugin } from 'vite'
import type { Layout } from '../../src/lib/contents/schema.ts'
import type { MarkdownEntry } from '../../src/lib/contents/types.ts'
import type { MarkdownOptions, RenderResult } from './markdown.ts'
import type { Options } from './options.ts'
import fs from 'node:fs'
import path from 'node:path'
import { globSync } from 'tinyglobby'
import * as v from 'valibot'
import { schemas } from '../../src/lib/contents/schema.ts'
import { createMarkdownRenderer } from './markdown.ts'
import { resolveOptions } from './options.ts'

interface FileReader {
  read: (id: string) => Promise<string>
}

interface CompileResult {
  result: Promise<RenderResult>
  output: Promise<string>
}

interface CacheEntry extends CompileResult {
  source: string
}

interface SharedState {
  cache: Map<string, CacheEntry>
  renderContext: Promise<RenderContext> | undefined
}

const MARKDOWN_RE = /\.md$/
const MARKDOWN_CONTENTS_MODULE_ID = 'virtual:markdown-contents'
const MODULE_ID_VIRTUAL_PREFIX = '\0'

const SHARED_STATE_KEY = Symbol.for('local:vite-plugin-markdown/state')
const globalStore = globalThis as typeof globalThis & { [SHARED_STATE_KEY]?: SharedState }
const state = (globalStore[SHARED_STATE_KEY] ??= {
  cache: new Map<string, CacheEntry>(),
  renderContext: undefined,
})

export function markdown(options: Options = {}): Plugin[] {
  const resolvedOptions = resolveOptions(options)

  function getRenderContext() {
    return (state.renderContext ??= createRenderContext(resolvedOptions.markdown).catch(e => {
      state.renderContext = undefined
      throw e
    }))
  }

  async function disposeRenderContext() {
    state.cache.clear()

    if (!state.renderContext) return

    const current = state.renderContext
    state.renderContext = undefined

    await current.then(
      ctx => ctx.dispose(),
      () => {}
    )
  }

  async function compile(id: string, reader: FileReader): Promise<CompileResult> {
    const source = await reader.read(id)

    const hit = state.cache.get(id)
    if (hit && hit.source === source) return { output: hit.output, result: hit.result }

    const result = getRenderContext().then(ctx => ctx.render(source))
    const output = result.then(assembleSfc)

    const entry: CacheEntry = { source, output, result }
    state.cache.set(id, entry)

    /**
     * Never cache a failure, the check is to prevent changing new entry
     * over a late failure entry from pending process.
     */
    output.catch(() => {
      if (state.cache.get(id) === entry) state.cache.delete(id)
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

  const markdownPlugin: Plugin = {
    name: 'local:vite-plugin-markdown',
    enforce: 'pre',
    load: {
      filter: { id: MARKDOWN_RE },
      async handler(id) {
        const read = (id: string) => fs.promises.readFile(id, { encoding: 'utf8' })
        const process = compile(id, { read })

        return process.then(res => res.output)
      },
    },
    configureServer(server) {
      server.httpServer?.once('close', disposeRenderContext)
    },
    async closeWatcher() {
      await disposeRenderContext()
    },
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

  const markdownContentsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:contents',
    resolveId: {
      filter: { id: new RegExp(`^${MARKDOWN_CONTENTS_MODULE_ID}$`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX}${MARKDOWN_CONTENTS_MODULE_ID}$`) },
      async handler() {
        const read = (id: string) => fs.promises.readFile(id, { encoding: 'utf8' })
        const files = globSync('**/*.md', { cwd: resolvedOptions.contentsFolder, absolute: true })

        const entries = await Promise.all(
          files.map(async f => {
            this.addWatchFile(f)
            return compile(f, { read }).then(async res => toEntry(f, await res.result))
          })
        )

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

  return [markdownPlugin, markdownContentsPlugin]
}

interface RenderContext {
  render: (source: string) => Promise<RenderResult>
  dispose: () => Promise<void>
}

async function createRenderContext(options: MarkdownOptions): Promise<RenderContext> {
  const renderer = await createMarkdownRenderer(options)
  const queue = new Set<Promise<unknown>>()

  let disposing: Promise<void> | undefined

  return {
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

import type { Plugin } from 'vite'
import type { HighlighterHooks } from './highlighter.ts'
import type { MarkdownHooks, MarkdownOptions, RenderResult } from './markdown.ts'
import path from 'node:path'
import { globSync } from 'tinyglobby'
import { createMarkdownRenderer } from './markdown.ts'

interface RawMarkdownOptions extends Partial<MarkdownOptions> {}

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

export interface Options {
  /**
   * Folder to scan for files and generate content metadata.
   * @default 'src/pages'
   */
  contentsFolder?: string
  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string
  /**
   * Configure markdown renderer
   */
  markdown?: RawMarkdownOptions
}

const MARKDOWN_RE = /\.md$/
const MODULE_MARKDOWN_CONTENTS = 'virtual:markdown-contents'
const VIRTUAL_PREFIX = '/0'

export function markdown(options: Options = {}): Plugin[] {
  const resolvedOptions = resolveOptions(options)
  const cache = new Map<string, CacheEntry>()

  let renderContext: Promise<RenderContext> | undefined

  function getRenderContext() {
    return (renderContext ??= createRenderContext(resolvedOptions.markdown).catch(e => {
      renderContext = undefined
      throw e
    }))
  }

  async function disposeRenderContext() {
    if (!renderContext) return

    const current = renderContext
    renderContext = undefined

    await current.then(
      ctx => ctx.dispose(),
      () => {}
    )
  }

  async function compile(id: string, reader: FileReader): Promise<CompileResult> {
    const source = await reader.read(id)

    const hit = cache.get(id)
    if (hit && hit.source === source) return { output: hit.output, result: hit.result }

    const result = getRenderContext().then(ctx => ctx.render(source))
    const output = result.then(assembleSfc)

    const entry: CacheEntry = { source, output, result }
    cache.set(id, entry)

    /**
     * Never cache a failure, the check is to prevent changing new entry
     * over a late failure entry from pending process.
     */
    output.catch(() => {
      if (cache.get(id) === entry) cache.delete(id)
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
        const read = (id: string) => this.fs.readFile(id, { encoding: 'utf8' })
        const process = compile(id, { read })

        return process.then(res => res.output)
      },
    },
    configureServer(server) {
      server.httpServer?.once('close', disposeRenderContext)
    },
    async closeBundle() {
      if (this.meta.watchMode) return
      await disposeRenderContext()
    },
    async closeWatcher() {
      await disposeRenderContext()
    },
  }

  const markdownContentsPlugin: Plugin = {
    name: 'local:vite-plugin-markdown:contents',
    resolveId: {
      filter: { id: new RegExp(`^${MODULE_MARKDOWN_CONTENTS}$`) },
      handler(id) {
        return VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${VIRTUAL_PREFIX}${MODULE_MARKDOWN_CONTENTS}$`) },
      async handler() {
        const read = (id: string) => this.fs.readFile(id, { encoding: 'utf8' })
        const cwd = path.resolve(resolvedOptions.contentsFolder)

        const entries = await Promise.all(
          globSync('**/*.md', { cwd, absolute: true }).map(async f => {
            this.addWatchFile(f)
            return compile(f, { read }).then(async res => {
              const r = await res.result
              return {
                path: `/${path.relative(cwd, f).replace(MARKDOWN_RE, '')}`,
                meta: {
                  frontmatter: r.frontmatter,
                  toc: r.headers,
                },
              }
            })
          })
        )

        return `export const entries = ${JSON.stringify(entries)}; export default entries;`
      },
    },
    hotUpdate(ctx) {
      if (!MARKDOWN_RE.test(ctx.file)) return

      const mod = this.environment.moduleGraph.getModuleById(
        VIRTUAL_PREFIX + MODULE_MARKDOWN_CONTENTS
      )
      if (mod) return [...ctx.modules, mod]
    },
  }

  return [markdownPlugin, markdownContentsPlugin]
}

interface ResolvedOptions extends Options {
  contentsFolder: string
  applyTemplate: (result: RenderResult) => string
  markdown: MarkdownOptions
}

function resolveOptions(options: Options): ResolvedOptions {
  const defaults: ResolvedOptions = {
    contentsFolder: 'src/pages',
    applyTemplate: ({ html }) => `<div>${html}</div>`,
    markdown: {
      theme: { light: 'github-light', dark: 'github-dark' },
      languages: [],
    },
  }

  return mergeOptions(defaults, options)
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

function mergeOptions<A extends object, B extends object>(
  defaults: A,
  overrides: B,
  isRoot: boolean = true
): A & B {
  const merged: Record<string, any> = { ...defaults }

  for (const key in overrides) {
    const value = overrides[key]
    if (value == null) continue

    const existing = merged[key]
    if (Array.isArray(existing) && Array.isArray(value)) {
      merged[key] = [...existing, ...value] as any
      continue
    }

    if (isObject(existing) && isObject(value)) {
      if (isRoot && key === 'markdown') {
        merged[key] = mergeMarkdownOptions(existing, value)
      } else {
        merged[key] = mergeOptions(existing, value, false)
      }
      continue
    }

    merged[key] = value as any
  }

  return merged as A & B
}

function mergeMarkdownOptions(a: RawMarkdownOptions, b: RawMarkdownOptions) {
  const merged = mergeOptions(a, b, false)
  merged.preConfig = mergeMarkdownHooks(a.preConfig, b.preConfig)
  merged.config = mergeMarkdownHooks(a.config, b.config)
  merged.shikiConfig = mergeHighlighterHooks(a.shikiConfig, b.shikiConfig)
  return merged
}

function mergeMarkdownHooks(
  a: MarkdownHooks | undefined,
  b: MarkdownHooks | undefined
): MarkdownHooks | undefined {
  if (!a || !b) {
    return a ?? b
  }

  return async function (md) {
    await a(md)
    await b(md)
  }
}

function mergeHighlighterHooks(
  a: HighlighterHooks | undefined,
  b: HighlighterHooks | undefined
): HighlighterHooks | undefined {
  if (!a || !b) {
    return a ?? b
  }

  return async function (hl) {
    await a(hl)
    await b(hl)
  }
}

function isObject(value: unknown): value is Record<string, any> {
  return Object.prototype.toString.call(value) === '[object Object]'
}

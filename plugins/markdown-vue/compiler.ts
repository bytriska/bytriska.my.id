import type { MarkdownOptions, MarkdownRenderer, RenderResult } from './markdown.ts'
import type { ResolvedOptions } from './options.ts'
import { createMarkdownRenderer } from './markdown.ts'

export type MarkdownFrontmatter = RenderResult['frontmatter']
export interface CompileResult {
  getFrontmatter: () => Promise<MarkdownFrontmatter>
  toSfc: () => Promise<string>
}

interface CacheEntry {
  source: string
  renderResult: Promise<RenderResult>
}

type RenderCache = Map<string, CacheEntry>

const globalStore = globalThis as typeof globalThis & {
  __VITE_PLUGIN_MARKDOWN_RENDER_CACHE?: RenderCache
}

export interface MarkdownCompiler {
  /** reuse render cache accros plugin instances */
  useSharedCache: () => void
  compile: (source: string, id: string) => CompileResult
  dispose: () => Promise<void>
}

export function createMarkdownCompiler(options: ResolvedOptions): MarkdownCompiler {
  let cache: RenderCache = new Map()
  let rendererPromise: Promise<MarkdownRenderer> | undefined
  let fingerprint: string | undefined
  const pending = new Set<Promise<unknown>>()

  function getRenderer() {
    return (rendererPromise ??= createMarkdownRenderer(options.markdown).catch(e => {
      rendererPromise = undefined
      throw e
    }))
  }

  function useSharedCache() {
    cache = globalStore.__VITE_PLUGIN_MARKDOWN_RENDER_CACHE ??= new Map()
  }

  function render(source: string, id: string) {
    fingerprint ??= serializeOptions(options.markdown)
    const key = `${fingerprint}\0${id}`

    const cached = cache.get(key)
    if (cached?.source === source) return cached.renderResult

    const process = getRenderer().then(r => r.render(source))
    const entry: CacheEntry = { source, renderResult: process }
    const target = cache

    target.set(key, entry)
    pending.add(process)

    process.then(
      () => pending.delete(process),
      () => {
        pending.delete(process)
        // dont cache a failure from late promise when new promise already resolved
        if (target.get(key) === entry) target.delete(key)
      }
    )

    return process
  }

  function compile(source: string, id: string): CompileResult {
    const renderResult = render(source, id)

    async function applyTransform() {
      const result = await renderResult
      const frontmatter = await options.transformFrontmatter?.({ ...result.frontmatter }, id)
      return frontmatter ? { ...result, frontmatter } : result
    }

    return {
      getFrontmatter: async () => applyTransform().then(res => res.frontmatter),
      toSfc: async () => applyTransform().then(res => assembleSfc(res, options.applyTemplate)),
    }
  }

  async function dispose() {
    const current = rendererPromise
    if (!current) return

    rendererPromise = undefined
    await Promise.allSettled([...pending])

    try {
      const renderer = await current.catch(() => undefined)
      renderer?.dispose()
    } catch (error) {
      console.error('[vite-plugin-markdown] failed to dispose markdown compiler', error)
    }
  }

  return { useSharedCache, compile, dispose }
}

function serializeOptions(options: MarkdownOptions) {
  return JSON.stringify(options, (_, value) =>
    typeof value === 'function' || value instanceof RegExp ? String(value) : value
  )
}

function assembleSfc(
  { html, frontmatter, headers, sfc }: RenderResult,
  applyTemplate: ResolvedOptions['applyTemplate']
) {
  return [
    sfc?.script?.content,
    sfc?.scriptSetup?.content,
    `<template>${applyTemplate({ html, frontmatter, headers, sfc })}</template>`,
    ...(sfc?.styles.map(block => block.content) ?? []),
    ...(sfc?.customBlocks.map(block => block.content) ?? []),
  ]
    .filter(Boolean)
    .join('\n')
}

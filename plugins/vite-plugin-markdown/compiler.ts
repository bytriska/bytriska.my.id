import type { MarkdownRenderer, RenderResult } from './markdown.ts'
import type { ResolvedOptions } from './options.ts'
import { createMarkdownRenderer } from './markdown.ts'

export interface CompileResult {
  meta: Promise<RenderResult>
  sfc: Promise<string>
}

interface CacheEntry extends CompileResult {
  source: string
}

export interface MarkdownCompiler {
  compile: (source: string, id: string) => CompileResult
  dispose: () => Promise<void>
}

export function createMarkdownCompiler(options: ResolvedOptions): MarkdownCompiler {
  const cache = new Map<string, CacheEntry>()
  const pending = new Set<Promise<unknown>>()
  let rendererPromise: Promise<MarkdownRenderer> | undefined

  function getRenderer() {
    return (rendererPromise ??= createMarkdownRenderer(options.markdown).catch(e => {
      rendererPromise = undefined
      throw e
    }))
  }

  function compile(source: string, id: string): CompileResult {
    const cached = cache.get(id)
    if (cached?.source === source) return cached

    const meta = getRenderer().then(renderer => renderer.render(source))
    const sfc = meta.then(result => assembleSfc(result, options.applyTemplate))
    const entry: CacheEntry = { source, meta, sfc }

    cache.set(id, entry)
    pending.add(sfc)

    sfc.then(
      () => pending.delete(sfc),
      () => {
        pending.delete(sfc)
        // dont cache a failure from late promise when new promise already resolved
        if (cache.get(id) === entry) cache.delete(id)
      }
    )

    return entry
  }

  async function dispose() {
    const current = rendererPromise
    if (!current) return

    rendererPromise = undefined
    cache.clear()

    await Promise.allSettled([...pending])

    try {
      const renderer = await current.catch(() => undefined)
      renderer?.dispose()
    } catch (error) {
      console.error('[vite-plugin-markdown] failed to dispose markdown compiler', error)
    }
  }

  return { compile, dispose }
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

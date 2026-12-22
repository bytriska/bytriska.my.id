import type { CollectionOptions } from './collection.ts'
import type { HighlighterHooks } from './highlighter.ts'
import type { MarkdownHooks, MarkdownOptions, RenderResult } from './markdown.ts'
import path from 'node:path'

interface RawMarkdownOptions extends Partial<MarkdownOptions> {}

export interface Options {
  /**
   * Apply layout wrapper to the rendered markdown.
   * @default ({html}) => `<div>${html}</div>`
   */
  applyTemplate?: (result: RenderResult) => string

  /**
   * Folder to scan for files and generate content metadata.
   * @default 'src/pages'
   */
  contentsFolder?: string

  /**
   * Generate markdown virtual collection
   */
  collections?: Record<string, CollectionOptions>

  /**
   * Configure markdown renderer
   */
  markdown?: RawMarkdownOptions
}

export interface ResolvedOptions extends Options {
  applyTemplate: (result: RenderResult) => string
  contentsFolder: string
  collections: Record<string, CollectionOptions>
  markdown: MarkdownOptions
}

export function resolveOptions(options: Options): ResolvedOptions {
  const defaults: ResolvedOptions = {
    applyTemplate: ({ html }) => `<div>${html}</div>`,
    contentsFolder: 'src/pages',
    collections: {},
    markdown: {
      theme: { light: 'github-light', dark: 'github-dark' },
      languages: [],
    },
  }

  const resolved = mergeOptions(defaults, options)
  resolved.contentsFolder = path.resolve(resolved.contentsFolder)
  return resolved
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

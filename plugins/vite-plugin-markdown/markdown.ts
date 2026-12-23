import type { ComponentPluginOptions } from '@mdit-vue/plugin-component'
import type { FrontmatterPluginOptions } from '@mdit-vue/plugin-frontmatter'
import type { HeadersPluginOptions } from '@mdit-vue/plugin-headers'
import type { SfcPluginOptions } from '@mdit-vue/plugin-sfc'
import type { Env, MarkdownItOptions } from 'markdown-it'
import type { HighlighterOptions } from './highlighter.ts'
import type { Awaitable } from './utils/types.ts'
import { componentPlugin } from '@mdit-vue/plugin-component'
import { frontmatterPlugin } from '@mdit-vue/plugin-frontmatter'
import { headersPlugin } from '@mdit-vue/plugin-headers'
import { sfcPlugin } from '@mdit-vue/plugin-sfc'
import MarkdownIt from 'markdown-it'
import { createMarkdownHighlighter } from './highlighter.ts'
import { anchorPlugin } from './markdown-plugins/anchor.ts'
import { attrsPlugin } from './markdown-plugins/attrs.ts'
import { calloutPlugin } from './markdown-plugins/callout.ts'
import { codeBlockPlugin } from './markdown-plugins/code-block.ts'
import { codeGroupPlugin } from './markdown-plugins/code-group.ts'
import { detailsPlugin } from './markdown-plugins/details.ts'
import { emojiPlugin } from './markdown-plugins/emoji.ts'
import { tablePlugin } from './markdown-plugins/table.ts'

export type MarkdownHooks = (md: InstanceType<typeof MarkdownIt>) => Awaitable<void>

export interface MarkdownOptions extends HighlighterOptions, MarkdownItOptions {
  /* -------------------- General Options -------------------- */

  /**
   * Configure markdown-it instance before plugins being applied.
   */
  preConfig?: MarkdownHooks
  /**
   * Configure markdown-it instance after all plugins being applied.
   */
  config?: MarkdownHooks

  /* -------------------- Vue Integration -------------------- */

  /**
   * Options for '@mdit-vue/plugin-component'.
   */
  component?: ComponentPluginOptions
  /**
   * Options for '@mdit-vue/plugin-frontmatter'.
   */
  frontmatter?: FrontmatterPluginOptions
  /**
   * Options for '@mdit-vue/plugin-headers'.
   */
  headers?: HeadersPluginOptions
  /**
   * Options for '@mdit-vue/plugin-sfc'.
   */
  sfc?: SfcPluginOptions
}

export interface RenderResult {
  html: string
  frontmatter: Env['frontmatter']
  headers: Env['headers']
  sfc: Env['sfcBlocks']
}

export interface MarkdownRenderer {
  render: (source: string) => Promise<RenderResult>
  dispose: () => void
}

const WHITESPACE_RE = /\s+/

export async function createMarkdownRenderer(options: MarkdownOptions): Promise<MarkdownRenderer> {
  const highlighter = await createMarkdownHighlighter(options)
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    highlight: highlighter.highlight,
    ...options,
  })

  md.linkify.set({ fuzzyLink: false })

  await options.preConfig?.(md)

  anchorPlugin(md)
  attrsPlugin(md)
  codeBlockPlugin(md)
  codeGroupPlugin(md)
  calloutPlugin(md)
  detailsPlugin(md)
  emojiPlugin(md)
  tablePlugin(md)

  componentPlugin(md, options.component)
  frontmatterPlugin(md, {
    ...options.frontmatter,
    // keep your original default without mutating the user's options
    grayMatterOptions: options.frontmatter?.grayMatterOptions ?? {},
  })
  headersPlugin(md, options.headers)
  sfcPlugin(md, options.sfc)

  await options.config?.(md)

  function getFenceLang(info: string) {
    return md.utils.unescapeAll(info).trim().split(WHITESPACE_RE)[0] ?? ''
  }

  return {
    async render(source) {
      const env = {} as Env
      const tokens = md.parse(source, env)

      // load every language the document uses before the synchronous render
      const langs = tokens
        .filter(token => token.type === 'fence')
        .map(token => getFenceLang(token.info))
      await highlighter.loadLanguages([...new Set(langs)].filter(Boolean))

      return {
        html: md.renderer.render(tokens, md.options, env),
        frontmatter: env.frontmatter,
        headers: env.headers,
        sfc: env.sfcBlocks,
      }
    },
    dispose: highlighter.dispose,
  }
}

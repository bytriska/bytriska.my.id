import type { Plugin } from 'vite'
import type { MarkdownFrontmatter } from './compiler.ts'
import type { MarkdownVueOptions } from './options.ts'
import fs from 'node:fs'
import { createMarkdownCompiler } from './compiler.ts'
import { resolveOptions } from './options.ts'

export interface MarkdownVueApi {
  getFrontmatter: (file: string) => Promise<MarkdownFrontmatter>
}

const MARKDOWN_RE = /\.md$/

export function markdownVue(options: MarkdownVueOptions): Plugin & { api: MarkdownVueApi } {
  const resolved = resolveOptions(options)
  const compiler = createMarkdownCompiler(resolved)

  const markdownVuePlugin: Plugin & { api: MarkdownVueApi } = {
    name: 'local:vite-plugin-markdown-vue',
    enforce: 'pre',
    configResolved(config) {
      if (config.command === 'build') compiler.useSharedCache()
    },
    transform: {
      filter: { id: MARKDOWN_RE },
      handler(code, id) {
        return compiler.compile(code, id).toSfc()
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
    api: {
      async getFrontmatter(file) {
        const source = await fs.promises.readFile(file, 'utf-8')
        return compiler.compile(source, file).getFrontmatter()
      },
    },
  }

  return markdownVuePlugin
}

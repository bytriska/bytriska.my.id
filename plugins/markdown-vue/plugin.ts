import type { Plugin } from 'vite'
import type { MarkdownVueOptions } from './options.ts'
import fs from 'node:fs'
import { createMarkdownCompiler } from './compiler.ts'
import { resolveOptions } from './options.ts'

const MARKDOWN_RE = /\.md$/

export function markdownVue(options: MarkdownVueOptions): Plugin {
  const resolved = resolveOptions(options)
  const compiler = createMarkdownCompiler(resolved)

  resolved.pages?.addReader({
    test: MARKDOWN_RE,
    async read(file) {
      const source = await fs.promises.readFile(file, 'utf-8')
      const { frontmatter, headers } = await compiler.compile(source, file).getMeta()
      return { meta: frontmatter ?? {}, headings: headers }
    },
  })

  const markdownVuePlugin: Plugin = {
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
  }

  return markdownVuePlugin
}

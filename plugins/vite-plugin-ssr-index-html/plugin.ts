import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite'
import path from 'node:path'

const SSR_INDEX_HTML_MODULE_ID = 'virtual:ssr-index-html'
const MODULE_ID_VIRTUAL_PREFIX = '\0'

export interface SsrIndexHtmlOptions {
  filepath?: string
}

export function ssrIndexHtml(options: SsrIndexHtmlOptions = {}): Plugin {
  let config: ResolvedConfig
  let server: ViteDevServer | undefined

  function resolveIndexHtmlFile() {
    if (options.filepath) return options.filepath

    const filename = 'index.html'
    if (config.command === 'build') return path.join(config.root, 'dist', 'client', filename)

    return path.join(config.root, filename)
  }

  return {
    name: 'local:vite-plugin-ssr-index-html',
    configResolved(_config) {
      config = _config
    },
    configureServer(_server) {
      server = _server
    },
    resolveId: {
      filter: { id: new RegExp(`^${SSR_INDEX_HTML_MODULE_ID}$`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX + SSR_INDEX_HTML_MODULE_ID}$`) },
      async handler() {
        if (this.environment.name !== 'ssr') return

        const filepath = resolveIndexHtmlFile()
        if (!(await this.fs.stat(filepath).catch(() => null))?.isFile())
          throw new Error('cannot find index.html') /** @todo fix error message */

        let html: string
        html = await this.fs.readFile(filepath, { encoding: 'utf8' })

        if (server) {
          this.addWatchFile(filepath)
          html = await server.transformIndexHtml('/', html)
        }

        return `export default ${JSON.stringify(html)}`
      },
    },
  }
}

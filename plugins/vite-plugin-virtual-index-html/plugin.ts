import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite'
import path from 'node:path'

const VIRTUAL_INDEX_HTML_MODULE_ID = 'virtual:index-html'
const MODULE_ID_VIRTUAL_PREFIX = '\0'

export function virtualIndexHtml(): Plugin {
  let config: ResolvedConfig
  let server: ViteDevServer | undefined

  return {
    name: 'local:vite-plugin-virtual-index-html',
    configResolved(_config) {
      config = _config
    },
    configureServer(_server) {
      server = _server
    },
    resolveId: {
      filter: { id: new RegExp(`^${VIRTUAL_INDEX_HTML_MODULE_ID}$`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX + VIRTUAL_INDEX_HTML_MODULE_ID}$`) },
      async handler() {
        let html: string

        if (server) {
          const file = path.resolve('index.html')
          this.addWatchFile(file)
          html = await this.fs.readFile(file, { encoding: 'utf8' })
          html = await server.transformIndexHtml('/', html)
        } else {
          const file = path.resolve(
            path.join(config.environments.client.build.outDir, 'index.html')
          )
          html = await this.fs.readFile(file, { encoding: 'utf8' })
        }

        return `export default ${JSON.stringify(html)}`
      },
    },
  }
}

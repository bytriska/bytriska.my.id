import type { Plugin, ResolvedConfig } from 'vite'
import path from 'node:path'

const SSR_MANIFEST_MODULE_ID = 'virtual:ssr-manifest'
const MODULE_ID_VIRTUAL_PREFIX = '\0'

export interface SsrManifestOptions {
  filepath?: string
}

export function ssrManifest(options: SsrManifestOptions = {}): Plugin {
  let config: ResolvedConfig

  function resolveManifestFile() {
    if (options.filepath) return options.filepath

    if (config.command === 'build')
      return path.join(config.root, 'dist', 'client', '.vite', 'manifest.json')
  }

  return {
    name: 'local:vite-plugin-ssr-manifest',
    configResolved(_config) {
      config = _config
    },
    resolveId: {
      filter: { id: new RegExp(`^${SSR_MANIFEST_MODULE_ID}$`) },
      handler(id) {
        return MODULE_ID_VIRTUAL_PREFIX + id
      },
    },
    load: {
      filter: { id: new RegExp(`^${MODULE_ID_VIRTUAL_PREFIX + SSR_MANIFEST_MODULE_ID}$`) },
      async handler() {
        const filepath = resolveManifestFile()
        if (!filepath) return 'export default {}'

        if (!(await this.fs.stat(filepath)).isFile())
          throw new Error('cannot find manifest file') /** @todo fix error message */

        const manifest = await this.fs.readFile(filepath, { encoding: 'utf8' })
        return `export default ${JSON.stringify(manifest)}`
      },
    },
  }
}

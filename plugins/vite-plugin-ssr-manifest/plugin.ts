import type { Plugin, ResolvedConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

const SSR_MANIFEST_MODULE_ID = 'virtual:ssr-manifest'
const MODULE_ID_VIRTUAL_PREFIX = '\0'

export interface SsrManifestOptions {
  filepath?: string
}

export function ssrManifest(options: SsrManifestOptions = {}): Plugin {
  let config: ResolvedConfig

  function resolveClientOutDir() {
    const client = path.resolve(config.root, config.environments.client!.build.outDir)
    const ssr = path.resolve(config.root, config.environments.ssr!.build.outDir)
    return client === ssr ? path.join(config.root, 'dist', 'client') : client
  }

  function resolveManifestFile() {
    if (options.filepath) return options.filepath

    if (config.command === 'build')
      return path.join(resolveClientOutDir(), '.vite', 'manifest.json')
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

        if (!(await fs.promises.stat(filepath).catch(() => null))?.isFile())
          throw new Error(`Cannot find manifest file at ${filepath}`)

        const manifest = await fs.promises.readFile(filepath, { encoding: 'utf8' })
        return `export default ${JSON.stringify(manifest)}`
      },
    },
    async writeBundle() {
      const filepath = resolveManifestFile()
      if (this.environment.name === 'ssr' && !options.filepath && filepath)
        await fs.promises.rm(path.dirname(filepath), { recursive: true, force: true })
    },
  }
}

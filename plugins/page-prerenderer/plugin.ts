import type { Plugin } from 'vite'
import type { PageContext } from '../page-context/context.ts'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export interface PagePrerendererOptions {
  /**
   * Shared page context, fed by Vue Router
   */
  pages: PageContext
}

type Handler = (request: Request) => Response | Promise<Response>

export function pagePrerenderer({ pages }: PagePrerendererOptions): Plugin {
  let entry: string | undefined

  return {
    name: 'local:vite-plugin-page-prerenderer',
    apply: 'build',
    applyToEnvironment: environment => environment.name === 'ssr',
    generateBundle(_, bundle) {
      entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry)?.fileName
    },
    async closeBundle(error) {
      if (error) return
      if (!entry) this.error('[page-prerenderer] no server entry found')

      const { root, build, base } = this.environment.config
      const { environments } = this.environment.getTopLevelConfig()
      const clientDir = path.resolve(root, environments.client!.build.outDir)
      const server = await import(pathToFileURL(path.resolve(root, build.outDir, entry)).href)

      // Node entry exports `handler`, the Worker entry default-exports `{ fetch }`
      const handler: Handler | undefined = server.handler ?? server.default?.fetch
      if (!handler) this.error('[page-prerenderer] server entry has no request handler')

      for (const page of await pages.getPages()) {
        if (page.dynamic || page.meta.draft) continue

        const url = new URL(base.replace(/\/$/, '') + page.path, 'http://example.com')
        const response = await handler(new Request(url, { headers: { accept: 'text/html' } }))
        if (!response.ok) {
          this.error(`[page-prerenderer] ${page.path} returned ${response.status}`)
        }

        const name = page.path.replace(/^\/|\/$/g, '') || 'index'
        const file = path.join(clientDir, `${name}.html`)

        await fs.promises.mkdir(path.dirname(file), { recursive: true })
        await fs.promises.writeFile(file, await response.text())
      }
    },
  }
}
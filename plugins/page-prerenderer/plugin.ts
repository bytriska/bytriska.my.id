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

type Awaitable<T> = T | Promise<T>
export interface PrerenderableEntry {
  prerenderEntry: (request: Request) => Awaitable<Response>
}

export function pagePrerenderer(options: PagePrerendererOptions): Plugin {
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
      if (!entry) throw this.error('[page-prerenderer] no server entry found')

      const config = this.environment.getTopLevelConfig()
      const clientDir = path.resolve(config.root, config.environments.client!.build.outDir)
      const serverEntry = path.resolve(
        this.environment.config.root,
        this.environment.config.build.outDir,
        entry
      )
      const server = (await import(pathToFileURL(serverEntry).href)) as Partial<PrerenderableEntry>

      if (!server.prerenderEntry) {
        throw this.error(
          '[page-prerenderer] server entry does not support prerender, make sure to export `prerenderEntry` on the server entry'
        )
      }

      for (const page of await options.pages.getPages()) {
        if (page.dynamic || page.meta.draft) continue

        const url = new URL(
          this.environment.config.base.replace(/\/$/, '').concat(page.path),
          'http://example.com'
        )
        const response = await server.prerenderEntry(
          new Request(url, { headers: { accept: 'text/html' } })
        )
        if (!response.ok)
          throw this.error(`[page-prerenderer] ${page.path} returned ${response.status}`)

        const name = page.path.replace(/^\/|\/$/g, '') || 'index'
        const file = path.join(clientDir, `${name}.html`)

        await fs.promises.mkdir(path.dirname(file), { recursive: true })
        await fs.promises.writeFile(file, await response.text())
      }
    },
  }
}

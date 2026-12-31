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

  /**
   * Path to built server entry, relative to the SSR `outDir`
   *
   * @default 'index.js'
   */
  entry?: string
}

export function pagePrerenderer({ pages, entry = 'index.js' }: PagePrerendererOptions): Plugin {
  return {
    name: 'local:vite-plugin-page-prerenderer',
    apply: 'build',
    applyToEnvironment: environment => environment.name === 'ssr',
    async closeBundle(error) {
      if (error) return

      const { root, build, base } = this.environment.config
      const { environments } = this.environment.getTopLevelConfig()
      const clientDir = path.resolve(root, environments.client!.build.outDir)
      const { handler } = await import(pathToFileURL(path.resolve(root, build.outDir, entry)).href)

      for (const page of await pages.getPages()) {
        if (page.dynamic || page.meta.draft) continue

        const url = new URL(base.replace(/\/$/, '') + page.path, 'http://example.com')
        const response: Response = await handler(
          new Request(url, { headers: { accept: 'text/html' } })
        )
        if (!response.ok) {
          throw new Error(`[page-prerenderer] ${page.path} returned ${response.status}`)
        }

        const name = page.path.replace(/^\/|\/$/g, '') || 'index'
        const file = path.join(clientDir, `${name}.html`)

        await fs.promises.mkdir(path.dirname(file), { recursive: true })
        await fs.promises.writeFile(file, await response.text())
      }
    },
  }
}
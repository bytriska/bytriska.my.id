import type { Connect, Plugin } from 'vite'
import type { PageRecord } from '../page-context/types.ts'
import type { OgPrerendererOptions } from './options.ts'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { render } from 'takumi-js'
import { resolveOptions } from './options.ts'
import { ogImagePath } from './utils.ts'

export function ogPrerenderer(options: OgPrerendererOptions): Plugin {
  const resolved = resolveOptions(options)

  let cacheDir = path.resolve(resolved.cacheDir)
  let basePath = '/'

  async function getOgPages() {
    return resolved.pages.getPages().then(res => res.filter(p => !p.dynamic && !p.meta.draft))
  }

  async function createOgImage(page: PageRecord) {
    const markup = resolved.template({
      ...page,
      meta: {
        ...page.meta,
        title: page.meta.title || resolved.fallback.title,
        description: page.meta.description || resolved.fallback.description,
      },
    })

    const hash = createHash('sha256')
      .update(JSON.stringify([markup, resolved.size]))
      .digest('hex')
      .slice(0, 16)
    const name = page.path.replace(/^\/|\/$/g, '').replace(/[/:]/g, '-') || 'index'
    const file = path.join(cacheDir, `${name}.${hash}.webp`)

    try {
      return { file, data: await fs.promises.readFile(file) }
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
    }

    const data = await render(markup, { ...resolved.size, format: 'webp' })
    await fs.promises.writeFile(file, data)

    return { file, data }
  }

  async function pruneCache(used: Set<string>) {
    const entries = await fs.promises.readdir(cacheDir).catch(() => [])
    const staleEntries = entries
      .filter(entry => entry.endsWith('.webp'))
      .map(entry => path.join(cacheDir, entry))
      .filter(entry => !used.has(entry))

    await Promise.all(staleEntries.map(entry => fs.promises.rm(entry, { force: true })))
  }

  const plugin: Plugin = {
    name: 'local:vite-plugin-og-prerenderer',
    async configResolved(config) {
      basePath = config.base
      cacheDir = path.resolve(config.root, resolved.cacheDir)
      await fs.promises.mkdir(cacheDir, { recursive: true })
    },
    async generateBundle() {
      if (this.environment.name !== 'client') return

      const used = new Set<string>()

      await Promise.all(
        (await getOgPages()).map(async page => {
          const result = await createOgImage(page)
          used.add(result.file)
          this.emitFile({
            type: 'asset',
            fileName: ogImagePath(page.path, ''),
            source: result.data,
          })
        })
      )

      await pruneCache(used)
    },
    configureServer(server) {
      const handler: Connect.NextHandleFunction = async (req, res, next) => {
        const url = req.url?.split('?')[0]

        if (!url || !url.startsWith(`${basePath}og/`)) return next()

        try {
          const page = (await getOgPages()).find(p => ogImagePath(p.path, basePath) === url)
          if (!page) return next()

          const result = await createOgImage(page)
          res.setHeader('content-type', 'image/webp')
          res.end(result.data)
        } catch (e) {
          next(e)
        }
      }

      server.middlewares.use(handler)
    },
  }

  return plugin
}

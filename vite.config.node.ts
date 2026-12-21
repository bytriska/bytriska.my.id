import path from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import { ssrIndexHtml } from './plugins/vite-plugin-ssr-index-html/index.ts'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import { ssrMiddleware } from './plugins/vite-plugin-ssr-middleware/index.ts'
import base from './vite.config.base.ts'

const config = defineConfig({
  plugins: [
    ssrMiddleware({
      entry: '/src/adapters/node',
      preview: path.resolve('./dist/ssr/index.js'),
    }),
    ssrIndexHtml(),
    ssrManifest(),
  ],
})

export default mergeConfig(base, config)

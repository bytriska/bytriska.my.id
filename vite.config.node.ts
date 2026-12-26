import path from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import { virtualIndexHtml } from './plugins/virtual-index-html/index.ts'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import { ssrMiddleware } from './plugins/vite-plugin-ssr-middleware/index.ts'
import baseConfig from './vite.config.base.ts'

const nodeConfig = defineConfig(() => ({
  plugins: [
    ssrMiddleware({
      entry: '/src/adapters/node',
      preview: path.resolve('./dist/ssr/index.js'),
    }),
    virtualIndexHtml(),
    ssrManifest(),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const node = nodeConfig(env)

  return mergeConfig(base, node)
})

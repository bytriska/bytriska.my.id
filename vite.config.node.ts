import path from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import { virtualIndexHtml } from './plugins/virtual-index-html/index.ts'
import { virtualSsrManifest } from './plugins/virtual-ssr-manifest/index.ts'
import baseConfig from './vite.config.base.ts'
import { middlewareNode } from './plugins/middleware-node/plugin.ts'

const nodeConfig = defineConfig(() => ({
  plugins: [
    middlewareNode({
      entry: '/src/adapters/node',
      preview: path.resolve('./dist/ssr/index.js'),
    }),
    virtualIndexHtml(),
    virtualSsrManifest(),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const node = nodeConfig(env)

  return mergeConfig(base, node)
})

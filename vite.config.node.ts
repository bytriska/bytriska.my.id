import path from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import { middlewareNode } from './plugins/middleware-node/index.ts'
import baseConfig from './vite.config.base.ts'

const nodeConfig = defineConfig(() => ({
  plugins: [
    middlewareNode({
      entry: '/src/adapters/node',
      preview: path.resolve('./dist/ssr/index.js'),
    }),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const node = nodeConfig(env)

  return mergeConfig(base, node)
})

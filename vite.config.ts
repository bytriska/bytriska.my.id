import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig, mergeConfig } from 'vite'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import baseConfig from './vite.config.base.ts'
import { virtualIndexHtml } from './plugins/virtual-index-html/index.ts'

const cloudflareConfig = defineConfig(() => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
    }),
    virtualIndexHtml(),
    ssrManifest(),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const cloudflare = cloudflareConfig(env)

  return mergeConfig(base, cloudflare)
})

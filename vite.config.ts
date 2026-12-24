import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig, mergeConfig } from 'vite'
import { ssrIndexHtml } from './plugins/vite-plugin-ssr-index-html/index.ts'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import baseConfig from './vite.config.base.ts'

const cloudflareConfig = defineConfig(() => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
    }),
    ssrIndexHtml(),
    ssrManifest(),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const cloudflare = cloudflareConfig(env)

  return mergeConfig(base, cloudflare)
})

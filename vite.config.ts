import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig, mergeConfig } from 'vite'
import { virtualSsrManifest } from './plugins/virtual-ssr-manifest/index.ts'
import baseConfig from './vite.config.base.ts'
import { virtualIndexHtml } from './plugins/virtual-index-html/index.ts'

const cloudflareConfig = defineConfig(() => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
    }),
    virtualIndexHtml(),
    virtualSsrManifest(),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const cloudflare = cloudflareConfig(env)

  return mergeConfig(base, cloudflare)
})

import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig, mergeConfig } from 'vite'
import { ssrIndexHtml } from './plugins/vite-plugin-ssr-index-html/index.ts'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import base from './vite.config.base.ts'

const config = defineConfig({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
    }),
    ssrIndexHtml(),
    ssrManifest(),
  ],
})

export default mergeConfig(base, config)

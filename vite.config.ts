import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig, mergeConfig } from 'vite'
import baseConfig from './vite.config.base.ts'

const cloudflareConfig = defineConfig(() => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
    }),
  ],
}))

export default defineConfig(env => {
  const base = baseConfig(env)
  const cloudflare = cloudflareConfig(env)

  return mergeConfig(base, cloudflare)
})

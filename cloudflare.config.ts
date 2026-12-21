import { defineConfig, defineWorker } from 'cf/config'
import ssrEntry from './src/adapters/cf-worker.ts' with { type: 'cf-worker' }

export const ssr = defineWorker({
  name: 'bytriska-ssr',
  entrypoint: ssrEntry,
  compatibilityDate: '2026-12-21',
})

export default defineConfig({
  worker: ssr,
})

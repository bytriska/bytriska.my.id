import type { Connect, Plugin, PluginOption } from 'vite'
import { createServerModuleRunner } from 'vite'

export interface SsrMiddlewareOptions {
  entry: string
  preview?: string
  hmr?: false
}

export function ssrMiddleware(options: SsrMiddlewareOptions): PluginOption {
  const plugin: Plugin = {
    name: 'local:vite-plugin-ssr-middleware',

    configEnvironment(name, _config, _env) {
      if (name === 'ssr') {
        return {
          build: {
            // [feedback] should `ssr: true` be automatically set?
            ssr: true,
            rolldownOptions: {
              input: {
                index: options.entry,
              },
            },
          },
        }
      }
    },

    configureServer(server) {
      const runner = createServerModuleRunner(
        server.environments.ssr,
        options?.hmr === false ? { hmr: false } : undefined
      )

      const handler: Connect.NextHandleFunction = async (req, res, next) => {
        try {
          const mod = await runner.import(options.entry)
          await mod.default(req, res, next)
        } catch (e) {
          next(e)
        }
      }
      return () => server.middlewares.use(handler)
    },

    async configurePreviewServer(server) {
      if (options?.preview) {
        const mod = await import(options.preview)
        return () => server.middlewares.use(mod.default)
      }
    },
  }
  return [plugin]
}

import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueRouter from 'vue-router/vite'
import { escapeVueProps, markdown } from './plugins/vite-plugin-markdown/index.ts'
import { ssrIndexHtml } from './plugins/vite-plugin-ssr-index-html/index.ts'
import { ssrManifest } from './plugins/vite-plugin-ssr-manifest/index.ts'
import { ssrMiddleware } from './plugins/vite-plugin-ssr-middleware/index.ts'

const MARKDOWN_RE = /\.md$/
const VUE_SFC_RE = /\.vue$/

// https://vite.dev/config/
export default defineConfig({
  appType: 'custom',
  plugins: [
    markdown({
      applyTemplate({ html, frontmatter, headers }) {
        const json = escapeVueProps({ ...frontmatter, toc: headers })
        return `<MarkdownWrapper :frontmatter="${json}">${html}</MarkdownWrapper>`
      },
    }),
    vueRouter({
      routesFolder: 'src/pages',
      extensions: ['.vue', '.md'],
      dts: '.types/typed-router.d.ts',
    }),
    vue({ include: [VUE_SFC_RE, MARKDOWN_RE] }),
    // cloudflare({ viteEnvironment: { name: 'ssr' } }),
    ssrMiddleware({
      entry: '/src/adapters/node',
      preview: path.resolve('./dist/ssr/index.js'),
    }),
    tailwindcss(),
    ssrIndexHtml(),
    ssrManifest(),
  ],
  resolve: {
    alias: {
      '@/': `${path.resolve(import.meta.dirname, 'src')}/`,
    },
  },
  server: {
    watch: {
      ignored: ['**/.types/**', '**/.wrangler/**'],
    },
  },
  builder: {
    async buildApp(builder) {
      await builder.build(builder.environments.client)
      await builder.build(builder.environments.ssr)
    },
  },
})

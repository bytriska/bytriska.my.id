import fs from 'node:fs'
import path from 'node:path'
import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import matter from 'gray-matter'
import rekaResolver from 'reka-ui/resolver'
import iconsResolver from 'unplugin-icons/resolver'
import icons from 'unplugin-icons/vite'
import components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import vueRouter from 'vue-router/vite'
import { escapeVueProps, markdown } from './plugins/vite-plugin-markdown/index.ts'
import { virtualIndexHtml } from './plugins/vite-plugin-virtual-index-html/index.ts'

const MARKDOWN_RE = /\.md$/
const VUE_SFC_RE = /\.vue$/
const VUE_SUBREQUEST_RE = /\.vue\?vue/
const VUE_X_SUBREQUEST_RE = /\.vue\.[jt]sx?\?vue/

// https://vite.dev/config/
export default defineConfig({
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
      extendRoute(route) {
        const src = route.component
        if (!src || !src.endsWith('.md')) return

        const frontmatter = matter(fs.readFileSync(src, 'utf-8'))
        route.addToMeta(frontmatter.data)
      },
    }),
    components({
      dirs: ['src/components'],
      extensions: ['vue'],
      include: [VUE_SFC_RE, VUE_SUBREQUEST_RE, VUE_X_SUBREQUEST_RE, MARKDOWN_RE],
      dts: '.types/components.d.ts',
      resolvers: [iconsResolver(), rekaResolver({ prefix: 'Reka' })],
    }),
    icons(),
    vue({ include: [VUE_SFC_RE, MARKDOWN_RE] }),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tailwindcss(),
    virtualIndexHtml(),
  ],
  resolve: {
    alias: {
      '@/': `${path.resolve(import.meta.dirname, 'src')}/`,
    },
  },
  builder: {
    async buildApp(builder) {
      await builder.build(builder.environments.client)
      await builder.build(builder.environments.ssr)
    },
  },
  server: {
    watch: {
      ignored: ['**/.types/*.d.ts', '**/.wrangler/**'],
    },
  },
})

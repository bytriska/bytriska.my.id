import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueRouter from 'vue-router/vite'
import { vueReader } from './plugins/page-registry/readers/vue.ts'
import { createPageRegistry } from './plugins/page-registry/registry.ts'
import { escapeVueProps, markdownVue } from './plugins/markdown-vue/index.ts'
import { virtualPageCollections } from './plugins/virtual-page-collections/index.ts'

const MARKDOWN_RE = /\.md$/
const VUE_SFC_RE = /\.vue$/

// https://vite.dev/config/
export default defineConfig(() => {
  const registry = createPageRegistry()
  registry.addReader(vueReader)

  return {
    appType: 'custom',
    plugins: [
      vueRouter({
        routesFolder: 'src/pages',
        extensions: ['.vue', '.md'],
        dts: '.types/typed-router.d.ts',
        beforeWriteFiles: registry.collect,
      }),
      markdownVue({
        pages: registry,
        applyTemplate({ html, frontmatter, headers }) {
          const props = escapeVueProps({ frontmatter: { ...frontmatter, toc: headers }})
          return `<MarkdownWrapper v-bind="${props}">${html}</MarkdownWrapper>`
        },
      }),
      virtualPageCollections({
        pages: registry,
        transformCollection(name, entries) {
          if (name === 'all') {
            entries.push({
              path: '/',
              layout: 'post',
              frontmatter: {
                draft: false,
                slug: '/',
                title: 'Fake post title',
                description: 'This post added from config',
                layout: 'post',
                author: 'Bot',
                date: '2026-12-24',
                tags: [],
              },
              headers: [],
            })
          }
        },
      }),
      vue({ include: [VUE_SFC_RE, MARKDOWN_RE] }),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@/': `${path.resolve(import.meta.dirname, 'src')}/`,
      },
    },
    builder: {
      async buildApp({ environments: { client, ssr }, build }) {
        if (client && !client.isBuilt) await build(client)
        if (ssr && !ssr.isBuilt) await build(ssr)
      },
    },
    environments: {
      client: {
        build: {
          outDir: 'dist/client',
          ssrManifest: true,
          minify: true,
        },
      },
      ssr: {
        build: {
          outDir: 'dist/ssr',
          ssr: true,
          minify: true,
        },
      },
    },
  }
})

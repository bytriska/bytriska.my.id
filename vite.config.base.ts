import path from 'node:path'
import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueRouter from 'vue-router/vite'
import { markdownVue as createMarkdownVue, escapeVueProps } from './plugins/markdown-vue/index.ts'
import { ogPrerenderer } from './plugins/og-prerenderer/index.ts'
import { createPageContext } from './plugins/page-context/context.ts'
import { createMarkdownReader } from './plugins/page-context/readers/markdown.ts'
import { createVueReader } from './plugins/page-context/readers/vue.ts'
import { pagePrerenderer } from './plugins/page-prerenderer/index.ts'
import { virtualIndexHtml } from './plugins/virtual-index-html/index.ts'
import { virtualPageCollections } from './plugins/virtual-page-collections/index.ts'
import { virtualSsrManifest } from './plugins/virtual-ssr-manifest/index.ts'
import { postSchema } from './src/lib/collections/post.ts'

// https://vite.dev/config/
export default defineConfig(() => {
  const markdownVue = createMarkdownVue({
    applyTemplate({ html, frontmatter, headers }) {
      const props = escapeVueProps({ frontmatter: { ...frontmatter, toc: headers } })
      return `<MarkdownWrapper v-bind="${props}">${html}</MarkdownWrapper>`
    },
  })

  const pageCtx = createPageContext()
  pageCtx.addReader(createVueReader())
  pageCtx.addReader(createMarkdownReader({ getFrontmatter: markdownVue.api.getFrontmatter }))

  const fallbackMeta = {
    title: 'Triska Mahfud Khoiri',
    description:
      'Welcome to my personal blog where I share insights, tutorials, and stories about web development',
  }

  return {
    appType: 'custom',
    plugins: [
      markdownVue,
      vueRouter({
        routesFolder: 'src/pages',
        extensions: ['.vue', '.md'],
        dts: '.types/typed-router.d.ts',
        beforeWriteFiles: pageCtx.collect,
      }),
      virtualPageCollections({
        pages: pageCtx,
        fallback: fallbackMeta,
        siteUrl: process.env.SITE_URL || 'https://bytriska.my.id',
        collections: {
          post: {
            filter: entry => entry.path.startsWith('/posts/'),
            schema: postSchema,
          },
        },
      }),
      ogPrerenderer({
        pages: pageCtx,
        fallback: fallbackMeta,
      }),
      pagePrerenderer({ pages: pageCtx }),
      virtualIndexHtml(),
      virtualSsrManifest(),
      vue({ include: [/\.vue$/, /\.md$/] }),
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

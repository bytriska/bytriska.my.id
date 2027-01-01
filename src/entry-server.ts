import type { Link } from '@unhead/vue/types'
import { createHead, transformHtmlTemplate } from '@unhead/vue/server'
import template from 'virtual:index-html'
import manifest from 'virtual:ssr-manifest'
import { renderToString } from 'vue/server-renderer'
import { createApp } from '@/app'
import { isSsrRequest } from '@/lib/request'
import { createRouter } from '@/router'

export const ssrFixThemeScript = `(function () {
  try {
    var theme = localStorage.getItem('vueuse-color-scheme') || 'auto';
    if (theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  } catch (e) {}
})()`

export async function handler(req: Request) {
  if (!isSsrRequest(req)) return new Response('Not found', { status: 404 })

  const url = new URL(req.url)
  const router = createRouter()
  const head = createHead()
  const app = createApp()
  app.use(head)
  app.use(router)

  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  await router.push(url.pathname.slice(base.length) + url.search)
  await router.isReady()

  const context: { modules?: Set<string> } = {}
  const body = await renderToString(app, context)

  head.push({
    script: [{ key: 'theme', innerHTML: ssrFixThemeScript, tagPriority: 'critical' }],
    link: preloadLinks(context.modules),
  })

  const html = await transformHtmlTemplate(
    head,
    template.replace('<!-- ssr-outlet -->', () => body)
  )

  return new Response(html, {
    status: router.currentRoute.value.matched.length ? 200 : 404,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  })
}

function preloadLinks(modules: Set<string> = new Set()) {
  const files = new Set([...modules].flatMap(id => manifest[id] ?? []))

  return [...files]
    .filter(file => !template.includes(file))
    .flatMap(file => {
      if (file.endsWith('.js'))
        return [{ rel: 'modulepreload', href: file, crossorigin: '' }] as Link[]
      if (file.endsWith('.css')) return [{ rel: 'stylesheet', href: file }] as Link[]
      if (file.endsWith('.woff'))
        return [
          { rel: 'preload', href: file, as: 'font', type: 'font/woff', crossorigin: '' },
        ] as Link[]
      if (file.endsWith('.woff2'))
        return [
          { rel: 'preload', href: file, as: 'font', type: 'font/woff2', crossorigin: '' },
        ] as Link[]
      if (file.endsWith('.gif'))
        return [{ rel: 'preload', href: file, as: 'image', type: 'image/gif' }] as Link[]
      if (file.endsWith('.jpg') || file.endsWith('.jpeg'))
        return [{ rel: 'preload', href: file, as: 'image', type: 'image/jpeg' }] as Link[]
      if (file.endsWith('.png'))
        return [{ rel: 'preload', href: file, as: 'image', type: 'image/png' }] as Link[]
      if (file.endsWith('.webp'))
        return [{ rel: 'preload', href: file, as: 'image', type: 'image/webp' }] as Link[]
      return []
    })
}

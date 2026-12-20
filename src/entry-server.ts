import { createHead } from '@unhead/vue/server'
import template from 'virtual:ssr-index-html'
import { renderToString } from 'vue/server-renderer'
import ogHandler from '@/api/og-handler'
import { createApp } from '@/app'
import { isOgRequest, isSsrRequest } from '@/lib/request'
import { createRouter } from '@/router'

export async function handler(req: Request) {
  if (!isSsrRequest(req)) return new Response('Not found', { status: 404 })

  if (isOgRequest(req)) return ogHandler(req)
  return ssrHandler(req)
}

async function ssrHandler(req: Request) {
  const url = new URL(req.url)
  const href = url.href.slice(url.origin.length)

  /** init router */
  const router = createRouter()

  /** init unhead */
  const head = createHead()

  /** init app */
  const app = createApp()
  app.use(head)
  app.use(router)

  /** render ssr page */
  const ctx = {}
  await router.push(href)
  await router.isReady()

  const ssrPage = await renderToString(app, ctx)

  let html: string
  html = template.replace('<!-- ssr-outlet -->', ssrPage)
  html = html.replace('</head>', ['</head>'].join(''))

  return new Response(html, { headers: { 'content-type': 'text/html' } })
}

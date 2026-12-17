import { LinkIcon } from '@lucide/vue'
import { createApp as createClientApp, createSSRApp } from 'vue'
import App from '@/app.vue'
import { Callout } from '@/components/markdown-ui/callout'
import { CodeBlock } from '@/components/markdown-ui/code-block'
import { CodeGroup, CodeGroupPanel } from '@/components/markdown-ui/code-group'
import { Details } from '@/components/markdown-ui/details'
import { TableWrapper } from '@/components/markdown-ui/table'
import { MarkdownWrapper } from '@/components/markdown-wrapper'
import { router } from '@/router'

export function createApp() {
  const app = import.meta.env.SSR ? createSSRApp(App) : createClientApp(App)

  app.component('MarkdownWrapper', MarkdownWrapper)
  app.component('CodeBlock', CodeBlock)
  app.component('CodeGroup', CodeGroup)
  app.component('CodeGroupPanel', CodeGroupPanel)
  app.component('Callout', Callout)
  app.component('Details', Details)
  app.component('PermalinkIcon', LinkIcon)
  app.component('TableWrapper', TableWrapper)

  app.use(router)

  return { app, router }
}

import { LinkIcon } from '@lucide/vue'
import { createSSRApp } from 'vue'
import { RootLayout } from '@/components/layouts/root'
import { Callout } from '@/components/markdown-ui/callout'
import { CodeBlock } from '@/components/markdown-ui/code-block'
import { CodeGroup, CodeGroupPanel } from '@/components/markdown-ui/code-group'
import { Details } from '@/components/markdown-ui/details'
import { TableWrapper } from '@/components/markdown-ui/table'
import { MarkdownWrapper } from '@/components/markdown-wrapper'
import '@/styles/font.css'
import '@/styles/app.css'

export function createApp() {
  const app = createSSRApp(RootLayout)

  app.component('MarkdownWrapper', MarkdownWrapper)
  app.component('CodeBlock', CodeBlock)
  app.component('CodeGroup', CodeGroup)
  app.component('CodeGroupPanel', CodeGroupPanel)
  app.component('Callout', Callout)
  app.component('Details', Details)
  app.component('PermalinkIcon', LinkIcon)
  app.component('TableWrapper', TableWrapper)

  return app
}

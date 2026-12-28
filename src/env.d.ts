declare module 'virtual:page-collections/all' {
  import type { MarkdownEntry } from '@/lib/contents/types'

  export const entries: MarkdownEntry[]
  export default entries
}

declare module 'virtual:index-html' {
  const html: string
  export default html
}

declare module 'virtual:ssr-manifest' {
  const manifest: Record<string, string>
  export default manifest
}

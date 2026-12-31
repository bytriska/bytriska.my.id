declare module 'virtual:page-collections/all' {
  import type { PageEntry } from '@/lib/collections/types'

  export const entries: PageEntry[]
  export default entries
}

declare module 'virtual:page-collections/post' {
  import type { PostMeta } from '@/lib/collections/post'
  import type { PageEntry } from '@/lib/collections/types'

  export const entries: PageEntry<PostMeta>[]
  export default entries
}

declare module 'virtual:index-html' {
  const html: string
  export default html
}

declare module 'virtual:ssr-manifest' {
  const manifest: Record<string, string[]>
  export default manifest
}

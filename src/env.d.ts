declare module 'virtual:markdown-contents' {
  import type { MarkdownEntry } from '@/lib/contents/types'

  export const entries: MarkdownEntry[]
  export default entries
}

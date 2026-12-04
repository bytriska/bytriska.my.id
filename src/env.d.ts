declare module 'virtual:markdown-contents' {
  interface MarkdownEntry {
    path: string
    meta: Record<string, unknown>
  }

  export const entries: MarkdownEntry[]
  export default entries
}

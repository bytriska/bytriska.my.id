import type { PageReader } from '../types.ts'

export interface MarkdownReaderOptions {
  getMeta: (file: string) => Promise<Record<string, unknown>>
}

export function createMarkdownReader({ getMeta }: MarkdownReaderOptions): PageReader {
  return {
    test: /\.md$/,
    async read(file) {
      const meta = await getMeta(file)
      return { meta }
    },
  }
}

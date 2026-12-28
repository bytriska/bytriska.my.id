import type { PageReader } from '../types.ts'

export interface MarkdownReaderOptions {
  getFrontmatter: (file: string) => Promise<Record<string, unknown>>
}

export function createMarkdownReader({ getFrontmatter }: MarkdownReaderOptions): PageReader {
  return {
    test: /\.md$/,
    async read(file) {
      const frontmatter = await getFrontmatter(file)
      return { meta: { ...frontmatter } }
    },
  }
}

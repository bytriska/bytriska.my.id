import type { Env } from 'markdown-it'
import type { FrontmatterOf, Layout } from './schema'

export interface EntryBase {
  path: string
  headers: Env['headers']
}

export type EntryOf<L extends Layout> = EntryBase & {
  layout: L
  frontmatter: FrontmatterOf<L>
}

export type MarkdownEntry = { [L in Layout]: EntryOf<L> }[Layout]

export type HomeEntry = EntryOf<'home'>
export type PostEntry = EntryOf<'post'>

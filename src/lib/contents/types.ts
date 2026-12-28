import type { Layout, MetaOf } from './schema'

export interface EntryBase {
  path: string
}

export type EntryOf<L extends Layout> = EntryBase & {
  layout: L
  meta: MetaOf<L>
}

export type MarkdownEntry = { [L in Layout]: EntryOf<L> }[Layout]

export type HomeEntry = EntryOf<'home'>
export type PostEntry = EntryOf<'post'>

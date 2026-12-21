import type { FrontmatterOf, Layout } from './schema'

/** keep it sync with `@mdit-vue/plugin-headers` */
interface MarkdownHeader {
  /**
   * The level of the header
   *
   * `1` to `6` for `<h1>` to `<h6>`
   */
  level: number
  /**
   * The title of the header
   */
  title: string
  /**
   * The slug of the header
   *
   * Typically the `id` attr of the header anchor
   */
  slug: string
  /**
   * Link of the header
   *
   * Typically using `#${slug}` as the anchor hash
   */
  link: string
  /**
   * The children of the header
   */
  children: MarkdownHeader[]
}

export interface EntryBase {
  path: string
  headers: MarkdownHeader[]
}

export type EntryOf<L extends Layout> = EntryBase & {
  layout: L
  frontmatter: FrontmatterOf<L>
}

export type MarkdownEntry = { [L in Layout]: EntryOf<L> }[Layout]

export type HomeEntry = EntryOf<'home'>
export type PostEntry = EntryOf<'post'>

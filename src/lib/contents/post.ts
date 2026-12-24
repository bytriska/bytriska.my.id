import type { Layout } from './schema'
import type { EntryOf, PostEntry } from './types'
import entries from 'virtual:markdown-collection/all'

export function isPostEntry(entry: EntryOf<Layout>): entry is PostEntry {
  return entry.layout === 'post'
}

export function getPosts() {
  return entries
    .filter(isPostEntry)
    .filter(p => !p.frontmatter.draft)
    .sort((a, b) => b.frontmatter.date.localeCompare(a.frontmatter.date))
}

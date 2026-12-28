import type { Layout } from './schema'
import type { EntryOf, PostEntry } from './types'
import entries from 'virtual:page-collections/all'

export function isPostEntry(entry: EntryOf<Layout>): entry is PostEntry {
  return entry.layout === 'post'
}

export function getPosts() {
  return entries
    .filter(isPostEntry)
    .filter(p => !p.meta.draft)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date))
}

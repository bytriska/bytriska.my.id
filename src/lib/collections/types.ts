export interface PageMeta {
  title: string
  description: string
  url: string
  type: 'website' | 'article'
  ogImage?: string
  [key: string]: unknown
}

export interface PageEntry<Meta extends PageMeta = PageMeta> {
  path: string
  layout: string
  meta: Meta
}

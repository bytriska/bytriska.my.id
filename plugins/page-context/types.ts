export interface PageMeta {
  title?: string
  description?: string
  date?: string
  draft?: boolean
  layout?: string
  [key: string]: unknown
}

export interface PageContent {
  meta: PageMeta
  headings?: unknown[]
}

export interface PageRecord extends PageContent {
  /** router fullPath, the unique key */
  path: string
  file: string
  name?: string
  dynamic: boolean
}

export interface PageReader {
  test: RegExp
  read: (file: string) => Promise<PageContent>
}

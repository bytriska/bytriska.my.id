import type { EditableTreeNode } from 'vue-router/unplugin'
import type { PageContent, PageMeta, PageReader, PageRecord } from './types.ts'

const READY_TIMEOUT_MS = 10_000

type Route = Omit<PageRecord, keyof PageContent> & { meta: PageMeta }

export function createPageRegistry() {
  const routes = new Map<string, Route>() // path -> route
  const readers: PageReader[] = []
  const listeners = new Set<() => void>()
  let signature: string | undefined
  let markReady!: () => void
  const ready = new Promise<void>(resolve => (markReady = resolve))

  function walk(node: EditableTreeNode) {
    const file = node.components.get('default')

    if (file) {
      routes.set(node.fullPath, {
        path: node.fullPath,
        file,
        name: typeof node.name === 'string' ? node.name : undefined,
        dynamic: node.fullPath.includes(':'),
        meta: { ...node.meta },
      })
    }

    node.children.forEach(walk)
  }

  async function waitForRoutes() {
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('[page-registry] no pages, is `beforeWriteFiles: registry.collect` set?'))
      }, READY_TIMEOUT_MS)
    })

    try {
      await Promise.race([ready, timeout])
    } finally {
      clearTimeout(timer)
    }
  }

  async function readRoute(route: Route): Promise<PageRecord | undefined> {
    const reader = readers.find(r => r.test.test(route.file))

    try {
      const content = await reader?.read(route.file)

      return {
        ...route,
        headings: content?.headings,
        // router config and <route> blocks win over values from the file
        meta: { ...content?.meta, ...route.meta },
      }
    } catch (error) {
      // deleted before the router rescanned
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
  }

  return {
    collect(root: EditableTreeNode) {
      routes.clear()
      walk(root)
      markReady()

      const next = JSON.stringify([...routes].sort())
      const changed = signature !== undefined && signature !== next
      signature = next
      if (changed) listeners.forEach(listener => listener())
    },

    addReader(reader: PageReader) {
      readers.push(reader)
    },

    async getPages(): Promise<PageRecord[]> {
      await waitForRoutes()
      const sorted = [...routes.values()].sort((a, b) => a.path.localeCompare(b.path))
      const pages = await Promise.all(sorted.map(readRoute))
      return pages.filter(page => page !== undefined)
    },

    has: (file: string) => [...routes.values()].some(route => route.file === file),

    onChange(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

export type PageRegistry = ReturnType<typeof createPageRegistry>

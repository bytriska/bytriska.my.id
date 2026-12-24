import type { EditableTreeNode } from 'vue-router/unplugin'

const READY_TIMEOUT_MS = 10_000
const MARKDOWN_RE = /\.md$/

export function createPageMap() {
  let signature: string | undefined
  let markReady!: () => void
  const ready = new Promise<void>(resolve => (markReady = resolve))
  const pages = new Map<string, string>()
  const listeners = new Set<() => void>()

  function walk(node: EditableTreeNode) {
    for (const file of node.components.values()) {
      if (MARKDOWN_RE.test(file)) pages.set(file, node.fullPath)
    }

    node.children.forEach(walk)
  }

  return {
    collect(root: EditableTreeNode) {
      pages.clear()
      walk(root)
      markReady()

      const next = JSON.stringify([...pages].sort())
      const changed = signature !== undefined && signature !== next
      signature = next
      if (changed) listeners.forEach(l => l())
    },
    async getPages() {
      let timer: ReturnType<typeof setTimeout> | undefined
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error('[markdown] no pages received, is `beforeWriteFiles: pageMap.collect` set?')
          )
        }, READY_TIMEOUT_MS)
      })

      try {
        await Promise.race([ready, timeout])
        return pages
      } finally {
        clearTimeout(timer)
      }
    },
    onChange(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export type PageMap = ReturnType<typeof createPageMap>

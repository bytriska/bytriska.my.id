import path from 'node:path'
import picomatch from 'picomatch'
import { globSync } from 'tinyglobby'
import { normalizePath } from 'vite'

export type CollectionOptions =
  string | { dir: string; include?: string | string[]; exclude?: string | string[] }

export interface Collection {
  files: () => string[]
  matches: (file: string) => boolean
  dir: string
}

export function createCollection(options: CollectionOptions, root: string): Collection {
  const resolvedOptions = typeof options === 'string' ? { dir: options } : options

  const dir = normalizePath(path.resolve(root, resolvedOptions.dir))
  const include = [resolvedOptions.include ?? '**/*.md'].flat()
  const ignore = [resolvedOptions.exclude ?? []].flat()
  const isMatch = picomatch(include, { ignore })

  return {
    dir,
    files: () =>
      globSync(include, { cwd: dir, ignore, absolute: true, expandDirectories: false })
        .filter(file => file.endsWith('.md'))
        .sort(),
    matches: file => file.endsWith('.md') && isMatch(path.posix.relative(dir, normalizePath(file))),
  }
}

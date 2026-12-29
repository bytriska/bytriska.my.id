export type Awaitable<T> = T | Promise<T>

const FENCE_LANGUAGE_RE = /^(\w[\w-]*)(?=$|[\s:{])/
const FENCE_META_LINE_NUMBER_RE = /:(line-numbers=?(\d+)?|no-line-numbers)(?=$|\s|\{)/
const FENCE_META_HIGHLIGHT_RE = /(?<!=)\{\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*\}(?=$|\s)/
const FENCE_META_TITLE_RE = /\[((?:[^[\]]|\[[^[\]]*\])*)\]/
const SPACES_RE = /\s+/g

export function normalizeFenceInfo(info: string) {
  return info
    .replace(FENCE_LANGUAGE_RE, '$& ')
    .replace(FENCE_META_LINE_NUMBER_RE, ' $& ')
    .replace(FENCE_META_HIGHLIGHT_RE, ' $& ')
    .replace(FENCE_META_TITLE_RE, ' $& ')
    .replace(SPACES_RE, ' ')
    .trim()
}

export interface FenceMeta {
  language?: string
  title?: string
  lineNumbers?: boolean | number
}

export function parseFenceInfo(info: string): FenceMeta {
  const language = FENCE_LANGUAGE_RE.exec(info)?.[1]
  const title = FENCE_META_TITLE_RE.exec(info)?.[1]

  let lineNumbers: FenceMeta['lineNumbers']
  const matchLineNumbers = FENCE_META_LINE_NUMBER_RE.exec(info)
  if (matchLineNumbers?.[1]) {
    if (matchLineNumbers[1].startsWith('no-line-numbers')) {
      lineNumbers = false
    } else if (matchLineNumbers[1].startsWith('line-numbers')) {
      if (matchLineNumbers?.[2]) lineNumbers = Number.parseInt(matchLineNumbers[2])
      else lineNumbers = true
    }
  }

  return { language, title, lineNumbers }
}

interface ExtractResult {
  matches?: string
  value?: string[]
}

export function extractFenceTitle(attrs: string): ExtractResult {
  const res = FENCE_META_TITLE_RE.exec(attrs)
  if (res === null) return {}

  return {
    matches: res[0],
    value: [res[1]],
  }
}

export function extractFenceLanguage(attrs: string): ExtractResult {
  const res = FENCE_LANGUAGE_RE.exec(attrs)
  if (res === null) return {}

  return {
    matches: res[0],
    value: [res[1]],
  }
}

export function extractFenceMetaHighlight(attrs: string): ExtractResult {
  const res = FENCE_META_HIGHLIGHT_RE.exec(attrs)
  if (res === null) return {}

  return {
    matches: res[0],
    value: [res[1]],
  }
}

const HTML_ESCAPE_RE = /[&<>"']/g
const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(str: string) {
  return str.replace(HTML_ESCAPE_RE, char => HTML_ESCAPE_MAP[char])
}

export function escapeVueProps(props: Record<string, unknown>) {
  const str = JSON.stringify(props)
  return escapeHtml(str)
}

export function capitalizeString(str: string) {
  return str.charAt(0).toUpperCase().concat(str.slice(1))
}

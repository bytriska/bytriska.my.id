import { OG_IMAGE_URL_PATHNAME } from '@/lib/og'

const VITE_INTERNAL_PREFIXES = ['/@', '/__', '/node_modules/', '/src/']
const FILE_EXTENSION = /\.[a-z0-9]+$/i

export function isOgRequest(req: Request): boolean {
  return new URL(req.url).pathname.endsWith(OG_IMAGE_URL_PATHNAME)
}

export function isSsrRequest(req: Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false
  if (isOgRequest(req)) return true

  const { pathname } = new URL(req.url)
  if (VITE_INTERNAL_PREFIXES.some(p => pathname.startsWith(p))) return false
  if (FILE_EXTENSION.test(pathname)) return false

  const dest = req.headers.get('sec-fetch-dest')
  if (dest) return dest === 'document'

  return req.headers.get('accept')?.includes('text/html') ?? false
}

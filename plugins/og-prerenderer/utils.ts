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

export function html(strings: TemplateStringsArray, ...values: string[]) {
  const raw = strings.raw.map(part =>
    part.replace(/>[^\S\n]*\n\s*/g, '>').replace(/\s*\n[^\S\n]*</g, '<')
  )

  return String.raw({ raw }, ...values.map(v => escapeHtml(String(v))))
}

export function ogImagePath(path: string, base: string = '/') {
  const name = path.replace(/^\/|\/$/g, '') || 'image'
  return `${base}og/${name}.webp`
}

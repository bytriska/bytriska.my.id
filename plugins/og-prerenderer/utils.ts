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
  return String.raw(
    { raw: strings },
    values.map(v => escapeHtml(v))
  )
}

export function ogImagePath(path: string, base: string = '/') {
  const name = path.replace(/^\/|\/$/g, '') || 'image'
  return `${base}og/${name}.webp`
}

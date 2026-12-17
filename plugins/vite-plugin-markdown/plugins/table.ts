import type { MarkdownIt, RendererRule } from 'markdown-it'

export function tablePlugin(md: InstanceType<typeof MarkdownIt>) {
  const fallback: RendererRule = (tokens, idx, options, _, self) => {
    return self.renderToken(tokens, idx, options)
  }

  const open = md.renderer.rules.table_open ?? fallback
  const close = md.renderer.rules.table_close ?? fallback

  md.renderer.rules.table_open = (...args) => {
    return `<TableWrapper>${open(...args)}`
  }
  md.renderer.rules.table_close = (...args) => {
    return `${close(...args)}</TableWrapper>`
  }
}

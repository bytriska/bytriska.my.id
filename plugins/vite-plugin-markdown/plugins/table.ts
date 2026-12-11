import type {MarkdownIt} from 'markdown-it'

export function tablePlugin(md: InstanceType<typeof MarkdownIt>) {
  const fallback: MarkdownIt.Renderer.RenderRule = (tokens, idx, options, env, self) => {
    return self(tokens, idx, options, env)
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
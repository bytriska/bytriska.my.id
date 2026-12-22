import type { MarkdownIt } from 'markdown-it'
import { normalizeFenceInfo, parseFenceInfo } from '../utils/parse.ts'
import { escapeVueProps } from '../utils/render.ts'

export function codeBlockPlugin(md: InstanceType<typeof MarkdownIt>) {
  const fence = md.renderer.rules.fence!

  md.renderer.rules.fence = (tokens, idx, ...rest) => {
    const token = tokens[idx]

    const normalizedInfo = normalizeFenceInfo(token.info)
    const parsedInfo = parseFenceInfo(normalizedInfo)

    token.info = normalizedInfo

    const pre = fence(tokens, idx, ...rest)
    const props = escapeVueProps({
      language: parsedInfo.language ?? 'txt',
      title: parsedInfo.title,
    }) as string

    return `<CodeBlock${md.renderer.renderAttrs(token)} v-bind="${props}">${pre}</CodeBlock>`
  }
}

import type { MarkdownIt } from 'markdown-it'
import { attrs } from '@mdit/plugin-attrs'
import { extractFenceMetaHighlight, normalizeFenceInfo } from '../utils/parse.ts'

export function attrsPlugin(md: InstanceType<typeof MarkdownIt>) {
  attrs(md)

  /**
   * Fix conflict fence meta highlight.
   *
   * @mdit/plugin-attrs parse the attributes information after inline rule,
   * so we need to strip fence meta highlight before the plugin start to parse,
   * and then put it back after that.
   */
  md.core.ruler.after('inline', 'strip_fence_meta_highlight', state => {
    const { tokens } = state

    for (let i = 0; i < tokens.length; i++) {
      const fenceToken = tokens[i]
      if (fenceToken.type !== 'fence') continue

      const normalizedInfo = normalizeFenceInfo(fenceToken.info)
      const resMetaHighlight = extractFenceMetaHighlight(normalizedInfo)
      if (resMetaHighlight.matches) {
        fenceToken.info = normalizedInfo.replace(resMetaHighlight.matches, '').trim()
        fenceToken.meta = { ...fenceToken.meta, rawMetaHighlightAttr: resMetaHighlight.matches }
      }
    }
  })
  md.core.ruler.before('linkify', 'restore_fence_meta_highlight', state => {
    const { tokens } = state

    for (let i = 0; i < tokens.length; i++) {
      const fenceToken = tokens[i]
      if (fenceToken.type !== 'fence') continue
      if (!fenceToken.meta?.rawMetaHighlightAttr) continue

      fenceToken.info = fenceToken.info
        .concat(' ')
        .concat(fenceToken.meta.rawMetaHighlightAttr as string)
        .trim()
    }
  })
}

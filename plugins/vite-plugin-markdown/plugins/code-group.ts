import type { MarkdownIt } from 'markdown-it'
import type { MarkdownOptions } from '../markdown.ts'
import { container } from '@mdit/plugin-container'
import { extractFenceLanguage, extractFenceTitle, normalizeFenceInfo } from '../utils/parse.ts'
import { escapeVueProps } from '../utils/render.ts'

const CODE_GROUP = 'code-group'
const CODE_GROUP_OPEN = `container_${CODE_GROUP}_open`
const CODE_GROUP_CLOSE = `container_${CODE_GROUP}_close`

export function codeGroupPlugin(md: InstanceType<typeof MarkdownIt>) {
  md.core.ruler.push('code_group_tabs', state => {
    const { tokens } = state

    for (let i = 0; i < tokens.length; i++) {
      const codeGroupOpen = tokens[i]
      if (codeGroupOpen.type !== CODE_GROUP_OPEN) continue

      const tabs: { title: string; language: string; id: string }[] = []
      const seen = new Set<string>()

      for (let j = i + 1; j < tokens.length; j++) {
        const token = tokens[j]
        if (token.type === CODE_GROUP_CLOSE && token.level === codeGroupOpen.level) break
        if (token.type !== 'fence' || token.level !== codeGroupOpen.level + 1) continue

        let language: string
        let title: string
        const normalizedInfo = normalizeFenceInfo(token.info)

        const resLanguage = extractFenceLanguage(normalizedInfo)
        if (resLanguage.matches && resLanguage.value) {
          language = resLanguage.value[0]
        } else {
          /** @todo fix type markdown it options */
          language = (state.md.options as MarkdownOptions).defaultLang ?? 'txt'
        }

        const resTitle = extractFenceTitle(normalizedInfo)
        if (resTitle.matches && resTitle.value) {
          title = resTitle.value[0]
          token.info = normalizedInfo.replace(resTitle.matches, '')
        } else {
          title = language
        }

        const id = seen.has(title) ? `${title} [${tabs.length + 1}]` : title
        token.meta = { ...token.meta, tabId: id }
        seen.add(id)
        tabs.push({ id, language, title })
      }

      codeGroupOpen.meta = { ...codeGroupOpen.meta, tabs }
    }
  })

  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, idx, ...rest) => {
    const code = fence(tokens, idx, ...rest)

    const token = tokens[idx]
    const tabId = token.meta?.tabId
    if (!tabId) return code

    const escaped = escapeVueProps(tabId) as string
    return `<CodeGroupPanel${md.renderer.renderAttrs(token)} :tabId="${escaped}">${code}</CodeGroupPanel>`
  }

  container(md, {
    name: CODE_GROUP,
    openRenderer(tokens, idx) {
      const token = tokens[idx]
      const { tabs } = token.meta as {
        tabs: { title: string; language: string; id: string }[]
      }

      const escaped = escapeVueProps(tabs) as string
      return `<CodeGroup${md.renderer.renderAttrs(token)} :tabs="${escaped}">`
    },
    closeRenderer() {
      return '</CodeGroup>'
    },
  })
}

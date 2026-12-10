import type { MarkdownIt } from 'markdown-it'
import { container } from '@mdit/plugin-container'
import { capitalizeString, escapeVueProps } from '../utils/render.ts'

const DETAILS = 'details'

export function detailsPlugin(md: InstanceType<typeof MarkdownIt>) {
  container(md, {
    name: DETAILS,
    openRenderer(tokens, idx) {
      const token = tokens[idx]
      const title = token.info.replace(DETAILS, '').trim()
      const titleableType = capitalizeString(DETAILS)

      const props = escapeVueProps({ title: title || titleableType }) as string
      return `<Details${md.renderer.renderAttrs(token)} v-bind="${props}">`
    },
    closeRenderer() {
      return '</Details>'
    },
  })
}

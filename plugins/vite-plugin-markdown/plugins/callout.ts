import type {MarkdownIt} from 'markdown-it'
import { container } from '@mdit/plugin-container'
import { escapeVueProps } from '../utils/render.ts'

const CALLOUT_TYPES = ['info' , 'error' , 'success' , 'warning' , 'idea'] as const

export function calloutPlugin(md: InstanceType<typeof MarkdownIt>) {
  for(let type of CALLOUT_TYPES) {
    container(md, {
      name: type,
      openRenderer(tokens, idx) {
        const token = tokens[idx]
        const title = token.info.replace(type, '').trim()

        const props = escapeVueProps({
          type,
          title: title || undefined
        })
        return `<Callout v-bind="${props}">`
      },
      closeRenderer() {
        return '</Callout>'
      }
    })
  }
}
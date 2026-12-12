import type { MarkdownIt } from 'markdown-it'
import { anchor, linkAfterHeader } from '@mdit/plugin-anchor'

export function anchorPlugin(md: InstanceType<typeof MarkdownIt>) {
  anchor(md, {
    level: [2, 3],
    permalink: linkAfterHeader({
      style: 'visually-hidden',
      class: 'heading__anchor',
      visuallyHiddenClass: 'sr-only',
      symbol: '<PermalinkIcon class="size-4" aria-hidden="true" />',
      wrapper: ['<div class="heading__wrapper">', '</div>'],
      assistiveText(title) {
        return `Permalink to “${title}”`
      },
    }),
    callback(token) {
      token.attrJoin('class', 'heading__title')
    },
  })
}

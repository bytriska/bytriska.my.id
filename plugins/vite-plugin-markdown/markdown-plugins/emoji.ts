import type { MarkdownIt } from 'markdown-it'
import { fullEmoji } from '@mdit/plugin-emoji'

export function emojiPlugin(md: InstanceType<typeof MarkdownIt>) {
  fullEmoji(md)
}

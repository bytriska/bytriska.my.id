import type { MarkdownIt } from 'markdown-it'
import { alert } from '@mdit/plugin-alert'
import { container } from '@mdit/plugin-container'
import { capitalizeString, escapeVueProps } from '../utils/render.ts'

const CALLOUT_TYPES = ['note', 'tip', 'important', 'warning', 'caution'] as const

export function calloutPlugin(md: InstanceType<typeof MarkdownIt>) {
  alert(md, {
    openRenderer(tokens, idx) {
      const token = tokens[idx]
      const type = token.markup
      const props = escapeVueProps({ type }) as string

      return `<Callout${md.renderer.renderAttrs(token)} v-bind="${props}">`
    },
    closeRenderer() {
      return '</Callout>'
    },
    titleRenderer(tokens, idx) {
      const token = tokens[idx]
      const title = token.content

      return `<template #title>${md.renderInline(title)}</template>`
    },
  })

  for (const type of CALLOUT_TYPES) {
    container(md, {
      name: type,
      openRenderer(tokens, idx) {
        const token = tokens[idx]
        const title = token.info.replace(type, '').trim()
        const titleableType = capitalizeString(type)
        const props = escapeVueProps({
          type,
          title: title || titleableType,
        }) as string

        return `<Callout${md.renderer.renderAttrs(token)} v-bind="${props}">`
      },
      closeRenderer() {
        return '</Callout>'
      },
    })
  }
}

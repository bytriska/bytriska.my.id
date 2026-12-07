<script lang="ts">
import {
  CircleAlertIcon,
  InfoIcon,
  LightbulbIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { computed, useId } from 'vue'

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution'

export interface CalloutProps {
  /** @default 'info' */
  type?: CalloutType
  title?: string
}

export interface CalloutSlots {
  default?: () => any
  title?: () => any
}
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<CalloutProps>(), { type: 'note' })
const slots = defineSlots<CalloutSlots>()

const id = useId()
const typeId = `${id}-type`
const titleId = `${id}-title`

const hasTitle = computed(() => Boolean(props.title || slots.title))

const icons: Record<CalloutType, any> = {
  note: InfoIcon,
  tip: LightbulbIcon,
  important: CircleAlertIcon,
  warning: TriangleAlertIcon,
  caution: OctagonAlertIcon,
}

const labels: Record<CalloutType, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
}
</script>

<template>
  <div
    role="note"
    class="callout"
    :data-type="$props.type"
    :aria-labelledby="hasTitle ? titleId : typeId"
  >
    <component :is="icons[$props.type]" aria-hidden="true" class="callout__icon" />

    <div class="callout__body">
      <p v-if="hasTitle" :id="titleId" class="callout__title">
        <slot name="title">
          {{ $props.title }}
        </slot>
      </p>
      <span v-else :id="typeId" class="sr-only">{{ labels[$props.type] }}</span>
      <div class="callout__content">
        <slot />
      </div>
    </div>
  </div>
</template>

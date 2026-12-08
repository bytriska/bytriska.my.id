<script lang="ts">
import { ChevronDownIcon } from '@lucide/vue'

export interface DetailsProps {
  title?: string
  /** Same `name` on several Details makes them exclusive (accordion) */
  name?: string
}

export interface DetailsSlots {
  default?: () => any
  title?: () => any
}
</script>

<script setup lang="ts">
defineProps<DetailsProps>()
defineSlots<DetailsSlots>()

/** @default false */
const open = defineModel<boolean>('open', { default: false })

function onToggle(event: Event) {
  open.value = (event.currentTarget as HTMLDetailsElement).open
}
</script>

<template>
  <details class="details" :open="open" :name="$props.name" @toggle="onToggle">
    <summary class="details__summary">
      <span class="details__title">
        <slot name="title">{{ $props.title }}</slot>
      </span>
      <ChevronDownIcon class="details__chevron" aria-hidden="true" />
    </summary>

    <div class="details__content">
      <slot />
    </div>
  </details>
</template>

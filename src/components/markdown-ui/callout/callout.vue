<script lang="ts">
import { computed, useId } from 'vue'
import { InfoIcon,TriangleAlertIcon,CircleXIcon,CircleCheckIcon, LightbulbIcon } from '@lucide/vue'

export type CalloutType = 'info' | 'error' | 'success' | 'warning' | 'idea';

export interface CalloutProps {
  /** @default 'info' */
  type?: CalloutType
  title?: string
}

export interface CalloutSlots {
  default?: () => any
}
</script>

<script setup lang="ts">
const props = withDefault(defineProps<CalloutProps>(), {type:'info'})
defineSlots<CalloutSlots>()

const id = useId()
const typeId = `${id}-type`
const titleId = `${id}-title`

const labelledby = computed(() => props.title ? `${typeId} ${titleId}` : typeId)

const icons: Record<CalloutType, any> = {
  info: InfoIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
  success: CircleCheckIcon,
  idea: LightbulbIcon,
}

const labels: Record<CalloutType, string> = {
  info: 'Note',
  warning: 'Warning',
  error: 'Error',
  success: 'Success',
  idea: 'Tip',
}
</script>

<template>
  <div 
    role="note"
    class="callout"
    :data-type="$props.type"
    :aria-labelledby="labelledby"
  >
  <component :is="icons[$props.type]" aria-hidden="true" class="callout__icon" />

  <div class="callout__body">
    <span :id="typeId" class="sr-only">{{labels[$props.type]}}</span>
    <p v-if="$props.title" :id="titleId" class="callout__title">{{$props.title}}</p>

    <div class="callout__content">
      <slot></slot>
    </div>
  </div>
</div>
</template>
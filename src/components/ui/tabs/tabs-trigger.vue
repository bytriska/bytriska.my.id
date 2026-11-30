<script lang="ts">
import type { TabsTriggerProps as PrimitiveTabsTriggerProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TabsTrigger, useForwardProps } from 'reka-ui'
import { cn } from 'tailwind-variants'
import { tabsVariants } from './tabs.variants'

export interface TabsTriggerProps extends PrimitiveTabsTriggerProps {
  class?: HTMLAttributes['class']
}
</script>

<script setup lang="ts">
const props = defineProps<TabsTriggerProps>()

const { trigger } = tabsVariants()

const delegatedProps = reactiveOmit(props, 'class')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <TabsTrigger data-slot="tabs-trigger" v-bind="forwardedProps" :class="cn(trigger(), props.class)">
    <slot />
  </TabsTrigger>
</template>

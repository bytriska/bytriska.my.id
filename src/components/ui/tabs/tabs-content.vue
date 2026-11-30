<script lang="ts">
import type { TabsContentProps as PrimitiveTabsContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TabsContent, useForwardProps } from 'reka-ui'
import { cn } from 'tailwind-variants'
import { tabsVariants } from './tabs.variants'

export interface TabsContentProps extends PrimitiveTabsContentProps {
  class?: HTMLAttributes['class']
}
</script>

<script setup lang="ts">
const props = defineProps<TabsContentProps>()

const { content } = tabsVariants()

const delegatedProps = reactiveOmit(props, 'class')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <TabsContent data-slot="tabs-content" v-bind="forwardedProps" :class="cn(content(), props.class)">
    <slot />
  </TabsContent>
</template>

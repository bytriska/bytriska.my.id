<script lang="ts">
import type { TabsListProps as PrimitiveTabsListProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TabsIndicator, TabsList, useForwardProps } from 'reka-ui'
import { cn } from 'tailwind-variants'
import { tabsVariants } from './tabs.variants'

export interface TabsListProps extends PrimitiveTabsListProps {
  class?: HTMLAttributes['class']

  /** @default true */
  indicator?: boolean
}
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<TabsListProps>(), { indicator: true })

const { list, indicator } = tabsVariants()

const delegatedProps = reactiveOmit(props, 'class', 'indicator')
const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <TabsList data-slot="tabs-list" v-bind="forwardedProps" :class="cn(list(), props.class)">
    <TabsIndicator v-if="props.indicator" :class="indicator()" />

    <slot />
  </TabsList>
</template>

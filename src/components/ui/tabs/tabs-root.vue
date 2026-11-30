<script lang="ts">
import type {
  TabsRootEmits as PrimitiveTabsRootEmits,
  TabsRootProps as PrimitiveTabsRootProps,
} from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { TabsRoot, useForwardPropsEmits } from 'reka-ui'
import { cn } from 'tailwind-variants'
import { tabsVariants } from './tabs.variants'

export interface TabsRootProps extends PrimitiveTabsRootProps {
  class?: HTMLAttributes['class']

  variant?: 'default' | 'line'
}

export interface TabsRootEmits extends PrimitiveTabsRootEmits {}
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<TabsRootProps>(), { variant: 'default' })
const emits = defineEmits<TabsRootEmits>()

const { root } = tabsVariants()

const delegatedProps = reactiveOmit(props, 'class', 'variant')
const forwardedProps = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <TabsRoot
    v-slot="slotProps"
    data-slots="tabs-root"
    :data-variant="props.variant"
    v-bind="forwardedProps"
    :class="cn(root(), props.class)"
  >
    <slot v-bind="slotProps" />
  </TabsRoot>
</template>

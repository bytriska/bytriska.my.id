<script lang="ts"></script>

<script setup lang="ts">
import { TabsContent } from '@/components/ui/tabs'

export interface CodeGroupPanelProps {
  tabId: string
}

export interface CodeGroupPanelSlots {
  default: () => any
}

defineProps<CodeGroupPanelProps>()
defineSlots<CodeGroupPanelSlots>()
</script>

<template>
  <TabsContent :value="$props.tabId">
    <slot />
  </TabsContent>
</template>
